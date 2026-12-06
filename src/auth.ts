import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";

import { authConfig } from "@/auth.config";
import { db } from "@/lib/db";

export const { handlers, auth, signIn, signOut, unstable_update } = NextAuth({
  ...authConfig,
  // Cast: the adapter is typed against @prisma/client; ours is the Prisma 7 generated client.
  adapter: PrismaAdapter(db as unknown as Parameters<typeof PrismaAdapter>[0]),
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger }) {
      if (user?.id) token.uid = user.id;
      // Refresh lock prefs on sign-in and whenever settings call unstable_update().
      if (token.uid && (user || trigger === "update")) {
        const pref = await db.userPreference.findUnique({ where: { userId: token.uid } });
        token.pinEnabled = pref?.pinEnabled ?? false;
        token.lockAfterMinutes = pref?.lockAfterMinutes ?? null;
      }
      return token;
    },
  },
  events: {
    // The adapter only stores tokens when an account is first linked. Keep the
    // Google tokens fresh on every sign-in so the Photos Picker keeps working.
    async signIn({ account }) {
      if (!account || account.provider !== "google") return;
      await db.account.updateMany({
        where: { provider: "google", providerAccountId: account.providerAccountId },
        data: {
          access_token: account.access_token,
          expires_at: account.expires_at,
          scope: account.scope,
          id_token: account.id_token,
          token_type: account.token_type,
          // Google only re-sends a refresh token on consent; never overwrite with null.
          ...(account.refresh_token ? { refresh_token: account.refresh_token } : {}),
        },
      });
    },
  },
});
