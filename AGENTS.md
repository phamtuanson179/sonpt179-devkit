# Project instructions

Read docs/technical-design.md before changing product behavior. Implement the current milestone only. Preserve existing project files and avoid unrelated changes.

This is a single-package Node.js CLI using strict TypeScript and ESM. Use Node built-ins for filesystem and path operations. Keep CLI behavior cross-platform and avoid unnecessary abstractions. Do not publish without explicit approval.

Use `npm ci` to install dependencies. Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` for changes. Run `npm run test:pack` when changing packaging or executable behavior. Report verification results accurately.
