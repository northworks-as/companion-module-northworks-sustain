---
name: ui-test
description: "Manually test the change made in this session in the real app: open it in the Playwright browser, ask the user to log in, click through the affected flows, capture before/after screenshots, check console and network errors, propose extra seed data when the local DB is too thin, and attach the result to the PR. Use when the user runs /ui-test or asks to \"test in the UI\", \"test i UI\", \"klikk rundt i appen\" or \"ta skjermbilder til PR-en\"."
metadata:
  fits: "dep:@playwright/test, dep:playwright"
  category: tailored
  origin: own
  invocation: model
  tailor: "app-name, language, repo-slug, base-branch, servers, start-commands, db-detect, local-db, seed, login, edge-cases, freshness"
  used_in: "HENT-AS/cash-flow"
---

# UI test

Prove in the real app that the change from this session works, and leave evidence the reviewer can see.

**Repo config first.** Read `.claude/skill-config/ui-test.md` in the repo root. If it is missing, stop and tell the user to run `/setup-skills`. Below, `{key}` means that key's value in the config.

Talk to the user in `{language}`. Ask every question with AskUserQuestion: 2–4 options, your recommendation first and marked "(Recommended)". The one exception is the login request in Phase 2.

## Setup (once per person)

Everything personal is git-ignored; the skill, `.mcp.json` and `.claude/skill-config/ui-test.md` come with the repo. For the **desktop** target:

1. `pnpm install`, `git submodule update --init` (JUCE), `pnpm native:build`. `pnpm dev` must start on its own first.
2. Approve the project MCPs `playwright-desktop` and `playwright-desktop-9223`..`-9225` from `.mcp.json` when Claude Code asks (one per agent-run slot, each attached over CDP to its port). For the **web** target also install the Claude Code Playwright plugin.
3. `cp .claude/skill-config/ui-test.local.md.example .claude/skill-config/ui-test.local.md` (git-ignored via `.gitignore`).
4. **Get your own DEV device code** and put it in `device-code:`. Do not borrow someone else's; each is separately revocable. An org admin on DEV makes it: start the app on the DEV channel (or `pnpm dev`, which talks to DEV), sign in as an admin of a DEV org, Organization → Devices → add a device (name it e.g. "<you> Test Device"), copy the 8-character code. The code only comes from `create-device-credential`, which needs an org-admin session, so this step is a human one. Ask an admin of the DEV org if you are not one. DEV signups are allowlisted (`dev_testers`), but a device login needs no allowlist entry.
5. **Tracks flow only:** put your own multi-stem set in `tracks-dir:` plus `tracks-title/bpm/sig/key` (see `flows/tracks-import.md`). Skip it if you do not test Tracks.
6. Check: `pnpm dev:agent`, then `.agent-run.json` names the slot and `curl -s localhost:<cdpPort>/json/version` answers, and the app shows the violet AGENT chip. When done, stop the run and `pnpm agent:cleanup` (`docs/agent-run.md` → Cleanup).
   The run is muted (master forced to 0). Only when a bug has to be *heard* (a stutter, a drift), and only when debugging, add `SUSTAIN_AGENT_SOUND=1`; the chip then reads *Sound on*. **Always ask the user for explicit approval before every run with it** — an earlier yes does not carry over. Never by default (`docs/agent-run.md`).

**When the skill runs:** if `.claude/skill-config/ui-test.local.md` or its `device-code` is missing, stop and point the user to this section. Never ask them to paste the code into chat, and never write it into a tracked file, a PR or a screenshot.

## Phase 0: What is being tested

1. Work out the change under test. Don't ask the user what they already told you.
   - Sources: the conversation, `git diff {base-branch}...HEAD --stat`, `git log {base-branch}..HEAD --oneline`, and the PR and issue if there is one.
   - Find the PR with `gh api "repos/{repo-slug}/pulls?head=<owner>:<branch>"`.
2. Write a short test plan, 3–8 scenarios, each with page, steps and expected result. Cover:
   - **Happy path**: the flow the change was made for.
   - **Edge cases**: empty selection, no data, a single row, long names, a negative amount, plus `{edge-cases}`.
   - **Regression**: one neighbouring flow that shares code with the change.
   - **Freshness**: when the change touches a mutation or cached read (`{freshness}`), edit something and check that dependent views update without a reload.
3. Show the plan in one compact list and continue. Don't wait for approval unless something is ambiguous.

## Phase 1: Preflight

- **Servers**
  - Health-check every URL in `{servers}`.
  - Never start dev servers on your own. If one is down, ask whether to start it with `{start-commands}`, in the background with logs in the scratchpad.
  - In a worktree, check the ports and env first. Never touch another checkout's servers.
- **Active DB**: determine it with `{db-detect}` and tell the user. It decides what Phase 4 may do and whether screenshots may contain real data.
- **The branch is what is running**: `git status` clean, and the app serves the current branch (shared packages rebuilt if they changed).

## Phase 2: Open the app and log in

1. Load the browser tools via ToolSearch (`mcp__plugin_playwright_playwright__*`) and navigate to the app URL from `{servers}`.
2. On the login screen (`{login}`): if `{login}` names a stored **device code** (desktop agent run), use it: it lives in the git-ignored `.claude/skill-config/ui-test.local.md` and was approved by the user for this test account, so type it in yourself; never copy it into tracked files, PRs or screenshots. Otherwise ask the user to log in in the open browser window, then **poll the browser instead of waiting for an answer**. Never type a personal account's credentials yourself, and never ask for them.
   - Ask in plain text, not AskUserQuestion: the dialog blocks every tool call, so you could not poll while it is open.
   - Poll loop, up to 15 rounds (~15 min): `browser_wait_for` with `time: 60`, then `browser_evaluate` → `location.href`. Logged in when the URL is on the app host and not a login path.
   - A "done"/"ferdig" typed by the user reaches you between tool calls; check right away.
   - Once logged in, say so in one line and continue. After 15 rounds, ask whether to keep waiting.
3. Confirm with `browser_snapshot` that you are logged in.
4. Set the viewport to 1440×900 so screenshots are consistent between runs.

## Phase 3: Click through, before and after

**Before and after** means the app without the change compared with the app with the change. Choose per run:

- **Frontend-only change, clean tree**: `git switch {base-branch}`, wait for HMR, take "before" screenshots; `git switch -`, take "after". Always switch back, even on failure.
- **Backend or shared-package change**: switching branches means restarting the backend. Ask whether to do that, or use "before action / after action" screenshots on the branch.
- **No visible "before"** (a brand-new page): "after" only. Say so in the report.

For each scenario:

1. Navigate, `browser_snapshot`, and perform the steps by clicking and typing like a user. Never build URLs to bypass the UI.
2. After each action, wait for network idle and check `browser_console_messages` (errors, framework warnings) and `browser_network_requests` (every 4xx/5xx, duplicate requests).
3. Screenshot the relevant area. Save under `.playwright-mcp/ui-test/<branch>/<task>/` (gitignored; Playwright MCP cannot save to the scratchpad). `<task>` is a new folder for every task, so old and new runs never mix: `YYYY-MM-DD-<short-kebab-slug>` from the Phase 0 change (e.g. `2026-11-10-settings-empty-states`). Pick it once in Phase 0 and reuse it for the whole run, including `Fix_` shots. Never write into an earlier task's folder; a new request on the same branch gets a new folder. Name files `NN-<scenario>-before.png` / `-after.png`.
   - **Show it**: `Read` each screenshot right after taking it, so the user sees it in the conversation, not just a path.
   - **Save to Desktop** when `~/Desktop` exists (Windows: `%USERPROFILE%\Desktop`): copy each file to `~/Desktop/ui-test/<repo>/<branch>/<task>/` (branch slashes → `-`, same file names; only a rerun of the same task replaces same-named files). If the folder cannot be created, say so once and carry on with the `.playwright-mcp` copies. This is a local copy only, never uploaded.
4. Record **pass**, **fail** (expected vs actual) or **blocked** (with reason).

On a failure: stop, show the screenshot plus console/network evidence, and ask whether to fix now with TDD (red test first) or continue and report it.

**After a fix** (whether made in this run or right after the report): once the fix is in and HMR has picked it up, redo the failing scenario's steps in the app and take new screenshots with the same rules (show with `Read`, copy to Desktop), named `Fix_<original-name>.png`, e.g. the failure `12-bpm-999-saved.png` becomes `Fix_12-bpm-999-saved.png`. Keep the originals; never overwrite them. One `Fix_` shot per fixed scenario at minimum, showing the state the bug used to produce (e.g. the same input, now with the error or the correct result). Add a "Fixed?" column to the report table: yes with the `Fix_` file name, or still failing. If the app cannot reload the fix (preload or main change, needs a restart), say so instead of taking a stale shot.

## Phase 4: Too little test data

If a scenario is blocked or meaningless for lack of data, propose more seed data.

- **Only when the active DB is `{local-db}`.** Never write to shared or prod-like DBs; then only report the gap.
- Propose concretely in one AskUserQuestion, recommending one of:
  - **(a) Extend the seed** (`{seed}`) with a deterministic scenario. Survives a reset and benefits the team, but changes the PR diff. Ask whether it belongs in this PR.
  - **(b) A one-off script in the scratchpad**. Local only, nothing in the diff.
- Never reset the DB or run migrations without explicit go-ahead.
- When inserting source data that feeds a cached/materialized read, also mark it dirty, or the test lies.

## Phase 5: Report and PR

1. Summarise in the terminal: scenario table (scenario | result | note) and any console or network errors. End with the full absolute path of the Desktop folder holding the screenshots (the `.playwright-mcp` folder if the copy failed), and name the 2–3 most telling screenshots by full path.
2. If there is a PR, ask whether to attach the result. Editing the PR is outward-facing.
   - On a non-local DB, check screenshots for real customer, person or amount data first; ask before uploading.
   - Upload images to an orphan branch `pr-assets/<prnr>`, never a commit on the PR branch:
     1. `git hash-object -w` each image.
     2. If the repo deploys to Vercel (a `vercel.json` somewhere, or a Root Directory such as `apps/web`), add `<that dir>/vercel.json` containing `{ "git": { "deploymentEnabled": false } }` to the tree. Without it Vercel builds every pushed branch, the assets-only tree has no app, and each push mails a "Preview deployment failed". A nested path needs a temp index: `GIT_INDEX_FILE=<scratch>/assets.index git update-index --add --cacheinfo 100644,<blob>,<path>` per file, then `git write-tree`.
     3. `git mktree` (flat) or the `write-tree` above, then `git commit-tree`.
     4. `git push origin "${c}:refs/heads/pr-assets/<nr>"`. Brace the variable: zsh reads `$c:r` as a modifier even inside double quotes.
     5. Link each image as `https://github.com/{repo-slug}/blob/<sha>/<file>.png?raw=true`.
   - Add a `## UI-test` section to the PR body: test plan, result table, before/after side by side in a `| Before | After |` table. Update via `gh api -X PATCH repos/{repo-slug}/pulls/<nr> -f body=...`. Keep the rest of the body and replace an existing `## UI-test` section.
3. **Does this need a performance check?** Look at the change under test, not
   at how the app felt while clicking. If it adds or alters an animation,
   transition or keyframe, a `requestAnimationFrame` loop, interval or canvas,
   anything driven by a stream (meters, playheads, progress, live data), or a
   component rendered per row/item, run the `performance-test` skill in quick
   mode now, with the app still open, and put its one-line verdict (pass, or the
   numbers that failed) in the report. If the repo does not have that skill,
   say "performance check recommended" and why, in one line. Skip it, and
   say nothing, for copy, static styling, backend and test-only changes.
4. Offer next steps in one line: a regression test for the flow, or saving reusable seed/test plans.

## Rules

- No passwords, tokens or personal data in files, logs or the PR.
- Leave the user on the branch they started on, with a clean `git status`, apart from approved seed changes.
- Close the browser (`browser_close`) when finished, unless the user wants to keep clicking.

## Tailoring

Keys in `.claude/skill-config/ui-test.md` (written by `/setup-skills`):

- `app-name` — product name used in messages
- `language` — language to talk to the user in
- `repo-slug` — `owner/repo` on GitHub, plus any `gh` quirks
- `base-branch` — usually `main`
- `servers` — health-check URLs for backend and app
- `start-commands` — how to start each server when the user approves
- `db-detect` — how to tell which DB the backend points at
- `local-db` — the only DB the skill may write seed data to
- `seed` — seed file/command, and how to run one-off SQL locally
- `login` — auth flow (e.g. SSO; user logs in manually)
- `edge-cases` — domain-specific edge cases always worth checking
- `freshness` — caches/read models/websocket updates that must refresh after a mutation
