"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "@/lib/toast";

import { PinPad } from "@/components/lock/pin-pad";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { spring } from "@/lib/motion";
import { disablePin, enablePin, setAutoLock } from "./actions";

type Mode = "idle" | "new" | "confirm" | "disable";

const AUTO_LOCK = [
  { value: 0, label: "When the browser closes" },
  { value: 1, label: "After 1 minute" },
  { value: 5, label: "After 5 minutes" },
  { value: 15, label: "After 15 minutes" },
  { value: 60, label: "After 1 hour" },
];

export function PinSettings({ enabled, lockAfterMinutes }: { enabled: boolean; lockAfterMinutes: number | null }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("idle");
  const [first, setFirst] = useState("");
  const [, startTransition] = useTransition();

  const done = (msg: string) => {
    setMode("idle");
    setFirst("");
    toast(msg);
    router.refresh();
  };

  const prompt = mode === "new" ? "Choose a 4-digit PIN" : mode === "confirm" ? "Enter it again" : "Enter your current PIN";

  return (
    <div>
      <div className="flex min-h-16 items-center justify-between gap-4 py-4">
        <label htmlFor="app-lock">
          <span className="block">PIN lock</span>
          <span className="text-label text-muted-foreground">For a shared phone or tablet</span>
        </label>
        <Switch
          id="app-lock"
          checked={enabled || mode === "new" || mode === "confirm"}
          onCheckedChange={(on) => setMode(on ? "new" : enabled ? "disable" : "idle")}
        />
      </div>

      <AnimatePresence initial={false}>
        {mode !== "idle" && (
          <motion.div
            key="pad"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={spring.gentle}
            className="overflow-hidden"
          >
            <div className="flex flex-col items-center pt-4 pb-8">
              <p className="mb-6 text-sm">{prompt}</p>
              <PinPad
                key={mode}
                label={prompt}
                onComplete={async (pin) => {
                  if (mode === "new") {
                    setFirst(pin);
                    setMode("confirm");
                    return true;
                  }
                  const res = mode === "confirm" ? await enablePin(first, pin) : await disablePin(pin);
                  if (res.ok) {
                    done(mode === "confirm" ? "PIN lock is on" : "PIN lock is off");
                    return true;
                  }
                  toast.error(res.error);
                  if (mode === "confirm") {
                    setFirst("");
                    setMode("new");
                  }
                  return false;
                }}
              />
              <Button variant="ghost" className="mt-4 text-muted-foreground" onClick={() => setMode("idle")}>
                Cancel
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {enabled && mode === "idle" && (
        <div className="flex min-h-16 items-center justify-between gap-4 border-t border-hairline py-4">
          <label htmlFor="auto-lock">Lock again</label>
          <select
            id="auto-lock"
            defaultValue={lockAfterMinutes ?? 0}
            onChange={(e) =>
              startTransition(async () => {
                const res = await setAutoLock(Number(e.target.value));
                if (res.ok) toast("Saved");
                else toast.error(res.error);
              })
            }
            className="h-10 rounded-lg border border-input bg-surface px-3 text-sm"
          >
            {AUTO_LOCK.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
