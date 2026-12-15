import { changeAgencyStatus, type StatusChange } from "@cpsdesk/db";
import { withOwnerDb } from "../../platform/agencies/owner-db";
import { commandOf, type Command } from "./command";
import { presentName } from "./present-name";

const RESULT: Record<StatusChange, string> = {
  suspend: "suspended: its address answers 404, and its mail, push and live updates stop",
  reactivate: "active again. Connected apps stay off until the Director turns them on",
  archive: "archived: everyone is signed out. Its data and its names are kept",
  restore: "restored as suspended. Reactivate it to open its address",
};

const statusCommand = (change: StatusChange): Command =>
  commandOf({
    usage: `${change} --subdomain acme`,
    options: { subdomain: { type: "string" } },
    parse: (values) => presentName.parse(values),
    async run({ subdomain }, { ownerUrl }) {
      const outcome = await withOwnerDb(ownerUrl, (db) =>
        changeAgencyStatus(db, subdomain, change),
      );
      const prefix = outcome === "unchanged" ? "Nothing to do. " : "";
      return { lines: [`${prefix}${subdomain} is ${RESULT[change]}.`], isComplete: true };
    },
  });

export const statusCommands = {
  suspend: statusCommand("suspend"),
  reactivate: statusCommand("reactivate"),
  archive: statusCommand("archive"),
  restore: statusCommand("restore"),
};
