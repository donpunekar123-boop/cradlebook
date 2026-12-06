import type { AttachmentView } from "@/components/media/attachments";

export type HealthEntryView = {
  id: string;
  type: string;
  kind: string;
  at: string; // ISO
  title: string;
  temperatureC: number | null;
  description: string | null;
  details: { term: string; value: string }[];
  author: string | null;
  attachments: AttachmentView[];
  medication?: { current: boolean };
};
