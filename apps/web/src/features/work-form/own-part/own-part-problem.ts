import type { TFunction } from "i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { isolate } from "@/shared/lib/bidi";
import { formatList } from "@/shared/lib/lists";
import { workProblem } from "../work-problem";
import { FilesNotSent } from "./send-files";

/** Why someone's part wasn't saved. */
export function ownPartProblem(error: unknown, t: TFunction, language: string): string | null {
  if (error instanceof FilesNotSent) {
    return t("workInputs.filesFailed", { names: formatList(error.names.map(isolate), language) });
  }
  if (error instanceof ApiRequestError && error.code === "inputs_locked") {
    return t("workInputs.lockedMeanwhile");
  }
  return workProblem(error, t);
}
