import type { Metadata } from "next";
import { Suspense } from "react";

import { Wordmark } from "@/components/brand/name-meaning";
import { safeNext } from "@/lib/safe-redirect";
import { requireViewer } from "@/lib/session";
import { lockAndSignOut } from "./actions";
import { UnlockForm } from "./unlock-form";

export const metadata: Metadata = { title: "Locked" };

async function Unlock({ searchParams }: { searchParams: PageProps<"/lock">["searchParams"] }) {
  await requireViewer({ allowLocked: true });
  const sp = await searchParams;
  return <UnlockForm next={safeNext(sp.next)} />;
}

export default function LockPage({ searchParams }: PageProps<"/lock">) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 py-12">
      <Wordmark className="text-3xl" />
      <h1 className="sr-only">Locked</h1>
      <p className="mt-3 mb-12 text-sm text-muted-foreground">Enter your PIN</p>
      <Suspense fallback={<div className="h-96" />}>
        <Unlock searchParams={searchParams} />
      </Suspense>
      <form action={lockAndSignOut} className="mt-6">
        <button type="submit" className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          Sign out
        </button>
      </form>
      <p className="mt-2 max-w-72 text-center text-label text-muted-foreground">
        Forgot it? Reset it on the server with <code className="font-mono text-xs whitespace-nowrap">npm run pin:reset</code>
      </p>
    </main>
  );
}
