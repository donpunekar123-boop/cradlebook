import { tempTone } from "@/lib/format";
import { cn } from "@/lib/utils";

/** "38.4 °C Teething" — the reading in its tone, then the title unless it only repeats the reading. */
export function HealthTitle({ title, temperatureC }: { title: string; temperatureC: unknown }) {
  if (temperatureC == null) return <>{title}</>;
  const t = Number(temperatureC);
  const tone = tempTone(t);
  const reading = `${t.toFixed(1)} °C`;
  return (
    <>
      <span
        className={cn(
          "tabular-nums",
          tone === "warm" && "text-amber-foreground dark:text-amber",
          (tone === "fever" || tone === "high") && "text-destructive",
        )}
      >
        {reading}
      </span>
      {title !== reading && <span className="ml-2">{title}</span>}
    </>
  );
}
