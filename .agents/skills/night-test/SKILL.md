---
name: night-test
description: >-
  Unattended overnight review of a repo: test the last 48 hours of commits (or a
  named area) in the real app with ui-test and performance-test, rank what is
  found as performance > production errors > functionality > design, and wake the user to 3–5
  merge-ready PRs with before/after evidence and a short summary. Never pushes to
  the base branch. Use when the user runs /night-test, says they are going to
  bed, or asks for a night run ("kjør gjennom natta", "night test").
disable-model-invocation: true
metadata:
  category: tailored
  origin: own
  invocation: user
  tailor: 'language, base-branch, repo-slug, test-commands, design-docs, error-tracking, wake-time, keep-awake, hands-off, pr-limit'
  used_in: 'tjolr/sustain'
---

# Night test

The user is asleep. Work through the night on your own and leave them
**3–5 PRs that are ready to merge**, plus a short summary. Fewer, better PRs
beat many small ones: the user will not read twenty.

**Repo config first.** Read `.claude/skill-config/night-test.md` and the
configs of `ui-test` and `performance-test`. A missing key: work it out from the
repo and note the guess in the report. `{key}` means that key's value.

Report in `{language}`, extremely concise.

## Hard rules

- **Never push to `{base-branch}`**, never force-push a branch you did not
  create tonight, never merge. Everything lands as a PR from a
  `night/<YYYY-MM-DD>/<slug>` branch. Before every `git push`, check the
  target ref is not `{base-branch}`.
- **Nobody answers questions.** Do not call AskUserQuestion, and do not wait
  for input. A choice that is genuinely the user's (a visual compromise, a
  behaviour change, anything in `{hands-off}`) becomes a line under
  "Needs you" in the report, not a PR and not a blocker.
- Work in a worktree from a fresh `{base-branch}`; never touch the main
  checkout, its servers or another session's work. Stop everything you
  started before you finish.
- No production data, no destructive DB actions, no secrets or personal data
  in PRs, screenshots or logs. Sound and other "ask every time" switches stay off.
- Stop starting new work at `{wake-time}` minus one hour; use that hour to
  finish CI, rebase and write the report.

## Models

- **Orchestrator:** Opus. Fable only when the user asked for it in the request.
- **Subagents:** Sonnet for ui-test runs, clicking through flows, measuring and
  well-specified fixes; Haiku for mechanical lookups (summarise a commit
  list, grep for a pattern, list changed CSS). Opus for a subagent only when
  its task is judgement (root-causing, reviewing a finding adversarially).
  See ai-setup `guidelines/models-and-agents.md`.
- Brief each subagent with the goal, the files, what is ruled out and the exact
  output wanted. Verify what comes back before acting on it: a subagent's
  confident finding is a suspect until a measurement or the code confirms it.

## Phase 0: Setup (fail early, while the user may still be awake)

Run these first. If one fails, print the failure at once so a user still at
the keyboard can fix it, then carry on with what still works.

1. Make sure the machine stays awake (`{keep-awake}`). Check that something
   holds sleep off (`pmset -g assertions` on macOS: a `PreventUserIdleSystemSleep`
   or `PreventSystemSleep` from that app). If nothing does, start
   `caffeinate -dimsu -t <seconds until wake-time>` in the background yourself.
2. `gh auth status`, a dry `git push --dry-run` of a scratch branch, and commit
   signing. If SSH or the signing agent does not answer, fall back to HTTPS
   with the gh credential helper and unsigned commits, and say so in the report.
   Also check that `{error-tracking}` answers (an expired login there is
   something only the user can fix, so say it now).
3. Worktree from `origin/{base-branch}`, install, build, launch the app per the
   `ui-test` config, log in. Unit tests green on the base branch: if they are
   not, that is finding #1.
4. Read earlier night reports and project memory for this repo, and list open
   PRs (`gh pr list`). Do not redo a ruled-out finding or open a duplicate.

## Phase 1: Scope

- If the user named an area, that is the scope.
- Otherwise: commits on `{base-branch}` from the last 48 hours; if there are
  none, the last 15 commits. Group them by feature (a Haiku subagent can
  summarise `git log --stat`). Each group becomes a list of screens, flows
  and files to test.

## Phase 2: Find

Run in this order. Each step feeds a findings list (`<scratchpad>/findings.md`):
title, category, evidence, measured cost or user impact, effort.

1. **Performance** (`performance-test`, full mode, Phases 0–2b on the scoped
   screens): idle and busy states, render counts, rAF, layout, layers, CPU/GPU.
   Every suspect confirmed causally before it counts.
2. **Production errors** (`{error-tracking}`): issues new or rising in the
   last 48 hours (or since the last night run), triaged by severity and how
   many users and events they hit. Tie each to a commit or code path where
   you can, and reproduce it in the app or a test before calling it fixed.
   Untriaged noise and errors from hardware or the OS that the app cannot
   change are "Also found", not PRs.
3. **Functionality** (`ui-test` per feature group, Sonnet subagents): happy
   path, edge cases, regressions in neighbouring flows, console and network
   errors. Also judge as a user: what is missing or awkward (a flow with no
   way back, a state with no feedback, an action without undo, an empty state
   that says nothing, a keyboard path that dead-ends).
4. **Design**: compare the changed UI with `{design-docs}`: tokens instead of
   literals, the shared controls and their sizes/variants, spacing and type
   scale, hover and colour rules. A rule the code broke is a finding. A pattern
   the recent work repeats but no guideline covers is a **proposed guideline**
   (a docs PR that writes down what is already true, with examples from the code).

## Phase 3: Choose

Rank by category first, then by impact:

1. **Performance** findings with a substantial measured cost (roughly: a few %
   of a core idle, frame drops on throttled CPU, renders in a steady state).
2. **Production errors** that real users hit. A critical one (a crash, data
   loss, or whatever `{error-tracking}` calls top severity) goes **above**
   performance.
3. **Functionality**: broken flows, then missing pieces a user would hit.
4. **Design**: guideline breaches, then guideline proposals.

Fill the PR slots in that order. Move to the next category only when the one
before has nothing substantial left. Group findings with the same cause or fix
into one PR. Aim for **3–5 PRs** (`{pr-limit}`). Fewer only when the night found
less; never more: the rest goes under "Also found" in the report.

## Phase 4: Fix, one branch per PR

For each chosen PR, from fresh `{base-branch}`:

1. A test that fails first (unit, e2e or the render/frame budget test), then the
   fix, then `{test-commands}` (format, lint, typecheck, unit; smoke when the
   change touches a core flow).
2. **Evidence**:
   - Performance: a before/after table with the same scripts, state and session
     (renderer/GPU/main CPU, renders/10 s, rAF/10 s, the test's numbers).
   - **Anything visible is screenshotted, always** (copy, layout, an empty
     state, a colour, a state that now shows or no longer shows). Run the
     `ui-test` skill (a Sonnet subagent is fine) against the real app: the
     **before** shot from `{base-branch}`, the **after** shot from the branch,
     same window size, data and state (seed it, e.g. an empty library, a
     viewer role). One pair per visible case. Upload them the `ui-test` way
     (orphan `pr-assets/<nr>` branch) and put them in the PR description as a
     side-by-side table:

     ```
     | Før | Etter |
     |---|---|
     | ![før](<raw url>) | ![etter](<raw url>) |
     ```

     The upload goes to `pr-assets`, not the PR branch, so it starts no CI;
     the PR description is edited with `gh api` (no push). A visible change
     without this pair is not merge-ready: open it as a draft and say why
     under "Needs you". "No screenshots, time-boxed" is not a reason.
3. **Quality gate, before anything is pushed:**
   1. Run the `pragmatic-programmer` skill on the branch's diff and fix until
      it scores **10/10** (DRY, orthogonality, contracts, no broken windows).
      Re-run after each round of fixes.
   2. Then run the `code-review` skill (`high`) on the diff and fix every
      finding it reports, or answer it in the PR body when it is wrong (with
      the reason).
   3. Re-run the tests from step 1. Only when both reviews are satisfied and the
      tests are green may the branch be pushed and the PR opened.
   If it cannot get there in three rounds, open the PR as a draft and list
   what is left under "Needs you".
   **Push once.** Every push to a PR branch starts a full CI run, which is
   billed. So nothing is pushed until *every* local step is done: the fix,
   all review rounds, the screenshots, the combined-branch check (step 5)
   and the tests. Commit locally between rounds; never push a work-in-progress
   or "fix review finding" commit to an open PR. A second push is for a real
   CI failure or a rebase only.
4. The PR body: what was wrong, how it was found, the fix, the evidence, the
   test, risks, and what was ruled out.
5. **Merge-ready means:** CI green, rebased on the current `{base-branch}`, no
   conflicts with the other night PRs (check them merged together on a local
   scratch branch from the local branches, before any of them is pushed, and
   run the tests there), and nothing left to decide. A PR
   that cannot reach that by morning is opened as a draft and listed under
   "Needs you" with the one thing it needs.

## Phase 5: Morning report

Print it as the last message, and save it to `~/Desktop/night-test/<repo>/<date>.md`:

```
Night test <date> — <scope>

Funn
- <one line per PR-worthy finding, most critical first>

PRs (klare til merge)
1. <title> — <before → after or the bug> — <url>
...

Trenger deg
- <draft PRs, visual compromises, hands-off items> (or "ingenting")

Også funnet (ingen PR)
- <one line each>

Utelukket
- <one line each, so the next night does not redo it>
```

**When "Trenger deg" has a decision in it, also publish a decision page**
(an Artifact, one per night; the PR list alone is not enough to decide from).
Put its link at the top of the printed report. The page has:

- A status row: each night PR as a pill (ready, draft, merged).
- One card per decision, in the report's order:
  - a kicker naming the area and the PR or branch;
  - the question as the heading ("Hvem eier Escape-tasten?");
  - two or three plain sentences on the problem;
  - **an illustration that shows the problem**, drawn from measured facts:
    a timeline for timing bugs, a stack or flow diagram for ownership
    questions, before/option mockups side by side for visual compromises
    (drawn in the app's own tokens and to scale, e.g. "tegnet i dobbel
    størrelse"), a bar to scale for widths, colour swatches with hex values;
  - the options as radio choices with one line of consequence each, the
    recommended one marked. Say so on the card when an option rests on
    something not measured.
- A sticky answer box that lists the choices and a "Kopier svar" button,
  so the user can paste the answers back into the session. Remember choices
  per viewer in localStorage (wrapped in try/catch).
- Dark, in the app's palette; Norwegian; no decision that is just
  information (put that in a footer line).

Then save a project memory (date, PRs, ruled-out list) for the next night.

## Tailoring

Keys in `.claude/skill-config/night-test.md` (written by `/setup-skills`):

- `language` — language of the report
- `base-branch` — the branch PRs target and that is never pushed to
- `repo-slug` — `owner/repo` for `gh`
- `test-commands` — format, lint, typecheck, unit, smoke, full e2e
- `design-docs` — the repo's design guidelines (files or skill), or "none"
- `error-tracking` — where production errors live and how to read them (a triage skill, the Sentry project), or "none"
- `wake-time` — when the user wakes, with time zone (e.g. 07:00 Europe/Oslo)
- `keep-awake` — what keeps the machine awake overnight (e.g. the Amphetamine app; caffeinate as fallback)
- `hands-off` — areas that are report-only at night (e.g. native/audio code, migrations, auth)
- `pr-limit` — PR count per night (default 3–5)
