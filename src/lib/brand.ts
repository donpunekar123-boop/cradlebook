/**
 * The app's name, set per family at build time (see .env.example):
 *
 *   NEXT_PUBLIC_APP_NAME="Noor"
 *   NEXT_PUBLIC_APP_NAME_NATIVE="نور"            optional, any script
 *   NEXT_PUBLIC_APP_NAME_NATIVE_LANG="ar"         optional BCP 47 tag for it
 *   NEXT_PUBLIC_APP_NAME_MEANING="Arabic for *light*"   optional
 *
 * Many families name it after their child; the default is the project's name.
 * NEXT_PUBLIC_ values are inlined when the app is built, so rebuild after changing them.
 */
const clean = (v: string | undefined) => (v && v.trim() ? v.trim() : null);

export const BRAND = {
  name: clean(process.env.NEXT_PUBLIC_APP_NAME) ?? "Cradlebook",
  native: clean(process.env.NEXT_PUBLIC_APP_NAME_NATIVE),
  nativeLang: clean(process.env.NEXT_PUBLIC_APP_NAME_NATIVE_LANG) ?? undefined,
  meaning: clean(process.env.NEXT_PUBLIC_APP_NAME_MEANING),
} as const;

/** "Arabic for *precious*, ..." → [{text:"Arabic for ", em:false}, {text:"precious", em:true}, ...] */
export function meaningParts(meaning: string) {
  return meaning.split(/(\*[^*]+\*)/).filter(Boolean).map((t) => (t.startsWith("*") && t.endsWith("*") ? { text: t.slice(1, -1), em: true } : { text: t, em: false }));
}
