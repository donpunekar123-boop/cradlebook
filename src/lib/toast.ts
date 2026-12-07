import { toast as sonner } from "sonner";

import { haptic } from "./haptics";

type Toast = typeof sonner;

/**
 * Sonner's toast with a matching vibration: a short double tick when something
 * is saved or done, a firmer one for an error. Import this instead of "sonner".
 */
export const toast: Toast = Object.assign(
  ((...args: Parameters<Toast>) => {
    haptic("success");
    return sonner(...args);
  }) as Toast,
  sonner,
  {
    success: ((...args: Parameters<Toast["success"]>) => {
      haptic("success");
      return sonner.success(...args);
    }) as Toast["success"],
    error: ((...args: Parameters<Toast["error"]>) => {
      haptic("warning");
      return sonner.error(...args);
    }) as Toast["error"],
  },
);
