import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/current-locale";
import { buttonVariants } from "@/shared/ui/button";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { SheetDialog } from "@/shared/ui/sheet-dialog";
import { contractTemplatesQuery } from "../data/contracts-queries";
import { STARTER_KEYS, starterType } from "./starter-templates";
import { TemplateRow } from "./template-row";

/** The agency's own templates first, then the ones every agency starts with. */
export function TemplatesDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const language = useLocale();
  const templates = useQuery(contractTemplatesQuery);
  return (
    <SheetDialog
      title={t("contracts.templates.title")}
      description={t("contracts.templates.subtitle")}
      onClose={onClose}
      narrow
      footer={
        <Link
          to="/documents/contracts/templates/new"
          className={buttonVariants({ className: "max-tablet:col-span-2" })}
        >
          <Plus aria-hidden />
          {t("contracts.templates.new")}
        </Link>
      }
    >
      {templates.isPending && <LoadingRows rows={3} />}
      {templates.isError && !templates.data && (
        <LoadFailure error={templates.error} onRetry={() => void templates.refetch()} />
      )}
      {templates.data && (
        <ul className="grid gap-2.5">
          {templates.data.items.map(({ id, name, type, language: written }) => (
            <TemplateRow key={id} id={id} name={name} type={type} language={written} />
          ))}
          {STARTER_KEYS.map((key) => (
            <TemplateRow
              key={key}
              starter={key}
              name={t(`contracts.templates.starters.${key}`)}
              type={starterType(key)}
              language={language}
            />
          ))}
        </ul>
      )}
    </SheetDialog>
  );
}
