import { startTransition, type FormEvent } from "react";

/**
 * React 19 resets a <form action={…}> after every submission, including ones
 * that come back with validation errors, which wipes what the parent typed.
 * Submitting through onSubmit instead keeps the fields; forms that should clear
 * on success re-mount via a key.
 */
export function keepValues(action: (data: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => action(data));
  };
}
