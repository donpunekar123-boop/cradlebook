/**
 * Turns off the PIN app lock for one account. Needs direct database access,
 * so only whoever runs the server can do it.
 *
 *   npm run pin:reset -- you@example.com
 */
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Usage: npm run pin:reset -- <email>");
  process.exit(1);
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const user = await db.user.findUnique({ where: { email } });
if (!user) {
  console.error(`No user with email ${email}`);
  process.exit(1);
}
await db.userPreference.updateMany({
  where: { userId: user.id },
  data: { pinEnabled: false, pinHash: null, pinFailedAttempts: 0, pinLockedUntil: null },
});
console.log(`PIN lock removed for ${email}. Sign out and in again (or wait for the next sign-in) to refresh.`);
await db.$disconnect();
