import type { AccessScope } from "@cpsdesk/contracts";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { AREA_LABEL } from "@/features/connected-apps/access-areas";
import { cn } from "@/shared/lib/cn";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/shared/ui/accordion";
import { Checkbox } from "@/shared/ui/checkbox";
import { isChange, isSensitive, type GroupedAreas } from "./area-groups";

interface AreaGroupProps extends GroupedAreas {
  chosen: readonly AccessScope[];
  disabled: boolean;
  onChange: (areas: readonly AccessScope[], on: boolean) => void;
}

/** One module: a checkbox for the whole group beside its toggle, and its areas when open. */
export function AreaGroup({ group, areas, chosen, disabled, onChange }: AreaGroupProps) {
  const { t } = useTranslation();
  const allowed = areas.filter((scope) => chosen.includes(scope)).length;
  const name = t(`connectedApps.director.picker.groups.${group}`);
  return (
    <AccordionItem value={group}>
      <div className="flex items-center gap-3">
        <Checkbox
          aria-label={t("connectedApps.director.picker.allowGroup", { group: name })}
          checked={allowed === areas.length ? true : allowed > 0 ? "indeterminate" : false}
          disabled={disabled}
          onCheckedChange={(on) => onChange(areas, on === true)}
        />
        <AccordionTrigger>
          <span className="truncate">{name}</span>
          <span className="ms-auto shrink-0 text-xs font-normal text-ink-muted tabular-nums">
            {t("connectedApps.director.picker.count", { allowed, total: areas.length })}
          </span>
        </AccordionTrigger>
      </div>
      <AccordionContent>
        <ul className="grid gap-1 ps-7.5">
          {areas.map((scope) => (
            <AreaRow
              key={scope}
              scope={scope}
              checked={chosen.includes(scope)}
              disabled={disabled}
              onChange={(on) => onChange([scope], on)}
            />
          ))}
        </ul>
      </AccordionContent>
    </AccordionItem>
  );
}

interface AreaRowProps {
  scope: AccessScope;
  checked: boolean;
  disabled: boolean;
  onChange: (on: boolean) => void;
}

function AreaRow({ scope, checked, disabled, onChange }: AreaRowProps) {
  const { t } = useTranslation();
  const id = useId();
  const change = isChange(scope);
  return (
    <li className="flex items-start gap-3 py-1.5">
      <Checkbox
        id={id}
        className="mt-0.5"
        checked={checked}
        disabled={disabled}
        aria-describedby={id + "-kind"}
        onCheckedChange={(on) => onChange(on === true)}
      />
      <div className="grid flex-1 gap-1">
        <label htmlFor={id} className="cursor-pointer text-sm text-ink">
          {t(AREA_LABEL[scope])}
        </label>
        <span id={id + "-kind"} className="flex flex-wrap gap-1.5">
          <Tag tone={change ? "change" : "view"}>
            {t(`connectedApps.director.picker.${change ? "change" : "view"}`)}
          </Tag>
          {isSensitive(scope) && (
            <Tag tone="sensitive">{t("connectedApps.director.picker.sensitive")}</Tag>
          )}
        </span>
      </div>
    </li>
  );
}

function Tag({ tone, children }: { tone: "view" | "change" | "sensitive"; children: string }) {
  return (
    <span
      className={cn(
        "rounded-full border px-2 text-[11px] leading-5 font-semibold",
        tone === "view" && "border-line text-ink-muted",
        tone === "change" && "border-brand/40 text-brand",
        tone === "sensitive" && "border-warn/50 text-warn",
      )}
    >
      {children}
    </span>
  );
}
