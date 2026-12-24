import type { ManagedAnnouncementDetail } from "@cpsdesk/contracts";
import { useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { ImageChange } from "@/shared/ui/image-picker";
import {
  messageErrors,
  type AnnouncementMessage,
  type DraftErrors,
} from "../../compose/announcement-draft";
import { MessageFields } from "../../compose/message-fields";
import { WhoGetsIt } from "../../compose/who-gets-it";
import { IncompleteListNote } from "../incomplete-list-note";
import { hasNobody, peopleChanges, peopleOf, toRecipients } from "./people-draft";
import { PeopleNote } from "./people-note";
import type { AnnouncementEdit } from "./use-edit-announcement";

/** Ties the pop-up's Save button, which sits in its fixed footer, to this form. */
export const EDIT_FORM_ID = "edit-announcement";

interface EditAnnouncementFormProps {
  announcement: ManagedAnnouncementDetail;
  onSave: (edit: AnnouncementEdit) => void;
}

export function EditAnnouncementForm({ announcement, onSave }: EditAnnouncementFormProps) {
  const { i18n } = useTranslation();
  // The copy being edited. A reload behind the pop-up must not swap its version.
  const [sent] = useState(announcement);
  const [message, setMessage] = useState<AnnouncementMessage>({
    title: sent.title,
    body: sent.body,
    eventDate: sent.eventDate,
  });
  const [people, setPeople] = useState(() => peopleOf(sent));
  const [picture, setPicture] = useState<ImageChange>(null);
  const [errors, setErrors] = useState<DraftErrors>({});
  const options = useMemo(
    () =>
      [...sent.people, ...sent.addable].sort((a, b) => a.name.localeCompare(b.name, i18n.language)),
    [sent, i18n.language],
  );

  const save = (event: FormEvent) => {
    event.preventDefault();
    const found: DraftErrors = {
      ...messageErrors(message),
      ...(hasNobody(sent, people) && { recipients: "pickSomeone" }),
    };
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    onSave({
      message,
      picture,
      version: sent.version,
      recipients: toRecipients(sent, people),
    });
  };

  return (
    <form id={EDIT_FORM_ID} noValidate className="grid gap-5" onSubmit={save}>
      <MessageFields
        message={message}
        onChange={(change) => setMessage((current) => ({ ...current, ...change }))}
        errors={errors}
        picture={{ currentUrl: sent.imageUrl, change: picture, onChange: setPicture }}
      />
      <WhoGetsIt
        audience={sent.audience}
        people={people}
        options={options}
        onChange={(change) => setPeople((current) => ({ ...current, ...change }))}
        error={errors.recipients}
      />
      {!sent.peopleComplete && <IncompleteListNote />}
      <PeopleNote changes={peopleChanges(sent, people)} emailed={sent.emailed} />
    </form>
  );
}
