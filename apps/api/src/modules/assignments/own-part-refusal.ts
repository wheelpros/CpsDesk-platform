import {
  ConflictException,
  ForbiddenException,
  UnprocessableEntityException,
  type HttpException,
} from "@nestjs/common";
import type { OwnPartRefusal } from "./own-part";

/** Why a teammate's save was refused, as the API answers it. `item` is "post" or "phase". */
export function ownPartError(refused: OwnPartRefusal, item: "post" | "phase"): HttpException {
  switch (refused.refusal) {
    case "not_assigned":
      return new ForbiddenException(
        item === "post" ? "You aren't on this post" : "You aren't assigned to this phase",
      );
    case "not_given":
      return new ForbiddenException("That input wasn't given to you");
    case "locked":
      return new ConflictException({
        code: "inputs_locked",
        message: `Your inputs on this ${item} are locked for now`,
      });
    case "stale":
      return new ConflictException({
        code: "input_changed",
        message: "Someone else changed the same input. Reload to see their changes.",
      });
    case "status_closed":
      return new ConflictException("This status change is unavailable");
    case "estimate_closed":
      return new ConflictException("Your part must be in progress to change its estimate.");
    case "estimate_missing":
      return new UnprocessableEntityException("Enter estimated minutes");
    case "inputs_missing":
      return new UnprocessableEntityException({
        code: "inputs_missing",
        message: `Before you choose done, add: ${refused.missing.join(", ")}`,
      });
  }
}
