import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AuthLayout } from "@/features/auth/layout/auth-layout";
import { ApiRequestError } from "@/shared/lib/api";
import { publicInquiryApi } from "./public-inquiry-api";
import { PublicLeadForm } from "./public-lead-form";

/** The page behind an inquiry's link: the form, a note when it is closed, then the thank-you. */
export function PublicInquiryPage() {
  const { t } = useTranslation();
  const { slug } = useParams({ from: "/i/$slug" });
  const [thankYou, setThankYou] = useState<string | null | undefined>(undefined);
  const inquiry = useQuery({
    queryKey: ["public-inquiry", slug],
    queryFn: () => publicInquiryApi.view(slug),
    retry: false,
  });

  if (thankYou !== undefined) {
    return (
      <AuthLayout
        title={t("inquiries.answer.sent")}
        lede={thankYou ?? t("inquiries.answer.sentBody")}
      />
    );
  }
  if (inquiry.error) {
    const missing = inquiry.error instanceof ApiRequestError && inquiry.error.status === 404;
    return (
      <AuthLayout
        title={t(missing ? "inquiries.answer.missing" : "inquiries.answer.failed")}
        lede={t(missing ? "inquiries.answer.missingBody" : "inquiries.answer.failedBody")}
      />
    );
  }
  if (!inquiry.data)
    return <AuthLayout title={t("inquiries.answer.loading")} lede={t("loading")} />;
  if (inquiry.data.state === "closed") {
    return <AuthLayout title={inquiry.data.title} lede={t("inquiries.answer.closedBody")} />;
  }
  return (
    <AuthLayout
      title={inquiry.data.title}
      lede={inquiry.data.intro && <p className="whitespace-pre-line">{inquiry.data.intro}</p>}
    >
      <PublicLeadForm slug={slug} asked={inquiry.data} onSent={setThankYou} />
    </AuthLayout>
  );
}
