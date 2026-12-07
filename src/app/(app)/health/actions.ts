"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { getChild, requireViewer } from "@/lib/session";
import { deleteMedia, saveUploads, uploadsFrom } from "@/lib/uploads";

export type AttachState = { ok?: boolean; error?: string; message?: string };

async function context() {
  const [viewer, child] = await Promise.all([requireViewer(), getChild()]);
  if (!child) throw new Error("No profile yet");
  return { viewer, child };
}
const done = () => revalidatePath("/", "layout");

/** Attach files to a health entry or a vaccine dose of hers. */
export async function attachFiles(_: AttachState, form: FormData): Promise<AttachState> {
  const { viewer, child } = await context();
  const target = String(form.get("target") ?? "");
  const id = String(form.get("id") ?? "");
  const owned =
    target === "health"
      ? await db.healthLog.findFirst({ where: { id, childId: child.id }, select: { id: true } })
      : target === "vaccine"
        ? await db.vaccineRecord.findFirst({ where: { id, childId: child.id }, select: { id: true } })
        : null;
  if (!owned) return { error: "Not found" };
  const { prepared, error } = await uploadsFrom(form);
  if (error) return { error };
  if (!prepared.length) return { error: "Choose a file first" };
  const saved = await saveUploads(prepared, {
    childId: child.id,
    authorId: viewer.id,
    link: target === "health" ? { healthLogId: id } : { vaccineRecordId: id },
  });
  if (saved.error) return { error: saved.error };
  done();
  return { ok: true, message: prepared.length === 1 ? "File attached" : `${prepared.length} files attached` };
}

export async function removeAttachment(mediaId: string) {
  const { child } = await context();
  const item = await db.mediaItem.findFirst({ where: { id: mediaId, childId: child.id, source: "UPLOAD" }, select: { id: true } });
  if (!item) return;
  await deleteMedia([item.id]);
  done();
}

export async function finishMedication(id: string) {
  const { child } = await context();
  const now = new Date();
  await db.healthLog.updateMany({
    where: { id, childId: child.id, type: "MEDICATION", endDate: null },
    data: { endDate: new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) },
  });
  done();
}

/** Deletes the entry and the files attached only to it. */
export async function deleteHealthEntry(id: string) {
  const { child } = await context();
  const log = await db.healthLog.findFirst({
    where: { id, childId: child.id },
    select: { attachments: { select: { id: true, _count: { select: { healthLogs: true, vaccineDoses: true, milestones: true } } } } },
  });
  if (!log) return;
  const orphaned = log.attachments
    .filter((a) => a._count.healthLogs + a._count.vaccineDoses + a._count.milestones === 1)
    .map((a) => a.id);
  await db.healthLog.delete({ where: { id } });
  await deleteMedia(orphaned);
  done();
}
