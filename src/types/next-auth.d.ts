import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      /** Hint only (may lag behind the DB); server code re-checks via requireUser(). */
      pinEnabled: boolean;
      lockAfterMinutes: number | null;
    } & DefaultSession["user"];
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    uid?: string;
    pinEnabled?: boolean;
    lockAfterMinutes?: number | null;
  }
}
