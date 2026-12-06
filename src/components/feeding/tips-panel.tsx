import { ChevronDown } from "lucide-react";

import { TIP_GROUPS, type Tip } from "@/data/parenting-tips";

import { SourceBadge } from "./shared";

/** Editorial accordion; native <details>, so it works before any JavaScript. */
export function TipsPanel() {
  return (
    <div className="grid gap-12">
      {TIP_GROUPS.map((g) => (
        <section key={g.key} aria-labelledby={`tips-${g.key}`}>
          <h2 id={`tips-${g.key}`} className="mb-2 font-serif text-title">
            {g.title}
          </h2>
          <div className="divide-y divide-hairline border-y border-hairline">
            {g.tips.map((t) => (
              <TipItem key={t.id} tip={t} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function TipItem({ tip: t }: { tip: Tip }) {
  return (
    <details className="group">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 [&::-webkit-details-marker]:hidden">
        <span>{t.title}</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" strokeWidth={1.5} />
      </summary>
      <div className="pb-5">
        {t.compare && (
          <div className="mb-4 grid grid-cols-2 gap-3">
            {[t.compare.left, t.compare.right].map((c) => (
              <div key={c.title} className="rounded-xl bg-surface-sunken p-4">
                <p className="mb-2 text-sm font-medium">{c.title}</p>
                <ul className="grid gap-1.5 text-sm text-muted-foreground">
                  {c.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
        {t.points.length > 0 && (
          <ul className="grid list-disc gap-2 pl-5 text-sm marker:text-muted-foreground">
            {t.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
        {t.urgent && <p className="mt-4 text-sm font-medium text-destructive">{t.urgent}</p>}
        <SourceBadge {...t} className="mt-4" />
      </div>
    </details>
  );
}
