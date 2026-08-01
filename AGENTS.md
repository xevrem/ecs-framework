# AGENTS.md

TypeScript ECS (Entity Component System) library, published as `ecsf` (v2 beta). Single package, source in `src/`. Usage walkthrough lives in `README.md`.

## Setup
- Package manager: **pnpm** (Node 24; `flake.nix` provides a dev shell).
- `pnpm-workspace.yaml` overrides `evjkit` and `onsreo` to `link:../evjkit` and `link:../onsreo`. Sibling repos must exist at `../evjkit` and `../onsreo` (with built `dist`) or install/build breaks. Edits there affect this repo.
- `evjkit` is imported for side effects (`import 'evjkit'` in `src/index.ts` and `src/setup-tests.ts`). Don't remove those imports.

## Commands
- Test all: `pnpm test` (runs **rstest**). Single file: `pnpm test src/Bag.test.ts`. Single test by name: `pnpm test -t "<name>"`.
- Tests import from `@rstest/core` (`describe`, `it`, `expect`), not Jest globals. `jest.config.js` and `eslint.config.js` are stale leftovers (not used by any script); don't use or extend them.
- Lint/format (Biome, the only active linter/formatter): `pnpm lint` / `pnpm lint:fix`. Single quotes, 2-space indent, organized imports.
- Typecheck: `pnpm typecheck*` scripts use `--watch` and never exit. For a one-shot check run `npx tsc --noEmit -p tsconfig.json` (or `pnpm typecheck:build` for non-test sources only).
- Build: `pnpm build` (clean, typecheck build, rslib bundle with dts, then copies `src/types` to `dist/`). Output in `dist/` is gitignored.
- The test suite currently has failures (many files go through `EcsRig`, see below). Compare against a baseline before assuming you broke something.

## Architecture
- `EcsInstance` is the facade; it wires together the managers: `EntityManager`, `ComponentManager`, `SystemManager`, `TagManager`, `GroupManager`, plus `Scheduler`. Public API is re-exported from `src/index.ts`. New public modules must be added there.
- Hand-written type declarations live in `src/types/*.d.ts` and are copied verbatim into `dist/` by the build, so keep them self-contained as `.d.ts` files.
- Systems: class-based (`EntitySystem`, with `process` or `join`) and functional (`ecs.withSystem`, `withAddSystem`, etc., queried via `FuncQuery`). Reactive systems only run after `ecs.update(component)` or for components added with `auto = true` (Proxy-based, `Proxify.ts`).
- Lifecycle order is required (see README "game loop"): register components, then register systems, then `initializeSystems`, create entities, `initialResolve`, `loadSystems`, `initialCreate`, `scheduleSystems`. Each frame: `updateTime`, `resolveEntities`, `runSystems`.
- Absent values and failures use `onsreo` types (`Option`/`Optional`, `Result`; helpers like `isSome`, `isOk`, `isErr`). Entity creation via the builder returns a `Result`, so check it before using the entity.
- `src/EcsRig.ts` is a test helper, not exported from `index.ts`. It throws `EcsRigError` on entity build errors.

## Conventions
- Naming: use camelCase `onsreo` helpers (`isSome`, `isOk`). Some code and the README still use the older snake_case (`is_some`, `is_ok`), so verify the name against the installed `onsreo` before copying from docs.
- Tests are colocated as `src/<Module>.test.ts` and excluded from the build tsconfig.
- Commit messages in history are short lowercase imperatives (e.g. "update evjkit", "builder should throw error").

## How to communicate
- Be concise: Answer the question, then stop. No preamble, no recap of what you just did, no filler.
- Don't flatter or agree to please: Skip "great question" and reflexive praise. If the user is wrong, say so and why.
- Be factual — show the proof: Prefer verified claims over plausible ones. Back assertions with evidence: cite the file/line, command output, or doc you checked. If you didn't verify, say so ("haven't confirmed") rather than asserting confidently. "I don't know" beats a confident guess.

## Surgical changes
- Fix only what's asked. No drive-by cleanup, unrelated renames, or opportunistic refactors.
- New abstractions only when the task forces one — three similar lines beat a premature helper.
- Don't create new files unless the task can't be done in an existing one.
- Ask first when a change spans more than one module.
- No comments narrating what the code does, no `// removed X` markers, no ticket references in code. The PR description is the place for that.

## Git / Jujutsu / Source Control
- Never commit automatically.** Only commit when explicitly asked.
- No `Co-Authored-By` lines in commit messages.
- The repo uses Jujutsu co-located with git, so prefer issuance of `jj` commands over `git` commands.
