import type { InquiryDetail } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { TO_EDIT } from "@/shared/lib/to-edit";
import { useFreshSteps } from "@/shared/ui/form-steps/use-fresh-steps";
import { LoadFailure } from "@/shared/ui/load-failure";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { inquiryOwnersQuery, inquiryQuery } from "../inquiries-queries";
import { InquiryBuilder } from "./inquiry-builder";
import type { InquiryStep } from "./model/inquiry-steps";

export function NewInquiryPage() {
  const { t } = useTranslation();
  const { step = "details" } = useSearch({ from: "/app/inquiries/new" });
  const navigate = useNavigate();
  const steps = useFreshSteps<InquiryStep>(
    "details",
    step,
    (next) => void navigate({ to: "/inquiries/new", search: { step: next }, replace: true }),
  );
  return (
    <section>
      <PageHeader
        title={t("inquiries.builder.newTitle")}
        description={t("inquiries.builder.newSubtitle")}
        back={{ to: "/inquiries", label: t("inquiries.back") }}
      />
      <BuilderLoader {...steps} />
    </section>
  );
}

export function EditInquiryPage() {
  const { t } = useTranslation();
  const { id } = useParams({ from: "/app/inquiries/$id/edit" });
  const { step = "details" } = useSearch({ from: "/app/inquiries/$id/edit" });
  const navigate = useNavigate();
  const onStep = (next: InquiryStep) =>
    void navigate({
      to: "/inquiries/$id/edit",
      params: { id },
      search: { step: next },
      replace: true,
    });
  return (
    <section>
      <PageHeader
        title={t("inquiries.builder.editTitle")}
        description={t("inquiries.builder.editSubtitle")}
        back={{ to: "/inquiries/$id", params: { id }, label: t("inquiries.builder.backToInquiry") }}
      />
      <BuilderLoader inquiryId={id} step={step} onStep={onStep} />
    </section>
  );
}

interface BuilderLoaderProps {
  inquiryId?: string;
  step: InquiryStep;
  onStep: (step: InquiryStep) => void;
}

/** The builder once its owners and inquiry are in; only managers build. */
function BuilderLoader({ inquiryId, step, onStep }: BuilderLoaderProps) {
  const manages = useCan()("inquiries.write");
  const owners = useQuery({ ...inquiryOwnersQuery, enabled: manages });
  const inquiry = useQuery({
    ...inquiryQuery(inquiryId ?? ""),
    ...TO_EDIT,
    enabled: Boolean(inquiryId),
  });
  if (!manages) return <LoadFailure status={403} />;
  const failed = owners.error ?? (inquiryId ? inquiry.error : null);
  if (failed) return <LoadFailure error={failed} />;
  if (!owners.data || (inquiryId && !inquiry.isFetchedAfterMount)) {
    return <Skeleton className="h-96 rounded-panel" />;
  }
  const existing: InquiryDetail | undefined = inquiry.data;
  return (
    <InquiryBuilder owners={owners.data.items} inquiry={existing} step={step} onStep={onStep} />
  );
}
