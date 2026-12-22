import { AudienceTag, type StepAudience } from "./audience-tag";

interface StepHeadingProps {
  title: string;
  /** None for a form whose steps all have the same readers. */
  audience?: { kind: StepAudience; label: string };
  description: string;
}

/** A step's title and one line of help, with a badge where steps differ in who sees them. */
export function StepHeading({ title, audience, description }: StepHeadingProps) {
  return (
    <div className="grid gap-1">
      <h2 className="flex flex-wrap items-center gap-2.5 text-[17px] font-bold">
        {title}
        {audience && <AudienceTag {...audience} />}
      </h2>
      <p className="text-[13px] text-ink-muted">{description}</p>
    </div>
  );
}
