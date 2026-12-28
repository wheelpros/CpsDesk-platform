import { hash } from "@node-rs/argon2";
import type { Db } from "../../client";
import { fillAgency, seedStaff, type AgencySample } from "./fill-agency";

/** Gives an empty agency its people, who share the password, and their work. */
export async function fillDemo(
  db: Db,
  agencyId: string,
  sample: AgencySample,
  password: string,
): Promise<void> {
  const passwordHash = await hash(password);
  await seedStaff(db, agencyId, sample, passwordHash);
  await fillAgency(db, agencyId, sample, passwordHash);
}
