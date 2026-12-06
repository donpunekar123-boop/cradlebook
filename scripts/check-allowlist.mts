// Self-check for the parents-only allowlist parser: `npx tsx scripts/check-allowlist.mts`
import assert from "node:assert/strict";

import { parseParents } from "../src/lib/allowlist";

const ok = parseParents("mother:A@x.com, father:b@y.org");
assert.equal(ok.error, undefined);
assert.equal(ok.parents.get("a@x.com"), "mother");
assert.equal(ok.parents.get("b@y.org"), "father");
assert.equal(parseParents("mother:a@x.com").parents.size, 1); // one parent is fine

for (const bad of [
  undefined,
  "",
  "a@x.com,b@y.com", // untagged
  "mother:a@x.com,father:b@y.com,father:c@z.com", // third person
  "mother:a@x.com,mother:b@y.com", // two mothers
  "aunt:a@x.com", // unknown role
  "mother:not-an-email",
  "mother:a@x.com:extra",
]) {
  const r = parseParents(bad);
  assert.equal(r.parents.size, 0, `should reject ${JSON.stringify(bad)}`);
  assert.ok(r.error);
}
console.log("allowlist: all checks passed");
