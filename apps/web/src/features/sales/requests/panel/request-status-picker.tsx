import {
  DEMO_REQUEST_STATUSES,
  type DemoRequest,
  type DemoRequestStatus,
} from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { toast } from "@/shared/ui/sonner";
import { RequestStatusMark } from "../request-labels";
import { requestsApi } from "../requests-api";
import { useRequestChange } from "../use-request-change";

interface RequestStatusPickerProps {
  request: DemoRequest;
  onChange: (request: DemoRequest) => void;
}

/** Any status can follow any other: someone may be called back after their request was closed. */
export function RequestStatusPicker({ request, onChange }: RequestStatusPickerProps) {
  const { t } = useTranslation();
  const change = useRequestChange(
    (status: DemoRequestStatus) => requestsApi.setStatus(request.id, status),
    (changed) => {
      toast.success(t("sales.requests.statusSaved"));
      onChange(changed);
    },
  );
  return (
    <div
      role="group"
      aria-label={t("sales.requests.columns.status")}
      aria-busy={change.isPending}
      className="flex flex-wrap gap-2"
    >
      {DEMO_REQUEST_STATUSES.map((status) => (
        <button
          key={status}
          type="button"
          aria-pressed={status === request.status}
          disabled={change.isPending}
          onClick={() => status !== request.status && change.mutate(status)}
          className="min-h-11 rounded-control border border-line px-3 hover:bg-nav-hover aria-pressed:border-brand aria-pressed:bg-brand-soft"
        >
          <RequestStatusMark status={status} />
        </button>
      ))}
    </div>
  );
}
