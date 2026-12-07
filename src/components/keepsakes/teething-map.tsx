"use client";

import { Loader2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useOptimistic, useState } from "react";
import { toast } from "@/lib/toast";

import { logTooth } from "@/app/(app)/keepsakes/actions";
import { Segmented, SourceBadge } from "@/components/feeding/shared";
import { Button } from "@/components/ui/button";
import { AdaptiveSheet, AdaptiveSheetDescription, AdaptiveSheetTitle } from "@/components/glass/adaptive-sheet";
import { usePronouns } from "@/components/profile/pronouns-context";
import { Asset3D } from "@/components/visual/asset-3d";
import { ADA_CHART, AAP_TEETHING, TEETH, TEETHING_TIPS, TOOTH_BY_CODE, toothName, type Tooth } from "@/data/teeth";
import { cap } from "@/lib/pronouns";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Rolling } from "@/components/motion/rolling";
import { useSubmitTransition } from "@/lib/use-submit-guard";

export type ToothView = {
  code: string;
  status: "NOT_ERUPTED" | "TEETHING" | "ERUPTED";
  eruptedDate: string | null; // YYYY-MM-DD
  symptoms: string | null;
  remedyNotes: string | null;
  by: "Mom" | "Dad";
};

// ───────────── geometry ─────────────

const W = 320;
const CX = W / 2;
/** Degrees from the midline, front to back; the arch is a half-ellipse. */
const ANGLE = { CENTRAL: 8, LATERAL: 23, CANINE: 38, FIRST_MOLAR: 56, SECOND_MOLAR: 76 } as const;
const SIZE = {
  CENTRAL: [24, 28],
  LATERAL: [21, 25],
  CANINE: [21, 25],
  FIRST_MOLAR: [30, 28],
  SECOND_MOLAR: [34, 30],
} as const;
const ARCH = { rx: 112, ry: 118, upperY: 158, lowerY: 232 };

function place(t: Tooth) {
  const a = (ANGLE[t.type] * Math.PI) / 180;
  // Charted facing the child: their right is on the viewer's left.
  const dir = t.side === "RIGHT" ? -1 : 1;
  const x = CX + dir * ARCH.rx * Math.sin(a);
  const y = t.arch === "UPPER" ? ARCH.upperY - ARCH.ry * Math.cos(a) : ARCH.lowerY + ARCH.ry * Math.cos(a);
  const rot = dir * ANGLE[t.type] * (t.arch === "UPPER" ? 1 : -1);
  return { x, y, rot };
}

const archPath = (upper: boolean) => {
  const pts = Array.from({ length: 41 }, (_, i) => {
    const a = ((-84 + (168 * i) / 40) * Math.PI) / 180;
    const x = CX + ARCH.rx * Math.sin(a);
    const y = upper ? ARCH.upperY - ARCH.ry * Math.cos(a) : ARCH.lowerY + ARCH.ry * Math.cos(a);
    return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  return pts.join(" ");
};

/** A tooth crown: rounded, slightly narrower at the gum, flatter for incisors. */
function crown(type: Tooth["type"]) {
  const [w, h] = SIZE[type];
  const r = type === "CENTRAL" || type === "LATERAL" ? 7 : type === "CANINE" ? 9 : 11;
  const x = -w / 2;
  const y = -h / 2;
  if (type === "CANINE") {
    // A gentle point toward the biting edge.
    return `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h * 0.62} Q${x + w} ${y + h * 0.8} 0 ${y + h} Q${x} ${y + h * 0.8} ${x} ${y + h * 0.62} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;
  }
  return `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;
}

const ageMonths = (dob: string, day: string) => {
  const a = new Date(`${dob}T00:00:00Z`);
  const b = new Date(`${day}T00:00:00Z`);
  let m = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
  if (b.getUTCDate() < a.getUTCDate()) m--;
  return Math.max(0, m);
};
const monthsWords = (m: number) => (m < 24 ? `${m} ${m === 1 ? "month" : "months"}` : `${Math.floor(m / 12)} y ${m % 12} m`);

// ───────────── map ─────────────

export function TeethingMap({ teeth, dob, today, me }: { teeth: ToothView[]; dob: string; today: string; me: "Mom" | "Dad" }) {
  const pro = usePronouns();
  const [state, apply] = useOptimistic(new Map(teeth.map((t) => [t.code, t])), (m, next: ToothView) => new Map(m).set(next.code, next));
  const [open, setOpen] = useState<string | null>(null);
  const [burst, setBurst] = useState<{ code: string; n: number } | null>(null);
  const uid = useId().replace(/:/g, "");
  const reduce = useReducedMotion();

  const erupted = [...state.values()].filter((t) => t.status === "ERUPTED");
  const timeline = erupted
    .filter((t) => t.eruptedDate)
    .sort((a, b) => a.eruptedDate!.localeCompare(b.eruptedDate!));

  const tap = (code: string) => {
    if (state.get(code)?.status === "ERUPTED") setBurst((b) => ({ code, n: (b?.n ?? 0) + 1 }));
    setOpen(code);
  };

  return (
    <div className="grid gap-10">
      <div className="flex items-center gap-3">
        <Asset3D name="tooth" size={44} />
        <p className="font-serif text-title tabular-nums">
          <Rolling value={erupted.length} /> <span className="text-muted-foreground">of 20 teeth</span>
        </p>
      </div>

      <figure className="relative mx-auto w-full max-w-sm">
        <svg viewBox={`0 0 ${W} 390`} className="w-full overflow-visible" role="group" aria-label={`${cap(pro.their)} teeth`}>
          <defs>
            <radialGradient id={`${uid}-pearl`} cx="38%" cy="30%" r="75%">
              <stop offset="0%" stopColor="var(--pearl)" />
              <stop offset="60%" stopColor="var(--pearl)" />
              <stop offset="100%" stopColor="var(--pearl-shade)" />
            </radialGradient>
            <radialGradient id={`${uid}-teething`} cx="40%" cy="32%" r="80%">
              <stop offset="0%" stopColor="var(--pearl)" stopOpacity="0.9" />
              <stop offset="100%" stopColor="var(--teething)" />
            </radialGradient>
            <radialGradient id={`${uid}-halo`}>
              <stop offset="0%" stopColor="var(--teething)" stopOpacity="0.9" />
              <stop offset="100%" stopColor="var(--teething)" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${uid}-gum`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--gum)" />
              <stop offset="100%" stopColor="var(--gum-shade)" />
            </linearGradient>
            <filter id={`${uid}-shadow`} x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="0" dy="1.5" stdDeviation="1.6" floodColor="var(--foreground)" floodOpacity="0.18" />
            </filter>
          </defs>

          {/* Gums */}
          <path d={archPath(true)} fill="none" stroke={`url(#${uid}-gum)`} strokeWidth="44" strokeLinecap="round" opacity="0.75" />
          <path d={archPath(false)} fill="none" stroke={`url(#${uid}-gum)`} strokeWidth="44" strokeLinecap="round" opacity="0.75" />
          <text x={CX} y={ARCH.upperY - 40} textAnchor="middle" className="fill-muted-foreground text-[11px]">
            Upper
          </text>
          <text x={CX} y={ARCH.lowerY + 48} textAnchor="middle" className="fill-muted-foreground text-[11px]">
            Lower
          </text>
          <text x={18} y={195} className="fill-muted-foreground text-[10px]">
            {cap(pro.their)} right
          </text>
          <text x={W - 18} y={195} textAnchor="end" className="fill-muted-foreground text-[10px]">
            {cap(pro.their)} left
          </text>

          {TEETH.map((t) => {
            const p = place(t);
            const s = state.get(t.code)?.status ?? "NOT_ERUPTED";
            const d = crown(t.type);
            return (
              <g
                key={t.code}
                transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.rot})`}
                role="button"
                tabIndex={0}
                aria-label={`${toothName(t, pro)}: ${s === "ERUPTED" ? "in" : s === "TEETHING" ? "teething" : "not yet"}`}
                onClick={() => tap(t.code)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), tap(t.code))}
                className="cursor-pointer outline-none [&:focus-visible>path:last-of-type]:stroke-ring [&:focus-visible>path:last-of-type]:stroke-2"
              >
                {/* Generous invisible hit area for one-handed taps */}
                <circle r="20" fill="transparent" />
                {s === "TEETHING" && (
                  <motion.circle
                    r={SIZE[t.type][0] * 0.95}
                    fill={`url(#${uid}-halo)`}
                    initial={{ opacity: 0.5 }}
                    animate={reduce ? { opacity: 0.6 } : { opacity: [0.35, 0.8, 0.35] }}
                    transition={reduce ? { duration: 0 } : { duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
                  />
                )}
                {s === "ERUPTED" ? (
                  <>
                    <path d={d} fill={`url(#${uid}-pearl)`} filter={`url(#${uid}-shadow)`} />
                    {/* Specular highlight */}
                    <ellipse cx={-SIZE[t.type][0] * 0.18} cy={-SIZE[t.type][1] * 0.2} rx={SIZE[t.type][0] * 0.16} ry={SIZE[t.type][1] * 0.12} fill="white" opacity="0.75" />
                    <path d={d} fill="none" stroke="var(--pearl-shade)" strokeWidth="0.75" />
                  </>
                ) : s === "TEETHING" ? (
                  <path d={d} fill={`url(#${uid}-teething)`} stroke="var(--teething)" strokeWidth="1" />
                ) : (
                  <path d={d} fill="var(--lavender)" fillOpacity="0.12" stroke="var(--muted-foreground)" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="3 2.5" />
                )}
              </g>
            );
          })}

          {/* A small burst of sparkle when an erupted tooth is tapped */}
          <AnimatePresence>
            {burst && !reduce && (() => {
              const t = TOOTH_BY_CODE.get(burst.code)!;
              const p = place(t);
              return (
                <motion.image
                  key={burst.n}
                  href="/assets/3d/fluent/sparkles.webp"
                  width="30"
                  height="30"
                  x={p.x - 15}
                  y={p.y - 15}
                  initial={{ opacity: 0, scale: 0.4 }}
                  animate={{ opacity: [0, 1, 0], scale: [0.4, 1.15, 1.3], y: p.y - 40 }}
                  transition={{ duration: 0.9, ease: "easeOut" }}
                  onAnimationComplete={() => setBurst(null)}
                  style={{ transformOrigin: `${p.x}px ${p.y}px`, pointerEvents: "none" }}
                />
              );
            })()}
          </AnimatePresence>
        </svg>
        <figcaption className="mt-2 flex justify-center gap-5 text-label text-muted-foreground">
          <Legend kind="ERUPTED">In</Legend>
          <Legend kind="TEETHING">Teething</Legend>
          <Legend kind="NOT_ERUPTED">Not yet</Legend>
        </figcaption>
      </figure>

      {timeline.length > 0 && (
        <section aria-labelledby="tooth-timeline">
          <h2 id="tooth-timeline" className="mb-4 font-serif text-title">
            As they came in
          </h2>
          <ol className="relative grid gap-4 border-l border-hairline pl-5">
            {timeline.map((t) => (
              <li key={t.code} className="relative">
                <span aria-hidden className="absolute top-1.5 -left-[1.4rem] size-2 rounded-full bg-lavender" />
                <p className="text-sm">{toothName(TOOTH_BY_CODE.get(t.code)!, pro)}</p>
                <p className="text-label text-muted-foreground tabular-nums">
                  {new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
                    new Date(`${t.eruptedDate}T00:00:00Z`),
                  )}
                  , at {monthsWords(ageMonths(dob, t.eruptedDate!))} · {t.by}
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section aria-labelledby="teething-tips" className="grid gap-6">
        <h2 id="teething-tips" className="font-serif text-title">
          Teething
        </h2>
        {TEETHING_TIPS.map((tip) => (
          <div key={tip.title} className="border-t border-hairline pt-4">
            <h3 className="text-sm font-medium">{tip.title}</h3>
            <ul className="mt-2 grid list-disc gap-1.5 pl-5 text-sm text-muted-foreground marker:text-muted-foreground">
              {tip.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            {tip.urgent && <p className="mt-3 text-sm font-medium text-destructive">{tip.urgent}</p>}
            <SourceBadge {...tip} className="mt-2" />
          </div>
        ))}
      </section>

      <ToothSheet
        code={open}
        record={open ? state.get(open) : undefined}
        dob={dob}
        today={today}
        me={me}
        onClose={() => setOpen(null)}
        onSaved={apply}
      />
    </div>
  );
}

function Legend({ kind, children }: { kind: ToothView["status"]; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        aria-hidden
        className={cn(
          "size-3 rounded-[4px]",
          kind === "ERUPTED" && "bg-pearl shadow-[0_1px_2px_rgb(0_0_0/0.2)] ring-1 ring-border",
          kind === "TEETHING" && "bg-[var(--teething)]",
          kind === "NOT_ERUPTED" && "border border-dashed border-muted-foreground/50",
        )}
      />
      {children}
    </span>
  );
}

// ───────────── sheet ─────────────

const STATUS = [
  { value: "NOT_ERUPTED", label: "Not yet" },
  { value: "TEETHING", label: "Teething" },
  { value: "ERUPTED", label: "In" },
] as const;

function ToothSheet({
  code,
  record,
  dob,
  today,
  me,
  onClose,
  onSaved,
}: {
  code: string | null;
  record: ToothView | undefined;
  dob: string;
  today: string;
  me: "Mom" | "Dad";
  onClose: () => void;
  onSaved: (t: ToothView) => void;
}) {
  const tooth = code ? TOOTH_BY_CODE.get(code) : undefined;
  // Keep the last tooth on screen while the drawer slides away.
  const [shown, setShown] = useState(tooth);
  if (tooth && tooth !== shown) setShown(tooth);
  return (
    <AdaptiveSheet open={Boolean(tooth)} onOpenChange={(o) => !o && onClose()}>
      {shown && <ToothForm key={shown.code} tooth={shown} record={record} dob={dob} today={today} me={me} onDone={onClose} onSaved={onSaved} />}
    </AdaptiveSheet>
  );
}

function ToothForm({
  tooth,
  record,
  dob,
  today,
  me,
  onDone,
  onSaved,
}: {
  tooth: Tooth;
  record: ToothView | undefined;
  dob: string;
  today: string;
  me: "Mom" | "Dad";
  onDone: () => void;
  onSaved: (t: ToothView) => void;
}) {
  const pro = usePronouns();
  const [status, setStatus] = useState<ToothView["status"]>(record?.status ?? "NOT_ERUPTED");
  const [date, setDate] = useState(record?.eruptedDate ?? today);
  const [symptoms, setSymptoms] = useState(record?.symptoms ?? "");
  const [remedies, setRemedies] = useState(record?.remedyNotes ?? "");
  const [pending, start] = useSubmitTransition();
  const now = ageMonths(dob, today);
  const [from, to] = tooth.erupts;

  function save() {
    start(async () => {
      const input = { toothCode: tooth.code, status, eruptedDate: status === "ERUPTED" ? date : null, symptoms, remedyNotes: remedies };
      const r = await logTooth(input);
      if (!r.ok) return void toast.error(r.error);
      onSaved({ code: tooth.code, status, eruptedDate: input.eruptedDate, symptoms: symptoms || null, remedyNotes: remedies || null, by: me });
      toast(status === "ERUPTED" ? "A new tooth" : "Saved");
      onDone();
    });
  }

  const field = "w-full rounded-lg border border-input bg-surface px-3 text-sm";
  return (
    <div className="grid gap-5 px-5 pt-5 pb-6">
      <div>
        <AdaptiveSheetTitle className="font-serif text-title font-normal">{toothName(tooth, pro)}</AdaptiveSheetTitle>
        <AdaptiveSheetDescription className="mt-1 text-sm text-muted-foreground tabular-nums">
          Usually {from} to {to} months. {cap(pro.they)} {pro.is} {monthsWords(now)}.
        </AdaptiveSheetDescription>
        <SourceBadge {...ADA_CHART} className="mt-1" />
      </div>

      <Segmented label="Status" value={status} onChange={setStatus} options={STATUS} />

      <AnimatePresence initial={false}>
        {status === "ERUPTED" && (
          <motion.label
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={spring.gentle}
            className="block overflow-hidden"
          >
            <span className="mb-2 block text-label font-medium">Came in on</span>
            <input type="date" value={date} max={today} min={dob} onChange={(e) => setDate(e.target.value)} className={cn(field, "h-11 tabular-nums")} />
          </motion.label>
        )}
      </AnimatePresence>

      <label className="block">
        <span className="mb-2 block text-label font-medium">
          How {pro.they} {pro.was} <span className="font-normal text-muted-foreground">optional</span>
        </span>
        <textarea value={symptoms} onChange={(e) => setSymptoms(e.target.value)} rows={2} maxLength={500} placeholder="Drooling, a little fussy at night" className={cn(field, "py-2")} />
      </label>
      <label className="block">
        <span className="mb-2 block text-label font-medium">
          What helped <span className="font-normal text-muted-foreground">optional</span>
        </span>
        <textarea value={remedies} onChange={(e) => setRemedies(e.target.value)} rows={2} maxLength={500} placeholder="Cold rubber teether, gum rubs" className={cn(field, "py-2")} />
        <SourceBadge {...AAP_TEETHING} className="mt-1.5" />
      </label>

      <Button type="button" onClick={save} disabled={pending} className="h-12 rounded-full text-[0.9375rem]">
        {pending && <Loader2 className="animate-spin" strokeWidth={1.5} />}
        Save
      </Button>
      {record && <p className="-mt-2 text-center text-label text-muted-foreground">Last updated by {record.by}</p>}
    </div>
  );
}
