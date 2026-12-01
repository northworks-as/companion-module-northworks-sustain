# Handoff: sustain Companion catalog contract

This module is a **pure OSC client** of [sustain](https://github.com/northworks-as/sustain).
The desktop app owns the OSC API (`docs/osc-api.md`, apiVersion 1). Never invent
addresses here — ask sustain for a new route first, then wire it.

Ownership split:

| Owns | Where |
|------|--------|
| Actions, feedbacks, variables, presets (definitions) | **This repo** → generates `catalog.json` |
| Surfaces, patterns, use-case layouts, Settings UI, page export | **sustain** `packages/companion-catalog` |
| OSC routes + control-status topics | **sustain** (`apps/desktop` OSC API) |

sustain copies `catalog.json` in with `pnpm companion:catalog` and contract-tests
every action’s `oscAddress` against `OSC_COMMAND_ADDRESSES` / session addresses,
and every feedback’s `topicField` against `ControlStatus`.

## Definitions are the source of truth

Restructure `src/actions.ts`, `feedbacks.ts`, `variables.ts` and `presets.ts`
around **one typed table each** (id, name, description, `oscAddress`, group, …)
so the Companion definitions **and** `catalog.json` come from the same table.
Do not keep ids in two places.

Suggested shape (match sustain’s zod schema in
`packages/companion-catalog/src/schema.ts`, `schemaVersion: 1`):

```ts
type CatalogAction = {
  id: string
  name: string
  description: string
  oscAddress: `/sustain/${string}`
  group: 'transport' | 'song' | 'section' | 'pad' | 'click' | 'mixer' | 'tracks' | 'view' | 'session'
  rotate?: 'left' | 'right'
}
```

Feedbacks need `topicField` (e.g. `transport.playing`), variables need `sample`,
presets need `style` + `actionIds` + `feedbackIds`.

## Generate `catalog.json`

Add `scripts/generate-catalog.ts` that writes `catalog.json` from those tables
(schema copied with a version field). Wire it into `yarn build`, attach
`catalog.json` to every GitHub release asset, and fail CI if the committed file
is stale (`git diff --exit-code catalog.json` after generate).

sustain pulls it with:

```bash
pnpm companion:catalog                 # latest GitHub release asset
pnpm companion:catalog --local ../companion-module-northworks-sustain
```

## Fill gaps against the OSC API

Wire (or add) actions for everything in sustain’s `docs/osc-api.md` that is still
missing from the module:

- Section cue / focus by index
- Song focus / start by index
- Pad key (`s` C..B), pad EQ
- Tempo nudge / tap, accents
- Tracks mute / guide mute / play
- View switch, sidepane / mixer panel

Mutes take an optional set value (toggle by default).

## Dial support

Rotate-left / rotate-right actions for the song, section and pad choosers
(already marked `rotate` on focus/pending actions in the seed catalog). Press =
commit. Expose a touch-strip feedback or variable for the pending value.

## Presets

Switch choosers to the **three-key** form:

`[prev] [display: pending value, press = commit] [next]`

The display key commits; amber when `pendingDiffers` (or cursor ≠ current for
sections). Keep four-key chooser presets out of the catalog sustain layouts use.

## Connection robustness

- On reconnect: re-send `/sustain/connect` + `/sustain/subscribe`
- Surface `bad-pin` / `locked` clearly in Companion status
- Check `/sustain/version` on connect; warn on apiVersion mismatch

## Tests

- Codec round-trip (OSC encode/decode)
- `mergeTopic` (status topic merge)
- Catalog generator: stable output; every preset references existing action /
  feedback ids

## Release

Use `yarn release` / `scripts/release.sh` (same git strategy as sustain —
bare version commit, annotated `v*` tag, push HEAD then only that tag, then
`gh release create`). Details in `CLAUDE.md` → Release.

1. `yarn release` (or `minor` / `major`) from a clean `main`
2. Release workflow packages the module and attaches the `.tgz`; attach
   `catalog.json` as a release asset once the generator exists
3. In sustain: `pnpm companion:catalog` and open a PR if the file moved

Minimum Companion for `@companion-module/base` ~2.1 is Companion **4+** (seed
catalog `minCompanionVersion`). Align with whatever Bitfocus documents for base 2.1;
sustain’s layout export pins that same floor.
