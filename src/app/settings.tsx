import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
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
  const { user } = useAuth();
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

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable
          style={[styles.backButton, { backgroundColor: colors.surfaceMuted }]}
          onPress={() => {
            void triggerHaptic("selection");
            router.back();
          }}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Pengaturan
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Atur tampilan, notifikasi, getaran, dan preferensi aplikasi FITMEAL.
        </Text>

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
                name={darkMode ? "moon" : "sunny-outline"}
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
              <Ionicons
                name="alarm-outline"
                size={20}
                color={colors.text}
              />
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
        </View>

        {/* Bagian Info */}
        <Text style={[styles.sectionLabel, { color: colors.accent }]}>
          AKUN & APLIKASI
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
                name="person-outline"
                size={20}
                color={colors.text}
              />
            </View>
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {user?.user_metadata?.full_name || "Pengguna FITMEAL"}
              </Text>
              <Text style={[styles.rowDesc, { color: colors.textMuted }]}>
                {user?.email || "Versi aplikasi 1.0.0"}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingTop: 50,
    paddingBottom: 15,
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
  sectionLabel: {
    fontFamily: "Roboto",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginTop: 6,
    marginLeft: 4,
  },
  card: {
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderWidth: 1,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  iconWrap: {
    width: 38,
    height: 38,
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
  },
  divider: {
    height: 1,
  },
});
