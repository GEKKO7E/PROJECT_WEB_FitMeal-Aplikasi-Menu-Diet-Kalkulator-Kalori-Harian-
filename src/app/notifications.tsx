import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import {
  cancelActiveMealReminder,
  getActiveMealReminderId,
  getAllScheduledReminders,
  registerForPushNotificationsAsync,
  savePushTokenToSupabase,
  scheduleDailyLunchReminder,
} from "../lib/notificationService";

const PRESET_TIMES = [
  { label: "Sarapan", hour: 7, minute: 0 },
  { label: "Makan Siang", hour: 12, minute: 0 },
  { label: "Makan Malam", hour: 19, minute: 0 },
] as const;

const padTime = (value: number) => String(value).padStart(2, "0");

export default function NotificationsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { colors, triggerHaptic } = useSettings();
  const [expoPushToken, setExpoPushToken] = useState<string>("");
  const [tokenSaved, setTokenSaved] = useState<boolean>(false);
  const [loadingToken, setLoadingToken] = useState<boolean>(false);
  const [activeReminderId, setActiveReminderId] = useState<string | null>(() =>
    getActiveMealReminderId()
  );
  const [scheduledCount, setScheduledCount] = useState<number>(0);
  const [selectedHour, setSelectedHour] = useState<number>(12);
  const [selectedMinute, setSelectedMinute] = useState<number>(0);

  const refreshScheduledStatus = async () => {
    const scheduled = await getAllScheduledReminders();
    setActiveReminderId(getActiveMealReminderId());
    setScheduledCount(scheduled.length);
  };

  useEffect(() => {
    let isMounted = true;
    getAllScheduledReminders().then((scheduled) => {
      if (!isMounted) return;
      setActiveReminderId(getActiveMealReminderId());
      setScheduledCount(scheduled.length);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleGetToken = async () => {
    await triggerHaptic("selection");
    setLoadingToken(true);
    try {
      const token = await registerForPushNotificationsAsync();
      if (token) {
        setExpoPushToken(token);
        let saved = false;
        if (user?.id) {
          saved = await savePushTokenToSupabase(user.id, token);
        }
        setTokenSaved(saved);
        await triggerHaptic("success");
        Alert.alert(
          "Notifikasi Push Aktif",
          saved
            ? "Perangkat berhasil didaftarkan ke server FITMEAL."
            : "Token berhasil diperoleh. Perangkat siap menerima push notification."
        );
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat mengambil token.";
      Alert.alert("Error", message);
    } finally {
      setLoadingToken(false);
    }
  };

  const handleCopyToken = async () => {
    if (!expoPushToken) return;
    await Clipboard.setStringAsync(expoPushToken);
    await triggerHaptic("selection");
    Alert.alert("Tersalin", "ExponentPushToken berhasil disalin ke clipboard.");
  };

  const adjustHour = (delta: number) => {
    void triggerHaptic("selection");
    setSelectedHour((prev) => (prev + delta + 24) % 24);
  };

  const adjustMinute = (delta: number) => {
    void triggerHaptic("selection");
    setSelectedMinute((prev) => (prev + delta + 60) % 60);
  };

  const handleSelectPreset = (hour: number, minute: number) => {
    void triggerHaptic("selection");
    setSelectedHour(hour);
    setSelectedMinute(minute);
  };

  const handleScheduleCustomReminder = async () => {
    await triggerHaptic("light");
    const id = await scheduleDailyLunchReminder(selectedHour, selectedMinute);
    if (id) {
      await refreshScheduledStatus();
      Alert.alert(
        "Pengingat Disimpan",
        `Pengingat makan harian dijadwalkan setiap hari pukul ${padTime(selectedHour)}:${padTime(selectedMinute)}.`
      );
    }
  };

  const handleCancelReminder = async () => {
    await triggerHaptic("selection");
    const canceled = await cancelActiveMealReminder();
    await refreshScheduledStatus();
    if (canceled) {
      Alert.alert(
        "Pengingat Dibatalkan",
        "Pengingat jadwal makan aktif berhasil dibatalkan."
      );
    } else {
      Alert.alert(
        "Informasi",
        "Tidak ada pengingat makan aktif yang perlu dibatalkan."
      );
    }
  };

  const handleCheckScheduled = async () => {
    await triggerHaptic("selection");
    const list = await getAllScheduledReminders();
    setScheduledCount(list.length);
    if (list.length === 0) {
      Alert.alert("Jadwal Kosong", "Belum ada notifikasi terjadwal aktif.");
      return;
    }

    const summary = list
      .map((item, idx) => `${idx + 1}. ${item.content.title ?? "Pengingat"}`)
      .join("\n");
    Alert.alert(`Jadwal Aktif (${list.length})`, summary);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <Pressable
          style={[styles.backButton, { backgroundColor: colors.surfaceMuted }]}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Notifikasi FITMEAL
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Kelola pengingat jadwal makan lokal serta token push notification
          perangkatmu.
        </Text>

        {/* Card Remote Push Notification */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <Ionicons name="cloud-outline" size={20} color={colors.text} />
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              Remote Push Notification
            </Text>
          </View>

          <Text style={[styles.helperText, { color: colors.textMuted }]}>
            {tokenSaved
              ? "Perangkat sudah terdaftar dan siap menerima notifikasi jarak jauh dari server FITMEAL."
              : "Aktifkan untuk mendaftarkan perangkatmu secara aman ke server FITMEAL."}
          </Text>

          {/* Token mentah hanya ditampilkan saat mode development (__DEV__) agar aman di build rilis */}
          {__DEV__ ? (
            <>
              <Text style={[styles.cardLabel, { color: colors.accent }]}>
                EXPONENT PUSH TOKEN (DEV ONLY)
              </Text>
              <View
                style={[
                  styles.tokenBox,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[styles.tokenText, { color: colors.text }]}
                  selectable
                >
                  {expoPushToken ||
                    "Belum ada token. Tekan tombol di bawah untuk mengambil token perangkat."}
                </Text>
              </View>

              {expoPushToken ? (
                <Pressable
                  style={[
                    styles.secondaryBtn,
                    {
                      backgroundColor: colors.accentSoft,
                      borderColor: colors.accentBorder,
                    },
                  ]}
                  onPress={handleCopyToken}
                >
                  <Ionicons name="copy-outline" size={16} color={colors.text} />
                  <Text
                    style={[styles.secondaryBtnText, { color: colors.text }]}
                  >
                    Salin Token
                  </Text>
                </Pressable>
              ) : null}
            </>
          ) : null}

          <Pressable
            style={[
              styles.primaryBtn,
              { backgroundColor: colors.primary },
              loadingToken && styles.btnDisabled,
            ]}
            onPress={handleGetToken}
            disabled={loadingToken}
          >
            {loadingToken ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <Ionicons
                  name="notifications-outline"
                  size={18}
                  color="#ffffff"
                />
                <Text style={styles.primaryBtnText}>
                  {__DEV__
                    ? "Aktifkan Notifikasi & Ambil Token"
                    : "Aktifkan Notifikasi Push"}
                </Text>
              </>
            )}
          </Pressable>
        </View>

        {/* Card Local & Scheduled Reminders */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <Ionicons name="alarm-outline" size={20} color={colors.text} />
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              Pengingat Jadwal Makan
            </Text>
          </View>

          <View style={styles.statusRow}>
            <Text style={[styles.statusLabel, { color: colors.text }]}>
              Status pengingat aktif:
            </Text>
            <Text
              style={[
                styles.statusBadge,
                activeReminderId
                  ? {
                      backgroundColor: colors.successSoft,
                      color: colors.success,
                    }
                  : {
                      backgroundColor: colors.surfaceMuted,
                      color: colors.textMuted,
                    },
              ]}
            >
              {activeReminderId ? "Aktif" : "Tidak ada"}
            </Text>
          </View>
          <Text style={[styles.helperText, { color: colors.textMuted }]}>
            Total jadwal tersimpan di sistem: {scheduledCount}. Mencatat makanan
            (+) di Beranda akan otomatis membatalkan pengingat makan aktif.
          </Text>

          <Text style={[styles.cardLabel, { color: colors.accent }]}>
            PILIH JAM PENGINGAT HARIAN
          </Text>

          <View style={styles.presetRow}>
            {PRESET_TIMES.map((preset) => {
              const isSelected =
                selectedHour === preset.hour &&
                selectedMinute === preset.minute;
              return (
                <Pressable
                  key={preset.label}
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor: isSelected
                        ? colors.primary
                        : colors.surfaceMuted,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => handleSelectPreset(preset.hour, preset.minute)}
                >
                  <Text
                    style={[
                      styles.presetChipText,
                      { color: isSelected ? "#ffffff" : colors.text },
                    ]}
                  >
                    {preset.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View
            style={[
              styles.timePickerBox,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.timeUnit}>
              <Pressable
                style={[
                  styles.timeStepBtn,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
                onPress={() => adjustHour(1)}
              >
                <Ionicons name="chevron-up" size={18} color={colors.text} />
              </Pressable>
              <Text style={[styles.timeValue, { color: colors.text }]}>
                {padTime(selectedHour)}
              </Text>
              <Pressable
                style={[
                  styles.timeStepBtn,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
                onPress={() => adjustHour(-1)}
              >
                <Ionicons name="chevron-down" size={18} color={colors.text} />
              </Pressable>
            </View>

            <Text style={[styles.timeColon, { color: colors.text }]}>:</Text>

            <View style={styles.timeUnit}>
              <Pressable
                style={[
                  styles.timeStepBtn,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
                onPress={() => adjustMinute(5)}
              >
                <Ionicons name="chevron-up" size={18} color={colors.text} />
              </Pressable>
              <Text style={[styles.timeValue, { color: colors.text }]}>
                {padTime(selectedMinute)}
              </Text>
              <Pressable
                style={[
                  styles.timeStepBtn,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
                onPress={() => adjustMinute(-5)}
              >
                <Ionicons name="chevron-down" size={18} color={colors.text} />
              </Pressable>
            </View>
          </View>

          <Pressable
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            onPress={handleScheduleCustomReminder}
          >
            <Ionicons name="alarm-outline" size={18} color="#ffffff" />
            <Text style={styles.primaryBtnText}>
              Simpan Pengingat ({padTime(selectedHour)}:
              {padTime(selectedMinute)})
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.dangerBtn,
              {
                backgroundColor: colors.dangerSoft,
                borderColor: colors.dangerBorder,
              },
            ]}
            onPress={handleCancelReminder}
          >
            <Ionicons
              name="close-circle-outline"
              size={18}
              color={colors.danger}
            />
            <Text style={[styles.dangerBtnText, { color: colors.danger }]}>
              Batalkan Pengingat Aktif
            </Text>
          </Pressable>

          <Pressable style={styles.ghostBtn} onPress={handleCheckScheduled}>
            <Ionicons
              name="list-outline"
              size={16}
              color={colors.textMuted}
            />
            <Text style={[styles.ghostBtnText, { color: colors.textMuted }]}>
              Cek Jadwal Aktif di Sistem
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fcfbf8" },
  header: {
    paddingTop: 50,
    paddingBottom: 15,
    paddingHorizontal: 24,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#eeece5",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#f5f3ee",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontFamily: "Roboto",
    fontSize: 16,
    fontWeight: "bold",
    color: "#0e2d1f",
  },
  content: {
    padding: 24,
    gap: 16,
    paddingBottom: 40,
  },
  subtitle: {
    fontFamily: "Roboto",
    fontSize: 13,
    color: "#69736c",
    lineHeight: 19,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: "#eeece5",
    gap: 10,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardTitle: {
    fontFamily: "Roboto",
    fontSize: 15,
    fontWeight: "bold",
    color: "#0e2d1f",
  },
  cardLabel: {
    fontFamily: "Roboto",
    fontSize: 10,
    fontWeight: "700",
    color: "#c27803",
    letterSpacing: 1,
  },
  tokenBox: {
    backgroundColor: "#f5f3ee",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#eeece5",
  },
  tokenText: {
    fontSize: 12,
    color: "#0e2d1f",
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statusLabel: {
    fontFamily: "Roboto",
    fontSize: 13,
    color: "#0e2d1f",
    fontWeight: "600",
  },
  statusBadge: {
    fontFamily: "Roboto",
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: "hidden",
  },
  statusActive: {
    backgroundColor: "#dcfce7",
    color: "#15803d",
  },
  statusIdle: {
    backgroundColor: "#f5f3ee",
    color: "#69736c",
  },
  helperText: {
    fontFamily: "Roboto",
    fontSize: 12,
    color: "#69736c",
    lineHeight: 17,
  },
  primaryBtn: {
    backgroundColor: "#0e2d1f",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  primaryBtnText: {
    fontFamily: "Roboto",
    color: "#ffffff",
    fontWeight: "600",
    fontSize: 13,
  },
  secondaryBtn: {
    backgroundColor: "#fdf6ec",
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#fae1cc",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  secondaryBtnText: {
    fontFamily: "Roboto",
    color: "#0e2d1f",
    fontWeight: "600",
    fontSize: 13,
  },
  dangerBtn: {
    backgroundColor: "#fce8e6",
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#f5c2be",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  dangerBtnText: {
    fontFamily: "Roboto",
    color: "#c0392b",
    fontWeight: "600",
    fontSize: 13,
  },
  ghostBtn: {
    paddingVertical: 8,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  ghostBtnText: {
    fontFamily: "Roboto",
    color: "#69736c",
    fontWeight: "600",
    fontSize: 12,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  presetRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  presetChipText: {
    fontFamily: "Roboto",
    fontSize: 12,
    fontWeight: "600",
  },
  timePickerBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  timeUnit: {
    alignItems: "center",
    gap: 6,
  },
  timeStepBtn: {
    width: 44,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  timeValue: {
    fontFamily: "Roboto",
    fontSize: 28,
    fontWeight: "bold",
    minWidth: 46,
    textAlign: "center",
  },
  timeColon: {
    fontFamily: "Roboto",
    fontSize: 28,
    fontWeight: "bold",
  },
});
