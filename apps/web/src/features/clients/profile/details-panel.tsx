import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ClientProfile } from "@cpsdesk/contracts";
import { useCan } from "@/features/auth/use-session";
import { Button } from "@/shared/ui/button";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { DetailsForm } from "./details-form";
import { DetailsView } from "./details-view";
import { PrivateNote } from "./private-note";

/** Details, editable in place with clients.edit, and the viewer's private note under them. */
export function DetailsPanel({ client }: { client: ClientProfile }) {
  const { t } = useTranslation();
  const can = useCan();
  const edits = can("clients.edit");
  const [editing, setEditing] = useState(false);

  return (
    <Card aria-labelledby="client-details" className="mb-5.5">
      <CardHeader>
        <div>
          <CardTitle id="client-details">{t("clientProfile.details.title")}</CardTitle>
          <CardDescription>
            {t(editing ? "clientProfile.details.editing" : "clientProfile.details.fromProfile")}
          </CardDescription>
        </div>
        {edits && !editing && (
          <CardAction>
            <Button variant="soft" size="sm" onClick={() => setEditing(true)}>
              {t("clientProfile.edit.open")}
            </Button>
          </CardAction>
        )}
      </CardHeader>
      {editing ? (
        <DetailsForm client={client} onDone={() => setEditing(false)} />
      ) : (
        <DetailsView client={client} />
      )}
      {edits && <PrivateNote key={client.id} clientId={client.id} note={client.note} />}
    </Card>
  );
}
