# Naming and TypeScript

Use the local naming pattern first. Prefer kebab-case filenames, PascalCase components and classes, camelCase values and verb-led functions. Use suffixes such as .controller.ts, .service.ts, .repository.ts, .module.ts, .mcp.ts and .test.ts where the project uses them. Name hooks useSomething and reserve the prefix for React hooks.

- Preserve exact external names such as client_id in protocol payloads. Map once to narrow domain fields at the edge.
- Express mutually exclusive states with discriminated unions and exhaustively handle them. Narrow unknown input with Zod. Account for missing indexed values.
- Distinguish a missing result from a failed dependency. Do not treat lookup failure as permission or an empty policy that grants access.
- Prefer readonly input collections. Copy into mutable third-party APIs at the boundary. Avoid broad assertions, unchecked non-null access and suppressions.

Read packages/config/tsconfig.base.json for compiler expectations. Verify public type changes against both producers and consumers.
