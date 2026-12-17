import { Injectable } from "@nestjs/common";
import { decide } from "@cpsdesk/permissions";
import { change, requireChange } from "../../mcp/changes/change";
import { permissionNames } from "./permission-names";
import { PermissionsSettingsService } from "./permissions-settings.service";

function choice(allowed: boolean, source: string) {
  return (allowed ? "Allow" : "Deny") + " (" + source + ")";
}

@Injectable()
export class PermissionChanges {
  constructor(private readonly permissions: PermissionsSettingsService) {}

  tools() {
    return [
      change(
        "set_role_permissions",
        "Change role permissions. Use null to restore a default.",
        async ({ agency, user, actor }, input) => {
          const changes = await this.permissions.prepareRoles(agency.id, user.id, input);
          requireChange(
            new Set(changes.map((c) => c.role + "/" + c.permission)).size === changes.length,
          );
          const state = await this.permissions.roles(agency.id);
          const permissions = changes.map(({ role, permission, allowed }) => {
            const before = state.rows.find((r) => r.permission === permission)?.[role];
            requireChange(before);
            const fallback = decide({ kind: "staff", role }, permission, { role: {}, person: {} });
            return {
              role,
              permission,
              was: choice(before.allowed, before.changed ? "role" : "default"),
              willBe: choice(allowed ?? fallback.allowed, allowed === null ? "default" : "role"),
            };
          });
          return {
            state,
            names: permissionNames,
            about: { permissions },
            apply: async () => {
              await this.permissions.saveRoles(agency.id, user.id, input, actor);
              return agency.id;
            },
          };
        },
      ),
      change(
        "set_staff_permissions",
        "Change one staff member's permissions. Use null to remove an override.",
        async ({ agency, user, actor }, { id, ...input }) => {
          const { changes, status } = await this.permissions.preparePerson(
            agency.id,
            user.id,
            id,
            input,
          );
          requireChange(new Set(changes.map((c) => c.permission)).size === changes.length);
          const state = await this.permissions.person(agency.id, id);
          const permissions = changes.map(({ permission, allowed }) => {
            const before = state.rows.find((r) => r.permission === permission);
            requireChange(before);
            return {
              permission,
              was: choice(before.allowed, before.source),
              willBe: choice(
                allowed ?? before.roleAllows,
                allowed === null ? "inherited" : "override",
              ),
            };
          });
          return {
            state: [state, status],
            names: { ...permissionNames, [id]: state.person.name },
            about: { role: state.person.role, permissions },
            apply: async () => {
              await this.permissions.savePerson(agency.id, user.id, id, input, actor);
              return id;
            },
          };
        },
      ),
    ];
  }
}
