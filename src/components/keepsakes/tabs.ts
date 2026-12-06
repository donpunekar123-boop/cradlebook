export const KEEPSAKE_TABS = [
  { value: "teeth", label: "Teething" },
  { value: "voices", label: "Voices" },
  { value: "letters", label: "Letters" },
] as const;
export type KeepsakeTab = (typeof KEEPSAKE_TABS)[number]["value"];
