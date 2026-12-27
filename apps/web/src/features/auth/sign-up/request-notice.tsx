import { useEffect, useRef, type ReactNode } from "react";
import { PlainAuthLayout } from "../layout/auth-layout";
import { LogInPrompt } from "./log-in-prompt";

/**
 * Takes the form's place once there is nothing left to fill in. Whatever had the
 * focus is gone, so the heading takes it, which also reads the news out.
 */
export function RequestNotice({ title, children }: { title: string; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <PlainAuthLayout title={title} hasOwnHeading switchPrompt={<LogInPrompt />}>
      <h1
        ref={heading}
        tabIndex={-1}
        aria-describedby="request-next"
        className="text-2xl font-bold outline-none"
      >
        {title}
      </h1>
      <p id="request-next" className="mt-2 text-sm leading-normal text-ink-muted">
        {children}
      </p>
    </PlainAuthLayout>
  );
}
