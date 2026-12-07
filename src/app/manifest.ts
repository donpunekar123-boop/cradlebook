import type { MetadataRoute } from "next";

import { BRAND } from "@/lib/brand";

/** Install as an app. Served publicly (it holds no private data); see proxy.ts. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: BRAND.name,
    short_name: BRAND.name,
    description: "A private keepsake of a child's growth, health and memories.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f7f6fb",
    theme_color: "#f7f6fb",
    categories: ["lifestyle", "health"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Feeding", url: "/feeding", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Play", url: "/play", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Emergency card", url: "/emergency", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Vaccines", url: "/vaccines", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Photos", url: "/photos", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
