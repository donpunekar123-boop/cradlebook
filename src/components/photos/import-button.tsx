"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "@/lib/toast";

import { cancelPicker, importPicked, pollPicker, startPicker } from "@/app/(app)/photos/actions";
import { Button } from "@/components/ui/button";

type Phase = { name: "idle" } | { name: "opening" } | { name: "picking"; id: string; uri: string } | { name: "importing" };

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function summary(r: { imported: number; already: number; videos: number; failed: number }) {
  const parts = [r.imported ? `${plural(r.imported, "photo")} added` : "No new photos"];
  if (r.already) parts.push(`${r.already} already here`);
  if (r.videos) parts.push(`${plural(r.videos, "video")} skipped`);
  if (r.failed) parts.push(`${r.failed} couldn't be read`);
  return parts.join(", ");
}

/**
 * Google Photos Picker: Google's own UI opens in a new tab, the parent picks,
 * taps Done, and the tab closes itself. Meanwhile this page asks the server
 * whether the picking is finished, then imports into private storage.
 */
export function ImportButton() {
  const [phase, setPhase] = useState<Phase>({ name: "idle" });
  const run = useRef(0);

  // Leaving the page stops the polling loop.
  useEffect(() => () => void run.current++, []);

  async function begin() {
    const mine = ++run.current;
    // Open the tab inside the tap, or popup blockers will refuse it.
    const tab = window.open("about:blank", "_blank");
    setPhase({ name: "opening" });
    const s = await startPicker();
    if (!s.ok) {
      tab?.close();
      setPhase({ name: "idle" });
      toast.error(s.error);
      return;
    }
    if (tab) {
      tab.opener = null;
      tab.location.href = s.pickerUri;
    }
    setPhase({ name: "picking", id: s.id, uri: s.pickerUri });

    const deadline = Date.now() + s.timeoutMs;
    while (run.current === mine && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, s.pollMs));
      if (run.current !== mine) return;
      const p = await pollPicker(s.id);
      if (run.current !== mine) return;
      if (p.error) {
        setPhase({ name: "idle" });
        toast.error(p.error);
        return;
      }
      if (p.ready) {
        setPhase({ name: "importing" });
        const r = await importPicked(s.id);
        setPhase({ name: "idle" });
        if (r.ok) toast.success(summary(r));
        else toast.error(r.error);
        return;
      }
    }
    if (run.current === mine) {
      setPhase({ name: "idle" });
      toast.error("The Google Photos window timed out. Start again.");
    }
  }

  async function cancel(id: string) {
    run.current++;
    setPhase({ name: "idle" });
    await cancelPicker(id);
  }

  if (phase.name === "picking") {
    return (
      <div role="status" className="grid gap-1 text-sm sm:text-right">
        <span className="flex items-center gap-2 sm:justify-end">
          <Loader2 className="size-4 animate-spin text-muted-foreground" strokeWidth={1.5} />
          Choose photos in Google Photos, then tap Done
        </span>
        <span className="flex gap-4 text-muted-foreground sm:justify-end">
          <a href={phase.uri} target="_blank" rel="noopener noreferrer" className="text-link underline-offset-4 hover:underline">
            Open Google Photos
          </a>
          <button type="button" onClick={() => cancel(phase.id)} className="underline-offset-4 hover:text-foreground hover:underline">
            Cancel
          </button>
        </span>
      </div>
    );
  }

  const busy = phase.name !== "idle";
  return (
    <Button type="button" onClick={begin} disabled={busy} className="rounded-full">
      {busy && <Loader2 className="size-4 animate-spin" strokeWidth={1.5} />}
      {phase.name === "importing" ? "Importing" : "Import from Google Photos"}
    </Button>
  );
}
