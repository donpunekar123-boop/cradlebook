import { z } from "zod";

import { ALLERGENS } from "@/data/feeding-guide";

export const MILK_TYPES = ["BREAST_LEFT", "BREAST_RIGHT", "BREAST_BOTH", "BOTTLE_BREASTMILK", "BOTTLE_FORMULA", "MIXED"] as const;
export const MEAL_TYPES = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"] as const;
export const FOOD_CATEGORIES = ["FRUIT", "VEGETABLE", "GRAIN", "PROTEIN", "DAIRY", "OTHER"] as const;
export const PREP_STYLES = ["PUREE", "MASHED", "FINGER_FOOD_BLW", "SOFT_CHUNKS"] as const;
export const AMOUNTS_EATEN = ["NONE", "TASTED", "HALF", "MOST", "ALL"] as const;
export const ENJOYMENT = ["LOVED", "NEUTRAL", "DISLIKED"] as const;
export const REACTIONS = ["NONE", "MILD_RASH", "FUSSY_GAS", "VOMITING", "OTHER"] as const;
export const READINESS_KEYS = ["SITS_WITH_SUPPORT", "HEAD_CONTROL", "OPENS_MOUTH", "SWALLOWS", "BRINGS_TO_MOUTH", "GRASPS_OBJECTS"] as const;

export const isBreast = (t: (typeof MILK_TYPES)[number]) => t.startsWith("BREAST_");

const optText = (max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v ?? undefined),
    z.string().trim().max(max).optional(),
  );

/** An absolute instant (ISO 8601 with offset), not in the future, not absurdly old. */
const instant = z.iso
  .datetime({ offset: true, error: "Pick a time" })
  .transform((s) => new Date(s))
  .refine((d) => d.getTime() <= Date.now() + 5 * 60_000, "That time is in the future")
  .refine((d) => d.getTime() > Date.now() - 5 * 365 * 86_400_000, "Check the date");

export const milkFeedSchema = z
  .object({
    timestamp: instant,
    type: z.enum(MILK_TYPES),
    amountMl: z.number().min(1, "Check the amount").max(600, "Check the amount").optional().nullable(),
    durationMinutes: z.number().int().min(0).max(240, "Check the duration").optional().nullable(),
    notes: optText(500),
  })
  .refine((v) => isBreast(v.type) || v.amountMl != null, { message: "How much?", path: ["amountMl"] });

export const milkFeedPatchSchema = z.object({
  timestamp: instant.optional(),
  type: z.enum(MILK_TYPES).optional(),
  amountMl: z.number().min(1).max(600).nullable().optional(),
  durationMinutes: z.number().int().min(0).max(240).nullable().optional(),
  notes: optText(500).nullable(),
});

export const solidMealSchema = z.object({
  timestamp: instant,
  mealType: z.enum(MEAL_TYPES),
  foodName: z.string().trim().min(1, "Which food?").max(80),
  foodCategory: z.enum(FOOD_CATEGORIES),
  prepStyle: z.enum(PREP_STYLES),
  amountOffered: optText(40),
  amountEaten: z.enum(AMOUNTS_EATEN),
  enjoyment: z.enum(ENJOYMENT),
  allergenTag: z.enum(ALLERGENS).optional().nullable(),
  reaction: z.enum(REACTIONS).default("NONE"),
  reactionNotes: optText(500),
  notes: optText(500),
});

export const solidMealPatchSchema = solidMealSchema.partial();

export const readinessSchema = z.object({
  sign: z.enum(READINESS_KEYS),
  checked: z.boolean(),
});

export type MilkFeedInput = z.input<typeof milkFeedSchema>;
export type SolidMealInput = z.input<typeof solidMealSchema>;
