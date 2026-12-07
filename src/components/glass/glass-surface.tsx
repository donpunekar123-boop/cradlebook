"use client";

import { LiquidGlassFilters, LiquidGlassProvider } from "@gracefullight/liquid-glass";
import { useSyncExternalStore, type ComponentPropsWithoutRef, type ElementType, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * True refraction (an SVG displacement filter over the blurred backdrop) renders
 * only in Chromium. Safari, every iOS browser and Firefox get the frosted glass
 * alone, which is the designed baseline, so nothing ever looks broken. Reduced
 * transparency turns the refraction off as well.
 */
const noop = () => () => {};
function canRefract() {
  const ua = navigator.userAgent;
  const chromium = /Chrome\/\d/.test(ua) && !/CriOS|FxiOS|EdgiOS|iPhone|iPad/.test(ua);
  return chromium && !window.matchMedia("(prefers-reduced-transparency: reduce)").matches;
}
export const useRefraction = () => useSyncExternalStore(noop, canRefract, () => false);

/** Mount once near the root: holds the SVG filter the liquid surfaces point at. */
export function LiquidGlassRoot({ children }: { children: ReactNode }) {
  return (
    <LiquidGlassProvider value={{ radius: "9999px", tintOpacity: 0, frostBlur: "0px", distortionStrength: 6, noiseFrequency: 0.006, shadowBlur: "14px", shadowSpread: "-6px", shadowColor: "rgba(255,255,255,0.35)" }}>
      {children}
    </LiquidGlassProvider>
  );
}

type GlassProps<T extends ElementType> = {
  as?: T;
  /** Refract the backdrop where the browser can (floating controls only). */
  liquid?: boolean;
  /** More opaque, for text-dense surfaces. */
  strong?: boolean;
  className?: string;
  children?: ReactNode;
} & Omit<ComponentPropsWithoutRef<T>, "as" | "className" | "children">;

/**
 * A frosted Liquid Glass surface: translucent fill, 24px backdrop blur with 150%
 * saturation, a lavender-white hairline and a specular rim along the top edge.
 * Falls back to a solid surface where backdrop blur is unsupported or the person
 * prefers reduced transparency.
 */
export function GlassSurface<T extends ElementType = "div">({ as, liquid, strong, className, children, ...rest }: GlassProps<T>) {
  const Comp: ElementType = as ?? "div";
  const refract = useRefraction() && liquid;
  return (
    <Comp className={cn("relative isolate", strong ? "glass-strong" : "glass", refract && "overflow-hidden", className)} {...rest}>
      {refract && <LiquidGlassFilters innerShadowZIndex={0} backdropFilterZIndex={-1} />}
      {children}
    </Comp>
  );
}
