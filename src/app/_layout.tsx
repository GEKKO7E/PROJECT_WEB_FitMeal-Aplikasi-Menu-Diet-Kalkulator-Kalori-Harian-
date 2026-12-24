import { FontDisplay, useFonts } from "expo-font";
import * as Notifications from "expo-notifications";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useCallback, useEffect, useRef } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { MealLogProvider } from "../context/MealLogContext";
import { SettingsProvider, useSettings } from "../context/SettingsContext";
import { syncPushTokenForUser } from "../lib/notificationService";

SplashScreen.preventAutoHideAsync();

// Konfigurasi perilaku notifikasi saat aplikasi di latar depan (Foreground)
if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

function RouteGuardLayout() {
  const { session, isLoading } = useAuth();
  const { hasSeenOnboarding, onboardingLoaded } = useSettings();
  const segments = useSegments();
  const router = useRouter();
  const notificationListener = useRef<Notifications.EventSubscription | null>(
    null
  );
  const responseListener = useRef<Notifications.EventSubscription | null>(null);
  const pendingRouteRef = useRef<string | null>(null);
  const syncedUserIdRef = useRef<string | null>(null);
  const handledColdStartIdRef = useRef<string | null>(null);

  const navigateToNotificationScreen = useCallback(
    (screen: string) => {
      if (screen === "/") {
        router.replace("/");
        return;
      }
      router.push(screen as any);
    },
    [router]
  );

  const routeToScreenFromNotification = useCallback(
    (response: Notifications.NotificationResponse | null) => {
      if (!response) return;

      const data = response.notification.request.content.data;
      console.log("Notification payload FITMEAL:", data);

      const targetScreen =
        typeof data?.screen === "string" && data.screen.trim().length > 0
          ? data.screen.trim()
          : "/";

      // Hormati auth guard: tunda navigasi jika sesi masih memuat atau belum login
      if (isLoading || !session) {
        pendingRouteRef.current = targetScreen;
        return;
      }

      navigateToNotificationScreen(targetScreen);
    },
    [isLoading, session, navigateToNotificationScreen]
  );

  useEffect(() => {
    if (isLoading || !onboardingLoaded) return; // Jangan redirect saat masih memuat status sesi / onboarding

    // Cek apakah user sedang berada di halaman login/auth atau onboarding
    const inAuthGroup = segments.some(
      (segment) => segment === "(auth)" || segment === "login"
    );
    const inOnboarding = segments.some((segment) => segment === "onboarding");

    // 1. Belum login tapi mencoba membuka halaman aplikasi utama
    if (!session && !inAuthGroup) {
      router.replace("/(auth)/login");
    }
    // 2. Sudah login tetapi belum pernah melihat tutorial pengguna baru
    else if (session && !hasSeenOnboarding && !inOnboarding) {
      router.replace("/onboarding");
    }
    // 3. Sudah login & sudah pernah onboarding tapi masih di halaman login/register
    else if (session && hasSeenOnboarding && inAuthGroup) {
      router.replace("/");
    }
  }, [session, segments, isLoading, onboardingLoaded, hasSeenOnboarding, router]);

  // Eksekusi navigasi tertunda dari notifikasi setelah user selesai login / sesi siap
  useEffect(() => {
    if (!isLoading && session && pendingRouteRef.current) {
      const targetScreen = pendingRouteRef.current;
      pendingRouteRef.current = null;
      navigateToNotificationScreen(targetScreen);
    }
  }, [isLoading, session, navigateToNotificationScreen]);

  // Sinkronisasi push token otomatis ke Supabase setelah user login
  useEffect(() => {
    if (Platform.OS === "web" || isLoading) return;

    const userId = session?.user?.id ?? null;
    if (!userId) {
      syncedUserIdRef.current = null;
      return;
    }

    if (syncedUserIdRef.current === userId) return;
    syncedUserIdRef.current = userId;
    void syncPushTokenForUser(userId);
  }, [isLoading, session?.user?.id]);

  // Lifecycle listener notifikasi: Cold Start, Foreground, dan Background/Tap
  useEffect(() => {
    if (Platform.OS === "web") return;

    Notifications.getLastNotificationResponseAsync().then((response) => {
      const notificationId = response?.notification.request.identifier;
      if (!notificationId || handledColdStartIdRef.current === notificationId) {
        return;
      }
      handledColdStartIdRef.current = notificationId;
      routeToScreenFromNotification(response);
    });

    notificationListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        console.log("Foreground notification:", notification.request.content);
      });

    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        routeToScreenFromNotification(response);
      });

    return () => {
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, [routeToScreenFromNotification]);

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#121212",
        }}
      >
        <ActivityIndicator size="large" color="#FF5722" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)/login" options={{ title: "Login" }} />
      <Stack.Screen name="index" options={{ title: "Beranda" }} />
      <Stack.Screen name="favorites" options={{ title: "Menu Favorit" }} />
      <Stack.Screen name="catalog" options={{ title: "Katalog Makanan" }} />
      <Stack.Screen name="detail/[id]" options={{ title: "Detail Menu" }} />
      <Stack.Screen name="notifications" options={{ title: "Notifikasi" }} />
      <Stack.Screen name="settings" options={{ title: "Pengaturan" }} />
      <Stack.Screen name="onboarding" options={{ title: "Panduan FITMEAL" }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Roboto: {
      uri: "https://fonts.gstatic.com/s/roboto/v30/KFOmCnqEu92Fr1Mu4mxK.woff2",
      display: FontDisplay.SWAP,
    },
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <AuthProvider>
      <SettingsProvider>
        <MealLogProvider>
          <RouteGuardLayout />
        </MealLogProvider>
      </SettingsProvider>
    </AuthProvider>
  );
}
