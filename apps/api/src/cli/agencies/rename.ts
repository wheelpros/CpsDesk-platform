import { moveAgency } from "../../platform/agencies/move-agency";
import { ADDRESS_REPORT } from "./address-report";
import { commandOf } from "./command";
import { renaming } from "./present-name";

export const rename = commandOf({
  usage: "rename --subdomain acme --to acme-studio",
  options: { subdomain: { type: "string" }, to: { type: "string" } },
  parse: (values) => renaming.parse(values),
  async run({ subdomain, to }, access) {
    const moved = await moveAgency({ from: subdomain, to }, access);
    return {
      lines: [
        `${subdomain} ${moved.isNew ? "is now" : "was already renamed to"} ${to}`,
        `Sign-in: ${moved.signInUrl}`,
        "Everyone signs in again and turns browser notifications on again at the new address",
        ADDRESS_REPORT[moved.address],
      ],
      isComplete: moved.address === "ok",
    };
  },
});
