import type { DemoLink } from "@cpsdesk/contracts";

/** The company, and who asked to see the demo. */
export function LinkVisitor({ link }: { link: DemoLink }) {
  return (
    <div className="grid min-w-0">
      <bdi className="truncate text-[15px] font-bold tablet:text-[13px]">{link.company}</bdi>
      <bdi className="truncate text-xs text-ink-muted">{link.visitorName}</bdi>
      <span className="truncate text-xs text-ink-muted">
        <span dir="ltr">{link.email}</span>
      </span>
    </div>
  );
}
