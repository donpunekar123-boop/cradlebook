"use client";

import { motion } from "motion/react";
import { useState } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";

import type { ChartRow, IndicatorSeries } from "@/lib/growth-chart";
import { spring } from "@/lib/motion";

const TABS = [
  { value: "weight", label: "Weight" },
  { value: "length", label: "Length" },
  { value: "head", label: "Head" },
] as const;
const CURVES = ["p3", "p15", "p50", "p85", "p97"] as const;
const CURVE_LABEL: Record<(typeof CURVES)[number], string> = { p3: "3rd", p15: "15th", p50: "50th", p85: "85th", p97: "97th" };

function ageTick(m: number) {
  if (m === 0) return "Birth";
  if (m % 12 === 0) return `${m / 12}y`;
  return `${m}m`;
}
function ticksFor(max: number) {
  const step = max <= 8 ? 1 : max <= 14 ? 2 : max <= 26 ? 3 : 6;
  return Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);
}
/** 1, 2 or 5 × a power of ten: tick steps a person can count in. */
function niceStep(raw: number) {
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}
function ageWords(day: number) {
  if (day < 14) return day === 0 ? "Birth" : `${day} days`;
  if (day < 91) return `${Math.round(day / 7)} weeks`;
  const m = Math.round(day / 30.4375);
  if (m < 24) return `${m} months`;
  const y = Math.floor(m / 12);
  return m % 12 ? `${y}y ${m % 12}m` : `${y} years`;
}

function Readout({ active, payload, unit }: TooltipContentProps<number, string> & { unit: string }) {
  const row = payload?.[0]?.payload as ChartRow | undefined;
  if (!active || !row) return null;
  const fmt = (v: number) => `${v.toFixed(unit === "kg" ? 2 : 1).replace(/\.?0+$/, "")} ${unit}`;
  return (
    <div className="min-w-40 rounded-lg border border-border bg-surface px-3 py-2.5 text-label shadow-md tabular-nums">
      <p className="text-muted-foreground">{row.date ? `${row.date}, ${ageWords(row.day)}` : ageWords(row.day)}</p>
      {row.child != null && (
        <p className="mt-1.5 flex items-center gap-2">
          <span aria-hidden className="h-0.5 w-3 rounded-full bg-primary" />
          <span className="font-medium text-foreground">{row.childLabel}</span>
          {row.percentile && <span className="text-muted-foreground">{row.percentile} percentile</span>}
        </p>
      )}
      <p className="mt-1 flex items-center gap-2 text-muted-foreground">
        <span aria-hidden className="h-px w-3 bg-muted-foreground" />
        Median {fmt(row.p50)}
      </p>
    </div>
  );
}

/** Direct label at the right end of each WHO curve. */
function EndLabel(name: string, lastIndex: number) {
  function Label(props: { index?: number; x?: number | string; y?: number | string }) {
    if (props.index !== lastIndex) return null;
    return (
      <text x={Number(props.x) + 6} y={Number(props.y)} dy="0.32em" className="fill-muted-foreground text-[11px] tabular-nums">
        {name}
      </text>
    );
  }
  return Label;
}

export function GrowthChart({ series, name, sex }: { series: IndicatorSeries[]; name: string; sex: "FEMALE" | "MALE" }) {
  const standard = sex === "MALE" ? "boys" : "girls";
  const [tab, setTab] = useState<(typeof TABS)[number]["value"]>("weight");
  const s = series.find((x) => x.indicator === tab)!;
  const last = s.rows.length - 1;
  const lo = Math.min(...s.rows.map((r) => Math.min(r.p3, r.child ?? Infinity)));
  const hi = Math.max(...s.rows.map((r) => Math.max(r.p97, r.child ?? -Infinity)));
  const step = niceStep((hi - lo) / 5);
  const yDomain: [number, number] = [Math.floor(lo / step) * step, Math.ceil(hi / step) * step];
  const yTicks = Array.from({ length: Math.round((yDomain[1] - yDomain[0]) / step) + 1 }, (_, i) => yDomain[0] + i * step);

  return (
    <section aria-labelledby="growth-chart-title">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="growth-chart-title" className="sr-only">
            {TABS.find((t) => t.value === tab)!.label} for age, WHO {standard}
          </h2>
          {s.latest ? (
            <p className="text-sm text-muted-foreground tabular-nums">
              <span className="font-serif text-title text-foreground">{s.latest.value}</span>
              {s.latest.percentile && (
                <>
                  <span className="mx-2 text-border">/</span>
                  <span className="text-foreground">{s.latest.percentile}</span> percentile
                </>
              )}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">No {tab === "head" ? "head" : tab} measurements yet</p>
          )}
        </div>
        <div role="radiogroup" aria-label="Measurement" className="flex rounded-full bg-muted p-1">
          {TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              role="radio"
              aria-checked={tab === t.value}
              onClick={() => setTab(t.value)}
              className="relative rounded-full px-3.5 py-1.5 text-label font-medium text-muted-foreground transition-colors aria-checked:text-foreground"
            >
              {tab === t.value && (
                <motion.span layoutId="growth-tab" transition={spring.snappy} className="absolute inset-0 rounded-full bg-surface shadow-xs" />
              )}
              <span className="relative">{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div
        role="img"
        aria-label={`${name}'s ${tab} plotted against the WHO ${standard}' percentile curves (3rd to 97th)${s.latest?.percentile ? `; latest is at the ${s.latest.percentile} percentile` : ""}. The table below lists every measurement.`}
        className="mt-6 h-80 sm:h-96"
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={s.rows} margin={{ top: 8, right: 36, bottom: 0, left: -8 }}>
            <CartesianGrid vertical={false} stroke="var(--hairline)" />
            <XAxis
              dataKey="month"
              type="number"
              domain={[0, s.xMaxMonth]}
              ticks={ticksFor(s.xMaxMonth)}
              tickFormatter={ageTick}
              tickLine={false}
              axisLine={{ stroke: "var(--border)" }}
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              tickMargin={8}
            />
            <YAxis
              domain={yDomain}
              ticks={yTicks}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              width={52}
              tickFormatter={(v: number) => `${v} ${s.unit}`}
            />
            <Area dataKey="band" stroke="none" fill="var(--chart-band)" fillOpacity={1} isAnimationActive={false} activeDot={false} />
            {CURVES.map((k) => (
              <Line
                key={k}
                dataKey={k}
                dot={false}
                activeDot={false}
                stroke="var(--chart-curve)"
                strokeOpacity={k === "p50" ? 1 : 0.55}
                strokeWidth={1}
                isAnimationActive={false}
                label={EndLabel(CURVE_LABEL[k], last)}
              />
            ))}
            <Line
              dataKey="child"
              connectNulls
              stroke="var(--primary)"
              strokeWidth={2}
              dot={{ r: 4, fill: "var(--primary)", stroke: "var(--background)", strokeWidth: 2 }}
              activeDot={{ r: 5, fill: "var(--primary)", stroke: "var(--background)", strokeWidth: 2 }}
              isAnimationActive={false}
            />
            <Tooltip
              cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
              content={(p) => <Readout {...(p as TooltipContentProps<number, string>)} unit={s.unit} />}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-3 text-label text-muted-foreground">
        WHO Child Growth Standards, {standard}. Shaded: 15th to 85th percentile.
      </p>
    </section>
  );
}
