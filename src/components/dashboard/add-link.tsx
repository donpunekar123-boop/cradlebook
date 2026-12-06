"use client";

import { useQuickAdd, type EntryKind } from "@/components/shell/quick-add";

/** Inline action that opens the quick-add sheet on the right form. */
export function AddLink({ kind, children }: { kind: EntryKind; children: React.ReactNode }) {
  const { open } = useQuickAdd();
  return (
    <button
      type="button"
      onClick={() => open(kind)}
      className="text-sm text-link underline-offset-4 hover:underline"
    >
      {children}
    </button>
  );
}
