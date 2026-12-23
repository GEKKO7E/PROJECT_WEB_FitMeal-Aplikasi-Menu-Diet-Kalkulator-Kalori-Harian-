import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";

export default function SettingsScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const {
    darkMode,
    hapticsEnabled,
    notificationsEnabled,
    colors,
    setDarkMode,
    setHapticsEnabled,
    setNotificationsEnabled,
    triggerHaptic,
  } = useSettings();

  const displayName =
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "Pengguna FITMEAL";
  const initial = displayName.trim().charAt(0).toUpperCase() || "F";

  const handleToggleDarkMode = (value: boolean) => {
    setDarkMode(value);
    void triggerHaptic("selection");
  };

  const handleToggleNotifications = (value: boolean) => {
    setNotificationsEnabled(value);
    void triggerHaptic("selection");
  };

  const handleToggleHaptics = (value: boolean) => {
    setHapticsEnabled(value);
    if (value) {
      void triggerHaptic("light");
    }
  };

  const handleLogout = async () => {
    await triggerHaptic("selection");

    const doLogout = async () => {
      try {
        await signOut();
        router.replace("/(auth)/login");
      } catch (error: unknown) {
        const message =
          error instanceof Error ? error.message : "Terjadi kesalahan";
        Alert.alert("Gagal Logout", message);
      }
    };

    if (Platform.OS === "web") {
      if (window.confirm("Apakah Anda yakin ingin keluar?")) {
        await doLogout();
      }
      return;
    }

    Alert.alert("Konfirmasi Keluar", "Apakah Anda yakin ingin keluar?", [
      { text: "Batal", style: "cancel" },
      {
        text: "Keluar",
        style: "destructive",
        onPress: doLogout,
      },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable
          style={[
            styles.backButton,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.border,
            },
          ]}
          onPress={() => {
            void triggerHaptic("selection");
            router.back();
          }}
        >
          <Ionicons name="arrow-back" size={18} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Pengaturan
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Atur tampilan, notifikasi, getaran, dan preferensi aplikasi FITMEAL.
        </Text>

        {/* Kartu Profil */}
        <View
          style={[
            styles.profileCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={styles.rowText}>
            <Text
              style={[styles.profileName, { color: colors.text }]}
              numberOfLines={1}
            >
              {displayName}
            </Text>
            <Text
              style={[styles.profileEmail, { color: colors.textMuted }]}
              numberOfLines={1}
            >
              {user?.email || "Versi aplikasi 1.0.0"}
            </Text>
          </View>
          <View
            style={[
              styles.targetBadge,
              {
                backgroundColor: colors.accentSoft,
                borderColor: colors.accentBorder,
              },
            ]}
          >
            <Text style={[styles.targetBadgeText, { color: colors.accent }]}>
              2.100 kkal
            </Text>
          </View>
        </View>

        {/* Bagian Tampilan */}
        <Text style={[styles.sectionLabel, { color: colors.accent }]}>
          TAMPILAN
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.row}>
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: colors.surfaceMuted },
              ]}
            >
              <Ionicons
                name={darkMode ? "moon-outline" : "sunny-outline"}
                size={20}
                color={colors.text}
              />
            </View>
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                Dark Mode
              </Text>
              <Text style={[styles.rowDesc, { color: colors.textMuted }]}>
                {darkMode ? "Tema gelap aktif" : "Tema terang aktif"}
              </Text>
            </View>
            <Switch
              value={darkMode}
              onValueChange={handleToggleDarkMode}
              trackColor={{ false: "#d1d5db", true: colors.primary }}
              thumbColor="#ffffff"
            />
          </View>
        </View>

        {/* Bagian Notifikasi & Getaran */}
        <Text style={[styles.sectionLabel, { color: colors.accent }]}>
          NOTIFIKASI & GETARAN
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.row}>
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: colors.accentSoft },
              ]}
            >
              <Ionicons
                name="notifications-outline"
                size={20}
                color={colors.accent}
              />
            </View>
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                Notifikasi FITMEAL
              </Text>
              <Text style={[styles.rowDesc, { color: colors.textMuted }]}>
                Peringatan kalori berlebih & notifikasi lokal
              </Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={handleToggleNotifications}
              trackColor={{ false: "#d1d5db", true: colors.primary }}
              thumbColor="#ffffff"
            />
          </View>

          <View
            style={[styles.divider, { backgroundColor: colors.border }]}
          />

          <View style={styles.row}>
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: colors.successSoft },
              ]}
            >
              <Ionicons
                name="phone-portrait-outline"
                size={20}
                color={colors.success}
              />
            </View>
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                Getaran (Haptics)
              </Text>
              <Text style={[styles.rowDesc, { color: colors.textMuted }]}>
                Efek getar saat menekan tombol & aksi
              </Text>
            </View>
            <Switch
              value={hapticsEnabled}
              onValueChange={handleToggleHaptics}
              trackColor={{ false: "#d1d5db", true: colors.primary }}
              thumbColor="#ffffff"
            />
          </View>

          <View
            style={[styles.divider, { backgroundColor: colors.border }]}
          />

          <Pressable
            style={styles.row}
            onPress={() => {
              void triggerHaptic("selection");
              router.push("/notifications");
            }}
          >
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: colors.surfaceMuted },
              ]}
            >
              <Ionicons name="alarm-outline" size={20} color={colors.text} />
            </View>
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                Kelola Pengingat & Push Token
              </Text>
              <Text style={[styles.rowDesc, { color: colors.textMuted }]}>
                Jadwal makan, alarm harian, dan token push
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={colors.textMuted}
            />
          </Pressable>

          <View
            style={[styles.divider, { backgroundColor: colors.border }]}
          />

          <Pressable
            style={styles.row}
            onPress={() => {
              void triggerHaptic("selection");
              router.push("/onboarding");
            }}
          >
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: colors.accentSoft },
              ]}
            >
              <Ionicons
                name="help-circle-outline"
                size={20}
                color={colors.accent}
              />
            </View>
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                Panduan Penggunaan Aplikasi
              </Text>
              <Text style={[styles.rowDesc, { color: colors.textMuted }]}>
                Lihat kembali tutorial fitur FITMEAL
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={colors.textMuted}
            />
          </Pressable>
        </View>

        {/* Tombol Keluar dari Akun */}
        <Pressable
          style={[
            styles.logoutBtn,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={18} color={colors.accent} />
          <Text style={[styles.logoutBtnText, { color: colors.accent }]}>
            Keluar dari Akun
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingTop: 50,
    paddingBottom: 14,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontFamily: "Roboto",
    fontSize: 16,
    fontWeight: "bold",
  },
  content: {
    padding: 24,
    gap: 12,
    paddingBottom: 40,
  },
  subtitle: {
    fontFamily: "Roboto",
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 4,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 4,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontFamily: "Roboto",
    fontSize: 18,
    fontWeight: "bold",
    color: "#ffffff",
  },
  profileName: {
    fontFamily: "Roboto",
    fontSize: 15,
    fontWeight: "bold",
  },
  profileEmail: {
    fontFamily: "Roboto",
    fontSize: 12,
    marginTop: 2,
  },
  targetBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  targetBadgeText: {
    fontFamily: "Roboto",
    fontSize: 11,
    fontWeight: "700",
  },
  sectionLabel: {
    fontFamily: "Roboto",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginTop: 8,
    marginLeft: 4,
  },
  card: {
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderWidth: 1,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontFamily: "Roboto",
    fontSize: 14,
    fontWeight: "600",
  },
  rowDesc: {
    fontFamily: "Roboto",
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  divider: {
    height: 1,
  },
  logoutBtn: {
    marginTop: 18,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  logoutBtnText: {
    fontFamily: "Roboto",
    fontSize: 14,
    fontWeight: "600",
  },
});
