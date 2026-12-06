"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";

/** A failed page inside the app shell: say so plainly, offer one retry. */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="border-t border-hairline pt-6">
      <h1 className="text-title">This page didn’t load</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Nothing was lost. Check the connection and try again.
        {error.digest && <span className="block text-label">Reference {error.digest}</span>}
      </p>
      <Button type="button" variant="outline" className="mt-6 rounded-full" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
