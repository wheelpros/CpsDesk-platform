import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { LoadFailure } from "@/shared/ui/load-failure";

/** Shown when a page fails to open: why, in the reader's language, and a way to try again. */
export function PageError({ error }: ErrorComponentProps) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <div className="mx-auto grid max-w-md justify-items-center gap-4 px-6 py-14">
      <LoadFailure error={error} />
      <Button onClick={() => void router.invalidate()}>{t("shared.tryAgain")}</Button>
    </div>
  );
}
