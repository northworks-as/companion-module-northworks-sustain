---
name: performance-test
description: >-
  Measure and fix client-side rendering cost in a running web or Electron app:
  components that render too often, free-running animation loops, layout and
  paint every frame, main-thread animations, too many layers, per-process
  CPU/GPU, before and after. Run it on request ("sjekk ytelse", "rendrer for
  ofte", "hvorfor går viften", "finn ytelseshull", a perf review) AND
  proactively, in quick mode, after adding or changing UI that moves or
  multiplies: an animation, transition or keyframe; a requestAnimationFrame
  loop, interval or canvas; anything driven by a stream (levels, playheads,
  progress, live data); a list or grid that renders a component per row; a new
  store subscription in a component that renders many times. Skip it for copy,
  static layout or colour tweaks, backend-only changes and tests.
metadata:
  fits: 'dep:react, dep:electron, dep:@playwright/test'
  category: tailored
  origin: own
  invocation: model
  tailor: 'language, launch, scenarios, render-counter, budget-test, process-pattern, slow-target, hands-off, log'
  used_in: 'tjolr/sustain'
---

# Performance test

Measure the real app, rank what costs the most, prove each cause, fix the top
N with a guard test, and show before/after. Never report a number you did not
measure in this run. Code reading finds suspects; only the running app ranks
them.

**The bar:** the app must stay stable and responsive on the slowest machine it
has to support (`{slow-target}`), not just on the developer's laptop. A new
feature may cost a little, never a lot. When a visual is expensive, the
question is not only "can it be made cheaper" but "is it worth it at all"
(Phase 2b).

**Repo config first.** Read `.claude/skill-config/performance-test.md`. If it
is missing, suggest `/setup-skills`, then continue, working the keys out from
the repo. `{key}` below means that key's value.

## When to run, and how much

**Quick mode** (≈10–15 min, no PRs) is the default when you run this yourself
after your own change. Run it before you call UI work done if the change does
any of these:

- adds or changes an animation, `transition` or `@keyframes`, or animates
  anything other than `transform`/`opacity`,
- adds a `requestAnimationFrame` loop, `setInterval`, canvas or WebGL drawing,
- shows something driven by a stream (meters, playheads, clocks, progress,
  live/synced data) or subscribes to a frequently changing store,
- renders a component per row/item in a list, grid or timeline, or adds
  per-row state, effects or `will-change`,
- touches a screen that is on while the app does its main job (for a live
  tool: the screen used on stage).

Quick mode: Phase 0 steps 4–5, then Phase 1 for **idle** and the **busy**
state of the changed screen only, on the base branch and on your branch. Pass
if nothing new renders in a steady state, rAF while idle is ~0, and renderer,
GPU and main CPU are within ~10 % of the base. If it fails, fix it as part of
the change (Phase 3, with the guard test). If it passes, say so in one line
with the numbers. If the cost is real but the visual may be worth it, ask
(Phase 2b).

**Full mode** (all phases, PRs) only when the user asks for a performance
review or hunt.

**Do not run** for text, static styling, icons, spacing, backend or data-only
changes, test-only changes, or when the app cannot be launched (say so instead).

Talk to the user in `{language}`, concisely. Full mode can run unattended for
hours, so ask everything up front (Phase 0) and only the hard stops after that.

The phases below describe full mode.

## Kit

`kit/` (paste the `.js` files into the Playwright MCP's `browser_run_code_unsafe`):

| File | What it gives |
|---|---|
| `install-render-counter.js` | React commit-hook render counter + rAF caller counter; reloads. Once per launch. Swap the hook for `{render-counter}` on another framework. |
| `measure.js` | One 10 s window: renderer main-thread `busyPct`, layout/style counts and ms, renders per component, commits, rAF callers, heap, DOM nodes. |
| `trace.js` | 5 s Chrome trace of the renderer main thread: top event types (Layerize, Paint, UpdateLayoutTree, …) and top JS callers by file:line. |
| `layers.js` | Composited layers with their node and compositing reasons. |
| `cpu.sh '<pattern>'` | `top` for the main, GPU and renderer processes (`{process-pattern}`), % of one core. The only view of GPU and main-process cost. |

Measure each state at least twice. Differences within ~10 % are noise.

## Phase 0: Scope and setup

1. Work out the scope: the feature named, or `git log --since=<date> --stat` for
   "what we built today". List the states to measure: **idle** (open, nothing
   happening), **busy** (the app's main activity, e.g. playback or a live feed),
   and each view the change touches (`{scenarios}`). Idle matters as much as
   busy: the app sits idle most of its life, often on battery.
2. Ask once: how many PRs (default 5, grouped by cause), the time budget, and
   anything `{hands-off}` says needs a yes for this run.
3. If another session works in the main checkout, never touch it: use a
   worktree from the base branch and run everything there.
4. Launch the app per `{launch}`, with a fixed viewport (1440×900) and realistic
   data. A thin dataset hides per-row costs.
5. Run `install-render-counter.js`.

## Phase 1: Baseline sweep

For each state run `measure.js` and `cpu.sh` together, one row each in
`<scratchpad>/baseline.md`:

`state | renderer % | gpu % | main % | busyPct | renders/10 s (top 3) | rAF/10 s | layouts/10 s`

What counts as a suspect:

- **Renders in a steady state.** Only meters and playheads change, so a
  component rendering >1/s is suspect. Visuals driven by a stream (levels,
  progress, time) should render 0 times and write the DOM from the subscription.
- **rAF with no new data.** >5 frames/s while idle means a free-running loop;
  the caller is in `measure.js`'s `raf` list.
- **Layout or style recalcs every frame.** These come from animating
  `left`/`width`/`top`, or from reading layout after a write.
- **Main-thread-only animation:** `clip-path`, `box-shadow`, `filter`,
  `background`, `width` in a keyframe or transition. Only `transform` and
  `opacity` run on the compositor.
- **Layers:** a canvas, or a `will-change`, per row in a list. Every layer is
  re-layerized each frame the page paints.
- **GPU high while the renderer is low.** That points to composited animations
  at the display rate (120 Hz on ProMotion). Cheap per frame, but it adds up.
- **Main/back-end process busy while idle.** Push intervals, pollers, log spam.
  Check `{log}`.
- **Long tasks >50 ms on an action.** Restart and repeat before believing one:
  a dev server's first compile is slow.
- **Heap or DOM-node growth** over 10–50 repeats of an action or view switch:
  a listener, interval or subscription not cleaned up.

## Phase 2: Confirm each suspect

In order of cost:

1. Run `trace.js` in that state and name the event that pays.
2. Read the code it points at. State the cause in one sentence.
3. Prove it causally: disable the suspect in the running app (hide the element
   via `browser_evaluate`, stub the loop) and re-measure. Only that delta counts
   as the finding's cost.
4. Drop what does not survive, with a one-line note of why.

Rank the confirmed findings by measured cost. Group the ones with the same
cause or the same fix pattern into one PR.

## Phase 2b: Is it worth its cost?

For every confirmed finding that costs more than ~3 % of a core on its own, or
that is still costly after the cheapest faithful fix, judge the feature, not
only its implementation.

1. **Measure it slow.** Repeat with CDP `Emulation.setCPUThrottlingRate` set to
   4 (or as `{slow-target}` suggests) and note dropped frames and long tasks.
   3 % on a fast laptop can be 15 % on an old one.
2. **Name what it gives the user.** Information they act on (where they are,
   what is selected, that something is wrong) or decoration (a glow, a smooth
   fade, a fill-in, a 120 Hz playhead where 30 Hz reads the same)?
3. **Propose a cheaper version that keeps the information**, cheapest first:
   - a static state change instead of an animation (swap a colour or border on
     the event, no keyframes),
   - a lower update rate (20–30 Hz playheads and clocks, 20 Hz meters without
     smoothing),
   - `transform`/`opacity` only, on one layer instead of one per row,
   - draw once and cache (an image instead of a canvas redrawn per frame),
   - detail only where the eye is: the active row, not every row; paused when
     off-screen or behind a dialog,
   - `prefers-reduced-motion`, with the reduced variant as the cheap one.
4. **The user decides.** Write this table in the report (and in one question if
   the run is attended):

   `feature | cost now (fast / throttled) | what it gives | cheaper option | cost after | what is lost`

   Recommend one option. A change to what the user sees ships only once they
   pick it. Until then the PR carries only the faithful fix, and the
   compromise goes under "To decide" in the report.

Rule of thumb: decoration that costs more than a few % idle, or drops frames
at 4× throttling, gets a cheaper proposal. Something that informs gets a
cheaper *implementation* first, and a simpler *look* only if that is not enough.

## Phase 3: Fix, one branch per group

1. **Red test first** in `{budget-test}`: a render count, a rAF count or a
   check that only `transform`/`opacity` animate. It must fail on the base
   branch with the number you measured. Idle tests go first in their file,
   because earlier tests leave state behind.
2. Fix patterns that hold up:
   - stream-driven visuals write the DOM through a ref from the subscription,
     never through component state, and only when the rounded value changes,
   - `transform`/`opacity` instead of `left`/`width`/`clip-path`/`box-shadow`
     (a glow becomes a fixed shadow on `::after` with its opacity animated),
   - draw on data (a push, a ResizeObserver), not in a free rAF loop; a timer
     only while active; sleep until the next event instead of polling,
   - skip the paint when the inputs are unchanged and the value has settled.
   Put the decision in a small pure helper with a unit test.
3. Green: the new test, unit tests, typecheck, format, lint.
4. **After** numbers: same state, same scripts, same session as "before".
   Before/after screenshots where the change is visible.
5. Check it still looks and behaves right: a meter still moves, a playhead
   still travels, reduced motion is still respected.

Then merge all the branches locally and run the full suites and one combined
before/after sweep.

## Phase 4: PRs and report

- One PR per group: the cause, the evidence (trace event, file:line), a
  before/after table, the guard test, and what was ruled out.
- Watch CI until green.
- Report: a PR table (finding | before → after), the combined numbers, the
  Phase 2b table under "To decide", what was ruled out, what is still open.
- Save a project memory with the date, the PRs and what was ruled out, so the
  next hunt does not redo it.

## Rules

- Same machine, same state, same session for before and after. The first
  measurement after a hot reload or compile is not valid.
- Main checkout and its servers untouched; worktree only. Stop what you started.
- Hard stops: anything in `{hands-off}` (e.g. real-time audio paths, native
  code) is report-only unless the user asked for it; any change to what the
  user sees or hears goes through Phase 2b's decision.

## Tailoring

Keys in `.claude/skill-config/performance-test.md` (written by `/setup-skills`):

- `language` — language to talk to the user in
- `launch` — how to start the app for an agent (port, env, login), or "see ui-test config"
- `scenarios` — the views and states worth measuring, with realistic data to load
- `render-counter` — how to count renders (React commit hook by default; the test helper if the repo has one)
- `budget-test` — where render/frame budget tests live and how to run one
- `process-pattern` — `pgrep` pattern for the app's main process, for `cpu.sh`
- `slow-target` — the slowest hardware to support, and the throttling that stands in for it
- `hands-off` — code or behaviour that is report-only (real-time paths, sound on/off rules)
- `log` — where the app's debug log is
