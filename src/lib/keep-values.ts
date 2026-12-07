import { startTransition, type FormEvent } from "react";

/** Actions with a submission still running (useActionState dispatchers are stable). */
const inFlight = new WeakSet<object>();

/**
 * React 19 resets a <form action={…}> after every submission, including ones
 * that come back with validation errors, which wipes what the parent typed.
 * Submitting through onSubmit instead keeps the fields; forms that should clear
 * on success re-mount via a key.
 *
 * Pass the action's pending flag too: React queues a second submit and runs it
 * after the first, so a quick double tap would otherwise save twice.
 */
export function keepValues(action: (data: FormData) => void, pending = false) {
  if (!pending) inFlight.delete(action);
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (inFlight.has(action)) return;
    inFlight.add(action);
    const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => action(data));
  };
}
