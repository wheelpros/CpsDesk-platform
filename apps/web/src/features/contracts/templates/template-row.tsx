import type { ContractType, Locale } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { Pencil } from "lucide-react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { languageOption } from "@/shared/preferences/language-options";
import { buttonVariants } from "@/shared/ui/button";
import { SmallSignaturePage } from "../look/signature-page-small";
import type { StarterKey } from "./starter-templates";

type TemplateRowProps = { name: string; type: ContractType; language: Locale } & (
  { id: string; starter?: undefined } | { starter: StarterKey; id?: undefined }
);

/** One template, to start a contract from or to change. */
export function TemplateRow({ id, starter, name, type, language }: TemplateRowProps) {
  const { t } = useTranslation();
  const named = { name: isolate(name) };
  const edit = buttonVariants({ variant: "secondary", size: "sm" });
  const editContent = (
    <>
      <Pencil aria-hidden />
      {t("contracts.menu.edit")}
    </>
  );
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-xl border border-line p-3">
      <span className="h-13 w-11 shrink-0 overflow-hidden rounded-lg">
        <SmallSignaturePage signedBy={[]} />
      </span>
      <span className="grid min-w-36 flex-1">
        <b className="truncate text-sm">
          <bdi>{name}</bdi>
        </b>
        <span className="text-xs text-ink-muted">
          {t(`contracts.type.${type}`)} · {languageOption(language).name}
        </span>
      </span>
      <span className="flex gap-2">
        <Link
          to="/documents/contracts/new"
          search={{ template: id ?? starter }}
          aria-label={t("contracts.templates.useNamed", named)}
          className={buttonVariants({ size: "sm" })}
        >
          {t("contracts.templates.use")}
        </Link>
        {id ? (
          <Link
            to="/documents/contracts/templates/$id"
            params={{ id }}
            aria-label={t("contracts.templates.editNamed", named)}
            className={edit}
          >
            {editContent}
          </Link>
        ) : (
          <Link
            to="/documents/contracts/templates/new"
            search={{ from: starter }}
            aria-label={t("contracts.templates.editNamed", named)}
            className={edit}
          >
            {editContent}
          </Link>
        )}
      </span>
    </li>
  );
}
