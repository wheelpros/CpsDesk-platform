import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";

/** A 404 (missing, decided, or not the viewer's to see) says so; anything else is a load failure. */
export function NotFoundOrFailed({ error }: { error: unknown }) {
  const { t } = useTranslation();
  const missing = error instanceof ApiRequestError && error.status === 404;
  return (
    <p role="alert" className="rounded-panel bg-surface px-6 py-10 text-center text-ink-muted">
      {t(missing ? "clients.notFound" : "errors.loadFailed")}
    </p>
  );
}
