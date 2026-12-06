"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { PinPad } from "@/components/lock/pin-pad";
import { safeNext } from "@/lib/safe-redirect";
import { unlock } from "./actions";

export function UnlockForm({ next }: { next: string }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [retryAt, setRetryAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!retryAt) return;
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= retryAt) {
        setRetryAt(null);
        setMessage(null);
      }
    }, 1000);
    return () => clearInterval(t);
  }, [retryAt]);

  const cooling = retryAt !== null && retryAt > now;
  const secs = cooling ? Math.ceil((retryAt - now) / 1000) : 0;

  return (
    <>
      <PinPad
        disabled={cooling}
        onComplete={async (pin) => {
          const res = await unlock(pin);
          if (res.ok) {
            router.replace(safeNext(next));
            router.refresh();
            return true;
          }
          if (res.error === "cooldown") {
            setRetryAt(res.retryAt);
            setNow(Date.now());
          } else {
            setMessage(`Wrong PIN. ${res.attemptsLeft} ${res.attemptsLeft === 1 ? "try" : "tries"} left before a pause.`);
          }
          return false;
        }}
      />
      <p className="mt-6 h-5 text-center text-sm text-muted-foreground tabular-nums" aria-live="polite">
        {cooling ? `Too many tries. Try again in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}` : message}
      </p>
    </>
  );
}
