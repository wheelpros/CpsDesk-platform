import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { CLIENT_NOTE_MAX_LENGTH } from "@cpsdesk/contracts";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import { clientsApi } from "../../clients-api";
import { useClientMutation } from "../use-client-mutation";

/** The viewer's own note about the client. No other staff member sees it, and the client never does. */
export function PrivateNote({ clientId, note }: { clientId: string; note: string | null }) {
  const { t } = useTranslation();
  const id = useId();
  const [body, setBody] = useState(note ?? "");
  const save = useClientMutation((text: string) => clientsApi.saveNote(clientId, text));
  const changed = body !== (note ?? "");

  return (
    <div className="border-t border-line px-4 py-4 tablet:px-6">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2.5">
        <label htmlFor={id} className="text-[13px] font-bold">
          {t("clientProfile.note.title")}
        </label>
        <span id={`${id}-why`} className="text-xs text-ink-muted">
          {t("clientProfile.note.private")}
        </span>
      </div>
      <Textarea
        id={id}
        dir="auto"
        value={body}
        maxLength={CLIENT_NOTE_MAX_LENGTH}
        placeholder={t("clientProfile.note.placeholder")}
        aria-describedby={`${id}-why ${id}-count`}
        onChange={(event) => {
          setBody(event.target.value);
          save.reset();
        }}
      />
      <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
        <Button
          size="sm"
          disabled={!changed || save.isPending}
          aria-busy={save.isPending}
          onClick={() => save.mutate(body)}
        >
          {t("clientProfile.note.save")}
        </Button>
        <span role="status" className="text-[13px] font-semibold">
          {save.isSuccess && !changed && (
            <span className="text-success">{t("clientProfile.note.saved")}</span>
          )}
          {save.isError && <span className="text-danger">{errorMessage(save.error, t)}</span>}
        </span>
        <span id={`${id}-count`} className="ms-auto text-xs text-ink-muted tabular-nums">
          {t("clientProfile.note.count", { length: body.length, max: CLIENT_NOTE_MAX_LENGTH })}
        </span>
      </div>
    </div>
  );
}
