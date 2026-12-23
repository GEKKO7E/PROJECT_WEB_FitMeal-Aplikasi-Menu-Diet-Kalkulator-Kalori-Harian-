import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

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

export const MealLogProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [entries, setEntries] = useState<LoggedMealEntry[]>([]);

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
      const loggedAt = now.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      });

      const entry: LoggedMealEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: input.name.trim(),
        calories: input.calories,
        carbs: input.carbs ?? 0,
        protein: input.protein ?? 0,
        fat: input.fat ?? 0,
        imageUri: input.imageUri,
        source: input.source,
        loggedAt,
      };

      const newConsumed = totals.consumed + input.calories;
      const excess = Math.max(0, newConsumed - DAILY_TARGETS.calories);

      setEntries((prev) => [entry, ...prev]);

      return { newConsumed, excess };
    },
    [totals.consumed]
  );

  const removeMealEntry = useCallback((id: string) => {
    setEntries((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const value = useMemo(
    () => ({ entries, totals, addMealEntry, removeMealEntry }),
    [entries, totals, addMealEntry, removeMealEntry]
  );

  return (
    <MealLogContext.Provider value={value}>{children}</MealLogContext.Provider>
  );
};

export const useMealLog = () => useContext(MealLogContext);
