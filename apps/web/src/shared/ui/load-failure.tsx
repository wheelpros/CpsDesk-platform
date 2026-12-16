import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";

interface LoadFailureProps {
  error?: unknown;
  status?: number;
  notFoundMessage?: string;
}

/**
 * Why a page couldn't load: not found (missing, or not the viewer's to see),
 * not allowed, or a plain failure. Shown in place of the page.
 */
export function LoadFailure({ error, status, notFoundMessage }: LoadFailureProps) {
  const { t } = useTranslation();
  const code = status ?? (error instanceof ApiRequestError ? error.status : 0);
  const message =
    code === 404
      ? (notFoundMessage ?? t("errors.notFound"))
      : t(code === 403 ? "errors.noAccess" : "errors.loadFailed");
  return (
    <p role="alert" className="rounded-panel bg-surface px-6 py-10 text-center text-ink-muted">
      {message}
    </p>
  );
}
