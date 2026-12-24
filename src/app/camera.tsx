import { Ionicons } from "@expo/vector-icons";
import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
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
  TouchableOpacity,
  View,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { useMealLog } from "../context/MealLogContext";
import { useSettings } from "../context/SettingsContext";
import {
  cancelActiveMealReminder,
  sendOverCalorieNotification,
} from "../lib/notificationService";
import { uploadFoodSnapImage } from "../services/storageService";

export default function CameraScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { colors, notificationsEnabled, triggerHaptic } = useSettings();
  const { addMealEntry } = useMealLog();

  // 1. State & Hook Kamera
  const [facing, setFacing] = useState<CameraType>("back");
  const [permission, requestPermission] = useCameraPermissions();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [mealName, setMealName] = useState<string>("");
  const [caloriesInput, setCaloriesInput] = useState<string>("");
  const [saving, setSaving] = useState<boolean>(false);
  const cameraRef = useRef<CameraView>(null);

  // 2. Conditional Rendering: Permission masih loading
  if (!permission) {
    return (
      <View
        style={[
          styles.centerContainer,
          { backgroundColor: colors.background },
        ]}
      >
        <Text style={[styles.textDark, { color: colors.text }]}>
          Memeriksa izin kamera...
        </Text>
      </View>
    );
  }

  // 3. Conditional Rendering: Permission belum diberikan
  if (!permission.granted) {
    return (
      <View
        style={[
          styles.centerContainer,
          { backgroundColor: colors.background },
        ]}
      >
        <Ionicons name="camera-outline" size={64} color={colors.primary} />
        <Text style={[styles.permissionTitle, { color: colors.text }]}>
          Akses Kamera Dibutuhkan
        </Text>
        <Text style={[styles.permissionDesc, { color: colors.textMuted }]}>
          FitMeal memerlukan kamera untuk memotret jurnal makanan sehat
          harianmu.
        </Text>
        <TouchableOpacity
          style={[styles.primaryButton, { backgroundColor: colors.primary }]}
          onPress={async () => {
            await triggerHaptic("light");
            requestPermission();
          }}
        >
          <Text style={styles.primaryButtonText}>Izinkan Kamera</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // 4. Fungsi Ganti Kamera Depan / Belakang + Haptic Feedback
  const toggleCameraFacing = async () => {
    await triggerHaptic("medium");
    setFacing((current) => (current === "back" ? "front" : "back"));
  };

  // 5. Fungsi Ambil Foto Makanan + Haptic Notification
  const handleTakePhoto = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync();
        if (photo) {
          await triggerHaptic("success");
          setPhotoUri(photo.uri);
        }
      } catch {
        await triggerHaptic("error");
        Alert.alert("Gagal", "Tidak dapat mengambil foto makanan.");
      }
    }
  };

  // 6. Unggah foto ke Supabase Storage lalu simpan ke Jurnal Harian
  const handleSaveJournal = async () => {
    if (saving) return;

    const cleanName = mealName.trim();
    const parsedCalories = parseInt(caloriesInput.replace(/\D/g, ""), 10);

    if (!cleanName) {
      Alert.alert("Nama Kosong", "Masukkan nama makanan terlebih dahulu.");
      return;
    }

    if (isNaN(parsedCalories) || parsedCalories <= 0) {
      Alert.alert(
        "Kalori Tidak Valid",
        "Masukkan estimasi kalori lebih dari 0 kkal."
      );
      return;
    }

    setSaving(true);
    let finalImageUri: string | undefined = photoUri ?? undefined;
    let uploadWarning: string | undefined;

    if (photoUri && user?.id) {
      const uploadResult = await uploadFoodSnapImage(photoUri, user.id);
      if (uploadResult.publicUrl) {
        finalImageUri = uploadResult.publicUrl;
      } else {
        uploadWarning = uploadResult.error;
      }
    }

    const { excess } = addMealEntry({
      name: cleanName,
      calories: parsedCalories,
      carbs: Math.round((parsedCalories * 0.5) / 4),
      protein: Math.round((parsedCalories * 0.3) / 4),
      fat: Math.round((parsedCalories * 0.2) / 9),
      imageUri: finalImageUri,
      source: "camera",
    });

    // Batalkan pengingat makan aktif karena user sudah mencatat makanan
    void cancelActiveMealReminder();
    setSaving(false);

    const cloudNote = uploadWarning
      ? "\n(Catatan: foto tersimpan sementara secara lokal karena upload cloud gagal.)"
      : "";

    if (excess > 0) {
      await triggerHaptic("warning");
      if (notificationsEnabled) {
        void sendOverCalorieNotification(excess);
      }
      Alert.alert(
        "⚠️ Tersimpan (Melebihi Target)",
        `${cleanName} (+${parsedCalories} kkal) dicatat. Kalori harianmu melewati batas sebanyak ${excess} kkal.${cloudNote}`,
        [{ text: "OK", onPress: () => router.back() }]
      );
    } else {
      await triggerHaptic("success");
      Alert.alert(
        "Tersimpan ke Jurnal!",
        `${cleanName} (+${parsedCalories} kkal) berhasil ditambahkan ke asupan harian.${cloudNote}`,
        [{ text: "OK", onPress: () => router.back() }]
      );
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      {/* HEADER */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <TouchableOpacity
          onPress={async () => {
            await triggerHaptic("selection");
            router.back();
          }}
          style={[
            styles.backButton,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.border,
            },
          ]}
        >
          <Ionicons name="arrow-back" size={18} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Food Snap
        </Text>
        <View style={{ width: 36 }} />
      </View>

      {/* PREVIEW HASIL FOTO + FORM ATAU LIVE CAMERA */}
      {photoUri ? (
        <ScrollView
          contentContainerStyle={styles.previewContainer}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Image source={{ uri: photoUri }} style={styles.previewImage} />

          <View
            style={[
              styles.formCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.formLabel, { color: colors.accent }]}>
              CATAT KE JURNAL HARI INI
            </Text>

            <TextInput
              placeholder="Nama makanan (mis. Nasi Ayam Bakar)"
              placeholderTextColor={colors.textMuted}
              value={mealName}
              onChangeText={setMealName}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <TextInput
              placeholder="Estimasi kalori (kkal, mis. 450)"
              placeholderTextColor={colors.textMuted}
              value={caloriesInput}
              onChangeText={setCaloriesInput}
              keyboardType="numeric"
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <Text style={[styles.macroHint, { color: colors.textMuted }]}>
              Karbo, protein, dan lemak akan dihitung otomatis dari estimasi
              kalori.
            </Text>
          </View>

          <View style={styles.previewActions}>
            <Pressable
              style={[
                styles.secondaryButton,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                },
                saving && { opacity: 0.6 },
              ]}
              disabled={saving}
              onPress={async () => {
                await triggerHaptic("light");
                setPhotoUri(null);
              }}
            >
              <Ionicons name="refresh-outline" size={18} color={colors.text} />
              <Text
                style={[styles.secondaryButtonText, { color: colors.text }]}
              >
                Foto Ulang
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.primaryButton,
                { backgroundColor: colors.primary },
                saving && { opacity: 0.7 },
              ]}
              disabled={saving}
              onPress={handleSaveJournal}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle-outline" size={18} color="#fff" />
                  <Text style={styles.primaryButtonText}>Simpan Jurnal</Text>
                </>
              )}
            </Pressable>
          </View>
        </ScrollView>
      ) : (
        <View style={styles.cameraWrapper}>
          <CameraView ref={cameraRef} style={styles.camera} facing={facing} />

          {/* KONTROL KAMERA */}
          <View style={styles.controlsOverlay}>
            <TouchableOpacity
              style={styles.flipButton}
              onPress={toggleCameraFacing}
            >
              <Ionicons
                name="camera-reverse-outline"
                size={28}
                color="#FFFFFF"
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.captureButton}
              onPress={handleTakePhoto}
            >
              <View style={styles.captureInner} />
            </TouchableOpacity>

            <View style={{ width: 48 }} />
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  textDark: { fontSize: 15 },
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
  permissionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 16,
    marginBottom: 8,
  },
  permissionDesc: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 20,
  },
  cameraWrapper: { flex: 1 },
  camera: { flex: 1 },
  controlsOverlay: {
    position: "absolute",
    bottom: 40,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  flipButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  captureButton: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 4,
    borderColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
  captureInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#FFFFFF",
  },
  previewContainer: {
    padding: 20,
    paddingBottom: 40,
    gap: 16,
  },
  previewImage: {
    width: "100%",
    height: 280,
    borderRadius: 18,
    backgroundColor: "#222c28",
  },
  formCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  formLabel: {
    fontFamily: "Roboto",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: "Roboto",
  },
  macroHint: {
    fontFamily: "Roboto",
    fontSize: 11,
    lineHeight: 16,
  },
  previewActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  primaryButton: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14,
  },
  secondaryButton: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  secondaryButtonText: {
    fontWeight: "bold",
    fontSize: 14,
  },
});
