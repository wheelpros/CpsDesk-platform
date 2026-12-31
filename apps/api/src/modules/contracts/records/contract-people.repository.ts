import { alias, contracts, eq, users, type TenantTx } from "@cpsdesk/db";

const authors = alias(users, "contract_authors");
const staffSigners = alias(users, "contract_staff_signers");
const clientSigners = alias(users, "contract_client_signers");

/** The whole contract, with who wrote it and who is asked to sign for each side. */
export async function peopleOf(tx: TenantTx, id: string) {
  const [row] = await tx
    .select({
      contract: contracts,
      author: { id: authors.id, name: authors.name },
      staffSigner: { id: staffSigners.id, name: staffSigners.name },
      clientSigner: { id: clientSigners.id, name: clientSigners.name },
    })
    .from(contracts)
    .innerJoin(authors, eq(authors.id, contracts.authorUserId))
    .leftJoin(staffSigners, eq(staffSigners.id, contracts.staffSignerUserId))
    .leftJoin(clientSigners, eq(clientSigners.id, contracts.clientSignerUserId))
    .where(eq(contracts.id, id));
  return row!;
}
