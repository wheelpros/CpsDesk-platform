import type { DemoLink } from "@cpsdesk/contracts";

/** Names the visitor in a window about their demo. */
export function WhoseDemo({ demo }: { demo: DemoLink }) {
  return (
    <p className="grid gap-0.5 rounded-control bg-brand-soft px-4 py-3 text-sm wrap-anywhere">
      <bdi className="font-bold">{demo.visitorName}</bdi>
      <bdi>{demo.company}</bdi>
    </p>
  );
}
