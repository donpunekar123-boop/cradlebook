"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  AudioError,
  createLetter,
  deleteAudio,
  deleteLetter,
  readLetter,
  saveAudio,
  saveTooth,
  updateAudio,
} from "@/lib/keepsakes";
import { getChild, requireViewer } from "@/lib/session";
import { audioMetaSchema, audioPatchSchema, letterSchema, toothSchema, type LetterInput, type ToothInput } from "@/lib/validation/keepsakes";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

async function context() {
  const [viewer, child] = await Promise.all([requireViewer(), getChild()]);
  if (!child) throw new Error("No profile yet");
  return { viewer, childId: child.id };
}
const done = () => revalidatePath("/", "layout");
const firstError = (e: z.ZodError) => Object.values(z.flattenError(e).fieldErrors).flat().find(Boolean) ?? "Check the details";

export async function logTooth(input: ToothInput): Promise<Result> {
  const { viewer, childId } = await context();
  const v = toothSchema.safeParse(input);
  if (!v.success) return { ok: false, error: String(firstError(v.error)) };
  const t = await saveTooth(childId, viewer, v.data);
  done();
  return { ok: true, id: t.id };
}

export async function uploadRecording(form: FormData): Promise<Result> {
  const { viewer, childId } = await context();
  const file = form.get("file");
  if (!(file instanceof File)) return { ok: false, error: "Record something first" };
  const meta = audioMetaSchema.safeParse(Object.fromEntries([...form.entries()].filter(([k]) => k !== "file")));
  if (!meta.success) return { ok: false, error: String(firstError(meta.error)) };
  try {
    const r = await saveAudio(childId, viewer, file, meta.data);
    done();
    return { ok: true, id: r.id };
  } catch (e) {
    if (e instanceof AudioError) return { ok: false, error: e.message };
    throw e;
  }
}

export async function renameRecording(id: string, title: string): Promise<Result> {
  const { childId } = await context();
  const v = audioPatchSchema.safeParse({ title });
  if (!v.success) return { ok: false, error: "Give it a title" };
  const r = await updateAudio(childId, String(id), v.data);
  if (!r) return { ok: false, error: "Not found" };
  done();
  return { ok: true };
}

export async function removeRecording(id: string): Promise<Result> {
  const { childId } = await context();
  if (!(await deleteAudio(childId, String(id)))) return { ok: false, error: "Not found" };
  done();
  return { ok: true };
}

export async function writeLetter(input: LetterInput): Promise<Result> {
  const { viewer, childId } = await context();
  const v = letterSchema.safeParse(input);
  if (!v.success) return { ok: false, error: String(firstError(v.error)) };
  const l = await createLetter(childId, viewer, v.data);
  done();
  return { ok: true, id: l.id };
}

/** Open a sealed letter early. Nothing is changed; it stays sealed. */
export async function peekLetter(id: string): Promise<{ ok: true; body: string } | { ok: false; error: string }> {
  const { childId } = await context();
  const l = await readLetter(childId, String(id));
  return l ? { ok: true, body: l.body } : { ok: false, error: "Not found" };
}

export async function removeLetter(id: string): Promise<Result> {
  const { viewer, childId } = await context();
  if (!(await deleteLetter(childId, viewer, String(id)))) return { ok: false, error: "Only the parent who wrote it can delete it" };
  done();
  return { ok: true };
}
