import type {
  AMOUNTS_EATEN,
  ENJOYMENT,
  FOOD_CATEGORIES,
  MEAL_TYPES,
  MILK_TYPES,
  PREP_STYLES,
  REACTIONS,
} from "@/lib/validation/feeding";

export type MilkType = (typeof MILK_TYPES)[number];

/** A milk feed as the client sees it. `by` is "Mom" or "Dad". */
export type FeedView = {
  id: string;
  at: string; // ISO
  type: MilkType;
  amountMl: number | null;
  minutes: number | null;
  by: "Mom" | "Dad";
  notes: string | null;
};

export type MealView = {
  id: string;
  at: string;
  mealType: (typeof MEAL_TYPES)[number];
  foodName: string;
  category: (typeof FOOD_CATEGORIES)[number];
  prep: (typeof PREP_STYLES)[number];
  offered: string | null;
  eaten: (typeof AMOUNTS_EATEN)[number];
  enjoyment: (typeof ENJOYMENT)[number];
  firstTime: boolean;
  allergen: string | null;
  reaction: (typeof REACTIONS)[number];
  reactionNotes: string | null;
  by: "Mom" | "Dad";
};

export const MILK_LABEL: Record<MilkType, string> = {
  BREAST_LEFT: "Nursed, left",
  BREAST_RIGHT: "Nursed, right",
  BREAST_BOTH: "Nursed, both sides",
  BOTTLE_BREASTMILK: "Bottle, breast milk",
  BOTTLE_FORMULA: "Bottle, formula",
  MIXED: "Bottle, mixed",
};

export const CATEGORY_LABEL: Record<MealView["category"], string> = {
  GRAIN: "Grains",
  VEGETABLE: "Vegetables",
  FRUIT: "Fruit",
  PROTEIN: "Protein",
  DAIRY: "Dairy",
  OTHER: "Other",
};

export const PREP_LABEL: Record<MealView["prep"], string> = {
  PUREE: "Purée",
  MASHED: "Mashed",
  SOFT_CHUNKS: "Soft pieces",
  FINGER_FOOD_BLW: "Finger food",
};

export const MEAL_LABEL: Record<MealView["mealType"], string> = {
  BREAKFAST: "Breakfast",
  LUNCH: "Lunch",
  DINNER: "Dinner",
  SNACK: "Snack",
};

export const EATEN_LABEL: Record<MealView["eaten"], string> = {
  NONE: "None",
  TASTED: "A taste",
  HALF: "Half",
  MOST: "Most",
  ALL: "All",
};

export const ENJOY_LABEL: Record<MealView["enjoyment"], string> = {
  LOVED: "Loved it",
  NEUTRAL: "Okay",
  DISLIKED: "Not keen",
};

export const REACTION_LABEL: Record<MealView["reaction"], string> = {
  NONE: "No reaction",
  MILD_RASH: "Mild rash",
  FUSSY_GAS: "Fussy or gassy",
  VOMITING: "Vomiting",
  OTHER: "Other",
};

export const TABS = [
  { value: "milk", label: "Milk" },
  { value: "solids", label: "Solids" },
  { value: "guide", label: "Guide" },
  { value: "tips", label: "Tips" },
] as const;
export type Tab = (typeof TABS)[number]["value"];
