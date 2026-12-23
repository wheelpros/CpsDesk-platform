import { BadRequestException, ConflictException } from "@nestjs/common";

/** Someone saved a change since this copy was read. */
export const announcementChanged = () =>
  new ConflictException({
    code: "announcement_changed",
    message: "This announcement has changed. Reload it and try again",
  });

export const recipientUnavailable = () =>
  new BadRequestException({
    code: "recipient_unavailable",
    message: "Someone chosen can't receive this announcement",
  });
