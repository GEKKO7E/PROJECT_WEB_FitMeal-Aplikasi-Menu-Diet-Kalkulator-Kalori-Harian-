import { MealItem } from "../types";
import { supabase } from "./supabase";

let favoriteListMemory: MealItem[] = [];

// Mendapatkan daftar Favorit dari Supabase (dengan fallback ke cache memori)
export const getFavoriteMeals = async (): Promise<MealItem[]> => {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    favoriteListMemory = [];
    return [];
  }

  const { data, error } = await supabase
    .from("favorite_meals")
    .select(
      "meal_id, name, category, calories, protein, carbs, fat, time_minutes, image_url"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Gagal memuat favorit dari Supabase:", error.message);
    return favoriteListMemory;
  }

  const mapped: MealItem[] = (data ?? []).map((row) => ({
    id: row.meal_id,
    name: row.name,
    category: row.category,
    calories: row.calories ?? 0,
    protein: row.protein ?? 0,
    carbs: row.carbs ?? 0,
    fat: row.fat ?? 0,
    timeMinutes: row.time_minutes ?? 0,
    imageUrl: row.image_url ?? "",
    isFavorite: true,
  }));

  favoriteListMemory = mapped;
  return mapped;
};

// Fetch data makanan dari API dan sinkronkan status favorit dari Supabase
export const fetchMealsFromApi = async (): Promise<MealItem[]> => {
  const [response, favorites] = await Promise.all([
    fetch("https://dummyjson.com/recipes?limit=6"),
    getFavoriteMeals(),
  ]);

  if (!response.ok) {
    throw new Error("Gagal mengambil data makanan sehat dari server.");
  }
  const data = await response.json();
  const favIds = new Set(favorites.map((fav) => fav.id));

  return data.recipes.map((item: any) => {
    const calories = item.caloriesPerServing || 300;

    return {
      id: item.id,
      name: item.name,
      category: item.mealType?.[0]?.toUpperCase() || "SEHAT",
      calories: calories,
      protein: Math.round((calories * 0.3) / 4),
      carbs: Math.round((calories * 0.5) / 4),
      fat: Math.round((calories * 0.2) / 9),
      timeMinutes: item.prepTimeMinutes + item.cookTimeMinutes,
      imageUrl: item.image,
      isFavorite: favIds.has(item.id),
    };
  });
};

// Tambah / Hapus Favorit di Supabase
export const toggleFavoriteService = async (
  meal: MealItem,
  isFav: boolean
): Promise<{ ok: boolean; message: string }> => {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isFav) {
    if (user) {
      const { error } = await supabase.from("favorite_meals").upsert(
        {
          user_id: user.id,
          meal_id: meal.id,
          name: meal.name,
          category: meal.category,
          calories: meal.calories,
          protein: meal.protein,
          carbs: meal.carbs ?? 0,
          fat: meal.fat ?? 0,
          time_minutes: meal.timeMinutes,
          image_url: meal.imageUrl,
        },
        { onConflict: "user_id,meal_id" }
      );
      if (error) {
        console.error("Gagal menyimpan favorit ke Supabase:", error.message);
        return {
          ok: false,
          message: `Gagal menambahkan ke Favorit: ${error.message}`,
        };
      }
    }

    if (!favoriteListMemory.some((f) => f.id === meal.id)) {
      favoriteListMemory.push({ ...meal, isFavorite: true });
    }

    return {
      ok: true,
      message: `${meal.name} ditambahkan ke daftar Favorit!`,
    };
  }

  if (user) {
    const { error } = await supabase
      .from("favorite_meals")
      .delete()
      .eq("user_id", user.id)
      .eq("meal_id", meal.id);
    if (error) {
      console.error("Gagal menghapus favorit dari Supabase:", error.message);
      return {
        ok: false,
        message: `Gagal menghapus dari Favorit: ${error.message}`,
      };
    }
  }

  favoriteListMemory = favoriteListMemory.filter((f) => f.id !== meal.id);

  return {
    ok: true,
    message: `${meal.name} dihapus dari Favorit.`,
  };
};

// Simulasi Operation Async
export const simulateAsyncOperation = (isSuccess: boolean): Promise<string> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (isSuccess) {
        resolve("Data nutrisi harian berhasil diperbarui dari server!");
      } else {
        reject("Gagal terhubung ke database nutrisi!");
      }
    }, 1500);
  });
};
