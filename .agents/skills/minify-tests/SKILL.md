---
name: minify-tests
description: >-
  Make a test suite more compact and faster: fold assertions that share setup
  into single tests where the subject is low-risk, and propose deleting
  redundant or low-value tests. Always reports a plan with measured gains and
  waits for confirmation before editing. Use when the user asks to minify,
  compact, trim, slim down, speed up, deduplicate or prune tests.
metadata:
  category: "general"
  invocation: "model"
  origin: "own"
---

# Minify tests

Compact a test suite without losing coverage. Two kinds of change:

- **Merge** — several `it`s that share identical setup become one `it` with
  several assertions, *only* where the subject is low-risk (see Risk rule).
- **Delete** — tests that are redundant, test the framework rather than the
  code, or assert nothing meaningful.
- **Rewrite** — everything else that shrinks a file without changing what it
  proves: `it.each` tables replacing near-identical bodies, a hoisted fixture
  replacing copy-pasted setup, a `beforeEach` collapsed into a helper.

**Never** run any of it without confirmation. Never weaken an assertion to make
a merge work. Never touch non-test source files.

## Usage

```
/minify-tests <path | glob>     # e.g. /minify-tests packages/ui
/minify-tests --diff            # test files changed vs the base branch
/minify-tests                   # no target: ask, defaulting to --diff
```

Refuse to run over an entire repo with no target unless the user insists —
the baseline run and the review both get unmanageable.

## 1. Target and baseline

Resolve the target to a concrete list of test files. Then detect the runner:

| Signal | Runner | Scoped run |
|---|---|---|
| `vitest` in devDependencies / `vitest.config.*` | Vitest | `pnpm vitest run <paths>` (or npx/yarn/npm equivalent) |
| `jest` in devDependencies / `jest.config.*` | Jest | `<pm> jest <paths>` |
| `@playwright/test` + `playwright.config.*` | Playwright | `<pm> playwright test <paths>` |
| `pytest.ini` / `pyproject.toml` `[tool.pytest]` | pytest | `pytest <paths>` |
| `*_test.go` | go test | `go test ./<pkg>` |
| `Cargo.toml` | cargo | `cargo test` |

Prefer a script from `package.json` when one clearly maps to the target
(`test:unit` over a raw `vitest run`), and honour the repo's package manager
(lockfile decides). If a `CLAUDE.md` names a preferred test command or warns a
command off-limits for agents, follow it.

Run the suite **scoped to the target only** and record: test count, pass/fail,
wall time. This is the baseline the report quotes. If the baseline is already
failing, stop and say so — you cannot prove a merge was safe against a red
suite.

Playwright targets: only ever propose deletions and rewrites, never merges.
Merging e2e cases trades away the isolation that makes a failure diagnosable,
and each one is slow because of the browser, not the assertions.

## 2. Risk rule — what may be merged

Judge by **what is under test**, not by how the test is written.

**Merge-eligible.** Pure functions, formatters and parsers; schema validation;
math and geometry; mapping props to rendered output (class names, data
attributes, ARIA); static rendering assertions; simple derivations of one value
from another.

**Keep one assertion per test.** State machines and reducers; anything async,
timer-driven or debounced; error paths and rejection cases; retries, races and
concurrency; persistence, migrations and anything writing to disk or a
database; money, auth, permissions; audio/playback/transport, or any domain the
repo's own docs describe as the risky part.

Two more conditions on every merge:

- The `it`s must share the **same setup** — the same fixture, the same render,
  the same subject. Merging tests that each build their own subject saves
  nothing.
- The merged test needs a name that still says what broke. Three assertions
  about the same object become `"maps every variant to its data attribute"`,
  never `"works"`. If you cannot name the merged test in one honest phrase, the
  tests were not about the same thing — leave them.

Cap a merged test at roughly six assertions. Past that the failure output stops
being useful even for trivial subjects.

## 3. Deletion categories

Every proposed deletion carries **evidence** in the report — a specific reason,
and for redundancy the file:line of the test that already covers it.

1. **Provably redundant** — the same input reaching the same assertion as
   another test, or a case already inside an `it.each` table.
2. **Testing the framework or a library** — that React renders children, that
   `zod.parse` rejects a wrong type, that a mock returns what it was told to.
3. **Dead** — `it.skip`/`xit`/`test.todo` left behind, tests for deleted code,
   tests whose body has no assertion at all.
4. **Trivial pass-throughs** — a getter returning a field, a component that
   forwards a prop with no logic, a constant re-asserted as itself.
5. **Asserting nothing meaningful** — `expect(x).toBeDefined()` on something
   just constructed, `expect(true).toBe(true)`, a snapshot nobody reads that
   changes on every unrelated edit.

Categories 4 and 5 are judgement calls. Mark them as such in the report and put
them last, so an approval of "deletions" is still reviewable at a glance.

Never delete a test because it is currently failing, flaky, or slow. Say so
instead.

## 4. Report — always, before any edit

A compact table in the terminal, grouped by the three change kinds. No file is
written.

```
Target: packages/ui  ·  98 tests  ·  3.1s baseline

MERGES (7 files, 41 → 14 tests)
  Button.test.tsx           12 → 4   variant/color/size/radius each assert one
                                     data attribute over the same render
  Slider.test.tsx            6 → 2   the four width steps share one render
  …

DELETIONS (5 tests)
  MaterialIcon.test.tsx:22  renders children          framework behaviour
  TextField.test.tsx:81     duplicate of :44          same input, same assert
  …judgement calls…
  Checkbox.test.tsx:60      forwards className        pass-through, no logic

REWRITES (2 files)
  DateField.test.tsx        6 near-identical bodies → it.each table, -38 lines

Estimated: 98 → 57 tests, ~-1.0s, -240 lines. Coverage unchanged (no
production branch loses its only exercising test).
```

State the estimate as an estimate. The measured number comes in step 6.

If there is nothing worth changing, say that plainly and stop — a suite that is
already tight is a good outcome, not a reason to invent work.

## 5. Confirm

Ask once, with `AskUserQuestion`, multi-select, one option per non-empty group:

- `Merges (41 → 14)` — fold shared-setup assertions
- `Deletions (5)` — remove redundant / low-value tests
- `Rewrites (2 files)` — it.each tables, hoisted fixtures

Selecting nothing means stop. Apply only the selected groups. If the user
approves a group but objects to one item in it, drop that item and proceed.

## 6. Apply and verify

Edit only test files. Keep each file's existing style: its import layout, its
`describe` nesting, its naming voice, its assertion library. Preserve any tag
convention in a test title (`@smoke` and the like) — a merged test keeps the
tag if any of its inputs had it.

Re-run the same scoped command. Compare against the baseline:

- **Same pass count minus the deletions, no failures** → done.
- **Failures** → fix forward. Almost always one of: assertion order now
  matters, shared state leaks between what used to be separate tests, a mock
  asserted on twice, or a merged test's setup is not actually identical.
  Repair, re-run. If the repair fails a second time, revert that one file
  (`git checkout -- <file>`) and list it as skipped.
- **Fewer tests than the plan predicted** → a merge silently dropped a case.
  Find it and restore the assertion.

## 7. Final report

Measured, not estimated: tests before → after, wall time before → after, lines
removed, files skipped and why. If any group was rejected, say what is still on
the table so a later run can pick it up.
