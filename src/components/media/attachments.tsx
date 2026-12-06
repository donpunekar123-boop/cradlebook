"use client";

import { FileText, X } from "lucide-react";

export type AttachmentView = { id: string; name: string; mime: string; thumb: boolean };

/** Private files, always through /api/media. Images as thumbnails, PDFs as named tiles. */
export function Attachments({
  items,
  onRemove,
  busy,
}: {
  items: AttachmentView[];
  onRemove?: (id: string) => void;
  busy?: boolean;
}) {
  if (!items.length) return null;
  return (
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {items.map((a) => (
        <li key={a.id} className="group relative">
          <a
            href={`/api/media/${a.id}`}
            target="_blank"
            rel="noopener"
            className="flex aspect-square flex-col overflow-hidden rounded-lg border border-hairline bg-surface-sunken"
          >
            {a.thumb ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/media/${a.id}?thumb=1`} alt={a.name} loading="lazy" className="size-full object-cover" />
            ) : (
              <span className="flex size-full flex-col justify-between p-2.5">
                <FileText className="size-5 text-muted-foreground" strokeWidth={1.5} />
                <span className="line-clamp-2 text-label [overflow-wrap:anywhere] text-muted-foreground">{a.name}</span>
              </span>
            )}
          </a>
          {onRemove && (
            <button
              type="button"
              disabled={busy}
              aria-label={`Remove ${a.name}`}
              onClick={() => onRemove(a.id)}
              className="absolute top-1 right-1 flex size-7 items-center justify-center rounded-full bg-background/90 text-muted-foreground shadow-xs hover:text-foreground disabled:opacity-50"
            >
              <X className="size-3.5" strokeWidth={1.5} />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
