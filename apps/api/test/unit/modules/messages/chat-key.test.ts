import { expect, it } from "vitest";
import { sameChat } from "../../../../src/modules/messages/chats/chats.repository";

it("binds the member alongside company and staff in a client chat lookup", () => {
  const query = sameChat({
    agencyId: "agency",
    kind: "client",
    clientAccountId: "company",
    clientUserId: "member",
    staffUserId: "staff",
  })!.toQuery({
    casing: { getColumnCasing: (column) => column.name },
    escapeName: (name) => name,
    escapeParam: (index) => "$" + index,
    escapeString: (value) => value,
  });
  expect(query.sql).toContain("chats.client_user_id = $" + query.params.indexOf("member"));
  expect(query.params).toContain("member");
});
