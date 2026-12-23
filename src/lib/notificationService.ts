import { Alert, Platform } from "react-native";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import Constants from "expo-constants";
import { supabase } from "../services/supabase";

// Menyimpan ID pengingat jadwal makan aktif agar bisa dibatalkan secara spesifik
let activeMealReminderId: string | null = null;

/**
 * Pipeline pendaftaran token push jarak jauh (Remote Push Notification).
 * Langkah: cek perangkat fisik -> setup channel Android -> minta izin -> ambil ExponentPushToken.
 */
export async function registerForPushNotificationsAsync(options?: {
  silent?: boolean;
}): Promise<string | null> {
  const silent = options?.silent ?? false;

  if (Platform.OS === "web") {
    if (!silent) {
      Alert.alert(
        "Mode Web",
        "Push notification jarak jauh memerlukan perangkat Android/iOS fisik."
      );
    }
    return null;
  }

  let token: string | null = null;

  // STEP 1: Validasi perangkat fisik
  if (!Device.isDevice) {
    if (!silent) {
      Alert.alert(
        "Perangkat Fisik Diperlukan",
        "Remote Push Notification hanya dapat digunakan pada perangkat fisik, bukan emulator."
      );
    }
    return null;
  }

  // STEP 2: Konfigurasi saluran notifikasi Android (Android 8.0+)
  if (Platform.OS === "android") {
    try {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Notifikasi FITMEAL",
        importance: AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#0e2d1f",
      });
    } catch (channelError) {
      console.warn("Setup notification channel dilewati:", channelError);
    }
  }

  // STEP 3: Periksa & minta izin notifikasi
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    if (!silent) {
      Alert.alert(
        "Izin Ditolak",
        "Aktifkan izin notifikasi di pengaturan perangkat untuk menerima pengingat FITMEAL."
      );
    }
    return null;
  }

  // STEP 4: Ambil ExponentPushToken unik perangkat
  try {
    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId;

    const pushTokenData = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    token = pushTokenData.data;
    if (__DEV__) {
      console.log("FITMEAL ExponentPushToken:", token);
    }
  } catch (error: unknown) {
    console.error("Gagal mendapatkan push token:", error);
    if (!silent) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal mengambil ExponentPushToken. Pastikan berjalan di development build dengan konfigurasi FCM.";
      Alert.alert("Push Token Error", message);
    }
  }

  return token;
}

/**
 * Menyimpan atau memperbarui ExponentPushToken pengguna ke tabel Supabase `push_tokens`.
 * Dilindungi Row Level Security (RLS) sehingga hanya pemilik akun yang dapat menulis tokennya.
 */
export async function savePushTokenToSupabase(
  userId: string,
  token: string
): Promise<boolean> {
  const { error } = await supabase.from("push_tokens").upsert(
    {
      user_id: userId,
      expo_push_token: token,
      platform: Platform.OS,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "expo_push_token" }
  );

  if (error) {
    console.error("Gagal menyimpan push token ke Supabase:", error.message);
    return false;
  }

  return true;
}

/**
 * Sinkronisasi push token secara senyap di latar belakang (dipanggil setelah user login).
 */
export async function syncPushTokenForUser(userId: string): Promise<void> {
  const token = await registerForPushNotificationsAsync({ silent: true });
  if (!token) return;
  await savePushTokenToSupabase(userId, token);
}

/**
 * Memastikan izin notifikasi lokal sudah diberikan (untuk Android 13+ / iOS).
 */
async function ensureLocalNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "web") {
    Alert.alert(
      "Mode Web",
      "Notifikasi lokal memerlukan perangkat Android/iOS fisik."
    );
    return false;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    Alert.alert("Izin Ditolak", "Izin notifikasi diperlukan untuk fitur ini.");
    return false;
  }

  return true;
}

/**
 * Notifikasi lokal instan saat asupan kalori harian melampaui target.
 */
export async function sendOverCalorieNotification(
  excess: number
): Promise<void> {
  if (Platform.OS === "web") return;

  const granted = await ensureLocalNotificationPermission();
  if (!granted) return;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "⚠️ Kalori Melebihi Target Harian!",
      body: `Asupan kalori hari ini sudah melebihi batas sebanyak ${excess} kkal. Yuk jaga pola makan!`,
      sound: true,
      data: { screen: "/", type: "over_calorie", excess },
    },
    trigger: null,
  });
}

/**
 * Menjadwalkan pengingat makan dalam beberapa detik (memudahkan demo).
 * Jika sudah ada pengingat aktif sebelumnya, dibatalkan dulu agar tidak menumpuk.
 */
export async function scheduleMealReminder(
  seconds = 5
): Promise<string | null> {
  const granted = await ensureLocalNotificationPermission();
  if (!granted) return null;

  if (activeMealReminderId) {
    await Notifications.cancelScheduledNotificationAsync(activeMealReminderId);
    activeMealReminderId = null;
  }

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: "🍽️ Waktunya Makan & Catat Asupan!",
      body: "Jangan lupa catat menu makananmu di FITMEAL agar target kalori tetap terjaga.",
      sound: true,
      data: { screen: "/catalog", type: "meal_reminder" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      repeats: false,
    },
  });

  activeMealReminderId = id;
  return id;
}

/**
 * Menjadwalkan alarm pengingat makan siang harian berulang (default pukul 12:00).
 * Menggunakan DAILY trigger (otomatis berulang setiap hari di Expo SDK 58).
 */
export async function scheduleDailyLunchReminder(
  hour = 12,
  minute = 0
): Promise<string | null> {
  const granted = await ensureLocalNotificationPermission();
  if (!granted) return null;

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: "🥗 Waktunya Makan Siang Sehat!",
      body: "Cek katalog FITMEAL untuk pilihan makan siang bergizi sesuai target kalorimu.",
      sound: true,
      data: { screen: "/catalog", type: "daily_lunch_reminder" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });

  activeMealReminderId = id;
  return id;
}

/**
 * Membatalkan pengingat makan aktif tertentu berdasarkan notificationId.
 * Mengembalikan true jika ada pengingat yang berhasil dibatalkan.
 */
export async function cancelActiveMealReminder(): Promise<boolean> {
  if (Platform.OS === "web" || !activeMealReminderId) {
    return false;
  }

  const idToCancel = activeMealReminderId;
  activeMealReminderId = null;
  await Notifications.cancelScheduledNotificationAsync(idToCancel);
  return true;
}

export function getActiveMealReminderId(): string | null {
  return activeMealReminderId;
}

export async function getAllScheduledReminders() {
  if (Platform.OS === "web") return [];
  return Notifications.getAllScheduledNotificationsAsync();
}
