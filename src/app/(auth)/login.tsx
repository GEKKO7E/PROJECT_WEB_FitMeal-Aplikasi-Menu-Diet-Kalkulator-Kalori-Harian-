import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSettings } from "../../context/SettingsContext";
import { supabase } from "../../services/supabase";

const mascotImage = require("../../../assets/images/fitmeal-mascot.jpg");

export default function LoginScreen() {
  const { colors, darkMode, triggerHaptic } = useSettings();
  const [isRegistering, setIsRegistering] = useState<boolean>(false);
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [name, setName] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAuth = async () => {
    void triggerHaptic("selection");
    // 1. Sanitasi input (.trim())
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMsg("Email dan password wajib diisi!");
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      if (isRegistering) {
        // Alur Registrasi
        const { error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: password,
          options: {
            data: {
              full_name: name.trim() || "User",
            },
          },
        });
        if (error) throw error;
        void triggerHaptic("success");
        Alert.alert("Berhasil", "Akun berhasil dibuat! Silakan masuk.");
        setIsRegistering(false);
      } else {
        // Alur Login
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: password,
        });
        if (error) throw error;
        void triggerHaptic("success");
      }
    } catch (err: unknown) {
      void triggerHaptic("error");
      // Penanganan error tanpa membuat aplikasi crash
      const message =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat autentikasi";
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[authStyles.screen, { backgroundColor: colors.background }]}
    >
      <ScrollView
        contentContainerStyle={authStyles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Brand & Mascot */}
        <View style={authStyles.hero}>
          <View
            style={[
              authStyles.brandPill,
              {
                backgroundColor: colors.successSoft,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons name="leaf-outline" size={14} color={colors.success} />
            <Text style={[authStyles.brandText, { color: colors.success }]}>
              FITMEAL
            </Text>
          </View>

          <View
            style={[
              authStyles.mascotFrame,
              {
                borderColor: darkMode ? "#2e7d57" : colors.border,
                backgroundColor: "#141a17",
              },
            ]}
          >
            <Image
              source={mascotImage}
              style={authStyles.mascotImage}
              resizeMode="cover"
            />
          </View>

          <Text style={[authStyles.heroTitle, { color: colors.text }]}>
            {isRegistering ? "Mulai Hidup Sehat" : "Selamat Datang!"}
          </Text>
          <Text style={[authStyles.heroSubtitle, { color: colors.textMuted }]}>
            {isRegistering
              ? "Buat akun untuk mencatat kalori dan menu favoritmu."
              : "Pantau kalori & pola makan seimbang setiap hari."}
          </Text>
        </View>

        {/* Form Card */}
        <View
          style={[
            authStyles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {errorMsg ? (
            <View
              style={[
                authStyles.errorBanner,
                {
                  backgroundColor: colors.dangerSoft,
                  borderColor: colors.dangerBorder,
                },
              ]}
            >
              <Ionicons
                name="alert-circle-outline"
                size={18}
                color={colors.danger}
              />
              <Text style={[authStyles.errorText, { color: colors.danger }]}>
                {errorMsg}
              </Text>
            </View>
          ) : null}

          {isRegistering ? (
            <View
              style={[
                authStyles.inputWrap,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons
                name="person-outline"
                size={18}
                color={colors.textMuted}
              />
              <TextInput
                placeholder="Nama Lengkap"
                placeholderTextColor={colors.textMuted}
                style={[authStyles.input, { color: colors.text }]}
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
              />
            </View>
          ) : null}

          <View
            style={[
              authStyles.inputWrap,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons name="mail-outline" size={18} color={colors.textMuted} />
            <TextInput
              placeholder="Email"
              placeholderTextColor={colors.textMuted}
              style={[authStyles.input, { color: colors.text }]}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoCorrect={false}
            />
          </View>

          <View
            style={[
              authStyles.inputWrap,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons
              name="lock-closed-outline"
              size={18}
              color={colors.textMuted}
            />
            <TextInput
              placeholder="Password (min 6 karakter)"
              placeholderTextColor={colors.textMuted}
              style={[authStyles.input, { color: colors.text }]}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
            />
            <Pressable
              onPress={() => setShowPassword((prev) => !prev)}
              hitSlop={8}
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={18}
                color={colors.textMuted}
              />
            </Pressable>
          </View>

          <Pressable
            style={[
              authStyles.button,
              { backgroundColor: colors.primary },
              loading && { opacity: 0.7 },
            ]}
            onPress={handleAuth}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <>
                <Text style={authStyles.buttonText}>
                  {isRegistering ? "Daftar Sekarang" : "Masuk"}
                </Text>
                <Ionicons name="arrow-forward" size={18} color="#ffffff" />
              </>
            )}
          </Pressable>

          <Pressable
            onPress={() => {
              void triggerHaptic("selection");
              setIsRegistering(!isRegistering);
              setErrorMsg(null);
            }}
            style={authStyles.switchBtn}
          >
            <Text style={[authStyles.switchMuted, { color: colors.textMuted }]}>
              {isRegistering ? "Sudah punya akun? " : "Belum punya akun? "}
              <Text style={[authStyles.switchAccent, { color: colors.accent }]}>
                {isRegistering ? "Masuk di sini" : "Daftar di sini"}
              </Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const authStyles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  hero: {
    alignItems: "center",
    marginBottom: 24,
  },
  brandPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 18,
  },
  brandText: {
    fontFamily: "Roboto",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.8,
  },
  mascotFrame: {
    width: 170,
    height: 170,
    borderRadius: 36,
    borderWidth: 2,
    overflow: "hidden",
    marginBottom: 18,
    elevation: 6,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  mascotImage: {
    width: "100%",
    height: "100%",
    transform: [{ scale: 1.12 }],
  },
  heroTitle: {
    fontFamily: "Roboto",
    fontSize: 26,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 6,
  },
  heroSubtitle: {
    fontFamily: "Roboto",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
    maxWidth: 280,
  },
  card: {
    padding: 20,
    borderRadius: 22,
    borderWidth: 1,
    gap: 12,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontFamily: "Roboto",
    fontSize: 13,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
  },
  input: {
    flex: 1,
    fontFamily: "Roboto",
    fontSize: 15,
    paddingVertical: 0,
  },
  button: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    height: 50,
    borderRadius: 14,
    marginTop: 4,
  },
  buttonText: {
    fontFamily: "Roboto",
    color: "#ffffff",
    fontWeight: "bold",
    fontSize: 15,
  },
  switchBtn: {
    marginTop: 4,
    alignItems: "center",
    paddingVertical: 6,
  },
  switchMuted: {
    fontFamily: "Roboto",
    fontSize: 13,
  },
  switchAccent: {
    fontWeight: "700",
  },
});
