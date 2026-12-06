/**
 * Parents-only access. The single most important privacy control in the app.
 *
 *   ALLOWED_EMAILS="mother:amina@gmail.com,father:yusuf@gmail.com"
 *
 * Exactly the two parents, each tagged with their role (the tag also drives the
 * quiet "Mom" / "Dad" attribution on notes, milestones and photos).
 * The list is checked at sign-in (auth.config.ts), on every request (proxy.ts)
 * and inside every page and action (lib/session.ts).
 *
 * Fails CLOSED: if the value is missing, has an untagged entry, more than one
 * mother or father, or anything that isn't an email, nobody can get in.
 */
export type ParentRole = "mother" | "father";

export const PARENT_LABEL: Record<ParentRole, string> = { mother: "Mom", father: "Dad" };

type Parents = ReadonlyMap<string, ParentRole>;

const EMAIL = /^[^\s@,:]+@[^\s@,:]+\.[^\s@,:]+$/;
let cache: { raw: string | undefined; parents: Parents } | null = null;

export function parseParents(raw: string | undefined): { parents: Parents; error?: string } {
  const parents = new Map<string, ParentRole>();
  const entries = (raw ?? "").split(",").map((e) => e.trim()).filter(Boolean);
  if (entries.length === 0) return { parents, error: "ALLOWED_EMAILS is empty" };
  if (entries.length > 2) return { parents: new Map(), error: "ALLOWED_EMAILS has more than two entries" };

  for (const entry of entries) {
    const [role, email, ...rest] = entry.split(":").map((p) => p.trim());
    if (rest.length || (role !== "mother" && role !== "father") || !email || !EMAIL.test(email)) {
      return { parents: new Map(), error: `ALLOWED_EMAILS entry "${entry}" must look like mother:you@example.com` };
    }
    if ([...parents.values()].includes(role)) {
      return { parents: new Map(), error: `ALLOWED_EMAILS lists more than one ${role}` };
    }
    parents.set(email.toLowerCase(), role);
  }
  return { parents };
}

function parents(): Parents {
  const raw = process.env.ALLOWED_EMAILS;
  if (cache && cache.raw === raw) return cache.parents;
  const { parents, error } = parseParents(raw);
  if (error) console.error(`[cradlebook] ${error}. Nobody can sign in until this is fixed.`);
  cache = { raw, parents };
  return parents;
}

export function parentRoleFor(email: string | null | undefined): ParentRole | null {
  if (!email) return null;
  return parents().get(email.trim().toLowerCase()) ?? null;
}

export function isEmailAllowed(email: string | null | undefined): boolean {
  return parentRoleFor(email) !== null;
}

/** "Mom" / "Dad" for attribution, or null for anything not authored by a parent. */
export function parentLabelFor(email: string | null | undefined): string | null {
  const role = parentRoleFor(email);
  return role ? PARENT_LABEL[role] : null;
}
