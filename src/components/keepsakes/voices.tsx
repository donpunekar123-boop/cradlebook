"use client";

import { Loader2, Mic, Pause, Play, Square, Trash2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "@/lib/toast";

import { removeRecording, uploadRecording } from "@/app/(app)/keepsakes/actions";
import { Chips } from "@/components/feeding/shared";
import { Button } from "@/components/ui/button";
import { Asset3D } from "@/components/visual/asset-3d";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { usePronouns } from "@/components/profile/pronouns-context";
import { cap } from "@/lib/pronouns";
import { useSubmitTransition } from "@/lib/use-submit-guard";

export type VoiceView = {
  id: string;
  title: string;
  category: Category;
  recordedAt: string;
  date: string; // "16 Jul 2026"
  age: string; // "5 months, 2 days"
  seconds: number;
  by: "Mom" | "Dad";
  notes: string | null;
};

type Category = "LAUGH" | "COO" | "FIRST_WORD" | "LULLABY" | "OTHER";
export const CATEGORY_LABEL: Record<Category, string> = {
  LAUGH: "Laugh",
  COO: "Coo",
  FIRST_WORD: "First word",
  LULLABY: "Lullaby",
  OTHER: "Other",
};
const CATEGORIES = (Object.keys(CATEGORY_LABEL) as Category[]).map((value) => ({ value, label: CATEGORY_LABEL[value] }));

const MAX_SECONDS = 10 * 60;
const BARS = 7;

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** The first container this browser can record: WebM/Opus on Chrome and Firefox, MP4/AAC on Safari. */
function pickMime() {
  if (typeof MediaRecorder === "undefined") return null;
  return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
}

export function Voices({ recordings }: { recordings: VoiceView[] }) {
  const pro = usePronouns();
  const reduce = useReducedMotion();
  return (
    <div className="grid gap-12">
      <div className="flex flex-col items-center gap-2 text-center">
        <motion.div
          animate={reduce ? undefined : { y: [0, -6, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        >
          <Asset3D name="studio-microphone" size={72} />
        </motion.div>
        <Recorder />
      </div>

      {recordings.length > 0 ? (
        <section aria-labelledby="voices-list">
          <h2 id="voices-list" className="mb-4 font-serif text-title">
            {cap(pro.their)} voice
          </h2>
          <ul className="grid gap-3">
            {recordings.map((r) => (
              <VoiceCard key={r.id} v={r} />
            ))}
          </ul>
        </section>
      ) : (
        <p className="border-t border-hairline pt-6 text-sm text-muted-foreground">{cap(pro.their)} laughs and first words will gather here.</p>
      )}
    </div>
  );
}

// ───────────── recorder ─────────────

type Live = { mr: MediaRecorder; stream: MediaStream; ctx: AudioContext; raf: number; chunks: Blob[] };

function release(ref: { current: Live | null }) {
  const r = ref.current;
  if (!r) return;
  cancelAnimationFrame(r.raf);
  r.stream.getTracks().forEach((t) => t.stop());
  void r.ctx.close().catch(() => {});
  ref.current = null;
}

type Phase =
  | { name: "idle" }
  | { name: "recording"; started: number }
  | { name: "review"; blob: Blob; url: string; seconds: number; at: string };

function Recorder() {
  const pro = usePronouns();
  const [phase, setPhase] = useState<Phase>({ name: "idle" });
  const [levels, setLevels] = useState<number[]>(() => Array(BARS).fill(0.08));
  const [elapsed, setElapsed] = useState(0);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("LAUGH");
  const [pending, start] = useSubmitTransition();
  const rec = useRef<Live | null>(null);
  const [unsupported, setUnsupported] = useState(false);

  // Release the microphone if the page goes away mid-recording.
  useEffect(() => () => release(rec), []);
  const teardown = () => release(rec);

  async function begin() {
    const mime = pickMime();
    if (mime === null || !navigator.mediaDevices?.getUserMedia) return setUnsupported(true);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } });
    } catch {
      toast.error("Allow the microphone to record");
      return;
    }
    const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    const started = Date.now();
    const chunks: Blob[] = [];
    mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    mr.onstop = () => {
      const seconds = Math.max(1, Math.round((Date.now() - started) / 1000));
      const blob = new Blob(chunks, { type: mr.mimeType || mime || "audio/webm" });
      teardown();
      setPhase({ name: "review", blob, url: URL.createObjectURL(blob), seconds, at: new Date(started).toISOString() });
    };

    let last = 0;
    const tick = (t: number) => {
      if (!rec.current) return;
      if (t - last > 70) {
        last = t;
        analyser.getByteFrequencyData(data);
        const step = Math.floor(data.length / BARS);
        setLevels(Array.from({ length: BARS }, (_, i) => Math.max(0.08, data[i * step + 1] / 255)));
        const s = (Date.now() - started) / 1000;
        setElapsed(s);
        if (s >= MAX_SECONDS) mr.stop();
      }
      rec.current.raf = requestAnimationFrame(tick);
    };
    rec.current = { mr, stream, ctx, raf: requestAnimationFrame(tick), chunks };
    mr.start(1000);
    setElapsed(0);
    setPhase({ name: "recording", started });
  }

  function discard() {
    if (phase.name === "review") URL.revokeObjectURL(phase.url);
    setPhase({ name: "idle" });
    setTitle("");
  }

  function save() {
    if (phase.name !== "review") return;
    const ext = phase.blob.type.includes("mp4") ? "m4a" : phase.blob.type.includes("ogg") ? "ogg" : "webm";
    const fd = new FormData();
    fd.set("file", new File([phase.blob], `recording.${ext}`, { type: phase.blob.type }));
    fd.set("title", title.trim() || CATEGORY_LABEL[category]);
    fd.set("category", category);
    fd.set("recordedAt", phase.at);
    fd.set("durationSeconds", String(phase.seconds));
    start(async () => {
      const r = await uploadRecording(fd);
      if (!r.ok) return void toast.error(r.error);
      toast(`Saved to ${pro.their} voices`);
      discard();
    });
  }

  if (unsupported) return <p className="text-sm text-muted-foreground">This browser cannot record audio. Try Safari or Chrome.</p>;

  if (phase.name === "review") {
    return (
      <div className="mt-4 grid w-full max-w-md gap-4 text-left">
        <audio src={phase.url} controls className="w-full" />
        <label className="block">
          <span className="mb-2 block text-label font-medium">Title</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="First belly laugh"
            maxLength={80}
            className="h-11 w-full rounded-lg border border-input bg-surface px-3"
          />
        </label>
        <Chips label="Kind" value={category} onChange={(v) => setCategory(v ?? "OTHER")} options={CATEGORIES} />
        <div className="flex gap-3">
          <Button type="button" onClick={save} disabled={pending} className="h-12 flex-1 rounded-full">
            {pending && <Loader2 className="animate-spin" strokeWidth={1.5} />}
            Save, {clock(phase.seconds)}
          </Button>
          <Button type="button" variant="ghost" onClick={discard} disabled={pending} className="h-12 rounded-full">
            Discard
          </Button>
        </div>
      </div>
    );
  }

  const recording = phase.name === "recording";
  return (
    <div className="mt-2 grid justify-items-center gap-4">
      <div aria-hidden className="flex h-10 items-center gap-1.5">
        {levels.map((l, i) => (
          // A full-height bar scaled on the GPU: height would relayout on every level tick.
          <motion.span
            key={i}
            className={cn("h-10 w-1.5 origin-center rounded-full", recording ? "bg-lavender" : "bg-muted")}
            initial={false}
            animate={{ scaleY: (recording ? 6 + l * 34 : 6) / 40 }}
            transition={spring.snappy}
          />
        ))}
      </div>
      <motion.button
        type="button"
        onClick={() => (recording ? rec.current?.mr.stop() : void begin())}
        whileTap={{ scale: 0.95 }}
        transition={spring.snappy}
        aria-label={recording ? "Stop recording" : "Record"}
        className={cn(
          "grid size-20 place-items-center rounded-full shadow-lift transition-colors",
          recording ? "bg-lavender text-primary" : "bg-primary text-primary-foreground",
        )}
      >
        {recording ? <Square className="size-6 fill-current" strokeWidth={1.5} /> : <Mic className="size-7" strokeWidth={1.5} />}
      </motion.button>
      <p className="text-sm tabular-nums" aria-live="polite">
        {recording ? clock(elapsed) : <span className="text-muted-foreground">Tap to record</span>}
      </p>
    </div>
  );
}

// ───────────── player ─────────────

let playing: HTMLAudioElement | null = null;

function VoiceCard({ v }: { v: VoiceView }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [on, setOn] = useState(false);
  const [t, setT] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useSubmitTransition();
  const progress = Math.min(1, t / v.seconds);

  function toggle() {
    const a = audio.current;
    if (!a) return;
    if (a.paused) {
      if (playing && playing !== a) playing.pause();
      playing = a;
      void a.play().catch(() => toast.error("Couldn't play that recording"));
    } else a.pause();
  }

  return (
    <li className="rounded-2xl border border-hairline bg-surface p-4">
      <audio
        ref={audio}
        src={`/api/media/audio/${v.id}`}
        preload="none"
        onPlay={() => setOn(true)}
        onPause={() => setOn(false)}
        onEnded={() => (setOn(false), setT(0))}
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
      />
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={toggle}
          aria-label={on ? `Pause ${v.title}` : `Play ${v.title}`}
          className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"
        >
          {on ? <Pause className="size-5 fill-current" strokeWidth={1.5} /> : <Play className="ml-0.5 size-5 fill-current" strokeWidth={1.5} />}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <p className="truncate font-serif text-lg">{v.title}</p>
            <span className="shrink-0 text-label text-muted-foreground">{v.by}</span>
          </div>
          <p className="text-label text-muted-foreground tabular-nums">
            {CATEGORY_LABEL[v.category]} · {v.date}, at {v.age}
          </p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <div
          role="slider"
          tabIndex={0}
          aria-label="Position"
          aria-valuemin={0}
          aria-valuemax={v.seconds}
          aria-valuenow={Math.round(t)}
          onClick={(e) => {
            const a = audio.current;
            const r = e.currentTarget.getBoundingClientRect();
            if (a && a.readyState > 0) a.currentTime = ((e.clientX - r.left) / r.width) * v.seconds;
          }}
          className="relative h-1.5 flex-1 cursor-pointer rounded-full bg-muted"
        >
          <motion.span
            className="absolute inset-0 origin-left rounded-full bg-lavender"
            initial={false}
            animate={{ scaleX: progress }}
            transition={{ duration: 0.25, ease: "linear" }}
          />
        </div>
        <span className="w-20 text-right text-label text-muted-foreground tabular-nums">
          {clock(t)} / {clock(v.seconds)}
        </span>
        <button
          type="button"
          disabled={pending}
          onBlur={() => setConfirm(false)}
          onClick={() => {
            if (!confirm) return setConfirm(true);
            start(async () => {
              const r = await removeRecording(v.id);
              if (!r.ok) toast.error(r.error);
            });
          }}
          aria-label={confirm ? "Tap again to delete" : "Delete recording"}
          className={cn("-mr-2 grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted", confirm && "text-destructive")}
        >
          <Trash2 className="size-4" strokeWidth={1.5} />
        </button>
      </div>
      {v.notes && <p className="mt-2 text-sm text-muted-foreground">{v.notes}</p>}
    </li>
  );
}
