import { ForbiddenException } from "@nestjs/common";
import type { StaffRefusal } from "@cpsdesk/permissions";

/** The refusal code travels as the error code, so the page can say why in the viewer's language. */
export function staffRefusal(code: StaffRefusal): ForbiddenException {
  return new ForbiddenException({ code, message: "You can't make this change" });
}
