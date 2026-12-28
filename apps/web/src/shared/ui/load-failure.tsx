import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { Button } from "./button";

interface LoadFailureProps {
  error?: unknown;
  status?: number;
  notFoundMessage?: string;
  /** What to say about a plain failure, where the page knows more. */
  failedMessage?: string;
  /** Offers "Try again", unless trying again could only fail the same way. */
  onRetry?: () => void;
}

/**
 * Why a page couldn't load: not found (missing, or not the viewer's to see),
 * not allowed, or a plain failure. Shown in place of the page.
 */
export function LoadFailure({
  error,
  status,
  notFoundMessage,
  failedMessage,
  onRetry,
}: LoadFailureProps) {
  const { t } = useTranslation();
  const code = status ?? (error instanceof ApiRequestError ? error.status : 0);
  const isFinal = code === 404 || code === 403;
  const message = () => {
    if (code === 404) return notFoundMessage ?? t("errors.notFound");
    if (code === 403) return t("errors.noAccess");
    return failedMessage ?? t("errors.loadFailed");
  };
  return (
    <div className="rounded-panel bg-surface px-6 py-10 text-center text-ink-muted">
      <p role="alert">{message()}</p>
      {onRetry && !isFinal && (
        <Button type="button" variant="secondary" className="mt-4" onClick={onRetry}>
          {t("shared.tryAgain")}
        </Button>
      )}
    </div>
  );
}
