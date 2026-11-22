import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { GitMerge } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ClientProfile, ClientSummary } from "@cpsdesk/contracts";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import { errorMessage } from "@/shared/lib/error-message";
import { buttonVariants } from "@/shared/ui/button";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/shared/ui/command";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { toast } from "@/shared/ui/sonner";
import { clientsApi } from "../clients-api";
import { clientPageQuery } from "../clients-queries";
import { useClientMutation } from "./use-client-mutation";

/** Folding a duplicate account into this one: pick it, read what moves, type MERGE. */
export function MergeSection({ client }: { client: ClientProfile }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [source, setSource] = useState<ClientSummary | null>(null);
  const preview = useQuery({
    queryKey: ["clients", "merge-preview", client.id, source?.id],
    queryFn: () => clientsApi.mergePreview(client.id, source!.id),
    enabled: Boolean(source),
  });
  const merge = useClientMutation(
    () => clientsApi.merge(client.id, source!.id),
    async () => {
      toast(t("clientProfile.merge.done"));
      setSource(null);
      await navigate({ to: "/clients/$id", params: { id: client.id }, replace: true });
    },
  );
  const plan = preview.data;

  return (
    <div className="flex flex-wrap items-center gap-2.5 border-t border-line px-4 py-3.5 tablet:px-6">
      <MergePicker excludeId={client.id} onPick={setSource} />
      <ConfirmDialog
        open={source !== null}
        onOpenChange={(open) => {
          if (open) return;
          setSource(null);
          merge.reset();
        }}
        title={t("clientProfile.merge.title")}
        description={
          plan
            ? t("clientProfile.merge.body", {
                source: plan.source.name,
                target: plan.target.name,
                people: t("clientProfile.merge.people", { count: plan.moves.people }),
              })
            : t("loading")
        }
        word="MERGE"
        wordLabel={t("shared.typeToConfirm", { word: "MERGE" })}
        confirmLabel={t("clientProfile.merge.confirm")}
        cancelLabel={t("shared.cancel")}
        pending={merge.isPending}
        confirmDisabled={!plan || !plan.fits}
        onConfirm={() => merge.mutate(undefined)}
      >
        {plan?.namesDiffer && (
          <p
            role="note"
            className="rounded-[0.625rem] bg-warn-soft px-3.5 py-3 text-[13px] text-warn"
          >
            {t("clientProfile.merge.namesDiffer")}
          </p>
        )}
        {plan && !plan.fits && (
          <p role="alert" className="text-[13px] text-danger">
            {t("clientProfile.merge.tooMany")}
          </p>
        )}
        {(merge.isError || preview.isError) && (
          <p role="alert" className="text-[13px] text-danger">
            {errorMessage(merge.error ?? preview.error, t, { 409: "clientProfile.merge.tooMany" })}
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}

/** A searchable list of the other clients, asked of the API as the viewer types. */
function MergePicker({
  excludeId,
  onPick,
}: {
  excludeId: string;
  onPick: (client: ClientSummary) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const search = useDebouncedValue(typed.trim());
  const clients = useQuery({ ...clientPageQuery({ page: 1, search }), enabled: open });
  const others = (clients.data?.items ?? []).filter((c) => c.id !== excludeId);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className={buttonVariants({ variant: "soft", size: "sm" })}>
        <GitMerge aria-hidden />
        {t("clientProfile.merge.open")}
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0">
        <Command shouldFilter={false}>
          <CommandInput
            value={typed}
            onValueChange={setTyped}
            placeholder={t("clients.search")}
            aria-label={t("clients.search")}
          />
          <CommandList>
            <CommandEmpty>
              {t(clients.isFetching ? "loading" : "clientProfile.merge.none")}
            </CommandEmpty>
            {others.map((client) => (
              <CommandItem
                key={client.id}
                value={client.id}
                onSelect={() => {
                  setOpen(false);
                  onPick(client);
                }}
              >
                <span className="grid">
                  <span dir="auto" className="font-bold">
                    {client.name}
                  </span>
                  <span dir="ltr" className="text-xs text-ink-muted">
                    {client.ownerEmail}
                  </span>
                </span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
