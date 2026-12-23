import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { ComponentRef, useRef, useState } from "react";
import {
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSettings } from "../context/SettingsContext";

const mascotImage = require("../../assets/images/fitmeal-mascot.jpg");

interface Slide {
  key: string;
  tag: string;
  title: string;
  description: string;
  icon?: keyof typeof Ionicons.glyphMap;
  useMascot?: boolean;
  tip: string;
}

const SLIDES: Slide[] = [
  {
    key: "welcome",
    tag: "SELAMAT DATANG",
    title: "Kenalan dengan FITMEAL",
    description:
      "Pantau asupan kalori harian, karbo, protein, dan lemak dalam satu aplikasi yang ringan dan mudah digunakan.",
    useMascot: true,
    tip: "Target harian bawaan: 2.100 kkal (mulai dari 0 setiap hari).",
  },
  {
    key: "track",
    tag: "CATAT MAKANAN",
    title: "Tombol + & Food Snap",
    description:
      "Ketuk tombol + pada menu sehat di Beranda untuk langsung mencatat kalori, atau gunakan kamera Food Snap untuk memotret makananmu sendiri.",
    icon: "camera-outline",
    tip: "Semua catatan tersimpan otomatis ke akunmu di cloud.",
  },
  {
    key: "reminder",
    tag: "PENGINGAT & NOTIFIKASI",
    title: "Jangan Lewatkan Jam Makan",
    description:
      "Atur pengingat makan harian sesuai jam pilihanmu. Saat kamu sudah mencatat makanan, pengingat aktif akan dibatalkan otomatis.",
    icon: "notifications-outline",
    tip: "Ada peringatan otomatis jika kalori melewati batas harian.",
  },
  {
    key: "settings",
    tag: "ATUR SESUAI GAYAMU",
    title: "Dark Mode, Favorit & Lainnya",
    description:
      "Buka ikon Pengaturan di pojok kanan atas Beranda untuk mengubah tema gelap/terang, getaran (haptics), atau mengelola pengingat.",
    icon: "settings-outline",
    tip: "Panduan ini bisa dibuka lagi kapan saja dari Pengaturan.",
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { colors, darkMode, completeOnboarding, triggerHaptic } = useSettings();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const isLastSlide = activeIndex === SLIDES.length - 1;

  const handleFinish = async () => {
    await triggerHaptic("success");
    completeOnboarding();
    router.replace("/");
  };

  const handleNext = async () => {
    if (isLastSlide) {
      await handleFinish();
      return;
    }
    await triggerHaptic("selection");
    const nextIndex = activeIndex + 1;
    setActiveIndex(nextIndex);
    scrollRef.current?.scrollTo({ x: nextIndex * width, animated: true });
  };

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const page = Math.round(e.nativeEvent.contentOffset.x / width);
    if (page >= 0 && page < SLIDES.length) {
      setActiveIndex(page);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View
          style={[
            styles.brandPill,
            { backgroundColor: colors.successSoft, borderColor: colors.border },
          ]}
        >
          <Ionicons name="leaf-outline" size={14} color={colors.success} />
          <Text style={[styles.brandText, { color: colors.success }]}>
            FITMEAL
          </Text>
        </View>

        {!isLastSlide ? (
          <Pressable
            onPress={() => {
              void handleFinish();
            }}
            hitSlop={10}
          >
            <Text style={[styles.skipText, { color: colors.textMuted }]}>
              Lewati
            </Text>
          </Pressable>
        ) : (
          <View style={{ width: 44 }} />
        )}
      </View>

      {/* Slides */}
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScrollEnd}
        style={styles.pager}
      >
        {SLIDES.map((slide) => (
          <View key={slide.key} style={[styles.slide, { width }]}>
            {slide.useMascot ? (
              <View
                style={[
                  styles.mascotFrame,
                  {
                    borderColor: darkMode ? "#2e7d57" : colors.border,
                    backgroundColor: "#141a17",
                  },
                ]}
              >
                <Image
                  source={mascotImage}
                  style={styles.mascotImage}
                  resizeMode="cover"
                />
              </View>
            ) : (
              <View
                style={[
                  styles.iconFrame,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.iconInner,
                    { backgroundColor: colors.successSoft },
                  ]}
                >
                  <Ionicons
                    name={slide.icon ?? "sparkles-outline"}
                    size={54}
                    color={colors.success}
                  />
                </View>
              </View>
            )}

            <Text style={[styles.tag, { color: colors.accent }]}>
              {slide.tag}
            </Text>
            <Text style={[styles.title, { color: colors.text }]}>
              {slide.title}
            </Text>
            <Text style={[styles.description, { color: colors.textMuted }]}>
              {slide.description}
            </Text>

            <View
              style={[
                styles.tipBox,
                {
                  backgroundColor: colors.accentSoft,
                  borderColor: colors.accentBorder,
                },
              ]}
            >
              <Ionicons name="bulb-outline" size={16} color={colors.accent} />
              <Text style={[styles.tipText, { color: colors.text }]}>
                {slide.tip}
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Bottom Controls */}
      <View style={styles.footer}>
        <View style={styles.dotsRow}>
          {SLIDES.map((slide, idx) => {
            const active = idx === activeIndex;
            return (
              <View
                key={slide.key}
                style={[
                  styles.dot,
                  {
                    backgroundColor: active ? colors.primary : colors.border,
                    width: active ? 24 : 8,
                  },
                ]}
              />
            );
          })}
        </View>

        <Pressable
          style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
          onPress={() => {
            void handleNext();
          }}
        >
          <Text style={styles.primaryBtnText}>
            {isLastSlide ? "Mulai Sekarang" : "Lanjut"}
          </Text>
          <Ionicons
            name={isLastSlide ? "checkmark-circle-outline" : "arrow-forward"}
            size={18}
            color="#ffffff"
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    paddingTop: 54,
    paddingHorizontal: 24,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  brandText: {
    fontFamily: "Roboto",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.8,
  },
  skipText: {
    fontFamily: "Roboto",
    fontSize: 14,
    fontWeight: "600",
  },
  pager: {
    flex: 1,
  },
  slide: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  mascotFrame: {
    width: 190,
    height: 190,
    borderRadius: 40,
    borderWidth: 2,
    overflow: "hidden",
    marginBottom: 28,
    elevation: 6,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  mascotImage: {
    width: "100%",
    height: "100%",
    transform: [{ scale: 1.1 }],
  },
  iconFrame: {
    width: 168,
    height: 168,
    borderRadius: 40,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 28,
  },
  iconInner: {
    width: 112,
    height: 112,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  tag: {
    fontFamily: "Roboto",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  title: {
    fontFamily: "Roboto",
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 12,
  },
  description: {
    fontFamily: "Roboto",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 21,
    maxWidth: 310,
    marginBottom: 20,
  },
  tipBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    maxWidth: 320,
  },
  tipText: {
    flex: 1,
    fontFamily: "Roboto",
    fontSize: 12,
    lineHeight: 17,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 38,
    paddingTop: 12,
    gap: 20,
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  primaryBtn: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    height: 52,
    borderRadius: 14,
  },
  primaryBtnText: {
    fontFamily: "Roboto",
    color: "#ffffff",
    fontWeight: "bold",
    fontSize: 15,
  },
});
