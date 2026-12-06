"use client";

import { Delete } from "lucide-react";
import { motion, useAnimationControls } from "motion/react";
import { useCallback, useEffect, useState } from "react";

import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"] as const;

/**
 * Four-dot PIN entry with a tactile keypad. Calls onComplete when 4 digits are in;
 * the parent returns false to trigger the "wrong PIN" shake and reset.
 */
export function PinPad({
  onComplete,
  disabled,
  label = "Enter PIN",
}: {
  onComplete: (pin: string) => Promise<boolean>;
  disabled?: boolean;
  label?: string;
}) {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const dots = useAnimationControls();

  const press = useCallback(
    async (key: string) => {
      if (busy || disabled) return;
      if (key === "del") return setPin((p) => p.slice(0, -1));
      if (!/^\d$/.test(key) || pin.length >= 4) return;
      const next = pin + key;
      setPin(next);
      if (next.length === 4) {
        setBusy(true);
        const ok = await onComplete(next);
        if (!ok) {
          navigator.vibrate?.(80);
          await dots.start({ x: [0, -8, 7, -4, 2, 0], transition: { duration: 0.4, ease: "easeOut" } });
          setPin("");
        }
        setBusy(false);
      }
    },
    [busy, disabled, pin, onComplete, dots],
  );

  // Physical keyboard support.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === "Backspace") press("del");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  return (
    <div className={cn("flex flex-col items-center", disabled && "opacity-50")}>
      <p className="sr-only" aria-live="polite">
        {label}. {pin.length} of 4 digits entered.
      </p>
      <motion.div animate={dots} className="flex gap-5" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn(
              "size-3 rounded-full border border-foreground/30 transition-colors duration-150",
              i < pin.length && "border-foreground bg-foreground",
            )}
          />
        ))}
      </motion.div>

      <div className="mt-10 grid grid-cols-3 gap-x-6 gap-y-3">
        {KEYS.map((k, i) =>
          k === "" ? (
            <span key={i} />
          ) : (
            <motion.button
              key={k}
              type="button"
              whileTap={{ scale: 0.96 }}
              transition={spring.snappy}
              disabled={disabled || busy}
              onClick={() => press(k)}
              aria-label={k === "del" ? "Delete digit" : k}
              className={cn(
                "flex size-18 items-center justify-center rounded-full font-serif text-[1.75rem] tabular-nums outline-none transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-ring/50",
                k === "del" ? "text-muted-foreground hover:bg-muted" : "hover:bg-muted active:bg-secondary",
              )}
            >
              {k === "del" ? <Delete className="size-6" strokeWidth={1.5} /> : k}
            </motion.button>
          ),
        )}
      </div>
    </div>
  );
}
