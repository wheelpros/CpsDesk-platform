import { BadRequestException, ConflictException, ForbiddenException } from "@nestjs/common";

/** Someone changed, sent or signed the contract since this page read it. */
export const contractChanged = () =>
  new ConflictException({
    code: "contract_changed",
    message: "This contract has changed. Reload it and try again",
  });

export const contractIncomplete = () =>
  new BadRequestException({
    code: "contract_incomplete",
    message: "Fill in the missing parts before sending the contract",
  });

export const clientLocked = () =>
  new BadRequestException({
    code: "client_locked",
    message: "A contract that reached its client can't move to another one",
  });

export const signerUnavailable = () =>
  new BadRequestException({
    code: "signer_unavailable",
    message: "Choose someone who can sign in and open the contract",
  });

export const notAllowed = () => new ForbiddenException("You can't do that with this contract");
