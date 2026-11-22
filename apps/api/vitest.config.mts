import ts from "typescript";
import { defineConfig, type Plugin } from "vitest/config";

/*
 * Nest's dependency injection reads decorator metadata, which esbuild doesn't
 * emit. TypeScript's own transpiler does, and needs no native binary.
 */
function typescriptWithDecoratorMetadata(): Plugin {
  return {
    name: "typescript-decorator-metadata",
    enforce: "pre",
    transform(code, id) {
      if (!id.endsWith(".ts") || id.includes("node_modules")) return null;
      const output = ts.transpileModule(code, {
        fileName: id,
        compilerOptions: {
          target: ts.ScriptTarget.ES2023,
          module: ts.ModuleKind.ESNext,
          experimentalDecorators: true,
          emitDecoratorMetadata: true,
          sourceMap: true,
        },
      });
      return { code: output.outputText, map: output.sourceMapText };
    },
  };
}

export default defineConfig({
  plugins: [typescriptWithDecoratorMetadata()],
  esbuild: false,
  test: {
    include: ["test/**/*.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 120_000,
    env: { NODE_ENV: "test" },
  },
});
