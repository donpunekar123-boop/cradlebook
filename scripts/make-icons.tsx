// Draws the app icons: the first letter of NEXT_PUBLIC_APP_NAME in Fraunces italic,
// with a lavender dot, on the "Moonlight Keepsake" navy. Run after changing the name:
//   NEXT_PUBLIC_APP_NAME="Ayla" npm run icons
// (or put the name in .env). Writes src/app/favicon.ico, icon.png, apple-icon.png and public/icons/*.
import { writeFile } from "node:fs/promises";
import path from "node:path";

import { ImageResponse } from "next/og";

const name = (process.env.NEXT_PUBLIC_APP_NAME ?? "").trim() || "Cradlebook";
const letter = [...name][0]!.toLocaleUpperCase();

// Google Fonts serves TrueType to clients that do not ask for WOFF2, which is what Satori reads.
async function fraunces(): Promise<ArrayBuffer> {
  const css = await (await fetch("https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT,WONK@1,72,400,0,0")).text();
  const url = css.match(/src: url\((https:[^)]+\.ttf)\)/)?.[1];
  if (!url) throw new Error("Could not find the Fraunces font file");
  return (await fetch(url)).arrayBuffer();
}

function Icon({ size, scale }: { size: number; scale: number }) {
  const s = size * scale; // the letter's box; maskable icons keep it inside the safe zone
  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#141b36",
        backgroundImage:
          "radial-gradient(circle at 25% 20%, #4a4c6e 0%, rgba(20,27,54,0) 45%), radial-gradient(circle at 85% 90%, #24305a 0%, rgba(20,27,54,0) 45%)",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-end", transform: `translateY(${s * 0.02}px)` }}>
        <span style={{ fontFamily: "Fraunces", fontStyle: "italic", fontSize: s * 0.62, lineHeight: 1, color: "#f4f2fa" }}>{letter}</span>
        <span style={{ width: s * 0.085, height: s * 0.085, borderRadius: 9999, background: "#c9b8e8", marginLeft: s * 0.02, marginBottom: s * 0.115 }} />
      </div>
    </div>
  );
}

async function main() {
  const root = path.resolve(__dirname, "..");
  const font = await fraunces();
  const out: [string, number, number][] = [
    ["src/app/icon.png", 64, 1],
    ["src/app/apple-icon.png", 180, 1],
    ["public/icons/icon-192.png", 192, 1],
    ["public/icons/icon-512.png", 512, 1],
    ["public/icons/icon-maskable-512.png", 512, 0.8],
  ];
  for (const [file, size, scale] of out) {
    const img = new ImageResponse(<Icon size={size} scale={scale} />, {
      width: size,
      height: size,
      fonts: [{ name: "Fraunces", data: font, style: "italic", weight: 400 }],
    });
    await writeFile(path.join(root, file), Buffer.from(await img.arrayBuffer()));
    console.log("wrote", file);
  }

  // favicon.ico: one 32px PNG inside an ICO header, which every current browser reads.
  const png = Buffer.from(
    await new ImageResponse(<Icon size={32} scale={1} />, { width: 32, height: 32, fonts: [{ name: "Fraunces", data: font, style: "italic", weight: 400 }] }).arrayBuffer(),
  );
  const head = Buffer.alloc(22);
  head.writeUInt16LE(1, 2); // type: icon
  head.writeUInt16LE(1, 4); // one image
  head.writeUInt8(32, 6);
  head.writeUInt8(32, 7);
  head.writeUInt16LE(1, 10); // colour planes
  head.writeUInt16LE(32, 12); // bits per pixel
  head.writeUInt32LE(png.length, 14);
  head.writeUInt32LE(22, 18); // image data offset
  await writeFile(path.join(root, "src/app/favicon.ico"), Buffer.concat([head, png]));
  console.log("wrote src/app/favicon.ico");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
