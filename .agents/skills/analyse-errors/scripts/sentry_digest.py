#!/usr/bin/env python3
"""Compact Sentry digests for the analyse-errors skill.

Reads SENTRY_AUTH_TOKEN from the environment (an org token, EU region).
Only talks to de.sentry.io. Prints plain text meant to be read by an agent.

  sentry_digest.py issues  --since 2026-10-31 [--until 2026-11-02] [--query "Audio dropout"]
  sentry_digest.py digest  <issue id | SHORT-ID> [--since ...] [--until ...] [--crumbs 25]
  sentry_digest.py history <issue id | SHORT-ID> [--days 90]

A bare date (2026-10-31) is midnight in Europe/Oslo; a full timestamp without
an offset is UTC.
"""

from __future__ import annotations

import argparse
import collections
import json
import os
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

API = "https://de.sentry.io/api/0"
ORG = os.environ.get("SENTRY_ORG", "sustain-org")
PROJECT = os.environ.get("SENTRY_PROJECT", "sustain-desktop")
UA = "sustain-analyse-errors/1.0"

# Tags worth reading for an audio/perf judgement, in display order.
FACT_TAGS = [
    "release", "environment", "os", "arch", "arm64_translation",
    "audio_dropout", "lock_miss", "audio_backend", "audio_block", "audio_rate",
    "on_battery", "low_power_mode", "power_plan", "device.class",
]


TS = "%Y-%m-%dT%H:%M:%S"
# A bare date on the command line is a day in Oslo, where the user is; Sentry
# reads a timestamp without an offset as UTC.
OSLO = ZoneInfo("Europe/Oslo")
# Pages of 100 followed per listing: enough to count a busy issue, bounded so
# one cannot run away. A listing cut short says so.
MAX_PAGES = 10


def _request(url: str):
    token = os.environ.get("SENTRY_AUTH_TOKEN")
    if not token:
        sys.exit("SENTRY_AUTH_TOKEN is not set")
    req = urllib.request.Request(url, headers={"Authorization": f"Bearer {token}", "User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r), r.headers.get("Link", "")


def _url(path: str, params: dict | None) -> str:
    url = f"{API}{path}"
    if params:
        url += "?" + urllib.parse.urlencode(params, doseq=True)
    return url


def _next_page(link: str) -> str | None:
    for part in link.split(","):
        if 'rel="next"' in part and 'results="true"' in part:
            return part.split(";")[0].strip().strip("<>")
    return None


def get(path: str, params: dict | None = None):
    return _request(_url(path, params))[0]


def get_all(path: str, params: dict | None = None, key: str | None = None) -> list:
    """Every page of a listing (`key` picks the list out of a dict body)."""
    url, out = _url(path, params), []
    for _ in range(MAX_PAGES):
        body, link = _request(url)
        out.extend(body.get(key, []) if key else body)
        url = _next_page(link)
        if not url:
            return out
    print(f"  (listing cut at {len(out)} results: counts below are a floor)")
    return out


def when(d: str | None) -> datetime | None:
    if not d:
        return None
    if "T" not in d:
        return datetime.fromisoformat(d).replace(tzinfo=OSLO).astimezone(timezone.utc)
    t = datetime.fromisoformat(d.replace("Z", "+00:00"))
    return t if t.tzinfo else t.replace(tzinfo=timezone.utc)


def window(since: str | None, until: str | None, default_days: int = 3) -> tuple[str, str]:
    """The [since, until) window in UTC; a missing `since` is `default_days` before `until`."""
    end = when(until) or datetime.now(timezone.utc)
    start = when(since) or end - timedelta(days=default_days)
    return start.astimezone(timezone.utc).strftime(TS), end.astimezone(timezone.utc).strftime(TS)


def resolve(issue: str) -> dict:
    if issue.isdigit():
        return get(f"/organizations/{ORG}/issues/{issue}/")
    res = get(f"/organizations/{ORG}/shortids/{issue}/")
    return res["group"]


def events(issue_id: str, since: str | None = None, until: str | None = None, period: str = "90d") -> list:
    """The issue's events in [since, until), else in the last `period` (light payloads)."""
    params: dict = {"full": "false", "per_page": 100}
    if since:
        params["start"], params["end"] = since, until
    else:
        params["statsPeriod"] = period
    return get_all(f"/organizations/{ORG}/issues/{issue_id}/events/", params)


def tagmap(e: dict) -> dict:
    return {t["key"]: t["value"] for t in e.get("tags", [])}


def gb(n) -> str:
    return f"{n / 2**30:.1f} GB" if isinstance(n, (int, float)) else "?"


def uptime(start: str | None, at: str | None) -> str:
    if not start or not at:
        return "?"
    try:
        a = datetime.fromisoformat(start.replace("Z", "+00:00"))
        b = datetime.fromisoformat(at.replace("Z", "+00:00"))
    except ValueError:
        return "?"
    h = (b - a).total_seconds() / 3600
    return f"{h:.1f} h" if h < 48 else f"{h / 24:.1f} d"


def print_event(e: dict, crumbs: int) -> None:
    t = tagmap(e)
    c = e.get("contexts", {})
    dev, app = c.get("device", {}), c.get("app", {})
    gpus = [g for k, g in c.items() if k.startswith("gpu")]
    print(f"\n--- event {e.get('eventID', e.get('id'))}  {e.get('dateCreated')}  [{e.get('title')}]")
    print("  user:", (e.get("user") or {}).get("id"), " level:", t.get("level"))
    print("  tags:", ", ".join(f"{k}={t[k]}" for k in FACT_TAGS if k in t))
    print(
        "  machine:", dev.get("cpu_description"), f"x{dev.get('processor_count')}",
        "| RAM", gb(dev.get("memory_size")), "free", gb(dev.get("free_memory")),
        "| app mem", gb(app.get("app_memory")),
        "| GPUs", ", ".join(f"{g.get('vendor_id')}:{g.get('id')}{'*' if g.get('active') else ''}" for g in gpus) or "-",
    )
    print(
        "  uptime: app", uptime(app.get("app_start_time"), e.get("dateCreated")),
        "| machine", uptime(dev.get("boot_time"), e.get("dateCreated")),
        "| tz", c.get("culture", {}).get("timezone"),
    )
    extra = e.get("context") or {}
    if extra:
        print("  extra:", json.dumps(extra, sort_keys=True))
    msg = e.get("message") or ""
    if msg and msg != e.get("title"):
        print("  message:", msg[:400])
    for en in e.get("entries", []):
        if en["type"] == "exception":
            for v in en["data"].get("values", []):
                frames = (v.get("stacktrace") or {}).get("frames") or []
                top = " <- ".join(f"{f.get('function')}@{(f.get('filename') or '')[-40:]}" for f in frames[-6:][::-1])
                print(f"  exception: {v.get('type')}: {(v.get('value') or '')[:200]}\n    {top}")
        if en["type"] == "breadcrumbs" and crumbs:
            vals = [b for b in en["data"].get("values", []) if b.get("category") not in ("fetch", "xhr")]
            print(f"  breadcrumbs (last {min(crumbs, len(vals))} of {len(vals)} non-network):")
            for b in vals[-crumbs:]:
                text = b.get("message") or json.dumps(b.get("data"), ensure_ascii=False)
                print(f"    {(b.get('timestamp') or '')[11:19]} {b.get('category')}/{b.get('level')}: {text[:180]}")


def cmd_issues(a) -> None:
    since, until = window(a.since, a.until)
    # Any status: a resolved or ignored issue with events in the window is a
    # regression or a muted one, and both belong in the picture.
    q = a.query or ""
    issues = get_all(f"/organizations/{ORG}/issues/", {"query": q, "start": since, "end": until, "sort": "date", "limit": 100})
    print(f"window {since} .. {until} UTC  query: {q or '-'}")
    # With start/end, Sentry's count and userCount are for the window.
    for i in issues:
        print(
            f"{i['shortId']:<22} id={i['id']} {i['status']:<10} level={i['level']:<7} in-window={i['count']:<4} "
            f"users={i['userCount']:<3} first={i['firstSeen'][:10]} | {i['title'][:90]}"
        )


def cmd_digest(a) -> None:
    g = resolve(a.issue)
    print(f"{g['shortId']}  {g['title']}\n  level={g['level']} status={g['status']} total={g['count']} users={g['userCount']} "
          f"first={g['firstSeen']} last={g['lastSeen']}")
    print(f"  firstRelease={(g.get('firstRelease') or {}).get('version')} lastRelease={(g.get('lastRelease') or {}).get('version')}")
    since, until = window(a.since, a.until) if a.since or a.until else (None, None)
    evs = events(g["id"], since, until)
    print(f"  events in window: {len(evs)}" + (f" ({since} .. {until} UTC)" if since else " (90 d)"))
    for e in evs[: a.max]:
        full = get(f"/organizations/{ORG}/issues/{g['id']}/events/{e['eventID']}/")
        print_event(full, a.crumbs)


def cmd_history(a) -> None:
    g = resolve(a.issue)
    period = f"{a.days}d"
    print(f"history for {g['shortId']} ({g['title']}) over {period}")
    evs = events(g["id"], period=period)
    by_rel, by_user, days = collections.Counter(), collections.Counter(), collections.Counter()
    for e in evs:
        t = tagmap(e)
        by_rel[t.get("release", "?")] += 1
        by_user[(e.get("user") or {}).get("id") or "?"] += 1
        days[(e.get("dateCreated") or "")[:10]] += 1
    print("  this issue by release:", dict(by_rel))
    print("  this issue by user:", dict(by_user))
    print("  this issue by day:", dict(sorted(days.items())))

    # The whole family: every issue whose title starts the same way (e.g. "Audio dropout").
    family = g["title"].split(":")[0]
    fam = get_all(f"/organizations/{ORG}/issues/", {"query": f'"{family}"', "statsPeriod": period, "limit": 100})
    print(f"\n  family '{family}' ({len(fam)} issues, any status):")
    for i in fam:
        print(f"    {i['shortId']:<22} {i['status']:<10} total={i['count']:<4} users={i['userCount']:<3} "
              f"{i['firstSeen'][:10]}..{i['lastSeen'][:10]} | {i['title'][:80]}")

    # Everything the affected users reported in the period, any issue.
    users = [u for u in by_user if u != "?"]
    for u in users[:5]:
        ue = get_all(f"/organizations/{ORG}/events/", {
            "field": ["issue", "title", "timestamp", "release"],
            "query": f'user.id:"{u}"', "statsPeriod": period, "sort": "-timestamp", "per_page": 100,
            "dataset": "errors",
        }, key="data")
        print(f"\n  user {u}: {len(ue)} events in {period}")
        for title, n in collections.Counter(x["title"] for x in ue).most_common(15):
            print(f"    {n:>4}  {title[:100]}")


def main() -> None:
    p = argparse.ArgumentParser()
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("issues"); s.add_argument("--since"); s.add_argument("--until"); s.add_argument("--query")
    s = sub.add_parser("digest"); s.add_argument("issue"); s.add_argument("--since"); s.add_argument("--until")
    s.add_argument("--crumbs", type=int, default=25); s.add_argument("--max", type=int, default=10)
    s = sub.add_parser("history"); s.add_argument("issue"); s.add_argument("--days", type=int, default=90)
    a = p.parse_args()
    {"issues": cmd_issues, "digest": cmd_digest, "history": cmd_history}[a.cmd](a)


if __name__ == "__main__":
    main()
