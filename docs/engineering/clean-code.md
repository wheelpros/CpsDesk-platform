# Clean code

Use names which expose intent. In grant logic, distinguish applicationId, clientId and grantId at each boundary. A generic id is acceptable only where the subject is clear. Prefer early returns when they preserve error handling, auditing and cleanup.

## Size signals

ESLint caps TypeScript and TSX under apps/*/src and packages/*/src at 300 lines, excluding blanks, comments and the matching test files. Check eslint.config.js for the exact globs. Other numbers below are prompts for review and carry no automatic failure.

| Unit | Review when approaching | Question |
|---|---|---|
| Service, repository or ordinary source | 250 lines | Which responsibility changes separately? |
| Component | 200 lines | Can a meaningful view be rendered independently? |
| Controller or hook | 150 lines | Is policy or unrelated state accumulating here? |
| Function | 50 lines, four inputs, four levels of nesting or complexity above 15 | Can an invariant be named or a branch simplified? |

Aim for functions someone can follow without jumping across helpers. Extract shared behavior when callers share the same reason to change. Keep independent policies separate even when they look similar today. Avoid placeholder abstraction layers, code golf and lint suppressions. Explain trade-offs in comments. Delete unused code within scope.
