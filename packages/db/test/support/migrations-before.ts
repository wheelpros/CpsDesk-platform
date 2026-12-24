import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrationsFolder } from "../../src/testing";

/** A folder with every migration before this one, to test the upgrade over existing rows. */
export function migrationsBefore(index: number): string {
  const folder = mkdtempSync(join(tmpdir(), "cpsdesk-migrations-"));
  const journal = join("meta", "_journal.json");
  const history = JSON.parse(readFileSync(join(migrationsFolder, journal), "utf8"));
  const entries = history.entries.filter((entry: { idx: number }) => entry.idx < index);
  mkdirSync(join(folder, "meta"));
  writeFileSync(join(folder, journal), JSON.stringify({ ...history, entries }));
  for (const { tag } of entries) {
    copyFileSync(join(migrationsFolder, `${tag}.sql`), join(folder, `${tag}.sql`));
  }
  return folder;
}
