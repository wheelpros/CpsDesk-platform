import { mkdir, copyFile } from "node:fs/promises";
import { LOCALES } from "@cpsdesk/contracts";
await mkdir("dist/locales", { recursive: true });
for (const lang of LOCALES)
  await copyFile("../web/src/locales/" + lang + "/gateway.json", "dist/locales/" + lang + ".json");
