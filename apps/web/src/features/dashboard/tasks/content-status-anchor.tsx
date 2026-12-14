import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";

interface ContentStatusAnchorProps {
  postId: string;
  active: RefObject<string | null>;
  children: ReactNode;
}

/** A status group or responsive layout change mounts a new control for the same post. */
export function ContentStatusAnchor({ postId, active, children }: ContentStatusAnchorProps) {
  const container = useRef<HTMLSpanElement>(null);
  const remember = () => {
    active.current = postId;
  };

  useLayoutEffect(() => {
    if (active.current !== postId || document.activeElement !== document.body) return;
    container.current?.querySelector<HTMLElement>('[role="combobox"]')?.focus();
  }, [active, postId]);

  return (
    <span
      ref={container}
      className="contents"
      onFocusCapture={remember}
      onPointerDownCapture={remember}
    >
      {children}
    </span>
  );
}
