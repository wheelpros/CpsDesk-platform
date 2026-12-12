import type { PersonPermissions } from "@cpsdesk/contracts";
import { isRisky, type Permission } from "@cpsdesk/permissions";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { permissionLabel } from "../permission-groups";
import { PermissionName } from "../permission-name";
import {
  allowedWith,
  choiceOf,
  withChoice,
  type PersonChoice,
  type PersonDraft,
} from "./person-draft";

const CHOICES: readonly PersonChoice[] = ["role", "allow", "deny"];

interface PersonPermissionRowProps {
  row: PersonPermissions["rows"][number];
  draft: PersonDraft;
  onDraft: (draft: PersonDraft) => void;
  query: string;
}

export function PersonPermissionRow({ row, draft, onDraft, query }: PersonPermissionRowProps) {
  const { t } = useTranslation();
  const resultId = useId();
  const permission = row.permission as Permission;
  const choice = choiceOf(row, draft);
  const allowed = allowedWith(row, choice);
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 text-[13px]">
      <div className="grid min-w-0 flex-1 basis-60 gap-0.5">
        <PermissionName permission={permission} risky={isRisky(permission)} query={query} />
        <span id={resultId} className={allowed ? "text-xs text-success" : "text-xs text-ink-muted"}>
          {t(allowed ? "settings.permissions.allowed" : "settings.permissions.notAllowed")}
        </span>
      </div>
      <Select
        value={choice}
        onValueChange={(next) => onDraft(withChoice(row, draft, next as PersonChoice))}
      >
        <SelectTrigger
          className="w-full tablet:w-56"
          aria-label={t(permissionLabel(permission))}
          aria-describedby={resultId}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {CHOICES.map((value) => (
            <SelectItem key={value} value={value}>
              {value === "role"
                ? t(
                    row.roleAllows
                      ? "settings.permissions.choice.roleAllows"
                      : "settings.permissions.choice.roleDenies",
                  )
                : t(`settings.permissions.choice.${value}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </li>
  );
}
