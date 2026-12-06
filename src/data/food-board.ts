import type { AssetSlug } from "./assets-3d";

/**
 * The 3D "100 first foods" stamp board. Each tile is a vendored Fluent 3D food;
 * a logged first taste lands on the tile whose word appears earliest in its name
 * (so "Sweet potato" stamps Sweet potato, "Peanut butter" stamps Nuts).
 * Foods with no tile still count toward the hundred and are listed under the board.
 */
export type BoardTile = { slug: AssetSlug; label: string; words: string[] };

export const FOOD_BOARD: BoardTile[] = [
  // Fruit
  { slug: "avocado", label: "Avocado", words: ["avocado"] },
  { slug: "banana", label: "Banana", words: ["banana", "bananas", "kela"] },
  { slug: "red-apple", label: "Apple", words: ["apple", "apples", "seb"] },
  { slug: "pear", label: "Pear", words: ["pear", "pears", "nashpati"] },
  {
    slug: "peach",
    label: "Peach",
    words: ["peach", "peaches", "apricot", "apricots", "nectarine"],
  },
  { slug: "mango", label: "Mango", words: ["mango", "mangoes", "aam"] },
  {
    slug: "strawberry",
    label: "Strawberry",
    words: ["strawberry", "strawberries"],
  },
  {
    slug: "blueberries",
    label: "Blueberries",
    words: ["blueberry", "blueberries", "berries"],
  },
  { slug: "watermelon", label: "Watermelon", words: ["watermelon", "tarbooz"] },
  {
    slug: "melon",
    label: "Melon",
    words: ["melon", "cantaloupe", "honeydew", "kharbuja"],
  },
  {
    slug: "grapes",
    label: "Grapes",
    words: ["grape", "grapes", "raisin", "raisins"],
  },
  { slug: "cherries", label: "Cherries", words: ["cherry", "cherries"] },
  { slug: "kiwi", label: "Kiwi", words: ["kiwi", "kiwis"] },
  { slug: "pineapple", label: "Pineapple", words: ["pineapple"] },
  {
    slug: "tangerine",
    label: "Orange",
    words: ["orange", "oranges", "tangerine", "clementine", "mandarin", "santra"],
  },
  { slug: "lemon", label: "Lemon", words: ["lemon", "lime"] },
  { slug: "coconut", label: "Coconut", words: ["coconut", "nariyal"] },
  // Vegetables
  { slug: "carrot", label: "Carrot", words: ["carrot", "carrots", "gajar"] },
  {
    slug: "sweet-potato",
    label: "Sweet potato",
    words: ["sweet potato", "sweet potatoes", "shakarkandi", "yam"],
  },
  { slug: "potato", label: "Potato", words: ["potato", "potatoes", "aloo"] },
  {
    slug: "broccoli",
    label: "Broccoli",
    words: ["broccoli", "cauliflower", "gobi"],
  },
  {
    slug: "leafy-green",
    label: "Greens",
    words: ["spinach", "palak", "kale", "greens", "chard", "methi", "lettuce"],
  },
  {
    slug: "pea-pod",
    label: "Peas",
    words: ["pea", "peas", "matar", "green beans"],
  },
  { slug: "tomato", label: "Tomato", words: ["tomato", "tomatoes", "tamatar"] },
  {
    slug: "cucumber",
    label: "Cucumber",
    words: ["cucumber", "kheera", "zucchini", "courgette"],
  },
  {
    slug: "corn",
    label: "Corn",
    words: ["corn", "sweetcorn", "maize", "makki"],
  },
  {
    slug: "eggplant",
    label: "Aubergine",
    words: ["eggplant", "aubergine", "brinjal", "baingan"],
  },
  {
    slug: "bell-pepper",
    label: "Pepper",
    words: ["pepper", "peppers", "capsicum"],
  },
  { slug: "mushroom", label: "Mushroom", words: ["mushroom", "mushrooms"] },
  {
    slug: "onion",
    label: "Onion",
    words: ["onion", "onions", "leek", "leeks"],
  },
  { slug: "garlic", label: "Garlic", words: ["garlic"] },
  { slug: "ginger", label: "Ginger", words: ["ginger"] },
  { slug: "olive", label: "Olive", words: ["olive", "olives", "olive oil"] },
  // Grains
  { slug: "rice", label: "Rice", words: ["rice", "chawal"] },
  {
    slug: "curry-rice",
    label: "Khichdi",
    words: ["khichdi", "khichri", "curry", "biryani", "pulao"],
  },
  {
    slug: "bowl-with-spoon",
    label: "Porridge",
    words: ["porridge", "oat", "oats", "oatmeal", "cereal", "dalia", "suji", "semolina", "upma", "ragi"],
  },
  { slug: "bread", label: "Bread", words: ["bread", "toast"] },
  {
    slug: "flatbread",
    label: "Roti",
    words: ["roti", "chapati", "paratha", "naan", "flatbread", "pita"],
  },
  {
    slug: "pancakes",
    label: "Pancake",
    words: ["pancake", "pancakes", "dosa", "cheela", "chilla"],
  },
  // Protein
  { slug: "egg", label: "Egg", words: ["egg", "eggs", "omelette", "omelet"] },
  { slug: "chicken", label: "Chicken", words: ["chicken", "turkey"] },
  {
    slug: "fish",
    label: "Fish",
    words: ["fish", "salmon", "cod", "tuna", "sardine", "sardines", "mackerel"],
  },
  { slug: "shrimp", label: "Shrimp", words: ["shrimp", "prawn", "prawns"] },
  {
    slug: "beans",
    label: "Beans and lentils",
    words: ["bean", "beans", "lentil", "lentils", "dal", "daal", "chickpea", "chickpeas", "chana", "rajma", "hummus", "tofu"],
  },
  {
    slug: "peanuts",
    label: "Nuts",
    words: ["peanut", "peanuts", "almond", "almonds", "cashew", "walnut", "pistachio", "nut"],
  },
  // Dairy
  {
    slug: "milk",
    label: "Yogurt",
    words: ["yogurt", "yoghurt", "curd", "dahi", "kefir", "cow's milk", "milk"],
  },
  { slug: "cheese", label: "Cheese", words: ["cheese", "paneer", "ricotta"] },
  { slug: "butter", label: "Butter", words: ["butter", "ghee"] },
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const PATTERNS = FOOD_BOARD.map((t) => ({
  slug: t.slug,
  re: t.words.map((w) => new RegExp(`(^|[^a-z])${escape(w)}(?![a-z])`, "i")),
}));

/** The tile a food name belongs on, or null when the board has no tile for it. */
export function tileFor(name: string): AssetSlug | null {
  let best: { slug: AssetSlug; at: number; len: number } | null = null;
  for (const p of PATTERNS) {
    for (const re of p.re) {
      const m = re.exec(name);
      if (!m) continue;
      const at = m.index + m[1].length;
      const len = m[0].length - m[1].length;
      if (!best || at < best.at || (at === best.at && len > best.len)) best = { slug: p.slug, at, len };
    }
  }
  return best?.slug ?? null;
}
