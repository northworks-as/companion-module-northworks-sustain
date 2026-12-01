# companion-module-northworks-sustain

Bitfocus Companion module for [sustain](https://sustainapp.music) (Northworks).
Pure OSC client over TCP + SLIP; PIN auth; status subscribe.

Contract with the desktop app: sustain’s `docs/osc-api.md` (apiVersion 1).
Module-side ownership and backlog: [`docs/handoff.md`](docs/handoff.md).
Cursor always-on contract rule: `.cursor/rules/sustain-contract.mdc`.

```
companion/     HELP.md + manifest.json (manifest.version is filled at package time)
src/           connection, OSC codec, actions / feedbacks / variables / presets
docs/          handoff + agent notes
scripts/       release.sh (git version bump + tag + GitHub release)
```

`package.json` **is** the versioned artifact. `companion/manifest.json` keeps
`version: "0.0.0"` in git; `companion-module-build` copies `package.json`’s
version into the packaged manifest. Do not hand-edit the packaged version.

## Commands

```bash
yarn install
yarn build            # generate icons + catalog.json + tsc → dist/
yarn generate:catalog # rewrite catalog.json from typed tables
yarn generate:icons   # rasterise preset icons → src/style/icons.ts
yarn test             # vitest (osc, state, catalog, presets, feedbacks, variables)
yarn dev              # tsc --watch
yarn lint
yarn package          # build + companion-module-build zip/tgz
yarn release          # bump, commit, tag, push, publish GitHub release (see below)
```

Requires **Node 26+** and **Yarn 4** (Corepack). Point Companion’s Developer
modules path at the parent of this repo, then `yarn dev` while iterating.

## Contract with sustain

Read `docs/handoff.md` before changing actions, feedbacks, variables, presets,
or connection behaviour.

- Never invent `/sustain/…` addresses — extend sustain’s `docs/osc-api.md` first.
- Definitions in `src/` are the source of truth; `catalog.json` is generated
  from them and published on every GitHub release for sustain’s
  `pnpm companion:catalog`.
- Keep ids, OSC addresses and topic fields aligned with the zod schema in
  sustain’s `packages/companion-catalog` (`schemaVersion: 1`).

## Formatting and lint

Prettier + eslint via `@companion-module/tools` / `typescript-eslint`. Husky
runs lint-staged on commit. Format only files you touch; do not repo-wide
format unless asked.

## Tests

Add/keep unit coverage for:

- OSC encode/decode round-trip (`src/osc.ts`)
- Status topic merge (`src/state.ts` `mergeTopic`)
- Catalog generator once it exists (stable output; preset → action/feedback ids)

Run the lightest check that covers the change. There is no e2e suite here.

## Release

Same git strategy as sustain’s `scripts/release.sh`, adapted for a single
package at the repo root and Bitfocus’s “published GitHub release” trigger.

`yarn release` → `scripts/release.sh [patch|minor|major]` (default `patch`):

1. Refuse a dirty tree, refuse any branch other than `main`, refuse if
   `main` is behind `origin/main` (fetch first — never silent rebase).
2. Bump `package.json` with `npm version <level> --no-git-tag-version`
   (explicit; do not rely on yarn/npm’s git integration).
3. Commit with the **bare version** as the subject (e.g. `0.1.1`).
4. Annotated tag `v<version>` with the same message.
5. `git push origin HEAD`, then **only** `git push origin v<version>` —
   never `--tags` (a failed earlier release can leave a stale local tag that
   `--tags` would publish from an older commit).
6. If the branch push is rejected, delete the tag and `git reset --hard HEAD~1`
   so a re-run is clean.
7. `gh release create v<version> --title <version> --generate-notes` so
   `.github/workflows/release.yaml` runs (it listens for `release: published`),
   packages the module, and attaches the `.tgz` asset.

After a release that changes the catalog: in sustain run
`pnpm companion:catalog` and open a PR if the file moved.

Do not invent a second version source. Do not “simplify” the script back to a
one-liner `yarn version` / `npm version` that also tags — keep the explicit
commit, single-tag push, and rollback on push failure.

## Skills

Project skills live under `.agents/skills/` (source of truth). `.claude/skills/`
and `.cursor/skills/` symlink into that tree so Claude Code and Cursor both see
them. Prefer updating a skill in `.agents/skills/` only.

Sustain-specific skills (design, TanStack DB, Supabase, desktop perf/night/UI
tests, Sentry triage, device images) are included so the same toolkit is
available across Northworks repos; only use them when the task actually needs
them. Generic craft skills (`grill-me`, `grill-with-docs`, `tdd`,
`pragmatic-programmer`, `update-package`, `minify-tests`, `ux-heuristics`)
apply here as elsewhere.

## Agents

- Do not invent alternate project conventions; update this file when process
  changes so Claude Code and Cursor stay aligned.
- Never start long-lived Companion/dev servers unless the user asks.
- Do not commit or push unless the user asks; release is the exception the
  user explicitly invokes via `yarn release`.
