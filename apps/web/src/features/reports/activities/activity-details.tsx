/** What was to be done, as it was written. */
export function ActivityDetails({ details }: { details: string | null }) {
  if (!details) return null;
  return (
    <p className="text-[13px] whitespace-pre-line text-ink-muted">
      <bdi>{details}</bdi>
    </p>
  );
}
