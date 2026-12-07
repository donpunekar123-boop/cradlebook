import { BRAND } from "@/lib/brand";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { PortraitImage } from "./portrait-image";

/** Tall phone shots show as 4:5 at most, panoramas as 16:9 at most. */
const clampRatio = (r: number) => Math.min(16 / 9, Math.max(4 / 5, r));

/**
 * The focal photo, framed at its own shape so little of it is cropped. On
 * phones and tablets it is full-bleed and only its last edge dissolves into
 * the page (a mask, so it blends into either theme), with the age set just
 * over the fade. On desktop it is a soft-cornered print.
 * Until a photo exists it is a quiet paper frame carrying the name (or its initial).
 */
export function Portrait({
  src,
  alt,
  name,
  ratio,
  className,
  overlay,
}: {
  src?: string | null;
  alt: string;
  name: string;
  ratio?: number | null;
  className?: string;
  overlay?: ReactNode;
}) {
  return (
    <figure
      style={{ aspectRatio: src && ratio ? clampRatio(ratio) : 4 / 3 }}
      className={cn(
        "portrait-fade relative -mx-5 overflow-hidden bg-surface-sunken sm:mx-0 sm:rounded-2xl",
        className,
      )}
    >
      {src ? (
        // Private media is streamed by an authenticated route; next/image's optimiser would cache it.
        <PortraitImage src={src} alt={alt} />
      ) : (
        <>
          <span
            lang={BRAND.nativeLang}
            dir="auto"
            aria-hidden
            className="pointer-events-none absolute inset-0 flex items-center justify-center font-native text-[7rem] text-foreground/[0.06] select-none"
          >
            {BRAND.native ?? [...name][0]}
          </span>
          <figcaption className="absolute top-4 left-5 text-label text-muted-foreground sm:left-4 lg:top-auto lg:bottom-4">
            No photos yet
          </figcaption>
        </>
      )}
      {overlay}
    </figure>
  );
}
