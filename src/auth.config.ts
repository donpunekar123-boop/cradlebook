import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

import { isEmailAllowed } from "@/lib/allowlist";

/** Lets the Photos Picker API act for the signed-in user (step 6). */
export const PHOTOS_PICKER_SCOPE =
  "https://www.googleapis.com/auth/photospicker.mediaitems.readonly";

/**
 * Database-free config shared by proxy.ts and auth.ts.
 * proxy.ts only needs to decode the JWT, so it never loads Prisma.
 */
export const authConfig = {
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: "/login", error: "/login" },
  providers: [
    Google({
      authorization: {
        params: {
          scope: `openid email profile ${PHOTOS_PICKER_SCOPE}`,
          // offline + consent → Google returns a refresh token we can keep server-side.
          access_type: "offline",
          prompt: "consent",
          include_granted_scopes: "true",
        },
      },
    }),
  ],
  callbacks: {
    // Gate #1: reject anyone not on the allowlist before an account is ever created.
    signIn({ account, profile }) {
      if (account?.provider !== "google") return false;
      if (profile?.email_verified !== true) return false;
      return isEmailAllowed(profile.email);
    },
    session({ session, token }) {
      if (token.uid) session.user.id = token.uid;
      session.user.pinEnabled = token.pinEnabled ?? false;
      session.user.lockAfterMinutes = token.lockAfterMinutes ?? null;
      return session;
    },
  },
} satisfies NextAuthConfig;
