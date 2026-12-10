import { ForbiddenException } from "@nestjs/common";

export function requireRight(allowed: boolean): void {
  if (!allowed) throw new ForbiddenException("You don't have permission to do that");
}
