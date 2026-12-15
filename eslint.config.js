import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";

export default tseslint.config(
  { ignores: ["**/dist/**", "**/node_modules/**", "**/drizzle/**", "**/.turbo/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["apps/web/**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    languageOptions: { globals: globals.browser },
    rules: reactHooks.configs.recommended.rules,
  },
  {
    files: ["apps/api/**/*.ts", "packages/**/*.ts", "scripts/**", "**/*.config.{js,ts,mts}"],
    languageOptions: { globals: globals.node },
  },
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  // Source files stay small and single-purpose; a file that outgrows this is split by responsibility.
  {
    files: ["apps/*/src/**/*.{ts,tsx}", "packages/*/src/**/*.{ts,tsx}"],
    ignores: ["**/*.test.{ts,tsx}"],
    rules: {
      "max-lines": ["error", { max: 300, skipBlankLines: true, skipComments: true }],
    },
  },
  // One copy of the query helpers, and database access only in repositories (CLAUDE.md).
  {
    files: ["apps/api/src/**/*.ts"],
    ignores: ["**/*.repository.ts"],
    rules: {
      // A helper can receive a transaction without importing withTenant.
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "CallExpression[callee.type='MemberExpression']" +
            ":matches([callee.object.name=/^(tx|db)$/], [callee.object.object.type='ThisExpression'][callee.object.property.name='db'])" +
            "[callee.property.name=/^(select|selectDistinct|selectDistinctOn|insert|update|delete|execute)$/]",
          message:
            "Move database queries to a *.repository.ts file and keep the caller's transaction.",
        },
      ],
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@cpsdesk/db",
              importNames: ["withTenant"],
              message: "Database access lives in *.repository.ts files.",
            },
          ],
          patterns: [
            {
              group: ["drizzle-orm", "drizzle-orm/*"],
              message: "Import query helpers from @cpsdesk/db.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["apps/api/src/**/*.repository.ts", "apps/api/test/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["drizzle-orm", "drizzle-orm/*"],
              message: "Import query helpers from @cpsdesk/db.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["apps/api/src/**/*.mcp.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@cpsdesk/db",
                "@cpsdesk/db/*",
                "drizzle-orm",
                "drizzle-orm/*",
                "**/*.repository",
                "**/*.repository.*",
                "**/core/database/**",
              ],
              message: "Tool adapters call domain services.",
            },
          ],
        },
      ],
    },
  },
  // The browser bundle never reaches the database package.
  {
    files: ["apps/web/src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["@cpsdesk/db", "@cpsdesk/db/*"], message: "Server only." }] },
      ],
    },
  },
);
