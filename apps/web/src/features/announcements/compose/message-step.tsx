import { useTranslation } from "react-i18next";
import { SwitchRow } from "@/shared/ui/switch-row";
import type { StepProps } from "./audience-step";
import { MessageFields } from "./message-fields";

/** The title and message, an optional date and picture, and whether to email it too. */
export function MessageStep({ draft, onChange, errors }: StepProps) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-5">
      <MessageFields
        message={draft}
        onChange={onChange}
        errors={errors}
        picture={{
          currentUrl: null,
          change: draft.image ? { file: draft.image } : null,
          onChange: (change) =>
            onChange({ image: change && "file" in change ? change.file : null }),
        }}
      />
      <SwitchRow
        label={t("announcements.compose.email")}
        hint={t("announcements.compose.emailHint")}
        checked={draft.email}
        onChange={(email) => onChange({ email })}
      />
    </div>
  );
}
