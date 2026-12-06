"use client";

import { Line, LineChart, ResponsiveContainer, YAxis } from "recharts";

/** Weight trend: one quiet line, the latest point marked. No axes, grid or tooltip. */
export function Sparkline({ points, label }: { points: { t: number; v: number }[]; label: string }) {
  if (points.length < 2) return null;
  const last = points.length - 1;
  return (
    <div role="img" aria-label={label} className="h-12 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 6, right: 6, bottom: 6, left: 6 }}>
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Line
            type="monotone"
            dataKey="v"
            stroke="var(--chart-1)"
            strokeWidth={1.5}
            isAnimationActive={false}
            dot={(p: { index?: number; cx?: number; cy?: number }) =>
              p.index === last ? (
                <circle key="last" cx={p.cx} cy={p.cy} r={3} fill="var(--chart-1)" />
              ) : (
                <g key={p.index} />
              )
            }
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
