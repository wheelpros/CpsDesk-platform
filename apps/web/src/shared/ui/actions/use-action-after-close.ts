import { useRef } from "react";
import type { PopupAction } from "./popup-action";

/**
 * Runs the chosen action once its menu has closed and handed focus back to the
 * button that opened it, so a pop-up the action opens returns focus there too.
 */
export function useActionAfterClose() {
  const trigger = useRef<HTMLButtonElement>(null);
  const chosen = useRef<PopupAction | null>(null);
  return {
    trigger,
    choose: (action: PopupAction) => {
      chosen.current = action;
    },
    onCloseAutoFocus: (event: Event) => {
      const action = chosen.current;
      chosen.current = null;
      if (!action) return;
      event.preventDefault();
      trigger.current?.focus();
      action.onSelect?.();
    },
  };
}
