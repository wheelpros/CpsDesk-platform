import { textDirectionOf } from "@cpsdesk/contracts";
import { cn } from "@/shared/lib/cn";
import { Skeleton } from "@/shared/ui/skeleton";
import { useTextsIn } from "../../wording/use-texts-in";
import type { PaperContract } from "../paper-contract";
import { PaperSignatures } from "./paper-signatures";
import { PaperTextsProvider } from "../paper-texts";

type Signed = Pick<
  PaperContract,
  "language" | "firstParty" | "secondParty" | "signatures" | "signers"
>;

/** The page that is added to the agency's own PDF, for both signatures. */
export function SignatureSheet({ contract, className }: { contract: Signed; className?: string }) {
  const { language } = contract;
  const t = useTextsIn(language);
  if (!t) return <Skeleton className="h-40" />;
  return (
    <PaperTextsProvider value={{ t, language }}>
      <section
        lang={language}
        dir={textDirectionOf(language)}
        className={cn("grid gap-3 text-sm leading-relaxed text-ink", className)}
      >
        <h3 className="text-[15px] font-bold">{t("contracts.paper.sections.signatures")}</h3>
        <PaperSignatures contract={contract} />
      </section>
    </PaperTextsProvider>
  );
}
