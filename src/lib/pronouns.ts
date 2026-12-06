/**
 * How the app refers to the child. Copy is written with these words instead of
 * a fixed "her", so the same screens read naturally for a daughter, a son, or
 * a child the family calls "they". Matches the Prisma `Pronouns` enum.
 */
export type PronounKey = "SHE" | "HE" | "THEY";

export type Pronouns = {
  key: PronounKey;
  /** she / he / they */
  they: string;
  /** her / him / them */
  them: string;
  /** her / his / their */
  their: string;
  /** is / is / are */
  is: string;
  /** was / was / were */
  was: string;
  /** daughter / son / child */
  child: string;
};

const TABLE: Record<PronounKey, Pronouns> = {
  SHE: { key: "SHE", they: "she", them: "her", their: "her", is: "is", was: "was", child: "daughter" },
  HE: { key: "HE", they: "he", them: "him", their: "his", is: "is", was: "was", child: "son" },
  THEY: { key: "THEY", they: "they", them: "them", their: "their", is: "are", was: "were", child: "child" },
};

export const PRONOUN_KEYS = ["SHE", "HE", "THEY"] as const;

export const PRONOUN_LABEL: Record<PronounKey, string> = { SHE: "She / her", HE: "He / him", THEY: "They / them" };

export function pronounsFor(key: PronounKey | null | undefined): Pronouns {
  return TABLE[key ?? "THEY"] ?? TABLE.THEY;
}

/** Capitalise the first letter: cap(p.their) → "Her". */
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
