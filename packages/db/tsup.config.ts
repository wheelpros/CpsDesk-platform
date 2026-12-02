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
    // Run inside the API image: node node_modules/@cpsdesk/db/dist/cli/<name>.js
    entry: {
      "cli/migrate": "src/cli/migrate.ts",
      "cli/seed-demo-site": "src/cli/seed-demo-site.ts",
    },
    format: ["esm"],
    clean: false,
  },
]);
