import { DEMO_REQUEST_TEXT_MAX, type DemoRequest } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { FormField } from "@/shared/ui/form-field";
import { toast } from "@/shared/ui/sonner";
import { Textarea } from "@/shared/ui/textarea";
import { requestsApi } from "../requests-api";
import { useRequestChange } from "../use-request-change";

interface RequestNoteProps {
  requestId: string;
  note: string;
  setNote: (note: string) => void;
  isChanged: boolean;
  onSaved: (request: DemoRequest) => void;
}

export function RequestNote({ requestId, note, setNote, isChanged, onSaved }: RequestNoteProps) {
  const { t } = useTranslation();
  const save = useRequestChange(
    () => requestsApi.saveNote(requestId, note),
    (saved) => {
      toast.success(t("sales.requests.note.saved"));
      setNote(saved.note ?? "");
      onSaved(saved);
    },
  );
  return (
    <form
      className="grid gap-2.5"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(undefined);
      }}
    >
      <FormField label={t("sales.requests.note.label")} help={t("sales.requests.note.help")}>
        {({ id, describedBy, placeholder }) => (
          <Textarea
            id={id}
            dir="auto"
            rows={4}
            value={note}
            maxLength={DEMO_REQUEST_TEXT_MAX}
            placeholder={placeholder}
            aria-describedby={describedBy}
            onChange={(event) => setNote(event.target.value)}
          />
        )}
      </FormField>
      <Button
        type="submit"
        variant="secondary"
        disabled={!isChanged || save.isPending}
        aria-busy={save.isPending}
        className="justify-self-start"
      >
        {t("sales.requests.note.save")}
      </Button>
    </form>
  );
}
