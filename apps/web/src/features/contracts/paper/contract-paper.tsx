import { sectionsIn, textDirectionOf } from "@cpsdesk/contracts";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { Skeleton } from "@/shared/ui/skeleton";
import type { ContractPlace } from "../form/parts/contract-place";
import { useTextsIn } from "../wording/use-texts-in";
import { PaperPart } from "./edit/paper-part";
import { sectionPlace } from "./edit/section-place";
import { MissingMark } from "./missing-mark";
import type { PaperContract } from "./paper-contract";
import { PaperDates, PaperSection, Written } from "./paper-section";
import { PaperTextsProvider, usePaperTexts } from "./paper-texts";

interface ContractPaperProps {
  contract: PaperContract;
  className?: string;
}

/** The contract as it is read, signed and printed, in its own language and direction. */
export function ContractPaper({ contract, className }: ContractPaperProps) {
  const { language } = contract;
  const t = useTextsIn(language);
  if (!t) return <Skeleton className="h-96 rounded-panel" />;
  return (
    <PaperTextsProvider value={{ t, language }}>
      <article
        lang={language}
        dir={textDirectionOf(language)}
        className={cn(
          "grid gap-6 text-sm leading-relaxed wrap-anywhere text-ink print:gap-5",
          className,
        )}
      >
        <PaperHeading contract={contract} />
        <PaperBody contract={contract} />
      </article>
    </PaperTextsProvider>
  );
}

function PaperHeading({ contract }: { contract: PaperContract }) {
  const { t } = usePaperTexts();
  const { title, type, reference } = contract;
  return (
    <header className="grid gap-1 border-b-2 border-ink pb-4.5">
      <PaperPart place={{ part: "type" }}>
        <p className="text-[13px] text-ink-muted">
          {t(`contracts.type.${type}`)}
          {reference && (
            <>
              {" · "}
              <span dir="ltr">{reference}</span>
            </>
          )}
        </p>
      </PaperPart>
      <PaperPart place={{ part: "title" }}>
        <h2 className="text-[22px] font-bold">
          {title.trim() ? <bdi>{title}</bdi> : <MissingMark>{t("contracts.title")}</MissingMark>}
        </h2>
      </PaperPart>
      <PaperDates contract={contract} />
    </header>
  );
}

/** Numbered as printed: a section left out leaves no gap, and the team's own come before the signatures. */
function PaperBody({ contract }: { contract: PaperContract }) {
  const { t } = usePaperTexts();
  const { sections, own } = contract.text;
  const main = sectionsIn(sections).filter((section) => section !== "signatures");
  return (
    <>
      {main.map((section, index) => (
        <NumberedSection
          key={section}
          number={index + 1}
          title={t(`contracts.paper.sections.${section}`)}
          place={sectionPlace(section)}
        >
          <PaperSection section={section} number={index + 1} contract={contract} />
        </NumberedSection>
      ))}
      {own.map(({ id, title, text }, index) => (
        <NumberedSection
          key={id}
          number={main.length + index + 1}
          title={title || t("contracts.paper.ownSection")}
          place={{ part: "own", id, input: "title" }}
        >
          <PaperPart place={{ part: "own", id, input: "text" }}>
            {text.trim() ? (
              <Written>{text}</Written>
            ) : (
              <p>
                <MissingMark>{t("contracts.paper.ownText")}</MissingMark>
              </p>
            )}
          </PaperPart>
        </NumberedSection>
      ))}
      <NumberedSection
        number={main.length + own.length + 1}
        title={t("contracts.paper.sections.signatures")}
        place={sectionPlace("signatures")}
      >
        <PaperSection
          section="signatures"
          number={main.length + own.length + 1}
          contract={contract}
        />
      </NumberedSection>
    </>
  );
}

interface NumberedSectionProps {
  number: number;
  title: string;
  place: ContractPlace;
  children: ReactNode;
}

function NumberedSection({ number, title, place, children }: NumberedSectionProps) {
  return (
    <section className="grid gap-2.5">
      <PaperPart place={place} name={title}>
        <h3 className="text-[15px] font-bold break-after-avoid">
          {number}. <bdi>{title}</bdi>
        </h3>
      </PaperPart>
      {children}
    </section>
  );
}
