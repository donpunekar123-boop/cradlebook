/**
 * Sources for the Play section (activities, milestones, monthly transitions).
 * Only CDC ("Learn the Signs. Act Early."), AAP (HealthyChildren.org) and
 * Pathways.org. Every URL was checked when it was added; keep them accurate.
 */
import type { Source } from "@/data/feeding-guide";

export type { Source };

const cdc = (slug: string, label: string): Source => ({
  source: `CDC · Milestones by ${label}`,
  sourceUrl: `https://www.cdc.gov/act-early/milestones/${slug}.html`,
});
const aap = (path: string, title: string): Source => ({
  source: `AAP · ${title}`,
  sourceUrl: `https://www.healthychildren.org/English/ages-stages/${path}`,
});

export const DEV_SOURCES = {
  cdc2: cdc("2-months", "2 months"),
  cdc4: cdc("4-months", "4 months"),
  cdc6: cdc("6-months", "6 months"),
  cdc9: cdc("9-months", "9 months"),
  cdc12: cdc("1-year", "1 year"),
  cdc15: cdc("15-months", "15 months"),
  cdc18: cdc("18-months", "18 months"),
  cdcIndex: { source: "CDC · Developmental milestones", sourceUrl: "https://www.cdc.gov/act-early/milestones/index.html" },

  aapTummy: aap("baby/sleep/Pages/Back-to-Sleep-Tummy-to-Play.aspx", "Back to sleep, tummy to play"),
  aapSocial0to3: aap("baby/Pages/Emotional-and-Social-Development-Birth-to-3-Months.aspx", "Emotional and social development, birth to 3 months"),
  aapMonth1: aap("baby/Pages/Developmental-Milestones-1-Month.aspx", "Developmental milestones, 1 month"),
  aapMonth3: aap("baby/Pages/Developmental-Milestones-3-Months.aspx", "Developmental milestones, 3 months"),
  aapMove4to7: aap("baby/Pages/Movement-4-to-7-Months.aspx", "Movement, 4 to 7 months"),
  aapMove8to12: aap("baby/Pages/Movement-8-to-12-Months.aspx", "Movement, 8 to 12 months"),
  aapCog4to7: aap("baby/Pages/Cognitive-Development-4-to-7-Months.aspx", "Cognitive development, 4 to 7 months"),
  aapCog8to12: aap("baby/Pages/Cognitive-Development-8-to-12-Months.aspx", "Cognitive development, 8 to 12 months"),
  aapLang4to7: aap("baby/Pages/Language-Development-4-to-7-Months.aspx", "Language development, 4 to 7 months"),
  aapLang8to12: aap("baby/Pages/Language-Development-8-to-12-Months.aspx", "Language development, 8 to 12 months"),
  aapHearing: aap("baby/Pages/Hearing-and-Making-Sounds.aspx", "Hearing and making sounds"),
  aapLang1y: aap("toddler/Pages/Language-Development-1-Year-Olds.aspx", "Language development, 1 year olds"),
  aapEmo1y: aap("toddler/Pages/Emotional-Development-1-Year-Olds.aspx", "Emotional development, 1 year olds"),
  aapTeething: aap("baby/teething-tooth-care/Pages/Teething-Pain.aspx", "Teething pain"),

  pwMilestones: { source: "Pathways.org · Milestones", sourceUrl: "https://pathways.org/all-ages/milestones/" },
  pwSensory: { source: "Pathways.org · Sensory development", sourceUrl: "https://pathways.org/topics-of-development/sensory/" },
  pwTummy: { source: "Pathways.org · Tummy time", sourceUrl: "https://pathways.org/topics-of-development/tummy-time/" },
  pwMotor: { source: "Pathways.org · Motor skills", sourceUrl: "https://pathways.org/topics-of-development/motor-skills/" },
  pwComm: { source: "Pathways.org · Communication", sourceUrl: "https://pathways.org/topics-of-development/communication/" },
  pwPlay: { source: "Pathways.org · Play", sourceUrl: "https://pathways.org/topics-of-development/play/" },
} satisfies Record<string, Source>;

export const PILLARS = ["PHYSICAL_MOTOR", "COGNITIVE_LANGUAGE", "SENSORY_CREATIVITY", "SOCIO_EMOTIONAL"] as const;
export type Pillar = (typeof PILLARS)[number];

export const PILLAR_LABEL: Record<Pillar, string> = {
  PHYSICAL_MOTOR: "Physical & motor",
  COGNITIVE_LANGUAGE: "Cognitive & language",
  SENSORY_CREATIVITY: "Sensory & creativity",
  SOCIO_EMOTIONAL: "Socio-emotional",
};

/** Short form for badges. */
export const PILLAR_SHORT: Record<Pillar, string> = {
  PHYSICAL_MOTOR: "Motor",
  COGNITIVE_LANGUAGE: "Language",
  SENSORY_CREATIVITY: "Sensory",
  SOCIO_EMOTIONAL: "Social",
};

export const PILLAR_ASSET = {
  PHYSICAL_MOTOR: "soccer-ball",
  COGNITIVE_LANGUAGE: "puzzle-piece",
  SENSORY_CREATIVITY: "artist-palette",
  SOCIO_EMOTIONAL: "teddy-bear",
} as const satisfies Record<Pillar, string>;
