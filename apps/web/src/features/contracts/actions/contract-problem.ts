import type { TFunction } from "i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { errorMessage } from "@/shared/lib/error-message";

/** What the API refuses for a reason of its own, by its code. */
const BY_CODE: Partial<Record<string, string>> = {
  contract_incomplete: "contracts.errors.incomplete",
  client_locked: "contracts.client.locked",
  signer_unavailable: "contracts.errors.signer",
  template_changed: "contracts.errors.templateChanged",
  template_limit: "contracts.errors.templateLimit",
};

/** Why a change to a contract was refused, in the reader's language. */
export function contractProblem(error: unknown, t: TFunction): string {
  const known = error instanceof ApiRequestError && BY_CODE[error.code ?? ""];
  if (known) return t(known);
  return errorMessage(error, t, {
    403: "contracts.errors.notAllowed",
    409: "contracts.errors.changed",
    415: "contracts.upload.wrongType",
  });
}
