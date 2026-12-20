import { LockKeyhole } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { ApiRequestError } from "@/shared/lib/api";
import { LoadFailure } from "@/shared/ui/load-failure";

export function UnavailableChat({ error, onBack }: { error: unknown; onBack: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="grid flex-1 place-content-center justify-items-center gap-3 bg-canvas p-6 text-center">
      {error instanceof ApiRequestError && [403, 404].includes(error.status) ? (
        <>
          <LockKeyhole aria-hidden className="size-7 text-ink-muted" />
          <h2 className="font-bold">{t("messages.errors.unavailable")}</h2>
        </>
      ) : (
        <LoadFailure error={error} />
      )}
      <Button variant="secondary" onClick={onBack}>
        {t("messages.back")}
      </Button>
    </div>
  );
}
