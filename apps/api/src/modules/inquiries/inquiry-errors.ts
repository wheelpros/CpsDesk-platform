import { BadRequestException, ConflictException } from "@nestjs/common";

/** Someone saved the inquiry since this page read it. */
export const inquiryChanged = () =>
  new ConflictException({
    code: "inquiry_changed",
    message: "This inquiry has changed. Reload it and try again",
  });

export const slugTaken = () =>
  new ConflictException({ code: "slug_taken", message: "Another inquiry already uses this link" });

export const closesInThePast = () =>
  new BadRequestException({
    code: "closes_in_the_past",
    message: "closesOn: pick today or a later day",
  });

export const unknownQuestion = () => new BadRequestException("questions: unknown question");

export const unknownOwner = () => new BadRequestException("ownerUserId: pick someone on the team");

export const alreadyClient = () =>
  new ConflictException({ code: "lead_is_client", message: "This lead is already a client" });
