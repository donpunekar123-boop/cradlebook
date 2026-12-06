/**
 * Feeding guide data. Every entry is grounded in WHO, AAP (HealthyChildren.org),
 * CDC or IAP (Indian Academy of Pediatrics) guidance and carries its source.
 * Edit with care: change a fact only when the cited page changes, and keep
 * `source` and `sourceUrl` accurate. No dosages, no supplements.
 */

export type Source = { source: string; sourceUrl: string };

export const SOURCES = {
  whoFeeding: {
    source: "WHO · Infant and young child feeding",
    sourceUrl: "https://www.who.int/news-room/fact-sheets/detail/infant-and-young-child-feeding",
  },
  iap2016: {
    source: "IAP · Infant and Young Child Feeding Guidelines 2016",
    sourceUrl: "https://www.indianpediatrics.net/aug2016/703.pdf",
  },
  cdcSolids: {
    source: "CDC · When, what and how to introduce solid foods",
    sourceUrl: "https://www.cdc.gov/infant-toddler-nutrition/foods-and-drinks/when-what-and-how-to-introduce-solid-foods.html",
  },
  cdcChoking: {
    source: "CDC · Choking hazards",
    sourceUrl: "https://www.cdc.gov/infant-toddler-nutrition/foods-and-drinks/choking-hazards.html",
  },
  cdcAvoid: {
    source: "CDC · Foods and drinks to avoid or limit",
    sourceUrl: "https://www.cdc.gov/infant-toddler-nutrition/foods-and-drinks/foods-and-drinks-to-avoid-or-limit.html",
  },
  cdcIron: {
    source: "CDC · Iron",
    sourceUrl: "https://www.cdc.gov/infant-toddler-nutrition/vitamins-minerals/iron.html",
  },
  cdcBreastMilk: {
    source: "CDC · Breast milk storage and preparation",
    sourceUrl: "https://www.cdc.gov/breastfeeding/breast-milk-preparation-and-storage/handling-breastmilk.html",
  },
  cdcFormula: {
    source: "CDC · Formula preparation and storage",
    sourceUrl: "https://www.cdc.gov/infant-toddler-nutrition/formula-feeding/preparation-and-storage.html",
  },
  cdcHowMuch: {
    source: "CDC · How much and how often to feed",
    sourceUrl: "https://www.cdc.gov/infant-toddler-nutrition/formula-feeding/how-much-and-how-often.html",
  },
  cdcCues: {
    source: "CDC · Signs your child is hungry or full",
    sourceUrl: "https://www.cdc.gov/infant-toddler-nutrition/mealtime/signs-your-child-is-hungry-or-full.html",
  },
  cdcBottle: {
    source: "CDC · Bottle feeding basics",
    sourceUrl: "https://www.cdc.gov/infant-toddler-nutrition/bottle-feeding/index.html",
  },
  aapSolids: {
    source: "AAP · Starting solid foods",
    sourceUrl: "https://www.healthychildren.org/English/ages-stages/baby/feeding-nutrition/Pages/Starting-Solid-Foods.aspx",
  },
  aapAllergens: {
    source: "AAP · When to introduce common food allergens",
    sourceUrl:
      "https://www.healthychildren.org/English/healthy-living/nutrition/Pages/when-to-introduce-egg-peanut-butter-and-other-common-food-allergens-to-your-baby-food-allergy-prevention-tips.aspx",
  },
  aapFoodAllergies: {
    source: "AAP · Food allergies in children",
    sourceUrl: "https://www.healthychildren.org/English/healthy-living/nutrition/Pages/Food-Allergies-in-Children.aspx",
  },
  aapFormulaAmount: {
    source: "AAP · Amount and schedule of formula feedings",
    sourceUrl:
      "https://www.healthychildren.org/English/ages-stages/baby/formula-feeding/Pages/Amount-and-Schedule-of-Formula-Feedings.aspx",
  },
  aapChoking: {
    source: "AAP · Choking prevention",
    sourceUrl: "https://www.healthychildren.org/English/health-issues/injuries-emergencies/Pages/Choking-Prevention.aspx",
  },
  aapBotulism: {
    source: "AAP · Botulism",
    sourceUrl: "https://www.healthychildren.org/English/health-issues/conditions/infections/Pages/Botulism.aspx",
  },
  aapJuice: {
    source: "AAP · Where we stand: fruit juice",
    sourceUrl: "https://www.healthychildren.org/English/healthy-living/nutrition/Pages/Where-We-Stand-Fruit-Juice.aspx",
  },
} as const satisfies Record<string, Source>;

// ───────────── Readiness for solids ─────────────

export type ReadinessSignKey =
  | "SITS_WITH_SUPPORT"
  | "HEAD_CONTROL"
  | "OPENS_MOUTH"
  | "SWALLOWS"
  | "BRINGS_TO_MOUTH"
  | "GRASPS_OBJECTS";

/** CDC's developmental signs of readiness; AAP lists the same core signs. */
export const READINESS_SIGNS: ({ key: ReadinessSignKey; label: string } & Source)[] = [
  { key: "SITS_WITH_SUPPORT", label: "Sits up alone or with a little support", ...SOURCES.cdcSolids },
  { key: "HEAD_CONTROL", label: "Holds head and neck steady", ...SOURCES.cdcSolids },
  { key: "OPENS_MOUTH", label: "Opens mouth when food is offered", ...SOURCES.cdcSolids },
  { key: "SWALLOWS", label: "Swallows food instead of pushing it back out", ...SOURCES.cdcSolids },
  { key: "BRINGS_TO_MOUTH", label: "Brings objects to mouth", ...SOURCES.cdcSolids },
  { key: "GRASPS_OBJECTS", label: "Tries to grasp small objects", ...SOURCES.cdcSolids },
];

export const READINESS_NOTE = {
  text: "Most babies are ready at about 6 months, and not before 4 months. Check with your pediatrician before starting.",
  ...SOURCES.cdcSolids,
};

// ───────────── Stages and portions ─────────────

export type StageKey = "6-8" | "9-11" | "12+";

export type Stage = {
  key: StageKey;
  label: string;
  fromMonths: number;
  texture: string;
  meals: string;
  amount: string;
} & Source;

/** IAP 2016, Table I, which follows WHO's complementary feeding guidance. */
export const STAGES: Stage[] = [
  {
    key: "6-8",
    label: "6–8 months",
    fromMonths: 6,
    texture: "Thick porridge and well-mashed foods",
    meals: "2–3 meals a day, plus frequent breastfeeds",
    amount: "Start with 2–3 tablespoons a meal and increase gradually",
    ...SOURCES.iap2016,
  },
  {
    key: "9-11",
    label: "9–11 months",
    fromMonths: 9,
    texture: "Finely chopped or mashed foods, and finger foods to pick up",
    meals: "3–4 meals a day, plus 1–2 snacks",
    amount: "About half of a 250 ml cup or bowl",
    ...SOURCES.iap2016,
  },
  {
    key: "12+",
    label: "12 months +",
    fromMonths: 12,
    texture: "Family foods, chopped or mashed if needed",
    meals: "3–4 meals a day, plus 1–2 snacks",
    amount: "Three-quarters to one 250 ml cup or bowl",
    ...SOURCES.iap2016,
  },
];

export const STAGE_NOTES: ({ text: string } & Source)[] = [
  {
    text: "If your baby is not breastfed, add 1–2 cups of milk and 1–2 extra meals a day.",
    ...SOURCES.iap2016,
  },
  {
    text: "Food should be thick enough to stay on a tilted spoon. Thin, watery porridge fills the baby up without enough energy.",
    ...SOURCES.iap2016,
  },
  {
    text: "Feed responsively: watch for hunger and fullness cues, and never force your baby to eat.",
    ...SOURCES.whoFeeding,
  },
];

export function stageForMonths(months: number): StageKey {
  if (months >= 12) return "12+";
  if (months >= 9) return "9-11";
  return "6-8";
}

// ───────────── What to give ─────────────

export type GuideFood = {
  name: string;
  aliases: string[];
  category: "FRUIT" | "VEGETABLE" | "GRAIN" | "PROTEIN" | "DAIRY";
  bestAge: string;
  /** How to prepare it at each stage; the serving size comes from the stage. */
  prep: Partial<Record<StageKey, string>>;
  why?: string;
  allergen?: Allergen;
} & Source;

export const GUIDE_FOODS: GuideFood[] = [
  {
    name: "Lentils (dal)",
    aliases: ["dal", "moong", "masoor", "khichdi"],
    category: "PROTEIN",
    bestAge: "From 6 months",
    prep: {
      "6-8": "Cook soft with rice and mash thick, about 2 parts cereal to 1 part dal. A little ghee or oil adds energy.",
      "9-11": "Thick, lightly mashed khichdi with soft lumps.",
      "12+": "From the family pot, before salt and chilli are added.",
    },
    why: "A plant source of iron. Serve with a vitamin C food to help absorb it.",
    ...SOURCES.iap2016,
  },
  {
    name: "Ragi (finger millet)",
    aliases: ["ragi", "millet", "nachni", "porridge"],
    category: "GRAIN",
    bestAge: "From 6 months",
    prep: {
      "6-8": "Cook into a thick porridge that stays on a tilted spoon. Sprouted or roasted flour works well. No sugar or jaggery.",
      "9-11": "Thicker porridge, or soft ragi dosa torn into strips.",
      "12+": "Porridge, dosa or roti with the family.",
    },
    why: "Home-made cereal porridges are the recommended first foods. IAP mentions sweetening; CDC advises no added sugar before age 2.",
    ...SOURCES.iap2016,
  },
  {
    name: "Oats",
    aliases: ["oatmeal", "porridge", "cereal"],
    category: "GRAIN",
    bestAge: "From 6 months",
    prep: {
      "6-8": "Cook well in water or the usual milk until thick and smooth.",
      "9-11": "Thicker, with mashed fruit stirred in.",
      "12+": "Regular oatmeal, cooled.",
    },
    why: "Iron-fortified infant cereals are a non-heme iron source.",
    ...SOURCES.cdcIron,
  },
  {
    name: "Avocado",
    aliases: ["butter fruit"],
    category: "FRUIT",
    bestAge: "From 6 months",
    prep: {
      "6-8": "Ripe and mashed smooth.",
      "9-11": "Mashed with soft lumps, or soft pieces no bigger than ½ inch.",
      "12+": "Soft pieces or spread on toast.",
    },
    ...SOURCES.aapChoking,
  },
  {
    name: "Sweet potato",
    aliases: ["shakarkandi", "yam"],
    category: "VEGETABLE",
    bestAge: "From 6 months",
    prep: {
      "6-8": "Steamed or baked until very soft, then mashed. Never raw.",
      "9-11": "Soft mashed with lumps, or soft cubes no bigger than ½ inch.",
      "12+": "Soft pieces from the family meal.",
    },
    why: "Contains vitamin C, which helps the body absorb iron from other foods.",
    ...SOURCES.cdcIron,
  },
  {
    name: "Banana",
    aliases: ["kela"],
    category: "FRUIT",
    bestAge: "From 6 months",
    prep: {
      "6-8": "Ripe and mashed smooth.",
      "9-11": "Mashed with lumps, or soft pieces no bigger than ½ inch.",
      "12+": "Soft pieces.",
    },
    ...SOURCES.aapChoking,
  },
  {
    name: "Egg",
    aliases: ["anda", "egg yolk"],
    category: "PROTEIN",
    bestAge: "From about 6 months, alongside other foods",
    prep: {
      "6-8": "Cooked through, then mashed fine and loosened with the usual milk.",
      "9-11": "Scrambled soft or hard-boiled and chopped small.",
      "12+": "Cooked through, cut into small pieces.",
    },
    why: "A common allergen that can be introduced with other first foods. A heme iron source.",
    allergen: "Egg",
    ...SOURCES.cdcSolids,
  },
  {
    name: "Yogurt (curd)",
    aliases: ["curd", "dahi", "yoghurt"],
    category: "DAIRY",
    bestAge: "From 6 months, plain only",
    prep: {
      "6-8": "Plain, pasteurized, no added sugar.",
      "9-11": "Plain, with mashed fruit stirred in.",
      "12+": "Plain, pasteurized.",
    },
    why: "A way to introduce dairy, a common allergen. Cow's milk as a drink waits until 12 months; skip unpasteurized dairy and added sugar.",
    allergen: "Dairy",
    ...SOURCES.aapAllergens,
  },
];

// ───────────── Foods to avoid under 1 ─────────────

export const AVOID_UNDER_ONE: ({ title: string; detail: string } & Source)[] = [
  {
    title: "Honey",
    detail: "No honey in any form, cooked or raw, before 12 months. It can cause infant botulism.",
    ...SOURCES.aapBotulism,
  },
  {
    title: "Cow's milk as a drink",
    detail: "Not before 12 months, as a drink or in place of breast milk or formula.",
    ...SOURCES.cdcAvoid,
  },
  {
    title: "Juice",
    detail: "No fruit juice before 12 months.",
    ...SOURCES.aapJuice,
  },
  {
    title: "Added sugar and salt",
    detail: "No added sugars or sugary drinks, and limit high-sodium foods.",
    ...SOURCES.cdcAvoid,
  },
  {
    title: "Choking hazards",
    detail:
      "Whole nuts, whole grapes and cherry tomatoes, popcorn, hard raw vegetables, spoonfuls of nut butter, large chunks of meat or cheese. Cut food to ½ inch or smaller.",
    ...SOURCES.cdcChoking,
  },
  {
    title: "Unpasteurized foods",
    detail: "No unpasteurized milk, yogurt, cheese or juice.",
    ...SOURCES.cdcAvoid,
  },
  {
    title: "High-mercury fish",
    detail: "Shark, swordfish, king mackerel, marlin, orange roughy, tilefish and bigeye tuna.",
    ...SOURCES.cdcAvoid,
  },
];

// ───────────── Allergens ─────────────

export const ALLERGENS = ["Egg", "Peanut", "Dairy", "Wheat", "Sesame", "Soy", "Fish", "Tree Nut"] as const;
export type Allergen = (typeof ALLERGENS)[number];

export const ALLERGEN_NOTE = {
  text: "Offer common allergens from around 6 months, one new food at a time. Once your baby tolerates one, keep it in the diet routinely. With severe eczema or an egg allergy, talk to your pediatrician first.",
  ...SOURCES.aapAllergens,
};

/** Common first foods for autocomplete, alongside the foods already logged. */
export const COMMON_FIRST_FOODS: { name: string; category: GuideFood["category"] | "OTHER"; allergen?: Allergen }[] = [
  ...GUIDE_FOODS.map((f) => ({ name: f.name, category: f.category, allergen: f.allergen })),
  { name: "Rice porridge", category: "GRAIN" },
  { name: "Khichdi", category: "GRAIN" },
  { name: "Wheat porridge (dalia)", category: "GRAIN", allergen: "Wheat" },
  { name: "Suji (semolina)", category: "GRAIN", allergen: "Wheat" },
  { name: "Apple, stewed", category: "FRUIT" },
  { name: "Pear, stewed", category: "FRUIT" },
  { name: "Papaya", category: "FRUIT" },
  { name: "Mango", category: "FRUIT" },
  { name: "Carrot, cooked", category: "VEGETABLE" },
  { name: "Pumpkin", category: "VEGETABLE" },
  { name: "Potato", category: "VEGETABLE" },
  { name: "Peas", category: "VEGETABLE" },
  { name: "Broccoli", category: "VEGETABLE" },
  { name: "Spinach", category: "VEGETABLE" },
  { name: "Chicken", category: "PROTEIN" },
  { name: "Fish", category: "PROTEIN", allergen: "Fish" },
  { name: "Paneer", category: "DAIRY", allergen: "Dairy" },
  { name: "Tofu", category: "PROTEIN", allergen: "Soy" },
  { name: "Peanut butter, thinned", category: "PROTEIN", allergen: "Peanut" },
  { name: "Tahini, thinned", category: "OTHER", allergen: "Sesame" },
  { name: "Almond butter, thinned", category: "PROTEIN", allergen: "Tree Nut" },
];

export const FIRST_FOODS_GOAL = 100;

// ───────────── Milk ─────────────

export const ML_PER_OZ = 29.5735;
export const BOTTLE_PRESETS_ML = [60, 90, 120, 150, 180];
export const BOTTLE_PRESETS_OZ = [2, 3, 4, 5, 6];

export const DISCLAIMER =
  "General, evidence-based references from WHO, AAP, CDC and IAP. Your pediatrician knows your child best; follow their advice.";
