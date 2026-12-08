import { useEffect, useLayoutEffect, useRef } from "react";

/** Close enough to the bottom that a new message should pull the view down with it. */
const NEAR_BOTTOM_PX = 120;

interface ThreadScrollOptions {
  /** Changes when older messages are added above. */
  oldestKey: string | undefined;
  /** Changes when anything is added below: a message, a pending send, typing. */
  newestKey: string;
  hasOlder: boolean;
  loadingOlder: boolean;
  loadOlder: () => void;
}

/**
 * A chat opens at its first unread message, or at the bottom; it follows new
 * messages while the reader is at the bottom; scrolling to the top loads older
 * ones without moving what the reader is looking at.
 */
export function useThreadScroll({
  oldestKey,
  newestKey,
  hasOlder,
  loadingOlder,
  loadOlder,
}: ThreadScrollOptions) {
  const scroller = useRef<HTMLDivElement>(null);
  const topEdge = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const heightBelowView = useRef<number | null>(null);

  const onScroll = () => {
    const el = scroller.current;
    if (el) atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
  };

  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el || heightBelowView.current === null) return;
    el.scrollTop = el.scrollHeight - heightBelowView.current;
    heightBelowView.current = null;
  }, [oldestKey]);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && atBottom.current) el.scrollTop = el.scrollHeight;
  }, [newestKey]);

  useLayoutEffect(() => {
    scroller.current?.querySelector("[data-unread-line]")?.scrollIntoView({ block: "start" });
  }, []);

  useEffect(() => {
    const root = scroller.current;
    const edge = topEdge.current;
    if (!root || !edge || !hasOlder || loadingOlder) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        heightBelowView.current = root.scrollHeight - root.scrollTop;
        loadOlder();
      },
      { root },
    );
    observer.observe(edge);
    return () => observer.disconnect();
  }, [hasOlder, loadingOlder, loadOlder]);

  return { scroller, topEdge, onScroll };
}
