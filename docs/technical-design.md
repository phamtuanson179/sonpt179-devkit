# SonPT179 DevKit — Technical Design Document

- **Status:** Proposed baseline for implementation
- **Target release:** v0.1.0
- **Date:** 2026-12-29
- **Product:** SonPT179 DevKit
- **Repository:** sonpt179-devkit
- **npm package:** @sonpt179/devkit
- **Executable:** spt
- **License:** MIT for original code; third-party assets retain their own licensing
- **Tagline:** Your personal developer toolkit.

> This document is a design, not an implementation or release. Package/command availability, target-tool behavior, and third-party asset compatibility must be verified before publishing.

## 1. Problem and product goals

A Frontend developer works on different frameworks and existing codebases. Setting up AI context, skills, rules, verification, and tool-specific configuration manually is repetitive and error-prone.

SonPT179 DevKit is an extensible developer CLI. Its first module is a project-local AI harness. It must:
- Reuse one canonical set of engineering workflows across projects.
- Select stack-specific guidance from actual project dependencies, not impose one frontend stack.
- Preserve human-authored code and project instructions.
- Produce versioned and reproducible configurations on macOS, Linux, and Windows.
- Work without a hosted backend, account, telemetry, or LLM API key for its deterministic commands.
- Support future modules (Git, scaffolding, environment, diagnostics) without a plugin runtime at MVP.

**Non-goals for v0.1.0:** Creating application scaffolds, migrating/refactoring application code, autonomous agents, indexing/RAG, a web dashboard, custom MCP server, global AI tool configuration, automatic network downloads, live LLM-based onboarding, multiple native adapters, remote updates or external skill installation.

## 2. MVP scope

| Command | Release | Contract |
| --- | --- | --- |
| spt --help / --version | v0.1 | Discover commands and version |
| spt init | v0.1 | Set up harness in an already scaffolded project |
| spt init --dry-run | v0.1 | Show precise planned file actions; write nothing |
| spt doctor | v0.1 | Read-only diagnostics and conflicts |
| spt adopt | v0.2 | Analyze existing codebase and propose validated context |
| spt skill add/list | v0.2 | Install/list selected external assets with provenance |
| spt sync | Later | Regenerate selected adapters safely |
| spt update | Later | Compare and apply versioned harness updates |
| spt verify | Later | Execute approved project quality gates |

The V1 direction includes init, adopt and external skills management, but v0.1 is deliberately smaller. The first AI tool adapter is **Codex, project-local**. A root AGENTS.md is tool-neutral. Claude Code, Cursor and Rulesync integration follow after the first end-to-end release. This adapter choice is a proposed default, not a permanent product constraint.

## 3. Initial user experience

1. Create an application using its own framework scaffolder, or enter a clean existing working tree for a basic harness install.
2. Run `spt init --dry-run` inside its root.
3. Review detected framework, library evidence, package manager, selected skills and planned file changes.
4. Run `spt init`; confirm the plan in an interactive terminal.
5. Review and fill project-specific context. Start coding with the AI tool.
6. Run `spt doctor` to validate the installed harness.

Example planned flags:

```bash
spt init --target codex --profile frontend --dry-run
spt init --stack astro --target codex --profile frontend
spt doctor
```

Noninteractive execution must have explicit configuration and a confirmation flag (`--yes`); an unresolved detection ambiguity or file conflict still stops execution. Unknown stacks can use core-only guidance. Never infer or install unsupported libraries.

## 4. Architecture

```mermaid
flowchart TD
  CLI[CLI commands and prompts] --> D[Project discovery]
  D --> R[Config and profile resolver]
  A[Versioned asset registry] --> R
  R --> P[Install planner]
  P --> T[Tool adapter]
  T --> W[Safe file writer]
  W --> L[Project manifest and lock]
  L --> Q[Doctor diagnostics]
  P --> Y[Dry-run output]
```

Separation of responsibilities:
- **CLI:** parse flags, interactive prompts, readable output, exit codes. No filesystem installation logic.
- **Discovery:** read package.json, lockfiles, framework configuration, and useful scripts; return evidence. Never run application scripts.
- **Resolver:** choose compatible modules from a registry; resolve configuration and reject invalid or conflicting selections.
- **Planner:** inspect the destination, classify actions, and produce a deterministic plan.
- **Adapter:** convert canonical assets to a target tool's project-local locations and format.
- **Writer:** validate paths, detect conflicts, perform guarded writes and update the manifest.
- **Doctor:** compare installed state with the manifest, verify structure and report missing, modified or conflicting files.

## 5. Technical choices

| Concern | Choice |
| --- | --- |
| Runtime | Node.js, supported LTS version (pin minimum after testing) |
| Language | TypeScript, ESM, strict |
| CLI | Commander.js |
| Interactive prompts | @clack/prompts |
| Validation | Zod |
| Filesystem, paths, hashing | Node.js built-ins |
| Process execution (when needed later) | Execa, argument arrays; no shell string interpolation |
| Build | tsup or equivalent; single executable entry and copied assets |
| Tests | Vitest |
| CI/release | GitHub Actions, SemVer, npm package |

One package, no monorepo or plugin architecture at this stage. Use interfaces for the adapter and asset resolution boundaries; avoid unnecessary layers. Use `node:path`, not hardcoded absolute paths or UNIX-only shell commands.

## 6. Source repository structure

```text
sonpt179-devkit/
  src/
    index.ts
    commands/
      init.ts
      doctor.ts
    core/
      discovery.ts
      config.ts
      registry.ts
      planner.ts
      writer.ts
      manifest.ts
    adapters/
      types.ts
      codex.ts
  assets/
    core/
      rules/
      skills/
    stacks/
      react/
      angular/
      astro/
    templates/
      AGENTS.md
    registry.json
  tests/
    unit/
    integration/
    fixtures/
  .github/workflows/
  AGENTS.md
  README.md
  LICENSE
  THIRD_PARTY_NOTICES.md
  SECURITY.md
  CHANGELOG.md
  package.json
  tsconfig.json
```

These names are a starting shape; do not create empty directories or modules without a current use.

## 7. Content model and initial catalog

### 7.1 Shared core

Make the following project-independent rules concise: respect existing architecture and dependencies, verify assumptions, preserve security and accessibility, follow project commands, avoid unrelated changes, and truthfully report verification results.

Initial skill IDs are internal catalog identifiers, not guarantees of equal naming upstream.

| Skill ID | Intended behavior | Source approach |
| --- | --- | --- |
| feature-planning | Requirements, plan, risks, acceptance | Original or adapted ECC |
| implement-feature | Inspect, implement, test, summarize | Original |
| debug-issue | Reproduce, identify root cause, fix, verify | Original or adapted ECC |
| code-review | Review correctness, maintenance, accessibility | Adapted ECC |
| verification-loop | Run relevant approved project checks | Adapted ECC |
| security-review | Frontend security checks and limits | Adapted ECC |
| update-context | Propose docs updates when facts change | Original |

Start with three to seven reviewed, genuinely useful skills. Do not ship placeholders that claim to perform a workflow. Each follows the SKILL.md format and carries supporting files where required. Keep rules short and always relevant; load detailed workflows only when useful.

### 7.2 Stack modules

Detect React, Angular and Astro from installed/declarative dependencies and configuration evidence. Handle overlaps (e.g., Astro with React integrations); do not assume one mutually exclusive framework solely from dependency names. Let user resolve ambiguity. Unknown versions or incompatible modules fall back to generic rules or explicit user choice.

Modules should contain lightweight guidance and references compatible with the project's version. Prefer official sources: Vercel Agent Skills for React/Next.js, Angular team skills for Angular, Astro AI documentation for Astro. Evaluate and add each independently. Do not vend whole catalogs.

### 7.3 External sources

Reuse selected ECC and framework assets instead of forking ECC. Check each source and bundled supporting file for license, provenance, dependencies, permissions, and compatibility. Keep upstream content separate from personal overrides when practical. Store exact source commit/tag, relative path, license, and checksum in a versioned registry. Preserve required notices in the distributed package. No external source is yet audited or bundled by this design.

Example asset record (schema illustration):

```json
{
  "id": "verification-loop",
  "kind": "skill",
  "origin": "upstream",
  "repository": "https://github.com/affaan-m/ECC",
  "ref": "PINNED_COMMIT_REQUIRED",
  "path": "skills/verification-loop",
  "license": "MIT",
  "sha256": "VERIFIED_HASH_REQUIRED",
  "requires": []
}
```

Reject placeholder refs/checksums before building a release that includes external assets. MVP packages reviewed files at build time; no installation-time downloads.

## 8. Project configuration and installed output

Example for a project choosing the Codex adapter:

```text
my-project/
  AGENTS.md
  .agents/
    skills/
      spt-feature-planning/SKILL.md
      spt-verification-loop/SKILL.md
  .sonpt179/
    config.json
    lock.json
```

The AGENTS.md template is short and links to repository facts and workflows. It is not a framework encyclopedia. Codex reads the root AGENTS.md directly and discovers project-local skills in .agents/skills/. No CLAUDE.md or global Codex configuration is generated. Check for AGENTS.override.md and warn about instruction precedence if found. Verify native discovery with the actual supported Codex CLI version.

Config example:

```json
{
  "schemaVersion": 1,
  "profile": "frontend",
  "stack": ["astro", "typescript"],
  "targets": ["codex"],
  "skills": ["feature-planning", "verification-loop"]
}
```

Lock/manifest records:
- CLI/harness version, selected assets and exact source revisions where applicable.
- Each installed relative path, ownership classification and content hash.
- The configuration needed for repeatability.
- No secret, absolute machine-specific path or raw source code.

Configuration precedence: explicit flags > project config > optional user preferences > built-in defaults. Persist project decisions locally, and document which files should be committed. User preferences (future) live under `~/.sonpt179/`; credentials remain outside versioned configuration.

## 9. Safe installation and diagnostics

Planner actions: CREATE, UNCHANGED, CONFLICT; controlled updates can be introduced later.

- Limit writes to validated project-relative destinations; reject path traversal and symlink escapes. Do not accept arbitrary paths from untrusted registry entries.
- Preserve pre-existing AGENTS.md, AGENTS.override.md, and custom skills. Show conflict and an integration suggestion; never replace them silently.
- If expected destination already contains identical content, skip it.
- If a managed file changed since install, report drift; preserve the change.
- Dry-run performs no write, directory creation, hook execution, dependency installation or data upload.
- Complete planning before any write. Use guarded creation/atomic writes as applicable. Track new files for rollback on failure; do not delete or undo user-owned files.
- Record the manifest only after successful installation. Recheck conflicts before applying to avoid stale plans.
- Doctor reports missing assets, altered hashes, invalid manifest, and unsupported targets; it performs no repairs by default.
- No telemetry, hook activation, MCP configuration, external process execution or network requests during the MVP installation.

Exit codes: 0 success; 1 unexpected error; 2 invalid usage/configuration; 3 unresolved plan conflicts. Doctor uses a nonzero exit code for unhealthy state. Provide a clear remediation message.

## 10. Existing-project onboarding (next release)

`spt adopt` is distinct from the deterministic init command. A discovery report reads selected project files and identifies stack, architecture, commands, conventions, existing tests, API integrations and missing facts. The user reviews and approves any context changes. The AI skill can guide deeper business/architectural analysis inside the user's chosen coding agent; DevKit need not embed its own LLM.

Do not mark generated inferences as verified facts. Preserve existing conventions and document pre-existing test failures instead of automatically refactoring the app.

## 11. Test and release criteria

Unit: stack detection (React, Angular, Astro, overlaps, absent/invalid package.json), config precedence, registry validation, deterministic plan, file conflicts, path validation, manifest hashes.

Integration: install on temporary fixtures for each framework, repeat install without changes, intentionally modified and pre-existing files, dry-run snapshot, unknown stack, simulated write error/rollback, doctor missing and drifted files. Include symlink escape cases where supported. Test multiple OS paths.

Packaging: executable help/version work after building and after installing the tarball into a clean environment. Verify assets included, license/notices included, no .env/credentials or fixture secrets. CI runs lint, typecheck, tests, build and packed-package smoke test on macOS, Linux and Windows (or explicitly document unsupported OS before release).

Public release checklist:
1. Confirm GitHub and npm scope/package names are available and executable name does not conflict in targeted environments.
2. Review original and third-party licenses; include notices.
3. Check package contents using npm pack --dry-run.
4. Test CLI on at least one real Astro, React and Angular project (supported versions documented).
5. Verify Codex recognizes project context and selected skills from the repository root and a nested directory.
6. Configure release authentication/2FA and CI provenance/trusted publishing when available.
7. Tag v0.1.0, publish with explicit confirmation, verify installation and document known limitations.

## 12. Implementation plan

| Milestone | Deliverables | Done when |
| --- | --- | --- |
| M1: CLI skeleton | npm package, ESM TypeScript, executable, help/version, tests | Local npm link and packaged smoke test work |
| M2: Discovery | typed stack detection and fixture cases | Evidence-based stack selection and unknown behavior pass tests |
| M3: Assets | core instructions, reviewed skill catalog, template, registry | Assets are reusable, licensed and compatible with selection |
| M4: Installer | planner, Codex adapter, safe writer and manifest | init dry-run and real installation match; conflicts preserve files |
| M5: Doctor and release | diagnostics, documentation, CI matrix, tarball check | Real projects validated and release checklist complete |

Next releases: onboarding and skill management; additional adapters/Rulesync; sync and update with diff; optional approved MCP tools and quality gates; evaluation of skill effectiveness.

Measure practical benefit on real tasks: time to first usable setup; rework and errors; verification pass rate; configuration conflicts; usage friction. No claim of AI quality improvement without tests.

## 13. First development task

Implement only M1 first: initialize the repository, configure TypeScript, CLI parser, build, help/version, test runner and package executable. Do not copy ECC or implement an auto-install pipeline until the CLI entrypoint works. Once this task ships, use the CLI's own AGENTS.md and this document as context for subsequent implementation.

## References for source review

- ECC: https://github.com/affaan-m/ECC
- Agent Skills: https://agentskills.io/
- Codex project instructions: https://developers.openai.com/codex/guides/agents-md
- Codex skills and local discovery: https://developers.openai.com/codex/skills
- AGENTS.md: https://agents.md/
- Vercel Agent Skills: https://github.com/vercel-labs/agent-skills
- Angular Agent Skills: https://angular.dev/ai/agent-skills
- Astro AI guidance: https://docs.astro.build/en/guides/build-with-ai/
- Rulesync: https://github.com/dyoshikawa/rulesync
- npm packaging: https://docs.npmjs.com/cli/pack/
