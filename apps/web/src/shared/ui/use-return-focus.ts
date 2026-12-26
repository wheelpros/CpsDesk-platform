import { useRef } from "react";

interface FocusHandlers {
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
}

/** What to go back to. A menu closes behind the dialog it opened, so its button stands in for it. */
function openerOf(focused: Element | null): Element | null {
  const button = focused?.closest('[role="menu"]')?.getAttribute("aria-labelledby");
  return (button && document.getElementById(button)) || focused;
}

/**
 * The page, unless something already has focus: a question that closes together
 * with its window runs last, after the window has handed focus to its own opener.
 */
function pageUnlessFocused(): Element | null {
  const { activeElement, body } = document;
  return activeElement && activeElement !== body
    ? activeElement
    : document.getElementById("main-content");
}

/**
 * Radix hands focus back only to a dialog's own trigger. Most of ours are
 * opened from state, so this returns it to whatever was focused before, or to
 * the page itself once that is gone, such as the button of a deleted row.
 */
export function useReturnFocus({ onOpenAutoFocus, onCloseAutoFocus }: FocusHandlers) {
  const opener = useRef<Element | null>(null);
  return {
    onOpenAutoFocus: (event: Event) => {
      opener.current = openerOf(document.activeElement);
      onOpenAutoFocus?.(event);
    },
    onCloseAutoFocus: (event: Event) => {
      onCloseAutoFocus?.(event);
      if (event.defaultPrevented) return;
      const target = opener.current?.isConnected ? opener.current : pageUnlessFocused();
      if (!(target instanceof HTMLElement)) return;
      event.preventDefault();
      target.focus();
    },
  };
}
