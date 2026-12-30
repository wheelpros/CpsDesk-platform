import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Skeleton } from "@/shared/ui/skeleton";
import { contractPartiesQuery } from "../../data/contracts-queries";
import { useContractStart } from "../../templates/use-contract-start";
import { CloseLink } from "../close-link";
import type { ChosenClient } from "../draft/contract-form-context";
import { FormHeading } from "../form-heading";
import { ClientQuestion } from "../questions/client-question";
import { StepButtons } from "../steps/step-buttons";
import { StepLayout } from "../steps/step-layout";
import { StepQuestion } from "../steps/step-question";
import { NewContractForm } from "./new-contract-form";

/** The first question. Its answer makes the draft that the other questions fill in. */
export function NewContractPage() {
  const { t } = useTranslation();
  const canCreate = useCan()("contracts.create");
  const { client: clientId, template } = useSearch({ from: "/app/documents/contracts/new" });
  const navigate = useNavigate({ from: "/documents/contracts/new" });
  const start = useContractStart(template);
  const parties = useQuery({
    ...contractPartiesQuery(clientId ?? ""),
    enabled: Boolean(clientId) && canCreate,
  });
  const pick = ({ id }: ChosenClient) =>
    void navigate({ search: (current) => ({ ...current, client: id }), replace: true });

  if (!canCreate) return <LoadFailure status={403} />;
  if (start.error) return <LoadFailure error={start.error} />;
  return (
    <section>
      <FormHeading
        title={t("contracts.form.newTitle")}
        description={t("contracts.form.subtitle")}
      />
      {!clientId || parties.error ? (
        <NoClientYet onPick={pick} hasFailed={Boolean(parties.error)} />
      ) : parties.data && start.data ? (
        <NewContractForm
          key={parties.data.client.id}
          parties={parties.data}
          start={start.data}
          onPick={pick}
        />
      ) : (
        <Skeleton className="h-96 rounded-panel" />
      )}
    </section>
  );
}

interface NoClientYetProps {
  onPick: (client: ChosenClient) => void;
  /** The client in the address is gone, or isn't this person's to see. */
  hasFailed: boolean;
}

/** Nothing else can be asked before there is a client. */
function NoClientYet({ onPick, hasFailed }: NoClientYetProps) {
  const [isMissing, setMissing] = useState(hasFailed);
  const ask = () => setMissing(true);
  return (
    <StepLayout step="client" onStep={ask} onSubmit={ask}>
      <StepQuestion step="client">
        <ClientQuestion
          client={null}
          onPick={onPick}
          isMissing={isMissing || hasFailed}
          draft={null}
          edit={() => undefined}
        />
      </StepQuestion>
      <StepButtons
        step="client"
        onStep={ask}
        onNext={ask}
        canSkip={false}
        close={<CloseLink />}
        finish={null}
      />
    </StepLayout>
  );
}
