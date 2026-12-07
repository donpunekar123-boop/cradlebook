import { toast } from "@/lib/toast";

/**
 * The confirmation after logging something: "Logged 120 ml bottle · Dad", with
 * an Undo button that removes the entry again and says so.
 */
export function loggedToast(message: string, undo: () => Promise<{ ok: boolean }>) {
  toast(message, {
    action: {
      label: "Undo",
      onClick: () =>
        void undo().then((r) => (r.ok ? toast("Removed") : toast.error("Could not undo, it may already be gone"))),
    },
  });
}
