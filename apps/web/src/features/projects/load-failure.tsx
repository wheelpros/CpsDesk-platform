import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";

/**
 * Why a page couldn't load: not found (missing, or not the viewer's to see),
 * not allowed, or a plain failure. Shown in place of the page (U-11).
 */
export function LoadFailure({ error, status }: { error?: unknown; status?: number }) {
  const { t } = useTranslation();
  const code = status ?? (error instanceof ApiRequestError ? error.status : 0);
  const key =
    code === 404 ? "projects.notFound" : code === 403 ? "errors.noAccess" : "errors.loadFailed";
  return (
    <p role="alert" className="rounded-panel bg-surface px-6 py-10 text-center text-ink-muted">
      {t(key)}
    </p>
  );
}
