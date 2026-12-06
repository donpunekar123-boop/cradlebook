/**
 * Feeding tips. Every card cites WHO, AAP (HealthyChildren.org), CDC or IAP.
 * Points are short paraphrases of the cited page; add nothing the page
 * doesn't say.
 */

import { SOURCES, type Source } from "@/data/feeding-guide";

export type Tip = {
  id: string;
  title: string;
  points: string[];
  /** Optional two-column comparison, shown side by side. */
  compare?: { left: { title: string; points: string[] }; right: { title: string; points: string[] } };
  /** A line that matters for safety, shown with emphasis. */
  urgent?: string;
} & Source;

export type TipGroup = { key: string; title: string; tips: Tip[] };

export const TIP_GROUPS: TipGroup[] = [
  {
    key: "solids",
    title: "Starting solids",
    tips: [
      {
        id: "choking-signs",
        title: "Signs of choking",
        points: [
          "Pushing food out or dribbling it while learning to eat is normal.",
          "Choking needs help right away: the baby can't breathe, gasps or wheezes, can't cry or make a sound, turns bluish, or goes limp.",
          "A first aid and infant CPR course prepares you for this before it happens.",
        ],
        urgent: "If your baby can't breathe, cry or make a sound, call emergency services.",
        ...SOURCES.aapChoking,
      },
      {
        id: "safe-setup",
        title: "A safe setup for every meal",
        points: [
          "Seat your baby upright in a high chair, and stay close the whole time.",
          "Cut or mash food; pieces no bigger than ½ inch.",
          "No eating in the car seat or stroller.",
          "Keep meals calm and unhurried.",
        ],
        ...SOURCES.cdcChoking,
      },
      {
        id: "allergens",
        title: "Introducing common allergens",
        points: [
          "From around 6 months, offer common allergens like egg, peanut, dairy and sesame. Delaying them may raise the risk of allergy.",
          "One new food at a time, waiting at least a day before the next.",
          "Thin peanut butter into cereal, fruit purée or yogurt. Never whole nuts.",
          "Once a food is tolerated, keep it in the diet routinely.",
        ],
        urgent: "Severe eczema or an egg allergy: talk to your pediatrician before peanut.",
        ...SOURCES.aapAllergens,
      },
      {
        id: "one-at-a-time",
        title: "One new food at a time",
        points: [
          "Introduce single-ingredient foods one at a time, 3 to 5 days apart, so you can spot a reaction.",
          "Rash, vomiting or diarrhea after a new food is worth noting and telling your pediatrician.",
        ],
        ...SOURCES.cdcSolids,
      },
      {
        id: "refusal",
        title: "When a food is refused",
        points: [
          "Wariness of new foods is normal. Offer the same food again on other days.",
          "Feed responsively: let your baby decide how much; never force-feed.",
          "Encourage self-feeding as soon as your baby can.",
        ],
        ...SOURCES.iap2016,
      },
    ],
  },
  {
    key: "milk",
    title: "Milk and rhythm",
    tips: [
      {
        id: "milk-first",
        title: "Milk stays the main food in year one",
        points: [
          "Breast milk alone is recommended for about the first 6 months.",
          "Solids add to breast milk or formula through the first year; they don't replace it.",
          "Breastfeeding can continue to 2 years and beyond.",
        ],
        ...SOURCES.whoFeeding,
      },
      {
        id: "paced-bottle",
        title: "Paced bottle feeding",
        points: [
          "Hold your baby upright and the bottle at an angle, so milk flows only with sucking.",
          "Allow breaks.",
          "Stop at the first signs of fullness, even if the bottle isn't empty.",
          "Never prop the bottle or push to finish.",
        ],
        ...SOURCES.cdcBottle,
      },
      {
        id: "cues",
        title: "Hunger and fullness cues",
        compare: {
          left: {
            title: "Hungry",
            points: [
              "Hands to mouth",
              "Turns toward breast or bottle",
              "Smacks or licks lips",
              "Clenched hands",
              "Later: reaches for food, opens mouth for the spoon",
            ],
          },
          right: {
            title: "Full",
            points: [
              "Closes mouth",
              "Turns head away",
              "Relaxes hands",
              "Later: pushes food away",
            ],
          },
        },
        points: [],
        ...SOURCES.cdcCues,
      },
      {
        id: "how-much",
        title: "How much formula",
        points: [
          "First days: 1–2 oz (30–60 ml) every 2 to 3 hours.",
          "By about 6 months: 6–8 oz (180–240 ml) at 4 to 5 feeds a day.",
          "Roughly 2½ oz (75 ml) per pound of body weight a day, and on average no more than 32 oz (960 ml).",
          "Follow your baby's cues; amounts vary from day to day.",
        ],
        ...SOURCES.aapFormulaAmount,
      },
      {
        id: "breast-milk-storage",
        title: "Storing breast milk",
        points: [
          "Room temperature (up to 25°C / 77°F): up to 4 hours.",
          "Fridge: up to 4 days.",
          "Freezer: best within 6 months, up to 12 months.",
          "Thawed: use within 24 hours in the fridge, or 2 hours once warmed. Never refreeze.",
          "Leftovers: use within 2 hours after the feed ends.",
        ],
        ...SOURCES.cdcBreastMilk,
      },
      {
        id: "formula-storage",
        title: "Prepared formula",
        points: [
          "Use within 2 hours of making it, and within 1 hour of starting the feed.",
          "Not started within 2 hours? Refrigerate and use within 24 hours.",
          "Throw away what's left in the bottle.",
          "Most opened tins must be used within 1 month.",
        ],
        ...SOURCES.cdcFormula,
      },
    ],
  },
  {
    key: "everyday",
    title: "Everyday",
    tips: [
      {
        id: "iron-c",
        title: "Pair iron with vitamin C",
        points: [
          "Iron: meat, fish, poultry, egg; and dal, beans, tofu, leafy greens, iron-fortified cereal.",
          "Vitamin C helps the body absorb iron: citrus, tomato, broccoli, berries, papaya, sweet potato.",
          "Dal with tomato, or cereal with papaya, does both in one bowl.",
        ],
        ...SOURCES.cdcIron,
      },
      {
        id: "self-feeding",
        title: "Let them make a mess",
        points: [
          "Encourage self-feeding, even when it gets messy.",
          "Move on to lumpy textures by 9–10 months.",
          "Thick, energy-dense food: a little ghee or oil helps.",
        ],
        ...SOURCES.iap2016,
      },
      {
        id: "water",
        title: "Water and drinks",
        points: [
          "Once solids start, small sips of water are fine, up to about 1 cup (240 ml) a day before 12 months.",
          "No juice before 12 months.",
        ],
        ...SOURCES.aapSolids,
      },
      {
        id: "travel",
        title: "Feeding on the go",
        points: [
          "Expressed milk keeps up to 24 hours in an insulated cooler with ice packs.",
          "Once warmed or thawed, use it within 2 hours.",
          "Never refreeze thawed milk."
        ],
        ...SOURCES.cdcBreastMilk,
      },
    ],
  },
];
