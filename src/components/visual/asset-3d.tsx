import { assetSrc, type AssetSlug } from "@/data/assets-3d";
import { cn } from "@/lib/utils";

/**
 * A vendored Fluent Emoji 3D image (MIT, see public/assets/3d/LICENSE-fluentui-emoji.txt).
 * Decorative by default; pass `alt` when the image carries meaning.
 */
export function Asset3D({
  name,
  size = 40,
  alt = "",
  className,
}: {
  name: AssetSlug;
  size?: number;
  alt?: string;
  className?: string;
}) {
  return (
    // Small static files from /public; next/image would add nothing here.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={assetSrc(name)}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      width={size}
      height={size}
      decoding="async"
      draggable={false}
      className={cn("shrink-0 select-none", className)}
    />
  );
}
