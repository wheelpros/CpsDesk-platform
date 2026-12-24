import { isUniqueViolation } from "../constraint-violations";

export class AgencyExistsError extends Error {
  constructor(subdomain: string) {
    super(`Another agency already has, or used to have, the subdomain "${subdomain}".`);
  }
}

/** Runs work that takes a name; the database refuses one that was ever another agency's. */
export async function takingName<T>(subdomain: string, work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (isUniqueViolation(error)) throw new AgencyExistsError(subdomain);
    throw error;
  }
}
