# Handoff: sustain Companion catalog contract

This module is a **pure OSC client** of [sustain](https://github.com/northworks-as/sustain).
The desktop app owns the OSC API (`docs/osc-api.md`, apiVersion 1). Never invent
addresses here — ask sustain for a new route first, then wire it.

Ownership split:

| Owns                                                           | Where                                    |
| -------------------------------------------------------------- | ---------------------------------------- |
| Actions, feedbacks, variables, presets (definitions)           | **This repo** → generates `catalog.json` |
| Surfaces, patterns, use-case layouts, Settings UI, page export | **sustain** `packages/companion-catalog` |
| OSC routes + control-status topics                             | **sustain** (`apps/desktop` OSC API)     |

sustain copies `catalog.json` in with `pnpm companion:catalog` and contract-tests
every action’s `oscAddress` against `OSC_COMMAND_ADDRESSES` / session addresses,
and every feedback’s `topicField` against `ControlStatus`.

## Definitions are the source of truth

Typed tables live under `src/catalog/` (`actions.ts`, `feedbacks.ts`,
`variables.ts`, `presets.ts`). Companion `set*Definitions` and
`scripts/generate-catalog.ts` both read them — ids must not live in two places.

`yarn build` regenerates `catalog.json`. CI fails if it is stale
(`git diff --exit-code catalog.json` after generate). Releases attach
`catalog.json` as a GitHub release asset.

## Connection

On every TCP connect (including reconnect): `/sustain/connect` +
`/sustain/subscribe` + `/sustain/version`. Status surfaces `bad-pin` /
`locked`. Warns when `apiVersion !== 1`.

## Choosers

Three-key form: `[prev] [display: pending value, press = commit] [next]`.
Song display press = `transport_go`. Dial `rotate` is metadata on the browse
actions — no `/sustain/…/rotate` routes.

Section amber is computed locally (`section_cursor_differs`); it is not in
`catalog.json` (no ControlStatus field yet).

## Tests

```bash
yarn test   # OSC round-trip, mergeTopic, catalog generator, osc-args
```

## Release

Use `yarn release` / `scripts/release.sh` (see `CLAUDE.md` → Release). After a
catalog-changing release, in sustain: `pnpm companion:catalog` and open a PR
if the file moved.
