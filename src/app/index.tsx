import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  DimensionValue,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { useMealLog } from "../context/MealLogContext";
import { useSettings } from "../context/SettingsContext";
import {
  cancelActiveMealReminder,
  sendOverCalorieNotification,
} from "../lib/notificationService";
import {
  fetchMealsFromApi,
  getFavoriteMeals,
  toggleFavoriteService,
} from "../services/mealService";
import { styles } from "../styles";
import { MealItem } from "../types";

export default function Index() {
  const router = useRouter();
  const { user } = useAuth();
  const { entries: loggedMeals, totals: summaryData, addMealEntry, removeMealEntry } =
    useMealLog();
  const { colors, notificationsEnabled, triggerHaptic } = useSettings();
  const userName: string =
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "Danishwara";

  const [menuList, setMenuList] = useState<MealItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("SEMUA");
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const loadApiData = async () => {
      try {
        setLoading(true);
        const meals = await fetchMealsFromApi();
        setMenuList(meals);
      } catch (error: any) {
        setErrorMessage(error.message || "Gagal memuat API");
      } finally {
        setLoading(false);
      }
    };

    loadApiData();
  }, []);

  // Sinkronkan ulang status ikon favorit setiap kali kembali ke Beranda
  useFocusEffect(
    useCallback(() => {
      let active = true;
      getFavoriteMeals().then((favorites) => {
        if (!active) return;
        const favIds = new Set(favorites.map((fav) => fav.id));
        setMenuList((prevList) =>
          prevList.length === 0
            ? prevList
            : prevList.map((meal) => ({
                ...meal,
                isFavorite: favIds.has(meal.id),
              }))
        );
      });
      return () => {
        active = false;
      };
    }, [])
  );

  const handleToggleFavorite = async (item: MealItem) => {
    // Getaran ringan saat tap tombol love
    await triggerHaptic("light");

    const nextState = !item.isFavorite;

    setMenuList((prevList) =>
      prevList.map((meal) =>
        meal.id === item.id ? { ...meal, isFavorite: nextState } : meal,
      ),
    );

    const result = await toggleFavoriteService(item, nextState);
    if (!result.ok) {
      // Rollback state jika gagal tersimpan ke Supabase
      setMenuList((prevList) =>
        prevList.map((meal) =>
          meal.id === item.id ? { ...meal, isFavorite: !nextState } : meal,
        ),
      );
      await triggerHaptic("error");
      Alert.alert("Gagal", result.message);
      return;
    }

    if (nextState) {
      router.push("/favorites");
    }
  };

  const availableCategories = [
    "SEMUA",
    ...Array.from(
      new Set(menuList.map((meal) => meal.category.toUpperCase()))
    ),
  ];

  const formatCategoryLabel = (cat: string) => {
    if (cat === "SEMUA") return "Semua";
    return cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase();
  };

  const filteredMenuList =
    selectedCategory === "SEMUA"
      ? menuList
      : menuList.filter(
          (meal) => meal.category.toUpperCase() === selectedCategory
        );

  const remainingCalories: number = summaryData.target - summaryData.consumed;
  const isOverLimit: boolean = summaryData.consumed > summaryData.target;

  const progressPercent: DimensionValue = `${Math.min(
    Math.round((summaryData.consumed / summaryData.target) * 100),
    100,
  )}%`;

  // HANDLER TAMBAH MEAL + HAPTIC FEEDBACK + PERINGATAN KALORI BERLEBIH
  const handleAddMealToLog = async (item: MealItem) => {
    const { excess } = addMealEntry({
      name: item.name,
      calories: item.calories,
      carbs: item.carbs ?? 0,
      protein: item.protein ?? 0,
      fat: item.fat ?? 0,
      imageUri: item.imageUrl,
      source: "menu",
    });

    // Batalkan otomatis pengingat makan aktif karena user sudah mencatat makanan
    void cancelActiveMealReminder();

    if (excess > 0) {
      // Getaran peringatan jika kalori melebihi target
      await triggerHaptic("warning");
      if (notificationsEnabled) {
        void sendOverCalorieNotification(excess);
      }
      Alert.alert(
        "⚠️ Peringatan Kalori Berlebih!",
        `Asupan kalori harian kamu telah melebihi target sebanyak ${excess} kkal! Perhatikan konsumsi makanan kamu.`,
        [{ text: "Paham", style: "destructive" }],
      );
    } else {
      // Getaran sukses saat kalori bertambah normal
      await triggerHaptic("success");
      Alert.alert(
        "FitMeal Log",
        `${item.name} (+${item.calories} kkal) berhasil ditambahkan ke asupan harian!`,
      );
    }
  };

  const renderMealCard = (item: MealItem) => {
    return (
      <Pressable
        key={item.id}
        style={[
          styles.foodCard,
          localStyles.foodCardFresh,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
        onPress={() =>
          router.push({
            pathname: `/detail/${item.id}`,
            params: {
              id: String(item.id),
              name: item.name,
              category: item.category,
              calories: String(item.calories),
              protein: String(item.protein),
              time: String(item.timeMinutes),
              image: item.imageUrl,
            },
          } as any)
        }
      >
        <Image source={{ uri: item.imageUrl }} style={localStyles.foodImage} />
        <View style={styles.foodInfo}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Text style={[styles.categoryBadge, { color: colors.accent }]}>
              {item.category}
            </Text>

            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                handleToggleFavorite(item);
              }}
              hitSlop={8}
            >
              <Ionicons
                name={item.isFavorite ? "heart" : "heart-outline"}
                size={18}
                color={item.isFavorite ? "#e74c3c" : colors.textMuted}
              />
            </Pressable>
          </View>

          <Text
            style={[localStyles.foodTitle, { color: colors.text }]}
            numberOfLines={2}
          >
            {item.name}
          </Text>
          <Text style={[styles.foodSubtitle, { color: colors.textMuted }]}>
            {item.protein}g Protein • {item.timeMinutes} mnt
          </Text>

          <View style={styles.foodFooter}>
            <Text style={[styles.calorieCount, { color: colors.text }]}>
              {item.calories}{" "}
              <Text style={[styles.macroSub, { color: colors.textMuted }]}>
                kkal
              </Text>
            </Text>

            <Pressable
              style={[
                localStyles.addButton,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                },
              ]}
              onPress={(e) => {
                e.stopPropagation();
                handleAddMealToLog(item);
              }}
            >
              <Ionicons name="add" size={16} color={colors.text} />
            </Pressable>
          </View>
        </View>
      </Pressable>
    );
  };

  const todayLabel = new Date()
    .toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
    })
    .toUpperCase();

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.brandContainer}>
          <View
            style={[
              localStyles.brandBadge,
              {
                backgroundColor: colors.successSoft,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons name="leaf-outline" size={16} color={colors.success} />
          </View>
          <Text style={[styles.brandTitle, { color: colors.text }]}>
            FITMEAL
          </Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {/* Tombol Buka Kamera Food Snap (Modul 5) */}
          <Pressable
            style={[
              styles.iconButton,
              {
                backgroundColor: colors.surfaceMuted,
                borderWidth: 1,
                borderColor: colors.border,
              },
            ]}
            onPress={async () => {
              await triggerHaptic("selection");
              router.push("/camera");
            }}
            accessibilityLabel="Food Snap Kamera"
          >
            <Ionicons name="camera-outline" size={18} color={colors.text} />
          </Pressable>

          {/* Tombol Pengaturan (Notifikasi, Dark Mode, Getaran, Logout) */}
          <Pressable
            style={[
              styles.iconButton,
              {
                backgroundColor: colors.surfaceMuted,
                borderWidth: 1,
                borderColor: colors.border,
              },
            ]}
            onPress={async () => {
              await triggerHaptic("selection");
              router.push("/settings");
            }}
            accessibilityLabel="Pengaturan FITMEAL"
          >
            <Ionicons name="settings-outline" size={18} color={colors.text} />
          </Pressable>
        </View>
      </View>

      {/* Greeting */}
      <View style={styles.greetingSection}>
        <Text style={[styles.dateText, { color: colors.accent }]}>
          {todayLabel}
        </Text>
        <Text style={[styles.greetingTitle, { color: colors.text }]}>
          Halo, {userName}.
        </Text>
        <Text style={[styles.greetingSubtitle, { color: colors.textMuted }]}>
          Target kalori harian siap dicapai hari ini.
        </Text>
      </View>

      {/* Calorie Card */}
      <View style={styles.cardContainer}>
        <View
          style={[
            styles.calorieCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {/* Banner Peringatan Jika Berlebih */}
          {isOverLimit && (
            <View
              style={{
                backgroundColor: "#fce8e6",
                padding: 10,
                borderRadius: 8,
                marginBottom: 12,
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
              }}
            >
              <Ionicons name="warning" size={18} color="#e74c3c" />
              <Text
                style={{ color: "#c0392b", fontSize: 12, fontWeight: "600" }}
              >
                Kalori melampaui batas harian (+{Math.abs(remainingCalories)}{" "}
                kkal)!
              </Text>
            </View>
          )}

          <View style={styles.calorieHeader}>
            <View>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                ASUPAN HARI INI
              </Text>
              <Text style={[styles.calorieMainText, { color: colors.text }]}>
                {summaryData.consumed.toLocaleString()}{" "}
                <Text
                  style={[styles.calorieSubText, { color: colors.textMuted }]}
                >
                  / {summaryData.target.toLocaleString()} kkal
                </Text>
              </Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                TERSISA
              </Text>
              <Text
                style={[
                  styles.remainingText,
                  { color: colors.accent },
                  isOverLimit && { color: "#e74c3c" },
                ]}
              >
                {remainingCalories} kkal
              </Text>
            </View>
          </View>

          {/* Progress Bar (Merah jika Berlebih) */}
          <View
            style={[
              styles.progressBarBg,
              { backgroundColor: colors.surfaceMuted },
            ]}
          >
            <View
              style={[
                styles.progressBarFill,
                { width: progressPercent },
                isOverLimit && { backgroundColor: "#e74c3c" },
              ]}
            />
          </View>

          <View style={localStyles.macroCardsRow}>
            <View
              style={[
                localStyles.macroCard,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.macroLabel, { color: colors.textMuted }]}>
                Karbo
              </Text>
              <Text style={[styles.macroValue, { color: colors.text }]}>
                {summaryData.carbs.current}g{" "}
                <Text style={[styles.macroSub, { color: colors.textMuted }]}>
                  / {summaryData.carbs.target}g
                </Text>
              </Text>
            </View>
            <View
              style={[
                localStyles.macroCard,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.macroLabel, { color: colors.textMuted }]}>
                Protein
              </Text>
              <Text style={[styles.macroValue, { color: colors.text }]}>
                {summaryData.protein.current}g{" "}
                <Text style={[styles.macroSub, { color: colors.textMuted }]}>
                  / {summaryData.protein.target}g
                </Text>
              </Text>
            </View>
            <View
              style={[
                localStyles.macroCard,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.macroLabel, { color: colors.textMuted }]}>
                Lemak
              </Text>
              <Text style={[styles.macroValue, { color: colors.text }]}>
                {summaryData.fat.current}g{" "}
                <Text style={[styles.macroSub, { color: colors.textMuted }]}>
                  / {summaryData.fat.target}g
                </Text>
              </Text>
            </View>
          </View>

          <Pressable
            style={[styles.primaryButton, { backgroundColor: colors.primary }]}
            onPress={async () => {
              await triggerHaptic("selection");
              router.push("/favorites");
            }}
          >
            <Ionicons name="heart-outline" size={18} color="white" />
            <Text style={styles.primaryButtonText}>Lihat Favorit</Text>
          </Pressable>
        </View>
      </View>

      {/* Jurnal Hari Ini (tampil saat ada catatan makanan / Food Snap) */}
      {loggedMeals.length > 0 ? (
        <>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={[styles.menuTitle, { color: colors.text }]}>
                Jurnal Hari Ini
              </Text>
              <Text
                style={[styles.greetingSubtitle, { color: colors.textMuted }]}
              >
                {loggedMeals.length} makanan tercatat
              </Text>
            </View>
          </View>
          <View style={styles.foodList}>
            {loggedMeals.map((entry) => (
              <View
                key={entry.id}
                style={[
                  localStyles.journalCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                {entry.imageUri ? (
                  <Image
                    source={{ uri: entry.imageUri }}
                    style={localStyles.journalThumb}
                  />
                ) : (
                  <View
                    style={[
                      localStyles.journalThumb,
                      localStyles.journalPlaceholder,
                      { backgroundColor: colors.surfaceMuted },
                    ]}
                  >
                    <Ionicons
                      name="restaurant-outline"
                      size={20}
                      color={colors.textMuted}
                    />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.categoryBadge, { color: colors.accent }]}
                  >
                    {entry.source === "camera" ? "FOOD SNAP" : "MENU"} •{" "}
                    {entry.loggedAt}
                  </Text>
                  <Text
                    style={[localStyles.journalTitle, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {entry.name}
                  </Text>
                  <Text
                    style={[styles.foodSubtitle, { color: colors.textMuted }]}
                  >
                    {entry.calories} kkal • {entry.protein}g protein
                  </Text>
                </View>
                <Pressable
                  onPress={() => {
                    void triggerHaptic("selection");
                    removeMealEntry(entry.id);
                  }}
                  hitSlop={8}
                >
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={colors.danger}
                  />
                </Pressable>
              </View>
            ))}
          </View>
        </>
      ) : null}

      {/* Section Menu Sehat */}
      <View style={styles.sectionHeader}>
        <View>
          <Text style={[styles.menuTitle, { color: colors.text }]}>
            Menu Sehat Hari Ini
          </Text>
          <Text style={[styles.greetingSubtitle, { color: colors.textMuted }]}>
            Pilihan nutrisi harian seimbang
          </Text>
        </View>
      </View>

      {/* Filter Chips Kategori */}
      {!loading && !errorMessage && availableCategories.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={localStyles.filterRow}
        >
          {availableCategories.map((category) => {
            const active = selectedCategory === category;
            return (
              <Pressable
                key={category}
                style={[
                  localStyles.filterChip,
                  {
                    backgroundColor: active
                      ? colors.primary
                      : colors.surfaceMuted,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => {
                  void triggerHaptic("selection");
                  setSelectedCategory(category);
                }}
              >
                <Text
                  style={[
                    localStyles.filterChipText,
                    { color: active ? "#ffffff" : colors.textMuted },
                  ]}
                >
                  {formatCategoryLabel(category)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <View style={styles.foodList}>
        {loading ? (
          <ActivityIndicator
            size="large"
            color={colors.primary}
            style={{ marginVertical: 20 }}
          />
        ) : errorMessage ? (
          <Text style={{ color: "red", textAlign: "center" }}>
            {errorMessage}
          </Text>
        ) : (
          filteredMenuList.map((item) => renderMealCard(item))
        )}
      </View>

      <View
        style={[
          styles.philosophyBanner,
          {
            backgroundColor: colors.accentSoft,
            borderColor: colors.accentBorder,
          },
        ]}
      >
        <Text style={[styles.philosophyTag, { color: colors.accent }]}>
          FILOSOFI FITMEAL
        </Text>
        <Text style={[styles.philosophyQuote, { color: colors.text }]}>
          “Diet Sehat & Tetap Lezat.”
        </Text>
        <Text style={[styles.philosophyDesc, { color: colors.textMuted }]}>
          Pola makan yang konsisten dan seimbang tanpa rasa terbebani.
        </Text>
      </View>
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  brandBadge: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  macroCardsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  macroCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    gap: 2,
  },
  filterRow: {
    paddingHorizontal: 24,
    paddingTop: 6,
    paddingBottom: 14,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterChipText: {
    fontFamily: "Roboto",
    fontSize: 12,
    fontWeight: "600",
  },
  foodCardFresh: {
    padding: 12,
    borderRadius: 18,
    alignItems: "flex-start",
  },
  foodImage: {
    width: 82,
    height: 82,
    borderRadius: 14,
    backgroundColor: "#222c28",
  },
  foodTitle: {
    fontFamily: "Roboto",
    fontSize: 15,
    fontWeight: "bold",
    lineHeight: 20,
    marginTop: 2,
  },
  addButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  journalCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderRadius: 16,
    borderWidth: 1,
  },
  journalThumb: {
    width: 52,
    height: 52,
    borderRadius: 12,
  },
  journalPlaceholder: {
    justifyContent: "center",
    alignItems: "center",
  },
  journalTitle: {
    fontFamily: "Roboto",
    fontSize: 14,
    fontWeight: "bold",
  },
});
