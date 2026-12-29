import { gzipSync } from "node:zlib";
import type { Plugin, Rollup } from "vite";

type Files = Rollup.OutputBundle;
type Chunk = Rollup.OutputChunk;

/** The scripts a first visit may download, compressed: the app, Log In and the biggest language. */
const LIMIT_KB = 410;
const FIRST_PAGE = "/src/features/auth/sign-in/sign-in-page.tsx";
const LANGUAGE = /\/src\/locales\/\w+\/index\.ts$/;

/** Fails a build whose first visit grew past the limit, before anyone has to wait for it. */
export const firstVisitLimit = (): Plugin => ({
  name: "first-visit-limit",
  apply: "build",
  generateBundle(_, files) {
    const size = Math.round(firstVisitBytes(files) / 1000);
    const measured = `The first visit downloads ${size} kB of scripts; the limit is ${LIMIT_KB} kB.`;
    if (size <= LIMIT_KB) return this.info(measured);
    this.error(
      `${measured} Load what Log In doesn't need with lazyPage or import(), or raise the limit in vite/first-visit-limit.ts on purpose.`,
    );
  },
});

export function firstVisitBytes(files: Files): number {
  const chunks = Object.values(files).filter((file) => file.type === "chunk");
  const entry = chunks.find((chunk) => chunk.isEntry);
  const page = chunks.find((chunk) => pathOf(chunk).endsWith(FIRST_PAGE));
  if (!entry || !page) throw new Error("The build has no entry or no Log In page to measure.");
  const needed = withImports(page, files, withImports(entry, files));
  const languages = chunks.filter((chunk) => LANGUAGE.test(pathOf(chunk))).map(bytesOf);
  return [...needed].reduce((sum, chunk) => sum + bytesOf(chunk), Math.max(0, ...languages));
}

/** Adds a chunk and every one the browser fetches with it. */
function withImports(chunk: Chunk, files: Files, needed = new Set<Chunk>()): Set<Chunk> {
  if (needed.has(chunk)) return needed;
  needed.add(chunk);
  for (const name of chunk.imports) {
    const imported = files[name];
    if (imported?.type === "chunk") withImports(imported, files, needed);
  }
  return needed;
}

const pathOf = (chunk: Chunk) => (chunk.facadeModuleId ?? "").replaceAll("\\", "/");
const bytesOf = (chunk: Chunk) => gzipSync(chunk.code).length;
