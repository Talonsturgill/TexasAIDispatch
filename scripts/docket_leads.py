#!/usr/bin/env python3
"""docket_leads.py — what the Docket's trackers found that no story has told, for Phase 1.

WHY (owner, December 2nd, 2026). The Docket runs two trackers, the agency AI register and the AI
bill tracker, and publishes a shared coverage record at `docs/coverage/leads.json` on its main
branch. It lists every deck, film and agency story the site published with what each one named,
and every tracker lead with whether a story already told it. This prints the part a film needs.

    1. Fresh tracker leads no story has covered. An agency buying an AI tool is a lead to a person
       at work with that tool. A bill is policy, which is the Docket's beat, so it is context.
    2. The Docket's own stories from the last two weeks, so a film never retells a deck.

A lead is ONE INPUT AMONG MANY and never the film by itself. An empty list is the usual answer,
because DIR publishes monthly and the Legislature is between sessions most of the year.

THIS NEVER BLOCKS THE FILM. A fetch that fails prints one line and exits 0.

    docket_leads.py --today 2026-12-02 [--days 10] [--file leads.json]
    docket_leads.py --self-test
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import sys
import urllib.request

URL = ("https://raw.githubusercontent.com/Talonsturgill/TexasAIDocket/main/"
       "docs/coverage/leads.json")


def pick(doc: dict, today: str, days: int, recent_days: int = 14) -> tuple[list, list]:
    t = dt.date.fromisoformat(today)
    start = (t - dt.timedelta(days=days)).isoformat()
    since = (t - dt.timedelta(days=recent_days)).isoformat()
    leads = []
    for lead in doc.get("leads") or []:
        when = lead.get("first_seen") or lead.get("date") or ""
        if lead.get("coverage") == "covered" or not (start <= when <= today):
            continue
        leads.append(lead)
    leads.sort(key=lambda x: (x.get("tracker") != "agency AI register", x.get("coverage") != "uncovered",
                              x.get("first_seen") or x.get("date") or "", x.get("id") or ""))
    told = [s for s in doc.get("stories") or [] if since <= (s.get("date") or "") <= today]
    told.sort(key=lambda s: (s.get("date") or "", s.get("kind") or ""), reverse=True)
    return leads, told


def describe(lead: dict) -> str:
    if lead.get("tracker") == "agency AI register":
        what = ", ".join(lead.get("brands") or []) or lead.get("seller") or ""
        line = f'{lead.get("agency")} bought {what} through {lead.get("seller")}'
    else:
        line = f'{lead.get("number")}, {lead.get("status")}. {lead.get("caption")}'
    if lead.get("coverage") == "related" and lead.get("covered_by"):
        line += f' (related story {lead["covered_by"][-1].get("url")})'
    return f'- {line} {lead.get("page")}'


def self_test() -> int:
    doc = {"leads": [
        {"tracker": "agency AI register", "id": "a", "agency": "Texas Cyber Command",
         "seller": "Carahsoft", "brands": ["Anthropic"], "first_seen": "2026-12-01",
         "coverage": "uncovered", "page": "p1"},
        {"tracker": "agency AI register", "id": "b", "agency": "X", "seller": "Y", "brands": [],
         "first_seen": "2026-12-01", "coverage": "covered", "page": "p2"},
        {"tracker": "agency AI register", "id": "c", "agency": "X", "seller": "Y", "brands": [],
         "first_seen": "2026-10-01", "coverage": "uncovered", "page": "p3"},
        {"tracker": "AI bill tracker", "id": "hb-1", "number": "HB 1", "status": "Filed",
         "caption": "Relating to AI.", "date": "2026-12-02", "coverage": "uncovered",
         "page": "p4"}],
        "stories": [{"kind": "deck", "date": "2026-12-02", "title": "T", "url": "u"},
                    {"kind": "deck", "date": "2026-10-02", "title": "Old", "url": "o"}]}
    leads, told = pick(doc, "2026-12-02", 10)
    checks = [
        ("a covered lead is never offered", all(x["id"] != "b" for x in leads)),
        ("an old lead is outside the window", all(x["id"] != "c" for x in leads)),
        ("agency leads come before bills", [x["id"] for x in leads] == ["a", "hb-1"]),
        ("only recent Docket stories are listed", [s["title"] for s in told] == ["T"]),
    ]
    for name, cond in checks:
        print(f"  {'ok  ' if cond else 'FAIL'} {name}")
    return 0 if all(c for _, c in checks) else 1


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--today", default=dt.date.today().isoformat())
    ap.add_argument("--days", type=int, default=10)
    ap.add_argument("--file")
    ap.add_argument("--self-test", action="store_true")
    a = ap.parse_args()
    if a.self_test:
        return self_test()
    try:
        if a.file:
            with open(a.file, encoding="utf-8") as f:
                doc = json.load(f)
        else:
            with urllib.request.urlopen(URL, timeout=30) as r:
                doc = json.loads(r.read().decode("utf-8"))
    except Exception as exc:                                        # noqa: BLE001
        print(f"docket_leads: the Docket's coverage record could not be read ({exc}). "
              "Go on without it.")
        return 0
    leads, told = pick(doc, a.today, a.days)
    print(f"Docket tracker leads from the last {a.days} days that no story has told "
          f"({len(leads)}). One input among many, never the film by itself.")
    for lead in leads:
        print(describe(lead))
    print(f"\nWhat the Docket published in the last two weeks ({len(told)}). Never retell one.")
    for s in told:
        print(f'- {s.get("date")} {s.get("kind")} "{s.get("title")}" {s.get("url")}')
    return 0


if __name__ == "__main__":
    sys.exit(main())
