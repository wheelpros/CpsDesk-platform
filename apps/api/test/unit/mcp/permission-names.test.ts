import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PERMISSIONS } from "@cpsdesk/permissions";
import { expect, it } from "vitest";
import { permissionNames } from "../../../src/modules/settings/permissions/permission-names";

type Labels = Record<string, Record<string, string>>;

it("names every permission the way Settings does in English", () => {
  const file = resolve(__dirname, "../../../../web/src/locales/en/settings-permissions.json");
  const { settings } = JSON.parse(readFileSync(file, "utf8")) as {
    settings: { permissions: { keys: Labels } };
  };
  const labels = settings.permissions.keys;
  for (const key of Object.keys(PERMISSIONS) as (keyof typeof PERMISSIONS)[]) {
    const [area, action] = key.split(".") as [string, string];
    expect(permissionNames[key], key).toBe(labels[area]?.[action]);
  }
});
