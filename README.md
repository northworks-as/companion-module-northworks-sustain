# companion-module-northworks-sustain

Bitfocus Companion module for [sustain](https://sustainapp.music) (Northworks).

Talks to the desktop app over **OSC remote control** — TCP + SLIP, PIN auth,
status subscribe. Contract: sustain’s `docs/osc-api.md` (apiVersion 1).

This repo is the Northworks-owned module. A Bitfocus catalog listing
(`bitfocus/companion-module-…`) is a later step.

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
```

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
