import type { ReportPerson } from "@cpsdesk/contracts";
import { eq, inArray, userPhotos, users, type TenantTx } from "@cpsdesk/db";
import { photoUrlOf } from "../../photos/photo-url";

export type PersonLookup = (userId: string) => ReportPerson;

/** The people behind these ids, read once. A deleted account keeps its id and loses its name. */
export async function peopleOf(tx: TenantTx, userIds: readonly string[]): Promise<PersonLookup> {
  const ids = [...new Set(userIds)];
  const rows = ids.length
    ? await tx
        .select({ id: users.id, name: users.name, role: users.role, sha256: userPhotos.sha256 })
        .from(users)
        .leftJoin(userPhotos, eq(userPhotos.userId, users.id))
        .where(inArray(users.id, ids))
    : [];
  const people = new Map(
    rows.map(({ sha256, ...person }) => [
      person.id,
      { ...person, photoUrl: photoUrlOf(person.id, sha256) },
    ]),
  );
  return (id) => people.get(id) ?? { id, name: null, role: null, photoUrl: null };
}
