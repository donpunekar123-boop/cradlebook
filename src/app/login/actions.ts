"use server";

import { signIn } from "@/auth";
import { safeNext } from "@/lib/safe-redirect";

export async function signInWithGoogle(formData: FormData) {
  await signIn("google", { redirectTo: safeNext(formData.get("next")) });
}
