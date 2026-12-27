import type { DemoLink } from "@cpsdesk/contracts";

/**
 * Names the visitor in a window. The main demo's session recordings show its
 * text, and a visitor is a real person, so this and the list are masked.
 */
export function WhoseDemo({ link }: { link: DemoLink }) {
  return (
    <p
      data-clarity-mask="true"
      className="grid gap-0.5 rounded-control bg-brand-soft px-4 py-3 text-sm wrap-anywhere"
    >
      <bdi className="font-bold">{link.company}</bdi>
      <bdi className="text-ink-muted">{link.visitorName}</bdi>
    </p>
  );
}
