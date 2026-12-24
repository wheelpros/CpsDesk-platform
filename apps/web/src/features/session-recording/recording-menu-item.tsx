import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { DropdownMenuCheckboxItem, DropdownMenuItemIndicator } from "@/shared/ui/dropdown-menu";
import { stopClarity } from "./clarity";
import { saveChoice } from "./recording-choice";
import { useSessionRecording } from "./use-session-recording";

/** The account menu's row to change the answer later, on sites that record sessions. */
export function RecordingMenuItem() {
  const { t } = useTranslation();
  const { projectId, choice } = useSessionRecording();
  if (!projectId) return null;

  const change = (allowed: boolean) => {
    saveChoice(allowed ? "allowed" : "declined");
    if (!allowed) stopClarity();
  };

  return (
    <DropdownMenuCheckboxItem
      checked={choice === "allowed"}
      onCheckedChange={change}
      onSelect={(event) => event.preventDefault()}
    >
      <span className="flex-1 text-start">{t("sessionRecording.menu")}</span>
      <span className="grid size-4 place-items-center">
        <DropdownMenuItemIndicator>
          <Check aria-hidden />
        </DropdownMenuItemIndicator>
      </span>
    </DropdownMenuCheckboxItem>
  );
}
