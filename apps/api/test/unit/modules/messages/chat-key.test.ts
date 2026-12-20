import { createDb, chats } from "@cpsdesk/db";
import { expect, it } from "vitest";
import { sameChat } from "../../../../src/modules/messages/chats/chats.repository";

it("binds the member alongside company and staff in a client chat lookup", async () => {
  const { db, pool } = createDb("postgresql://localhost/unit", 1);
  const query = db
    .select()
    .from(chats)
    .where(
      sameChat({
        agencyId: "agency",
        kind: "client",
        clientAccountId: "company",
        clientUserId: "member",
        staffUserId: "staff",
      }),
    )
    .toSQL();
  await pool.end();
  expect(query.sql).toContain(
    '"chats"."client_user_id" = $' + (query.params.indexOf("member") + 1),
  );
  expect(query.params).toContain("member");
});
