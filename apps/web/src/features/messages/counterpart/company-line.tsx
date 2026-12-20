import type { ChatCounterpart } from "@cpsdesk/contracts";

export function CompanyLine({
  person,
  stacked = false,
}: {
  person: ChatCounterpart;
  stacked?: boolean;
}) {
  if (!person.company) return null;
  return (
    <span
      className={
        stacked
          ? "grid gap-0.5 break-words text-sm text-ink-muted"
          : "truncate text-[13px] text-ink-muted"
      }
    >
      <bdi>{person.company.name}</bdi>
      {person.jobTitle && (
        <>
          {!stacked && " · "}
          <bdi>{person.jobTitle}</bdi>
        </>
      )}
    </span>
  );
}
