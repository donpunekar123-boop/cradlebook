/**
 * The 20 primary teeth. Eruption windows are the American Dental Association's
 * "Primary Tooth Development" chart; teething guidance is the AAP's. Left and
 * right are the child's own, as a dentist charts them.
 */

import type { Source } from "@/data/feeding-guide";
import type { Pronouns } from "@/lib/pronouns";

export const ADA_CHART: Source = {
  source: "ADA · Primary tooth development",
  sourceUrl: "https://www.mouthhealthy.org/all-topics-a-z/eruption-charts",
};
export const AAP_TEETHING: Source = {
  source: "AAP · When does teething start?",
  sourceUrl: "https://www.healthychildren.org/English/ages-stages/baby/teething-tooth-care/Pages/Teething-4-to-7-Months.aspx",
};

export type Arch = "UPPER" | "LOWER";
export type Side = "LEFT" | "RIGHT";
export type ToothType = "CENTRAL" | "LATERAL" | "CANINE" | "FIRST_MOLAR" | "SECOND_MOLAR";

/** Front to back. */
export const TOOTH_TYPES: ToothType[] = ["CENTRAL", "LATERAL", "CANINE", "FIRST_MOLAR", "SECOND_MOLAR"];

const TYPE_NAME: Record<ToothType, string> = {
  CENTRAL: "central incisor",
  LATERAL: "lateral incisor",
  CANINE: "canine",
  FIRST_MOLAR: "first molar",
  SECOND_MOLAR: "second molar",
};

/** ADA, months. */
const ERUPTS: Record<Arch, Record<ToothType, [number, number]>> = {
  UPPER: { CENTRAL: [8, 12], LATERAL: [9, 13], CANINE: [16, 22], FIRST_MOLAR: [13, 19], SECOND_MOLAR: [25, 33] },
  LOWER: { CENTRAL: [6, 10], LATERAL: [10, 16], CANINE: [17, 23], FIRST_MOLAR: [14, 18], SECOND_MOLAR: [23, 31] },
};

export type Tooth = {
  code: string;
  arch: Arch;
  side: Side;
  type: ToothType;
  /** "Lower central incisor" (see toothName for the side) */
  name: string;
  erupts: [number, number];
};

export const TEETH: Tooth[] = (["UPPER", "LOWER"] as const).flatMap((arch) =>
  (["RIGHT", "LEFT"] as const).flatMap((side) =>
    TOOTH_TYPES.map((type) => ({
      code: `${arch}_${type}_${side}`,
      arch,
      side,
      type,
      name: `${arch === "UPPER" ? "Upper" : "Lower"} ${TYPE_NAME[type]}`,
      erupts: ERUPTS[arch][type],
    })),
  ),
);

export const TOOTH_BY_CODE = new Map(TEETH.map((t) => [t.code, t]));

/** "Lower central incisor, her left" */
export const toothName = (t: Tooth, p: Pronouns) => `${t.name}, ${p.their} ${t.side.toLowerCase()}`;

export const TEETHING_TIPS: ({ title: string; points: string[]; urgent?: string } & Source)[] = [
  {
    title: "What teething looks like",
    points: [
      "Teething usually starts by about 4 to 7 months; timing varies a lot.",
      "The front teeth usually come first, then the first molars, then the canines.",
      "Swollen, tender gums, drooling, wanting to chew, mild fussiness, and sometimes a slight rise in temperature.",
    ],
    urgent: "A fever over 38.3 °C (101 °F) is probably not from teething. Call your pediatrician.",
    ...AAP_TEETHING,
  },
  {
    title: "What helps, and what to skip",
    points: [
      "Gently rub the gums with a clean finger.",
      "A firm rubber teething ring. Frozen teethers get too hard.",
      "Skip numbing gels, homeopathic teething tablets and amber necklaces.",
    ],
    ...AAP_TEETHING,
  },
  {
    title: "The first dentist visit",
    points: [
      "Within 6 months of the first tooth, and no later than the first birthday.",
      "Brush new teeth with a soft brush and a rice-grain smear of fluoride toothpaste.",
    ],
    ...AAP_TEETHING,
  },
];
