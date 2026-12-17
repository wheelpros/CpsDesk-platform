import { Injectable } from "@nestjs/common";
import { accessScope, type AccessScope } from "@cpsdesk/contracts";
import { pilotScope } from "./policy";

// Releasing an area is a deliberate step, taken together with the tools that use it.
const released: readonly AccessScope[] = [];

const isKnown = (name: string) => name === pilotScope || accessScope.safeParse(name).success;

/** The access this release offers, on top of identity. */
@Injectable()
export class AccessCatalog {
  get released() {
    return released;
  }

  scope(access: readonly AccessScope[] = this.released) {
    return [pilotScope, ...access].join(" ");
  }

  within(access: readonly AccessScope[]) {
    return this.released.filter((scope) => access.includes(scope));
  }

  /** The areas an app asked for. Undefined for a request this release can't answer exactly. */
  requested(scope: unknown): AccessScope[] | undefined {
    if (typeof scope !== "string") return;
    const names = scope.split(" ");
    const access = this.released.filter((area) => names.includes(area));
    const exact = names.includes(pilotScope) && names.length === access.length + 1;
    return exact ? access : undefined;
  }

  /** The areas a token carries. A withdrawn area is dropped and the rest keep working. */
  carried(scope = ""): AccessScope[] | undefined {
    const names = scope.split(" ");
    if (!names.includes(pilotScope) || !names.every(isKnown)) return;
    return this.released.filter((area) => names.includes(area));
  }
}
