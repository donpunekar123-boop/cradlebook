"use client";

import { createContext, useContext, type ReactNode } from "react";

import { pronounsFor, type PronounKey, type Pronouns } from "@/lib/pronouns";

const Ctx = createContext<Pronouns>(pronounsFor("THEY"));

/** Lets client components word their copy for this child (see lib/pronouns.ts). */
export function PronounsProvider({ value, children }: { value: PronounKey; children: ReactNode }) {
  return <Ctx.Provider value={pronounsFor(value)}>{children}</Ctx.Provider>;
}

export const usePronouns = () => useContext(Ctx);
