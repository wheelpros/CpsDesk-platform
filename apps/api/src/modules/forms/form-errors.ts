import { BadRequestException, ConflictException } from "@nestjs/common";

/** Someone changed, decided or answered the form since this page read it. */
export const formChanged = () =>
  new ConflictException({
    code: "form_changed",
    message: "This form has changed. Reload it and try again",
  });

export const alreadyAnswered = (by: string) =>
  new ConflictException({ code: "form_answered", message: `${by} already sent this form` });

export const clientLocked = () =>
  new BadRequestException({
    code: "client_locked",
    message: "A form that reached its client can't move to another one",
  });

export const unknownQuestion = () => new BadRequestException("sections: unknown question");
