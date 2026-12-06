import type { AttachmentView } from "@/components/media/attachments";
import type { DoseState } from "@/lib/vaccines";

export type DoseView = {
  id: string;
  name: string;
  dose: string;
  window?: string;
  due: string; // yyyy-mm-dd
  dueLabel: string;
  state: DoseState;
  administeredAt?: string; // yyyy-mm-dd
  givenLabel?: string;
  clinicName?: string;
  batchNumber?: string;
  notes?: string;
  attachments: AttachmentView[];
};

export type VisitView = {
  key: string;
  age: string;
  dueLabel: string;
  state: "done" | "overdue" | "due" | "upcoming";
  doses: DoseView[];
};
