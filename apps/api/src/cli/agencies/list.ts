import { listAgencies } from "@cpsdesk/db";
import { withOwnerDb } from "../../platform/agencies/owner-db";
import { commandOf } from "./command";

export const list = commandOf({
  usage: "list",
  options: {},
  parse: () => undefined,
  async run(_, { ownerUrl }) {
    const agencies = await withOwnerDb(ownerUrl, listAgencies);
    return {
      lines: agencies.map(({ subdomain, status, name }) => `${subdomain}\t${status}\t${name}`),
      isComplete: true,
    };
  },
});
