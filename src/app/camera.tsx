import { Ionicons } from "@expo/vector-icons";
import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import {
    Alert,
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

export default function CameraScreen() {
  const router = useRouter();

  // 1. State & Hook Kamera
  const [facing, setFacing] = useState<CameraType>("back");
  const [permission, requestPermission] = useCameraPermissions();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const cameraRef = useRef<CameraView>(null);

  // 2. Conditional Rendering: Permission masih loading
  if (!permission) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.textDark}>Memeriksa izin kamera...</Text>
      </View>
    );
  }

  // 3. Conditional Rendering: Permission belum diberikan
  if (!permission.granted) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons name="camera-outline" size={64} color="#2ECC71" />
        <Text style={styles.permissionTitle}>Akses Kamera Dibutuhkan</Text>
        <Text style={styles.permissionDesc}>
          FitMeal memerlukan kamera untuk memotret jurnal makanan sehat
          harianmu.
        </Text>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={async () => {
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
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
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setFacing((current) => (current === "back" ? "front" : "back"));
  };

  // 5. Fungsi Ambil Foto Makanan + Haptic Notification
  const handleTakePhoto = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync();
        if (photo) {
          await Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success,
          );
          setPhotoUri(photo.uri);
        }
      } catch (error) {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        Alert.alert("Gagal", "Tidak dapat mengambil foto makanan.");
      }
    }
  };

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={async () => {
            await Haptics.selectionAsync();
            router.back();
          }}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Food Snap 📸</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* PREVIEW HASIL FOTO ATAU LIVE CAMERA */}
      {photoUri ? (
        <View style={styles.previewContainer}>
          <Image source={{ uri: photoUri }} style={styles.previewImage} />
          <View style={styles.previewActions}>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={async () => {
                await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setPhotoUri(null);
              }}
            >
              <Text style={styles.secondaryButtonText}>Foto Ulang</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={async () => {
                await Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Success,
                );
                Alert.alert(
                  "Tersimpan!",
                  "Foto makanan dicatat ke jurnal harian.",
                );
                router.back();
              }}
            >
              <Text style={styles.primaryButtonText}>Simpan Jurnal</Text>
            </TouchableOpacity>
          </View>
        </View>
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FA" },
  centerContainer: {
    flex: 1,
    backgroundColor: "#F8F9FA",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  textDark: { color: "#1A1A1A", fontSize: 15 },
  header: {
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 20,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    elevation: 2,
  },
  backButton: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#1A1A1A" },
  permissionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1A1A1A",
    marginTop: 16,
    marginBottom: 8,
  },
  permissionDesc: {
    fontSize: 14,
    color: "#666666",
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
    flex: 1,
    padding: 20,
    justifyContent: "center",
  },
  previewImage: {
    width: "100%",
    height: "70%",
    borderRadius: 16,
    marginBottom: 24,
  },
  previewActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  primaryButton: {
    flex: 1,
    backgroundColor: "#2ECC71",
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: "center",
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 15,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: "#EFEFEF",
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: "center",
  },
  secondaryButtonText: {
    color: "#1A1A1A",
    fontWeight: "bold",
    fontSize: 15,
  },
});
