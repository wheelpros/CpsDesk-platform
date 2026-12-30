import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/current-locale";
import { ChoiceCards } from "@/shared/ui/choice-cards";
import { FormDialog } from "@/shared/ui/form-dialog";
import { toast } from "@/shared/ui/sonner";
import { contractProblem } from "../actions/contract-problem";
import { contractsApi } from "../data/contracts-api";
import { contractQuery, useRefreshContracts } from "../data/contracts-queries";
import type { ChosenClient } from "../form/draft/contract-form-context";
import { ClientField } from "../form/parts/basics/client-field";
import { DateFields } from "../form/parts/date-fields";
import { TitleField } from "../form/parts/basics/title-field";
import { PdfField } from "./pdf-field";
import { emptyUpload, toUpload, uploadGaps, type UploadDraft } from "./upload-draft";

interface UploadContractDialogProps {
  /** Already chosen, from the client's own profile. */
  client?: ChosenClient;
  onClose: () => void;
}

const SOURCES = ["pdf", "paper"] as const;

/** A PDF of the agency's own: to be signed here, or already signed on paper. */
export function UploadContractDialog({ client, onClose }: UploadContractDialogProps) {
  const { t } = useTranslation();
  const language = useLocale();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const refresh = useRefreshContracts();
  const [draft, setDraft] = useState<UploadDraft>(() => emptyUpload(client ?? null));
  const [isChecked, setChecked] = useState(false);
  const change = (next: Partial<UploadDraft>) => setDraft((current) => ({ ...current, ...next }));
  const gaps = isChecked ? uploadGaps(draft) : [];
  const isPaper = draft.source === "paper";

  const upload = useMutation({
    mutationFn: (input: NonNullable<ReturnType<typeof toUpload>>) => contractsApi.upload(...input),
    onSuccess: async (saved) => {
      queryClient.setQueryData(contractQuery(saved.id).queryKey, saved);
      toast.success(t(isPaper ? "contracts.toast.added" : "contracts.toast.uploaded"));
      onClose();
      const params = { id: saved.id };
      await (saved.can.edit
        ? navigate({ to: "/documents/contracts/$id/edit", params })
        : navigate({ to: "/documents/contracts/$id", params }));
      await refresh();
    },
  });

  function submit() {
    setChecked(true);
    const input = toUpload(draft, language);
    if (input) upload.mutate(input);
  }

  return (
    <FormDialog
      className="max-w-140"
      title={t("contracts.upload.title")}
      description={t("contracts.upload.subtitle")}
      submitLabel={t(isPaper ? "contracts.upload.add" : "contracts.upload.continue")}
      changed={Boolean(draft.title || draft.file || draft.startsOn || draft.endsOn)}
      pending={upload.isPending}
      error={upload.isError && contractProblem(upload.error, t)}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      onClose={onClose}
    >
      <ChoiceCards
        legend={t("contracts.upload.kind")}
        value={draft.source}
        onChange={(source) => change({ source })}
        choices={SOURCES.map((source) => ({
          value: source,
          label: t(`contracts.upload.${source}.title`),
          hint: t(`contracts.upload.${source}.hint`),
        }))}
      />
      <ClientField
        client={draft.client}
        onPick={(picked) => change({ client: picked })}
        isMissing={gaps.includes("client")}
      />
      <TitleField
        value={draft.title}
        onChange={(title) => change({ title })}
        isMissing={gaps.includes("title")}
      />
      <DateFields
        startsOn={draft.startsOn}
        endsOn={draft.endsOn}
        onChange={change}
        marked={{ startsOn: gaps.includes("startsOn"), endsOn: gaps.includes("endsOn") }}
      />
      <PdfField
        label={t(`contracts.upload.${draft.source}.file`)}
        fileName={draft.file?.name ?? null}
        onPick={(file) => change({ file })}
        error={gaps.includes("file") ? t("contracts.upload.required") : undefined}
      />
    </FormDialog>
  );
}
