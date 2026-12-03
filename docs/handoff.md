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

Typed tables live under `src/catalog/`: `actions.ts`, `feedbacks.ts`,
`variables.ts` and `presets/` (one file per preset category). Companion
`set*Definitions` and `scripts/generate-catalog.ts` both read them — ids must
not live in two places.

`yarn build` regenerates `src/style/icons.ts` and `catalog.json`. CI fails if
either is stale. Releases attach `catalog.json` as a GitHub release asset.

## Companion 5.1 presets (layered)

Minimum Companion is **5.1.0** (`MIN_COMPANION_VERSION` /
`catalog.json` `minCompanionVersion`). The button redesign needs 5.1
features (layered presets, gauges, rotary/LCD), so older Companion is
unsupported. Every preset is a layered button built by the style kit in
`src/style/`:

- `tokens.ts` mirrors sustain’s colour tokens (surface, hue colour / bright /
  solid, 40 % rest edge, active wash).
- A preset row describes a `look` (`button`, `key`, `meter`, `display`,
  `split`) and feedbacks as semantic states (`active`, `running`, `warn`,
  `muted`, `dim`, `focus`, `flash`). `kit.ts` turns those into elements with
  stable ids (`fill`, `frame`, `icon`, `icon_alt`, `label`, `caption`,
  `value`, `sub`, `gauge`; split: `frame_left` / `frame_right`, `left_*` /
  `right_*`) and `styleOverrides`. `focus` is the white walk-cursor ring;
  `split` is the two-column Stream Deck+ LCD.
- Icons are Material Symbols Rounded SVGs rasterised to PNG data URIs by
  `scripts/generate-icons.ts` (`yarn generate:icons`), one per icon × hue.
- Stem-type presets are **template groups** over a `role` local variable;
  their label / level / gain come from value feedbacks (`role_label`,
  `role_level`, `role_gain`) bound to preset local variables.
- Dial presets bind `rotate_left` / `rotate_right` steps. Relative actions
  (gain ±1 dB, view prev/next) read the current status and send an absolute
  value on sustain’s real route; the last sent value is held for 500 ms so
  fast detents accumulate before sustain echoes.

## Catalog projection (schemaVersion 1)

The catalog schema has no layered style, steps or feedback options, so
`build.ts` projects:

- `style`: text (caption / value / sub joined), hue-bright text, surface fill,
  plus optional preview fields for sustain Settings (`kind`, `hue`, rest
  `png64` when the look has an icon, structured `caption` / `value` / `sub`,
  and `gauge: true` on meters). Keep fields optional so older catalogs parse.
- `actionIds`: press + rotate actions (deduplicated).
- `feedbackIds`: catalog feedbacks only. Local or value feedbacks
  (`focus_play_differs`, `section_cursor_differs`, `midi_sent_flash`, `api_ok`,
  `role_level`, `role_gain`, `role_label`) are module-only.

Live feedback states, `icon_alt`, and multi-icon overlays stay out of the
catalog; sustain’s zod schema + `CompanionPresetKey` consume the preview
fields after `pnpm companion:catalog`.

## Connection

On every TCP connect (including reconnect): `/sustain/connect` +
`/sustain/subscribe` + `/sustain/version`. Status surfaces `bad-pin` /
`locked`. Warns when `apiVersion !== 1`. Connection and version also feed the
module-local `session` block (`connected`, `api_version`, `api_ok`).

Variables update diff-only and feedbacks re-check only for changed topics —
`levels` arrives at up to 10 Hz.

## Tests

```bash
yarn test   # OSC round-trip, state, catalog + preset tables, osc-args, feedbacks, variables, layered render
```

## Release

Use `yarn release` / `scripts/release.sh` (see `CLAUDE.md` → Release). After a
catalog-changing release, in sustain: `pnpm companion:catalog` and open a PR
if the file moved.
