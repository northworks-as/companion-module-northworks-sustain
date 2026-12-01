---
name: sustain-design
description: >-
  Design rules for sustain's UI (desktop app and marketing site). Use before
  creating or changing any component, view, CSS module, colour, spacing, type
  size or icon, and when reviewing a screen that "looks off" (too big, too
  small, unbalanced, inconsistent hover or colour). Points to docs/design.md.
---

# sustain design

Source of truth: **`docs/design.md`**. Read it (at least *Principles* and
*Balanced scale*) before changing UI. This file is only the checklist.

## Before you write UI

1. Reuse `@sustain/ui` (`Button`, `TextField`, `DropdownSelect`, `Tooltip`,
   `Dialog`, …). Do not hand-roll a lookalike. Prop axes: `variant`, `color`,
   `size`, `radius`, `width`.
2. Style through `var(--token)` (type, spacing, radius, colour, motion). No
   hex, no px for type or spacing unless no token fits.
3. Colour = chosen/engaged only. Hover is never tinted. Hues come from
   `colors.module.css`; do not restate a mapping.
4. Style by `data-*` attributes; tests assert on those, never on hashed class
   names.
5. Icons inside a control: omit `size`, so they follow the label.
6. Animations: component-local `@keyframes`, never a CSS-Modules reference to
   a tokens keyframe.
7. **Never use a dot separator** (`·`, `•`) between values, as in
   `Bar 5 · 8 bars`. It reads as AI-generated and cannot line up across
   rows. Put each value in its own column (grid track or table cell,
   numbers right-aligned) or on its own labelled line. If you touch a screen
   that still has one, remove it.
8. Backing tracks: **stems follow tracks, sections cool and strong.** Stem
   roles are steps of the tracks orchid (`--role-*`, never text); song
   sections take the distinct `--section-*` hues. A section never takes the
   tracks hue.

## Balance check (do this on every screen you touch)

List the font sizes and glyph sizes in the component and compare neighbours:

- largest readable text vs smallest readable text in the same card/panel: more
  than ~2x is a flag
- body content (names, values) on `--font-size-xs`/`-sm`: flag
- icon smaller than the text beside it: flag
- two dominant elements competing (big date AND big title): flag

**If any flag fires, say so in your reply with the actual numbers and propose
the nearest on-scale fix.** Do not just ship it. Try weight and text colour
before enlarging.

## Verify

- `pnpm test:unit` (`conventions.test.ts`, `hover-recipe.test.ts`)
- Storybook `Overview/` hover-sweep after touching a shared state or token
- For a visual check in the real app use the `ui-test` skill
