/**
 * Vendors Microsoft Fluent Emoji 3D images (MIT) into public/assets/3d/fluent/
 * as 160px WebP, so they load instantly, work offline and never depend on a CDN.
 *
 *   npx tsx scripts/vendor-3d-assets.mts
 *
 * Re-running only fetches what is missing. Add an entry to ASSETS to vendor more.
 */
import { mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";

import sharp from "sharp";

import { ASSETS } from "../src/data/assets-3d";

const OUT = path.resolve("public/assets/3d/fluent");
const BASE = "https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets";
const SIZE = 160;

const exists = (p: string) => stat(p).then(() => true, () => false);

await mkdir(OUT, { recursive: true });
let fetched = 0;
const missing: string[] = [];
for (const [slug, folder] of Object.entries(ASSETS)) {
  const file = path.join(OUT, `${slug}.webp`);
  if (await exists(file)) continue;
  const name = `${folder.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_3d.png`;
  const url = `${BASE}/${encodeURIComponent(folder)}/3D/${name}`;
  const res = await fetch(url);
  if (!res.ok) {
    missing.push(`${slug} (${folder}): HTTP ${res.status}`);
    continue;
  }
  const png = Buffer.from(await res.arrayBuffer());
  await writeFile(file, await sharp(png).resize(SIZE, SIZE, { fit: "contain" }).webp({ quality: 88, alphaQuality: 90 }).toBuffer());
  fetched++;
}
console.log(`fetched ${fetched}, already present ${Object.keys(ASSETS).length - fetched - missing.length}`);
if (missing.length) {
  console.error("missing:\n  " + missing.join("\n  "));
  process.exitCode = 1;
}
