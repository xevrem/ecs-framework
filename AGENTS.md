# AGENTS.md

TypeScript ECS (Entity Component System) library, published as `ecsf` (v2 beta). Single package, source in `src/`. Usage walkthrough lives in `README.md`.

## Setup
- Package manager: **pnpm** (Node 24; `flake.nix` provides a dev shell).

## Supporting Packages
- `onsreo` provides Rust-like `Option` and `Result` functionality.
- `evjkit` is imported for side effects (`import 'evjkit'` in `src/index.ts` and `src/setup-tests.ts`). Don't remove those imports.
- while in development, `pnpm-workspace.yaml` overrides `evjkit` and `onsreo` to `link:../evjkit` and `link:../onsreo`. Sibling repos must exist at `../evjkit` and `../onsreo` (with built `dist`) or install/build breaks. Edits there affect this repo.

## Commands
- Package Installation: `pnpm install`.
- Test all: `pnpm test` (runs **rstest**). Single file: `pnpm test src/Bag.test.ts`. Single test by name: `pnpm test -t "<name>"`.
- Lint/format: `pnpm lint` / `pnpm lint:fix`.
- Typecheck: `pnpm typecheck*` scripts use `--watch` and never exit. For a one-shot check run `npx tsc --noEmit -p tsconfig.json` (or `pnpm typecheck:build` for non-test sources only).
- Build: `pnpm build` (clean, typecheck build, rslib bundle with dts, then copies `src/types` to `dist/`). Output in `dist/` is gitignored.

## Architecture
- `EcsInstance` is the facade; it wires together the managers: `EntityManager`, `ComponentManager`, `SystemManager`, `TagManager`, `GroupManager`, plus `Scheduler`. Public API is re-exported from `src/index.ts`. New public modules must be added there.
- Hand-written type declarations live in `src/types/*.d.ts` and are copied verbatim into `dist/` by the build, so keep them self-contained as `.d.ts` files.
- Systems: class-based (`EntitySystem`, with `process` or `join`) and functional (`ecs.withSystem`, `withAddSystem`, etc., queried via `FuncQuery`). Reactive systems only run after `ecs.update(component)` or for components added with `auto = true` (Proxy-based, `Proxify.ts`).
- Components are data containers. Every component class extends `Component` directly. Never extend another component class: component inheritance is an anti-pattern in an ECS. This also applies to tests and test helpers.
- Lifecycle order is required (see README "game loop"): register components, then register systems, then `initializeSystems`, create entities, `initialResolve`, `loadSystems`, `initialCreate`, `scheduleSystems`. Each frame: `updateTime`, `resolveEntities`, `runSystems`.
- Absent values and failures use `onsreo` types (`Optional`/`Optionalish`, `Result`; helpers like `isSome`, `isOk`, `isErr`). Entity creation via the builder returns a `Result`, so check it before using the entity.

## Source Control
- Never commit automatically. Only commit when explicitly asked. The user will primarily perform commits themselves. You may recommend a commit.
- No `Co-Authored-By` lines in commit messages.
- Commit messages should follow conventional commit format. 
- Historical commit messages are short lowercase imperatives (e.g. "update evjkit", "builder should throw error").
- The repo uses Jujutsu co-located with git, so prefer issuance of `jj` commands over `git` commands.

## Testing
- Tests import from `@rstest/core` (`describe`, `it`, `expect`), not Jest globals. `jest.config.js` and `eslint.config.js` are stale leftovers (not used by any script); don't use or extend them.
- Tests are colocated as `src/<Module>.test.ts` and excluded from the build tsconfig.
- `src/EcsRig.ts` is a test helper, not exported from `index.ts`. It throws `EcsRigError` on entity build errors.

## Ongoing Migration
- The codebase is being updated to utilize the new conventions from `onsreo` - `Optional<T>` & `Result<T, E>` which are bases on the Rust concepts of `Option<T>` and `Result<T, E>`. Therefore *always* to use `Optional<T>` and `Result<T, E>` over the legacy fallback types `Optionalish<T>` and `Resultish<T, E>`.
- Some code and the README still use the older snake_case (`is_some`, `is_ok`), so verify the name against the installed `onsreo` before copying from docs.

## Conventions
- use camelCase `onsreo` helpers (`isSome`, `isOk`).
- For potentially undefined function or class arguments, when you would pass `T | undefined` or `T | null` or `T | undefined | null`, it is OK to use `Optionalish<T>`.
- When returning a potentially `undefined` or `null` value, prefer returning `Optional<T>` using `some(value)`, `none()`, or `optional(value)` to create it (if it is not already in that form). 
- formatting and linting are handled by biome.
- prefer coding for performance: keep indirection minimal, fast loops, direct access for internal structures, avoid operations that would cause large memory copies.
- prefer data oriented or functional designs over object oriented designs.
- be mindful of references to prevent unintended mutations.
