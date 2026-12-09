import { useBuilderContext } from "../builder-context";
import type { DraftSection } from "../draft/draft";
import { QuestionList } from "./question-list";
import { ClosedHeader, OpenHeader } from "./section-header";

interface SectionCardProps {
  section: DraftSection;
  index: number;
}

/** A section: its questions when open, a line when closed. A simple form is one open card without a header. */
export function SectionCard({ section, index }: SectionCardProps) {
  const builder = useBuilderContext();
  const isOpen = !builder.sectioned || builder.section.key === section.key;
  return (
    <section className="min-w-0 rounded-[1.375rem] border border-line bg-surface">
      {builder.sectioned &&
        (isOpen ? (
          <OpenHeader section={section} index={index} />
        ) : (
          <ClosedHeader section={section} index={index} />
        ))}
      {isOpen && <QuestionList section={section} />}
    </section>
  );
}
