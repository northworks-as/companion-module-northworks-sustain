# companion-module-northworks-sustain

Bitfocus Companion module for [sustain](https://sustainapp.music) (Northworks).

Requires **Companion 5.1+** (layered presets, gauges, rotary/LCD).

Talks to the desktop app over **OSC remote control** — TCP + SLIP, PIN auth,
status subscribe. Contract: sustain’s `docs/osc-api.md` (apiVersion 1).

This repo is the Northworks-owned module. A Bitfocus catalog listing
(`bitfocus/companion-module-…`) is a later step.

**Before changing actions / feedbacks / variables / presets or connection
behaviour, read [`docs/handoff.md`](docs/handoff.md)** — definitions here own
`catalog.json` for sustain’s Settings → Companion layouts
(`pnpm companion:catalog` on the sustain side).

## Develop

Requires **Node 26+** and **Yarn 4** (Corepack):

```bash
corepack enable
yarn install
yarn build
```

Point Companion’s **Developer modules path** at the parent folder that contains
this repo (e.g. `~/companion-module-dev/`), then `yarn dev` while iterating.

```bash
yarn lint
yarn package   # dist + companion-module-build zip
yarn release   # bump → commit → tag → push → GitHub release (see below)
```

## Release

Same git version strategy as sustain. From a clean `main` that is not behind
`origin/main`:

```bash
yarn release          # patch (default)
yarn release minor
yarn release major
```

That runs `scripts/release.sh`: bumps `package.json`, commits with the bare
version as the subject, creates annotated tag `v*`, pushes `HEAD` then **only**
that tag (never `--tags`), then `gh release create` so
`.github/workflows/release.yaml` packages the module and attaches the `.tgz`.
`companion/manifest.json` stays at `0.0.0` in git — the pack step copies the
package version into the artifact.

Project conventions for agents live in [`CLAUDE.md`](CLAUDE.md).

## Layout

```
companion/     HELP.md + manifest.json
src/
  main.ts      connection lifecycle
  client.ts    TCP/SLIP + connect/subscribe
  osc.ts       OSC 1.0 + SLIP codec
  actions.ts   buttons
  feedbacks.ts boolean feedbacks
  variables.ts status variables
  presets.ts   Stream Deck starters
  config.ts    host / port / PIN
```
