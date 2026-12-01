---
name: analyse-errors
description: >-
  Analyse sustain-desktop Sentry issues and events (audio dropouts, late
  starts, main-thread blocks, crashes, ANRs, update failures): rate how
  critical each one is on a 1-5 scale, say in one sentence what it is about,
  judge whether the user's hardware/OS/power state played a part, and count
  how often it has happened before. Use when the user asks to look at, triage,
  analyse or summarise Sentry errors, "feilmeldinger", dropouts or crashes —
  e.g. "sjekk de siste audio dropout-feilene fra helga".
---

# Analyse errors

Turns raw Sentry events into a short, ranked verdict per issue. The point is
to answer *"do I need to act, and on what?"* in a minute, not to restate the
event JSON.

## Access

- Org `sustain-org`, project `sustain-desktop`, **EU host
  `https://de.sentry.io/api/0`** (never `sentry.io`). Token in
  `$SENTRY_AUTH_TOKEN` (org token). No `sentry-cli` needed.
- `scripts/sentry_digest.py` wraps the API (stdlib only, run with
  `python3 -I`). Read-only: never resolve, ignore, assign or comment on an
  issue without asking first.
- `docs/error-reporting.md` is the source of truth for **what each event type
  means, its tags and its `extra` fields** — read the relevant row before
  judging an unfamiliar kind. For audio, also `docs/audio-realtime.md`.
- Sentry data contains user ids and machine details: keep it local, never paste
  it into another external service.

## Steps

1. **Pick the window.** Turn the user's words into dates in Europe/Oslo
   ("helga" = Saturday 00:00 → Monday 00:00; "i går", "siste uka"…). State
   the window you used.
2. **List** what happened in it:
   `python3 -I .claude/skills/analyse-errors/scripts/sentry_digest.py issues --since 2026-10-31 --until 2026-11-02 [--query '"Audio dropout"']`
   Keep the user's filter (e.g. dropouts) but **also glance at everything
   else in the window from the same users** — a dropout next to a
   `Main thread blocked`, a `device restart` or a `Debug log sent by user`
   is one story, not three.
3. **Digest** each relevant issue (events in the window, with machine facts
   and the non-network breadcrumbs before the event):
   `… digest SUSTAIN-DESKTOP-K --since … --until …`
4. **History** for each: `… history SUSTAIN-DESKTOP-K --days 90` — per
   release, per user, per day, the whole title family (`Audio dropout: …`),
   and everything those users sent.
5. If a `Debug log sent by user` event is in the window from the same user,
   read it (`digest` on that issue) — it is the richest source there is.
6. Look for an existing GitHub issue (`gh issue list --search "<kind>" --state all`)
   and check the code path the event names, so the verdict says whether it is
   **known / already fixed in a newer release / new**.
7. Write the report (below). Rank issues by criticality, highest first.

## Criticality scale (1-5)

Judge the **user-facing effect**, not the event level Sentry shows.

| | Meaning | Typical sustain events |
|---|---|---|
| **5** | Critical: sound lost for more than an instant during playback, crash, or app unusable | native crash / renderer crash, `device restart` while playing with no recovery, main thread blocked ≥ 5 s *while Live was playing*, ANR during playback, audio unavailable at startup (`NativeWarning`), update that bricks |
| **4** | Serious: clearly audible fault in a song, or a fault that would be on stage | a burst of overruns/late blocks in one episode, a late block ≥ 100 ms, a single `device restart` while playing (≈ 0.5-2 s gap), repeated dropouts for one user in one session |
| **3** | Noticeable: one short audible glitch (a click/gap of one or a few blocks) | a single overrun ≥ 1.5x, a late block 20-100 ms, a missed **pad** lock (that block's pad is silent — `padLockMissed` returns), late pedal start ≥ 20 ms |
| **2** | Minor: probably inaudible, or outside playback | a single overrun 1.0-1.5x, a missed **click** lock between clicks, late block 10-20 ms, main thread blocked while *not* playing (UI freeze, no audio loss), pad streamed from disk |
| **1** | Noise: not a user problem | sleep/clock-jump artefacts that slipped the filter, `dev` environment / test builds, a debug log with nothing in it, a known and already-fixed issue on an old release |

Adjust by one step for: **frequency** (same user, several times → +1),
**context** (breadcrumbs show a live set, a pedal press, a song change → +1;
user was in settings dragging a fader, idle, or the event is during startup → −1),
and **fixed already** (only on releases older than the fix → −1 or 1).
Say which adjustment you made.

## Hardware / environment judgement

Answer: *did the machine contribute?* — **Yes / Likely / Unlikely / No**, with
the evidence. Signals, from the `digest` output:

- **CPU age and class**: model string (e.g. Intel i7-9750H = 2019 laptop,
  6c/12t, thermally limited; Apple M-series = strong; Celeron/Pentium/Atom or
  ≤ 4 threads = weak). `processor_count`, `device.class`.
- **Rosetta**: `arm64_translation=true`, or `arch=x64` on an Apple Silicon
  Mac — the x64 build translated; a known performance risk (a preflight
  finding).
- **Intel Mac with dual GPU** (`gpu_*` Intel + AMD `0x1002`): GPU switching
  and thermal throttling are known xrun causes.
- **Power**: `on_battery`, `low_power_mode`, Windows `power_plan`
  (Power saver / balanced) — all reduce real-time headroom.
- **Memory**: the `memory_pressure` tag (macOS, from the release after v1.0.114): `warn`
  is worth a mention, `critical` means paging. **Ignore `free_memory` on a
  Mac** — macOS keeps RAM full of cache, so 0.1–0.3 GB "free" is normal on
  healthy 8–64 GB machines (checked across users 2026-11). On Windows a low
  `free_memory` does mean little room. A large `app_memory` (> 1.5 GB) is
  ours either way.
- **Uptime**: very long app or machine uptime (days) makes sleep cycles,
  driver state and leaks more likely; very short = startup work competing.
- **Audio setup**: `audio_block` < 256 (user lowered it) or a non-default
  rate; `audio_backend` — `Windows Audio` (WASAPI, shared mode, no driver
  xrun count) is weaker than ASIO; `driver_xruns > 0` means the *driver*
  saw it too (external cause more likely). Bluetooth / AirPlay devices are
  not visible (names are redacted) but a 44.1 kHz rate on a Mac speaker or a
  `device restart` hints at a device that came and went.
- **OS**: old or very new macOS / Windows versions.
- **Engine-side evidence against hardware**: a *missed lock* is our own
  contention (the control thread held the lock), not the machine; an overrun
  with low `max_load` elsewhere in the session points at a one-off spike.

## Report format

Write in the user's language (Norwegian if they wrote Norwegian). One block
per issue, highest criticality first, then a short summary table and the
recommended next steps.

```
### [K4] SUSTAIN-DESKTOP-P — Audio dropout: 1 device restart
**Hva:** <one sentence: what happened, in the user's terms>.

- **Når / hvem:** 31.10 19:57 (Oslo), 1 bruker, sustain@1.0.114, macOS 15.6 / Windows 11
- **Hørbart / spilte det:** yes/no/unclear + evidence (breadcrumbs, audible-only counters)
- **Hardware-påvirkning:** Likely — Intel i7-9750H 2019, dual GPU, 4 days uptime; …
- **Historikk:** n events in 90 d (k users), first seen …, releases …; same user also had …
- **Årsak (hypotese):** the mechanism in the code (file:line), confidence low/medium/high
- **Kjent/fikset?:** GitHub issue #…, fixed in …, or new
- **Anbefaling:** none / watch / ask the user for a debug log / fix (what) / Sentry action (resolve in next release, ignore until n events)
```

Then:

```
| Krit. | Issue | Hva | HW | Før |
|---|---|---|---|---|
```

Other things worth adding when the data supports it — keep each to a line:

- **Regression check**: did it start with a specific release (`firstRelease`,
  per-release counts) → name the commits between that release and the one
  before (`git log vA..vB --oneline -- apps/desktop/native apps/desktop/src/main`).
- **Correlation across users**: same CPU family / backend / OS version in
  every event → a platform problem, not one user's machine.
- **Session story**: order the same user's events in time (startup block →
  device restart → dropout) — often one root cause.
- **Signal quality**: would this event have been better as a warning, was it
  a false positive the monitor should filter (e.g. after sleep, issue #94)?
  Suggest a monitor/filter change when you see one.
- **User impact**: one tester at home vs. many users / a gig (time of day,
  weekend evening, a long session with many song changes).
- **Confidence**: say what you could not see (no debug log, device names
  redacted, no driver xrun count on WASAPI).

Don't pad the report: an issue with nothing interesting gets two lines.
