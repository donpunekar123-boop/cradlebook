import type { Metadata } from "next";
import { Suspense } from "react";

import { NameMeaning, NativeName } from "@/components/brand/name-meaning";
import { Reveal } from "@/components/motion/reveal";
import { BRAND } from "@/lib/brand";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center justify-center px-6 pb-[max(env(safe-area-inset-bottom),3rem)] pt-16">
      <div aria-hidden className="twilight pointer-events-none absolute inset-0 -z-10" />
      <Reveal className="flex w-full max-w-xs flex-col items-center text-center">
        {BRAND.native && (
          <p className="text-3xl leading-none text-link">
            <NativeName />
          </p>
        )}
        <h1 className={`${BRAND.native ? "mt-4" : ""} text-display italic sm:text-[4.5rem]`}>{BRAND.name}</h1>
        <NameMeaning className="mt-3" />

        <div className="mt-14 w-full border-t border-hairline pt-8">
          <Suspense fallback={<div className="h-12" />}>
            <LoginForm searchParams={searchParams} />
          </Suspense>
        </div>
      </Reveal>
    </main>
  );
}
