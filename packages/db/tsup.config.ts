import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: ["src/index.ts", "src/testing.ts"],
    format: ["esm", "cjs"],
    dts: true,
    clean: true,
    shims: true,
    external: ["@testcontainers/postgresql"],
  },
  {
    // The release step runs this inside the API image: node packages/db/dist/cli/migrate.js
    entry: { "cli/migrate": "src/cli/migrate.ts" },
    format: ["esm"],
    clean: false,
  },
]);
