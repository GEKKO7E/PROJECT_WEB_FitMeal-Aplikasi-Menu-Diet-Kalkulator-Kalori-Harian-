import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { supabase } from "../services/supabase";
import { useAuth } from "./AuthContext";

export interface LoggedMealEntry {
  id: string;
  name: string;
  calories: number;
  carbs: number;
  protein: number;
  fat: number;
  imageUri?: string;
  source: "menu" | "camera";
  loggedAt: string;
}

export const DAILY_TARGETS = {
  calories: 2100,
  carbs: 250,
  protein: 120,
  fat: 60,
} as const;

interface AddMealInput {
  name: string;
  calories: number;
  carbs?: number;
  protein?: number;
  fat?: number;
  imageUri?: string;
  source: "menu" | "camera";
}

interface MealLogContextType {
  entries: LoggedMealEntry[];
  totals: {
    consumed: number;
    target: number;
    carbs: { current: number; target: number };
    protein: { current: number; target: number };
    fat: { current: number; target: number };
  };
  addMealEntry: (input: AddMealInput) => { newConsumed: number; excess: number };
  removeMealEntry: (id: string) => void;
}

const MealLogContext = createContext<MealLogContextType>({
  entries: [],
  totals: {
    consumed: 0,
    target: DAILY_TARGETS.calories,
    carbs: { current: 0, target: DAILY_TARGETS.carbs },
    protein: { current: 0, target: DAILY_TARGETS.protein },
    fat: { current: 0, target: DAILY_TARGETS.fat },
  },
  addMealEntry: () => ({ newConsumed: 0, excess: 0 }),
  removeMealEntry: () => {},
});

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatTime(isoString: string): string {
  return new Date(isoString).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const MealLogProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { user } = useAuth();
  const [entries, setEntries] = useState<LoggedMealEntry[]>([]);
  const pendingDeletedTempIdsRef = useRef<Set<string>>(new Set());

  // Muat jurnal hari ini dari Supabase saat user login / aplikasi dibuka ulang
  useEffect(() => {
    let active = true;

    const loadTodayLogs = async () => {
      if (!user?.id) {
        if (active) setEntries([]);
        return;
      }

      const today = getTodayDateString();
      const { data, error } = await supabase
        .from("meal_logs")
        .select(
          "id, name, calories, carbs, protein, fat, image_uri, source, logged_at"
        )
        .eq("user_id", user.id)
        .eq("log_date", today)
        .order("logged_at", { ascending: false });

      if (!active) return;
      if (error) {
        console.error("Gagal memuat jurnal hari ini:", error.message);
        return;
      }

      const mapped: LoggedMealEntry[] = (data ?? []).map((row) => ({
        id: String(row.id),
        name: row.name,
        calories: row.calories ?? 0,
        carbs: row.carbs ?? 0,
        protein: row.protein ?? 0,
        fat: row.fat ?? 0,
        imageUri: row.image_uri ?? undefined,
        source: row.source === "camera" ? "camera" : "menu",
        loggedAt: formatTime(row.logged_at),
      }));

      setEntries(mapped);
    };

    void loadTodayLogs();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const totals = useMemo(() => {
    const consumed = entries.reduce((sum, item) => sum + item.calories, 0);
    const carbsCurrent = entries.reduce((sum, item) => sum + item.carbs, 0);
    const proteinCurrent = entries.reduce((sum, item) => sum + item.protein, 0);
    const fatCurrent = entries.reduce((sum, item) => sum + item.fat, 0);

    return {
      consumed,
      target: DAILY_TARGETS.calories,
      carbs: { current: carbsCurrent, target: DAILY_TARGETS.carbs },
      protein: { current: proteinCurrent, target: DAILY_TARGETS.protein },
      fat: { current: fatCurrent, target: DAILY_TARGETS.fat },
    };
  }, [entries]);

  const addMealEntry = useCallback(
    (input: AddMealInput) => {
      const now = new Date();
      const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const entry: LoggedMealEntry = {
        id: tempId,
        name: input.name.trim(),
        calories: input.calories,
        carbs: input.carbs ?? 0,
        protein: input.protein ?? 0,
        fat: input.fat ?? 0,
        imageUri: input.imageUri,
        source: input.source,
        loggedAt: now.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      const newConsumed = totals.consumed + input.calories;
      const excess = Math.max(0, newConsumed - DAILY_TARGETS.calories);

      // Update optimis agar progress bar & jurnal langsung berubah
      setEntries((prev) => [entry, ...prev]);

      // Simpan ke Supabase di latar belakang
      if (user?.id) {
        void supabase
          .from("meal_logs")
          .insert({
            user_id: user.id,
            name: entry.name,
            calories: entry.calories,
            carbs: entry.carbs,
            protein: entry.protein,
            fat: entry.fat,
            image_uri: entry.imageUri ?? null,
            source: entry.source,
            log_date: getTodayDateString(),
            logged_at: now.toISOString(),
          })
          .select("id")
          .single()
          .then(({ data, error }) => {
            if (error) {
              console.error("Gagal menyimpan jurnal ke Supabase:", error.message);
              return;
            }
            if (data?.id) {
              const realId = String(data.id);
              // Jika user sudah menghapus item sebelum insert selesai, langsung hapus dari Supabase
              if (pendingDeletedTempIdsRef.current.has(tempId)) {
                pendingDeletedTempIdsRef.current.delete(tempId);
                void supabase
                  .from("meal_logs")
                  .delete()
                  .eq("id", realId)
                  .eq("user_id", user.id)
                  .then(({ error: deleteError }) => {
                    if (deleteError) {
                      console.error(
                        "Gagal menghapus jurnal tertunda dari Supabase:",
                        deleteError.message
                      );
                    }
                  });
                return;
              }

              setEntries((prev) =>
                prev.map((item) =>
                  item.id === tempId ? { ...item, id: realId } : item
                )
              );
            }
          });
      }

      return { newConsumed, excess };
    },
    [totals.consumed, user]
  );

  const removeMealEntry = useCallback(
    (id: string) => {
      setEntries((prev) => prev.filter((item) => item.id !== id));

      if (id.startsWith("temp-")) {
        pendingDeletedTempIdsRef.current.add(id);
        return;
      }

      if (user?.id) {
        void supabase
          .from("meal_logs")
          .delete()
          .eq("id", id)
          .eq("user_id", user.id)
          .then(({ error }) => {
            if (error) {
              console.error("Gagal menghapus jurnal dari Supabase:", error.message);
            }
          });
      }
    },
    [user]
  );

  const value = useMemo(
    () => ({ entries, totals, addMealEntry, removeMealEntry }),
    [entries, totals, addMealEntry, removeMealEntry]
  );

  return (
    <MealLogContext.Provider value={value}>{children}</MealLogContext.Provider>
  );
};

export const useMealLog = () => useContext(MealLogContext);
