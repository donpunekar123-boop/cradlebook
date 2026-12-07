"use client";

import NumberFlow from "@number-flow/react";

/**
 * Odometer digits: when the number changes, each digit rolls to its new value
 * (NumberFlow). The first render shows the number as it is, so a page load never
 * animates. NumberFlow honours reduced motion on its own.
 */
export function Rolling({ value, decimals = 0, suffix, className }: { value: number; decimals?: number; suffix?: string; className?: string }) {
  return (
    <NumberFlow
      value={value}
      suffix={suffix}
      format={{ minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: true }}
      transformTiming={{ duration: 650, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }}
      spinTiming={{ duration: 650, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }}
      className={className}
      style={{ fontVariantNumeric: "tabular-nums" }}
    />
  );
}

/**
 * Rolls every number inside an already formatted string, keeping its words and
 * units as they are: "9.5 kg", "21 lb 3 oz", "1,020 ml", "74.6 cm".
 */
export function RollingText({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/(\d[\d,]*(?:\.\d+)?)/);
  return (
    <span className={className} aria-label={text}>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <Rolling key={i} value={Number(p.replace(/,/g, ""))} decimals={p.includes(".") ? p.split(".")[1]!.length : 0} />
        ) : (
          p && (
            <span key={i} aria-hidden>
              {p}
            </span>
          )
        ),
      )}
    </span>
  );
}
