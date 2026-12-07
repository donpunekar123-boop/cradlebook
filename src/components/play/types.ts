import type { Pillar } from "@/data/dev-sources";

export const PLAY_TABS = [
  { value: "today", label: "Today" },
  { value: "milestones", label: "Milestones" },
  { value: "passport", label: "Passport" },
  { value: "shelf", label: "Toy shelf" },
] as const;
export type PlayTab = (typeof PLAY_TABS)[number]["value"];

export type ParentLabel = "Mom" | "Dad";
export type EnjoymentValue = "LOVED" | "CURIOUS" | "NEUTRAL" | "TIRED";

export const ENJOYMENT_OPTIONS: { value: EnjoymentValue; label: string }[] = [
  { value: "LOVED", label: "Loved it" },
  { value: "CURIOUS", label: "Curious" },
  { value: "NEUTRAL", label: "Okay" },
  { value: "TIRED", label: "Tired" },
];
export const enjoymentLabel = (e: EnjoymentValue) => ENJOYMENT_OPTIONS.find((o) => o.value === e)!.label;

export type SessionView = {
  id: string;
  activityId: string;
  at: string;
  enjoyment: EnjoymentValue;
  whatLitHerUp: string | null;
  everydayCue: string | null;
  by: ParentLabel;
};

export type MilestoneStateValue = "NOT_YET" | "EMERGING" | "OBSERVED";

export type ProgressView = {
  code: string;
  status: MilestoneStateValue;
  observedDate: string | null;
  photoId: string | null;
  audio: { id: string; title: string } | null;
  notes: string | null;
  by: ParentLabel;
};

export type ToyStatusValue = "ON_SHELF" | "STORED" | "OUTGROWN";

export type ToyView = {
  id: string;
  name: string;
  brandOrSource: string | null;
  pillar: Pillar;
  ageRangeMonths: string;
  status: ToyStatusValue;
  lastRotatedAt: string | null;
  notes: string | null;
};
