import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

/**
 * The focal photo. Full-bleed on phones, a soft-cornered print on wider screens.
 * Until a photo exists it is a quiet paper frame carrying the name (or its initial).
 */
export function Portrait({ src, alt, name, className }: { src?: string | null; alt: string; name: string; className?: string }) {
  return (
    <figure
      className={cn(
        "relative -mx-5 aspect-[4/5] overflow-hidden bg-surface-sunken sm:mx-0 sm:rounded-2xl",
        className,
      )}
    >
      {src ? (
        // Private media is streamed by an authenticated route; next/image's optimiser would cache it.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="size-full object-cover" />
      ) : (
        <>
          <span
            lang={BRAND.nativeLang}
            dir="auto"
            aria-hidden
            className="absolute inset-0 flex items-center justify-center font-native text-[7rem] text-foreground/[0.06] select-none"
          >
            {BRAND.native ?? [...name][0]}
          </span>
          <figcaption className="absolute bottom-4 left-5 text-label text-muted-foreground sm:left-4">
            No photos yet
          </figcaption>
        </>
      )}
    </figure>
  );
}
