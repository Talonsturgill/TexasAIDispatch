#!/usr/bin/env python3
"""Carries the judges' findings from one Texas film to the next.

Owner, December 9th, 2026: "Why the fuck is most of the coaching getting lost in between runs?"

Until today every run's panel findings stayed in that run's own report card and the next run never
read them, so the same defects came back film after film. This script reads every shipped report
card in runs/*/report_card.json, counts the defects the judges keep naming, and rewrites the
"What the judges keep finding" block of knowledge/craft/TEXAS_STANDARD.md, which every run reads in
full before it plans a shot.

    python3 scripts/standards.py build   # rewrite the findings block from runs/
    python3 scripts/standards.py brief   # the top repeats, one line each (lean.py init prints this)
    python3 scripts/standards.py check   # the standard exists and has its findings block

It never refuses a film. lean.py calls build after deliver and brief at init, and a failure there
prints a line and carries on.
"""
from __future__ import annotations

import json
import re
import sys
from collections import defaultdict
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
STANDARD = REPO / "knowledge" / "craft" / "TEXAS_STANDARD.md"
START = "<!-- standards:findings:start (written by scripts/standards.py build, do not edit by hand) -->"
END = "<!-- standards:findings:end -->"

# (key, the defect in plain words, what the judges' notes say when they find it, how to plan it out)
CATS: list[tuple[str, str, str, str]] = [
    ("acting", "People pose instead of acting",
     r"\bpos(e|es|ing|ed)\b|stands? (still|apart|there)|standing (still|apart|around)|does not act|doesn.t act|"
     r"no action|static|held (pose|still)|same .{0,20}pose|stiff|frozen|mannequin|just stand|empty arms|nobody touches",
     "Before a shot is drawn, write the verb each person in it performs on the spoken line, with their hands, "
     "and change pose and emotion ON the beat. A person with no verb is cut from the shot or given one."),
    ("repeated", "The same picture held or repeated (reads as a slideshow)",
     r"repeat|same (frame|shot|composition|angle|background|road|setup|picture|spot)|recycled|slideshow|"
     r"hold(s)? one composition|held frames|near.identical",
     "Every sentence gets a new picture. No view twice in a row, and no composition held past three "
     "seconds unless something in it travels across the frame."),
    ("text", "On-screen type collides, wraps or hides",
     r"wrap|caption band|hides? under|chip|unreadable|illegible|overlap|cover(s|ed)? the|collide|"
     r"across faces|typo|misspell|text (cut|clip)",
     "Place every label and heading against the caption band, the chip and the faces at phone size "
     "before the render. A string that wraps is rewritten shorter, never shrunk."),
    ("anatomy", "Floating arms, bodiless heads, broken figures",
     r"float|bodiless|cut-?out|detached|disembodied|extra (arm|hand|finger)|missing (arm|hand|leg)|limb|"
     r"floating head|no shadow",
     "Anything held sits in the hand at the rig's hand anchor (figureHandsV3 on an older v3 board). Every arm "
     "joins a body, every body has "
     "a whole figure, and everything standing casts a shadow."),
    ("identity", "A person changes identity between shots",
     r"identity|changes? (face|character|cast)|different (face|person|character)|wrong (character|person|face)|"
     r"\(\w+ instead of \w+\)",
     "One person is one role id and one spec for the whole film. Check each returning person against "
     "the first shot they appear in."),
    ("facts", "Picture or words that the claims don't support",
     r"claim|quote|county|wrong (number|date|place|map)|contradict|not in the (claim|source)|year old|"
     r"against the narrated",
     "Every number, date, name and place on screen or in the voice traces to a claim quote, and every "
     "map puts the place where it really is."),
    ("not_shown", "The line is never shown, only said or printed",
     r"never shown|not shown|never (seen|readable|visible|drawn)|not drawn|does not show|doesn.t show|"
     r"no screen|shows no|printed, never|has no picture|irrelevant",
     "Each scene's picture is the thing its line says, happening. Not a printed word for it and not an "
     "unrelated character sliding in."),
    ("ending", "The ending has no payoff",
     r"\bbutton\b|ending|no payoff|lacks the planned",
     "Plan the button, the throughline object's last state, on the board and look for it in the last frame."),
    ("weight", "The subject reads tiny or flat",
     r"tiny|flat icon|no weight|too small|reads small|clip.?art|small thing|empty plain",
     "The thing the line is about is big in the frame and drawn with weight, never a small icon on an "
     "empty plain."),
    ("framing", "A person cropped or a shot opening empty",
     r"crop|cuts off|half a face|empty (frame|hallway|room|shot|scene|stage)|late (actor )?entrance|enters? late",
     "People are on stage from a shot's first frame and fully inside it, never cut by the edge."),
]


def _text(rnd: dict) -> list[str]:
    raw = rnd.get("defects") or ""
    if isinstance(raw, list):
        raw = "|".join(str(x) for x in raw)
    parts = re.split(r"\s*(?:\||;|\s\d\.\s)\s*", " " + str(raw))
    parts += [str(h) for h in (rnd.get("hard_fails") or [])]
    return [p.strip(" ,.") for p in parts if p and p.strip(" ,.")]


def cards(repo: Path = REPO) -> list[tuple[str, dict]]:
    out = []
    for path in sorted((repo / "runs").glob("*/report_card.json")):
        try:
            card = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        if isinstance(card, dict) and isinstance(card.get("rounds"), list) and card["rounds"]:
            out.append((path.parent.name, card))
    return out


def findings(repo: Path = REPO) -> dict:
    stats = {k: {"films": set(), "shipped_with": set(), "rounds": 0, "examples": []} for k, *_ in CATS}
    for date, card in cards(repo):
        rounds = card["rounds"]
        for i, rnd in enumerate(rounds):
            last = i == len(rounds) - 1
            for key, _title, pattern, _plan in CATS:
                hits = [c for c in _text(rnd) if re.search(pattern, c, re.I)]
                if not hits:
                    continue
                s = stats[key]
                s["films"].add(date)
                s["rounds"] += 1
                if last:
                    s["shipped_with"].add(date)
                if not s["examples"] or s["examples"][-1][0] != date:
                    s["examples"].append((date, hits[0][:220]))
                else:
                    s["examples"][-1] = (date, hits[0][:220])
    return stats


def ship_record(repo: Path = REPO) -> tuple[int, int, float | None]:
    """(films graded, films that cleared the bar, median of their final scores)."""
    finals, passed = [], 0
    for _date, card in cards(repo):
        last = card["rounds"][-1]
        if isinstance(last.get("median"), (int, float)):
            finals.append(float(last["median"]))
        if card.get("release") == "panel_pass" or card.get("passed") is True:
            passed += 1
    finals.sort()
    mid = finals[len(finals) // 2] if finals else None
    return len(finals), passed, mid


def _n(count: int, word: str) -> str:
    return f"{count} {word}{'' if count == 1 else 's'}"


def ranked(stats: dict) -> list[tuple[str, str, str, dict]]:
    rows = [(k, t, plan, stats[k]) for k, t, _p, plan in CATS if stats[k]["films"]]
    return sorted(rows, key=lambda r: (len(r[3]["films"]), max(r[3]["films"])), reverse=True)


def render(repo: Path = REPO) -> str:
    stats = findings(repo)
    n, passed, mid = ship_record(repo)
    lines = [START, "", f"Built from the panel record of {n} shipped films in `runs/*/report_card.json`."]
    if n:
        lines.append(f"{passed} of the {n} cleared the bar on the panel's own score. The median final score "
                     f"was {mid:.1f}. Every film below the bar shipped at the round cap with these defects "
                     "still in it, so the first cut has to arrive without them.")
    lines.append("")
    for i, (key, title, plan, s) in enumerate(ranked(stats), 1):
        films = sorted(s["films"])
        lines.append(f"### {i}. {title}")
        lines.append("")
        lines.append(f"- **How often:** named in {_n(s['rounds'], 'panel round')} across {_n(len(films), 'film')}, "
                     f"most recently {', '.join(films[-3:])}. Still in the shipped cut of "
                     f"{_n(len(s['shipped_with']), 'film')}.")
        lines.append(f"- **Plan it out:** {plan}")
        for date, quote in s["examples"][-2:]:
            lines.append(f"- **Judges, {date}:** \"{quote}\"")
        lines.append("")
    lines.append(END)
    return "\n".join(lines)


def build(repo: Path = REPO) -> bool:
    path = repo / "knowledge" / "craft" / "TEXAS_STANDARD.md"
    text = path.read_text(encoding="utf-8")
    if START not in text or END not in text:
        raise SystemExit(f"{path.relative_to(repo)} has no findings block markers")
    head, rest = text.split(START, 1)
    _old, tail = rest.split(END, 1)
    new = head + render(repo) + tail
    if new != text:
        path.write_text(new, encoding="utf-8")
        return True
    return False


def brief(repo: Path = REPO, top: int = 5) -> list[str]:
    rows = ranked(findings(repo))[:top]
    return [f"{title}: {len(s['films'])} films, last {max(s['films'])}. {plan}" for _k, title, plan, s in rows]


def main(argv: list[str]) -> int:
    cmd = argv[1] if len(argv) > 1 else "brief"
    if cmd == "build":
        changed = build()
        print(f"standards: {'rewrote' if changed else 'no change to'} the findings in "
              f"{STANDARD.relative_to(REPO)}")
        return 0
    if cmd == "brief":
        for line in brief():
            print(f"  REPEAT  {line}")
        return 0
    if cmd == "check":
        text = STANDARD.read_text(encoding="utf-8") if STANDARD.is_file() else ""
        ok = START in text and END in text and "## 1." in text
        print("standards: ok" if ok else "standards: knowledge/craft/TEXAS_STANDARD.md is missing or has no findings block")
        return 0 if ok else 1
    print(__doc__)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv))
