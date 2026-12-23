import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isolate } from "@/shared/lib/bidi";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { SignUpRequestDetail } from "@cpsdesk/contracts";
import { useCan } from "@/features/auth/use-session";
import { useFormatDate } from "@/shared/lib/time/dates";
import { errorMessage } from "@/shared/lib/error-message";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardHeader, CardTitle } from "@/shared/ui/card";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { toast } from "@/shared/ui/sonner";
import { ClientHeader } from "../client-header";
import { clientsApi } from "../clients-api";
import { CLIENTS, signUpQuery } from "../clients-queries";
import { DetailField, DetailGrid } from "../detail-field";
import { NotFoundOrFailed } from "../not-found-or-failed";

/** One waiting sign-up, as the original user-details.html showed an unapproved client. */
export function SignUpRequestPage() {
  const { t } = useTranslation();
  const { id } = useParams({ from: "/app/clients/sign-ups/$id" });
  const request = useQuery(signUpQuery(id));

  return (
    <section>
      <PageHeader
        title={t("signUpRequest.title")}
        description={t("signUpRequest.subtitle")}
        back={{ to: "/clients", label: t("clients.backToList") }}
      />
      {request.isPending && <Skeleton className="h-28 rounded-panel" />}
      {request.isError && <NotFoundOrFailed error={request.error} />}
      {request.data && <SignUpRequest request={request.data} />}
    </section>
  );
}

function SignUpRequest({ request }: { request: SignUpRequestDetail }) {
  const { t } = useTranslation();
  const can = useCan();
  const formatDate = useFormatDate();
  const decides = can("clients.approve");
  return (
    <>
      <ClientHeader
        name={request.company}
        subtitle={t("signUpRequest.registered", { date: formatDate(request.createdAt) })}
        badge={<Badge variant="warn">{t("clients.status.pending")}</Badge>}
        actions={decides && <Decision request={request} />}
      >
        {request.companyTaken && (
          <p
            role="note"
            className="mx-4 mb-5 rounded-[0.625rem] bg-warn-soft px-3.5 py-3 text-[13px] font-semibold text-warn tablet:mx-6"
          >
            {t("signUpRequest.companyTaken")}
          </p>
        )}
      </ClientHeader>
      <p className="mb-5.5 rounded-[0.875rem] border border-dashed border-field-line bg-surface px-5 py-4 text-ink-muted">
        {t(decides ? "signUpRequest.nothingYet" : "signUpRequest.waitingOnDirector")}
      </p>
      <Card>
        <CardHeader>
          <CardTitle>{t("clientProfile.details.title")}</CardTitle>
        </CardHeader>
        <DetailGrid>
          <DetailField label={t("clientProfile.details.name")}>
            <bdi>{request.name}</bdi>
          </DetailField>
          <DetailField label={t("clientProfile.details.email")}>
            <span dir="ltr">{request.email}</span>
          </DetailField>
          <DetailField label={t("clientProfile.details.company")}>
            <bdi>{request.company}</bdi>
          </DetailField>
        </DetailGrid>
      </Card>
    </>
  );
}

function Decision({ request }: { request: SignUpRequestDetail }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState<"approve" | "reject" | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: CLIENTS });

  const approve = useMutation({
    mutationFn: () => clientsApi.approve(request.id),
    onSuccess: async ({ clientId }) => {
      toast.success(t("signUpRequest.approved", { company: isolate(request.company) }));
      await navigate({ to: "/clients/$id", params: { id: clientId }, replace: true });
      void refresh();
    },
  });
  const reject = useMutation({
    mutationFn: () => clientsApi.reject(request.id),
    onSuccess: async () => {
      toast.warning(t("signUpRequest.rejected"));
      await navigate({ to: "/clients", replace: true });
      void refresh();
    },
  });
  const pending = approve.isPending || reject.isPending;
  const failure = approve.error ?? reject.error;

  return (
    <>
      <Button variant="success" onClick={() => setAsking("approve")}>
        {t("signUpRequest.approve")}
      </Button>
      <Button variant="danger" onClick={() => setAsking("reject")}>
        {t("signUpRequest.reject")}
      </Button>
      <ConfirmDialog
        open={asking !== null}
        onOpenChange={(open) => {
          if (open) return;
          setAsking(null);
          approve.reset();
          reject.reset();
        }}
        variant={asking === "approve" ? "success" : "danger"}
        title={t(asking === "approve" ? "signUpRequest.approveTitle" : "signUpRequest.rejectTitle")}
        description={t(
          asking === "approve" ? "signUpRequest.approveBody" : "signUpRequest.rejectBody",
          {
            company: isolate(request.company),
            name: isolate(request.name),
            email: isolate(request.email),
          },
        )}
        confirmLabel={t(asking === "approve" ? "signUpRequest.approve" : "signUpRequest.reject")}
        cancelLabel={t("shared.cancel")}
        pending={pending}
        onConfirm={() => (asking === "approve" ? approve.mutate() : reject.mutate())}
      >
        {failure && (
          <p role="alert" className="text-[13px] text-danger">
            {errorMessage(failure, t, {
              404: "signUpRequest.gone",
              409: "signUpRequest.emailTaken",
            })}
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
