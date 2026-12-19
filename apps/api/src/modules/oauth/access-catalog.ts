import { Inject, Injectable } from "@nestjs/common";
import {
  CORE_SCOPES,
  IMAGE_SCOPES,
  TEAM_FORM_SCOPES,
  READ_SCOPES,
  WRITE_SCOPES,
  SHARED_SCOPES,
  CLIENT_SCOPES,
  ADMIN_SCOPES,
  accessScope,
  type AccessScope,
} from "@cpsdesk/contracts";
import { APP_CONFIG, type AppConfig } from "../../config";
import { pilotScope } from "./policy";

// Releasing an area is a deliberate step, taken together with the tools that use it.
const identityOnly: readonly AccessScope[] = [];

const isKnown = (name: string) => name === pilotScope || accessScope.safeParse(name).success;

/** The access this release offers, on top of identity. */
@Injectable()
export class AccessCatalog {
  constructor(@Inject(APP_CONFIG) private readonly config?: AppConfig) {}
  get staffEnabled() {
    return !!this.config?.MCP_CORE_READS && !!this.config.MCP_STAFF_READS;
  }
  get changesEnabled() {
    return !!this.config?.MCP_CORE_READS && !!this.config.MCP_CONFIRMED_CHANGES;
  }
  get clientsEnabled() {
    return (
      this.changesEnabled && !!this.config?.MCP_SHARED_CHANGES && !!this.config.MCP_CLIENT_ACCOUNTS
    );
  }
  get imagesEnabled() {
    return this.changesEnabled && !!this.config?.MCP_IMAGE_LINKS;
  }
  get teamFormsEnabled() {
    return (
      this.staffEnabled &&
      this.changesEnabled &&
      !!this.config?.MCP_SHARED_CHANGES &&
      !!this.config.MCP_TEAM_FORMS
    );
  }
  get released(): readonly AccessScope[] {
    if (!this.config?.MCP_CORE_READS) return identityOnly;
    const reads = this.staffEnabled ? READ_SCOPES : CORE_SCOPES;
    if (!this.changesEnabled) return reads;
    const shared = this.config.MCP_SHARED_CHANGES;
    return [
      ...reads,
      ...WRITE_SCOPES,
      ...(shared ? SHARED_SCOPES : []),
      ...(shared && this.config.MCP_ADMIN_CHANGES ? ADMIN_SCOPES : []),
      ...(this.imagesEnabled ? IMAGE_SCOPES : []),
      ...(this.teamFormsEnabled ? TEAM_FORM_SCOPES : []),
      ...(this.clientsEnabled ? CLIENT_SCOPES : []),
    ];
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
