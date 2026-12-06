import type { Message } from "@cpsdesk/contracts";
import { useEffect, useRef, useState } from "react";

/** How long a message jumped to stays lit. */
const HIGHLIGHT_MS = 1_600;

interface JumpOptions {
  messages: readonly Message[];
  hasOlder: boolean;
  loadingOlder: boolean;
  loadOlder: () => void;
  /** A message asked for from outside, such as a search result. */
  focus: string | null;
}

/**
 * Brings a message into view and lights it. One that isn't loaded yet is
 * reached by loading older pages until it is, or until the chat runs out.
 */
export function useJumpToMessage({
  messages,
  hasOlder,
  loadingOlder,
  loadOlder,
  focus,
}: JumpOptions) {
  const [wanted, setWanted] = useState(focus);
  const [lastFocus, setLastFocus] = useState(focus);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  if (focus !== lastFocus) {
    setLastFocus(focus);
    setWanted(focus);
  }

  useEffect(() => {
    if (!wanted || loadingOlder) return;
    const target = document.getElementById(`message-${wanted}`);
    if (target) {
      target.scrollIntoView({ block: "center" });
      setHighlighted(wanted);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setHighlighted(null), HIGHLIGHT_MS);
    }
    if (target || !hasOlder) setWanted(null);
    else loadOlder();
  }, [wanted, messages, hasOlder, loadingOlder, loadOlder]);

  useEffect(() => () => clearTimeout(timer.current), []);

  return { highlighted, jumpTo: setWanted };
}
