#!/usr/bin/env python3
"""THE SHOT PLAN (December 9th, 2026). Voice first, then the picture, line by line.

Owner T, December 9th: "reverse the order that we're making our videos in." The film used to be
boarded picture first: shots were cut at fractions of a scene and actors slid in and swapped pose at
a fixed fraction of the shot, blind to what the voice said there. Now the script and the Gemini voice
are locked first (lean.py voice makes words.json and captions.json), and only then is the picture
planned, against the words actually spoken:

    lean.py plan          writes out/dispatch/shot_plan.json: one row per voice line (each caption cue),
                          its exact words and times, and an empty `shots` list beside them, plus the
                          hashes of the voice it was made from
    (the director fills the shots: two columns, the words and the action on screen)
    lean.py check --plan  the plan's faults (below), before a frame is drawn
    lean.py time          merges the plan's shots onto the board's clock as stage shots
                          (video-engine/src/stage), every cue landing on its word

A SHOT in the plan:

    {"id": "s5-a", "on": "answers",            the word the cut lands just before (first shot: the line start)
     "purpose": "her own language is the point: we see her say it",   what this shot shows that the words need
     "look": "close", "place": "er-hallway", "subject": "teacher-banks",
     "camera": {"move": "push-in", "land_on": "language"},
     "transition_in": "cut",                    cut | wipe | focus | dip
     "cast": [{"char": "teacher-banks", "pose": "present", "mark": [-0.95, 4.6], "faces": "right",
               "speaks": true,                  true: mouths the line's words in this shot, or "a phrase"
               "cues": [{"on": "own", "do": "nod"}, {"on": "language", "do": "gesture", "hold": 0.9}]},
              {"char": "dr-reyes", "pose": "stand", "mark": [0.0, 4.9], "faces": "left"}],
     "props": [{"kind": "monitor", "at": [-0.5, -1.55, 4.3], "lines": ["..."], "cues": [{"on": "writes", "do": "type:1"}]}]}

A shot may instead be a CODED DRAWING the day's episode draws (the mechanism, a document, a map
diagram): {"id": "s4-m", "on": "sorts", "purpose": "...", "episode_view": "mechanism-sort"}. At most a
third of the shots, and the view goes in the board's `wall_views`.

WHAT IS REFUSED (each with its fix): a plan made before the voice, or for another voice; a shot with
no purpose (or one that only repeats the words); a look, place, move, pose or cue word that does not
exist; a shot where nothing inside the frame acts (no one speaks, gestures, looks, walks, and no prop
acts) since that is a slide with a camera move on it; a close or medium whose subject does nothing;
an actor who crosses the line between two shots in the same place without saying so; too few shots
or views for the film's length.

THE FIRST DRAFT RULES (December 10th, 2026). Eleven editions took 75 panel rounds, and 47 of them named a
picture held too long or seen again (December 9th shipped classroom:insert:monitor four times). The
panel's notes are plan rules now, satisfied before a frame is drawn, and `autofix` corrects what it can
by itself rather than refusing:

    a view at most `view_uses_max` times      a third use gets another look of the same scene (autofix)
    PLAYBOOK R1 holds                          no shot over `hold_first_s` in the first `hold_first_window_s`,
                                               none over `hold_s` after; a long shot is split on a word inside
                                               it with a new look (autofix). One shot may name an
                                               `emotional_hold` (R3, the payoff), and the last shot keeps the
                                               story tail
    THE HOOK                                   shot 1 is a stage shot with a cast member on screen from 0 s,
                                               never a coded diagram under a headline
    HANDS                                      a line whose verb is hold, pull, tap, touch, hand or sign has a
                                               prop that acts in it (a paper, strip, tablet, clipboard or tool
                                               in a hand, a phone, a monitor) or a hand action (hold-up, show,
                                               point, raise), or says why not in the line's `no_hands`
"""
from __future__ import annotations

import hashlib
import json
import re
import wave
from datetime import datetime, timezone
from pathlib import Path

import numpy as np

REPO = Path(__file__).resolve().parents[1]
STAGE = REPO / "video-engine" / "src" / "stage"
SCHEMA = "shot_plan/1"

LOOKS = ("wide", "two", "medium", "close", "insert", "ots", "reverse")
FRAMING = {"wide": "wide", "two": "wide", "medium": "medium", "ots": "medium", "reverse": "medium",
           "close": "close", "insert": "detail"}
MOVES = ("push-in", "push", "pull-out", "pull", "dolly-in", "dolly-out", "truck-left", "truck-right",
         "pan-left", "pan-right", "pan-to", "tilt-up", "tilt-down", "crane-up", "crane-down", "arc-left",
         "arc-right", "rack", "hold", "lock", "handheld")
TRANSITIONS = ("cut", "wipe", "focus", "dip")
ACTS = ("gesture", "explain", "beat", "point", "raise", "hold-up", "show", "open", "welcome", "shrug", "nod",
        "shake", "lean-in", "lean", "lean-back", "turn", "react", "startle", "walk")
PROP_KINDS = ("phone", "monitor", "stretcher", "chart", "map",
              # hand-held props, held in a character's hand by the stage (video-engine/src/stage)
              "paper", "strip", "tablet", "clipboard", "tool")
HAND_PROPS = ("paper", "strip", "tablet", "clipboard", "tool", "phone")
HAND_ACTS = ("hold-up", "show", "point", "raise", "answer")
# a line whose verb needs a hand: the panel kept finding "she signs it" said over a face that does nothing
HAND_VERB = re.compile(r"\b(hold|holds|holding|held|pull|pulls|pulled|pulling|tap|taps|tapped|tapping|touch|touches|"
                       r"touched|touching|hand|hands|handed|handing|sign|signs|signed|signing)\b", re.I)
# the other looks of one scene, tried in order when a view is used too often or a long shot is split
LOOK_LADDER = {"insert": ("close", "medium", "ots", "two", "wide"), "close": ("medium", "ots", "reverse", "two", "wide"),
               "medium": ("close", "ots", "reverse", "two", "wide"), "wide": ("medium", "close", "ots", "two"),
               "two": ("medium", "close", "ots", "wide"), "ots": ("medium", "close", "two", "wide", "reverse"),
               "reverse": ("medium", "close", "two", "wide", "ots")}
NEEDS_ACTOR = ("close", "medium", "ots", "reverse")
PROP_ACTS = ("ring", "answer", "light", "type", "roll", "fill", "draw", "show", "shake")
LEAD_S = 0.12          # a cut lands just before its word, so the picture is there when the word is
SPAN_GAP_S = 0.35      # a speaker's mouth closes across a pause longer than this


class PlanProblem(Exception):
    pass


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def norm(w: str) -> str:
    return re.sub(r"[^a-z0-9']", "", w.lower())


def catalog() -> dict:
    """What the stage can draw: places, and each character's poses (from the checked-in landmarks)."""
    places = set(json.loads((STAGE / "places.json").read_text())["places"])
    lm = json.loads((STAGE / "landmarks.json").read_text())
    pieces = lm["pieces"] if isinstance(lm, dict) and "pieces" in lm else lm
    poses: dict[str, set[str]] = {}
    for pid in pieces:
        char, _, pose = pid.partition("--")
        if pose and not pose.startswith("face-"):
            poses.setdefault(char, set()).add(pose)
    return {"places": places, "poses": poses}


# ------------------------------------------------------------------ scaffold

def voice_stamp(out: Path) -> dict:
    vo, words = out / "vo.wav", out / "words.json"
    if not vo.is_file() or not words.is_file():
        raise PlanProblem("there is no voice yet. The voice comes first: run `lean.py voice`, then `lean.py plan`.")
    return {"vo_sha256": sha(vo), "words_sha256": sha(words),
            "voice_at": datetime.fromtimestamp(max(vo.stat().st_mtime, words.stat().st_mtime), timezone.utc)
            .strftime("%Y-%m-%dT%H:%M:%SZ")}


def scaffold(out: Path, words: list[dict], cues: list[dict]) -> dict:
    """One row per voice line, its words beside an empty list of shots."""
    lines, k = [], 0
    for i, c in enumerate(cues):
        n = len(str(c["text"]).split())
        span = words[k:k + n]
        k += n
        lines.append({"line": c.get("id") or f"c{i + 1}", "text": c["text"],
                      "start_s": round(float(span[0]["start"]) if span else float(c["start"]), 3),
                      "end_s": round(float(span[-1]["end"]) if span else float(c["end"]), 3), "shots": []})
    return {"schema": SCHEMA, "voice": voice_stamp(out), "written_at": now(), "lines": lines}


# ------------------------------------------------------------------ resolve words

def _word_index(words: list[dict], ref: str, lo: int, hi: int) -> int:
    """`ref` is a word of the line ("language"), or a word with its occurrence ("her#2")."""
    word, _, nth = str(ref).partition("#")
    want = [norm(w) for w in word.split()]
    count = int(nth) if nth.isdigit() else 1
    for scope in ((lo, hi), (0, len(words))):
        seen = 0
        for i in range(scope[0], scope[1] - len(want) + 1):
            if [norm(words[j]["word"]) for j in range(i, i + len(want))] == want:
                seen += 1
                if seen == count:
                    return i
    return -1


def _line_span(words: list[dict], line: dict) -> tuple[int, int]:
    lo = next((i for i, w in enumerate(words) if float(w["start"]) >= float(line["start_s"]) - 1e-3), len(words))
    hi = next((i for i, w in enumerate(words) if float(w["start"]) > float(line["end_s"]) + 1e-3), len(words))
    return lo, hi


# ------------------------------------------------------------------ check

def problems(plan: dict | None, out: Path, words: list[dict], limits: dict | None = None) -> list[str]:
    """Every fault of the plan, each a work order line."""
    if plan is None:
        return ["there is no shot plan. After the voice, run `lean.py plan` and fill out/dispatch/shot_plan.json: "
                "for each line, the shots that show what the words need"]
    out_p: list[str] = []
    if plan.get("schema") != SCHEMA:
        out_p.append(f"shot_plan.json schema is {plan.get('schema')!r}; it must be {SCHEMA!r}")
    try:
        stamp = voice_stamp(out)
    except PlanProblem as exc:
        return [str(exc) + " A plan made before the voice is refused."]
    made = plan.get("voice") or {}
    if made.get("vo_sha256") != stamp["vo_sha256"] or made.get("words_sha256") != stamp["words_sha256"]:
        out_p.append("the plan was made for another voice (or before this one). The picture is planned against the "
                     "words actually spoken: run `lean.py plan --again` and move the shots onto the new lines")
    if str(plan.get("written_at") or "") < stamp["voice_at"]:
        out_p.append("the plan is older than the voice. Plan after the voice: `lean.py plan --again`")
    cat = catalog()
    shots = [(ln, s) for ln in plan.get("lines") or [] for s in ln.get("shots") or []]
    if not shots:
        out_p.append("the plan has no shots. Fill each line's `shots`")
    ids = set()
    prev = None
    for ln, s in shots:
        sid = str(s.get("id") or "")
        tag = f"shot {sid or '?'} (line {ln.get('line')}: {str(ln.get('text', ''))[:40]!r})"
        if not sid or sid in ids:
            out_p.append(f"{tag}: a missing or repeated id")
        ids.add(sid)
        purpose = " ".join(str(s.get("purpose") or "").split())
        coded = bool(s.get("episode_view"))
        if not purpose:
            out_p.append(f"{tag}: no purpose. Say what this shot shows that the words need, or cut the shot")
        elif len(purpose.split()) < 4:
            out_p.append(f"{tag}: purpose {purpose!r} is too thin. Say what the picture shows and why")
        elif norm(purpose.replace(" ", "")) == norm(str(ln.get("text", "")).replace(" ", "")):
            out_p.append(f"{tag}: the purpose repeats the words. Say what the picture adds")
        if coded:
            # a coded drawing (the mechanism, a document, a diagram) the day's episode draws in a wall view
            if not purpose:
                out_p.append(f"{tag}: no purpose. Say what this shot shows that the words need, or cut the shot")
            prev = None
            continue
        look = s.get("look")
        if look not in LOOKS:
            out_p.append(f"{tag}: look {look!r} is not one of {', '.join(LOOKS)}")
        if s.get("place") not in cat["places"]:
            out_p.append(f"{tag}: place {s.get('place')!r} is not a stage set ({', '.join(sorted(cat['places']))})")
        move = (s.get("camera") or {}).get("move", "hold")
        if move not in MOVES:
            out_p.append(f"{tag}: camera move {move!r} is not one of {', '.join(MOVES)}")
        if s.get("transition_in", "cut") not in TRANSITIONS:
            out_p.append(f"{tag}: transition_in must be one of {', '.join(TRANSITIONS)}")
        lo, hi = _line_span(words, ln)
        refs = [s.get("on")] if s.get("on") else []
        refs += [(s.get("camera") or {}).get("land_on")] if (s.get("camera") or {}).get("land_on") else []
        acting = 0
        chars = {}
        for c in s.get("cast") or []:
            ch, pose = c.get("char"), c.get("pose", "stand")
            chars[ch] = c
            if ch not in cat["poses"]:
                out_p.append(f"{tag}: {ch!r} is not in the cast library ({', '.join(sorted(cat['poses']))})")
            elif pose not in cat["poses"][ch]:
                out_p.append(f"{tag}: {ch} has no pose {pose!r} ({', '.join(sorted(cat['poses'][ch]))})")
            cues = c.get("cues") or []
            for q in cues:
                verb = str(q.get("do", ""))
                if not (verb in ACTS or verb.startswith(("look:", "expr:", "point"))):
                    out_p.append(f"{tag}: {ch} cue {verb!r} is not an action the rig knows")
                if q.get("on"):
                    refs.append(q["on"])
                else:
                    out_p.append(f"{tag}: {ch} cue {verb!r} names no word (`on`). Actions land on the words")
            if c.get("speaks") or cues or c.get("walk_to"):
                acting += 1
            if isinstance(c.get("speaks"), str):
                refs.append(c["speaks"])
        for p in s.get("props") or []:
            if p.get("kind") not in PROP_KINDS:
                out_p.append(f"{tag}: prop {p.get('kind')!r} is not one of {', '.join(PROP_KINDS)}")
            for q in p.get("cues") or []:
                if q.get("on"):
                    refs.append(q["on"])
                else:
                    out_p.append(f"{tag}: a {p.get('kind')} cue names no word (`on`)")
            if p.get("cues"):
                acting += 1
        for ref in refs:
            if _word_index(words, str(ref), lo, hi) < 0:
                out_p.append(f"{tag}: the word {ref!r} is not in the voice")
        if not acting:
            out_p.append(f"{tag}: nothing in the frame acts. Someone speaks, gestures, nods, looks or walks on a word, "
                         "or a prop acts on a word. A picture with only a camera move on it is a slide")
        subj = s.get("subject")
        if look in ("close", "medium", "ots", "reverse") and subj in chars:
            c = chars[subj]
            if not (c.get("speaks") or c.get("cues") or c.get("walk_to")):
                out_p.append(f"{tag}: the {look} is on {subj}, who does nothing in it. Give them the line or an action")
        if look in ("close", "medium", "ots", "reverse") and subj and subj not in chars:
            out_p.append(f"{tag}: subject {subj!r} is not in the shot's cast")
        if look == "insert" and not any(p.get("id", p.get("kind")) == subj or p.get("kind") == subj
                                        for p in s.get("props") or []):
            out_p.append(f"{tag}: an insert's subject is one of its props, by id or kind")
        # screen direction: the 180 degree line holds between two shots of the same place
        if prev and prev.get("place") == s.get("place") and look != "reverse" and prev.get("look") != "reverse" \
                and not s.get("crosses_line"):
            before = {c.get("char"): c for c in prev.get("cast") or []}
            for ch, c in chars.items():
                b = before.get(ch)
                if b and b.get("faces") and c.get("faces") and b["faces"] != c["faces"]:
                    out_p.append(f"{tag}: {ch} faced {b['faces']} in the shot before and {c['faces']} here, in the same "
                                 "place. That jumps the line. Keep the facing, cut to a reverse, or set crosses_line "
                                 "with the reason")
            order_b = [ch for ch, _ in sorted(before.items(), key=lambda kv: (kv[1].get("mark") or [0])[0])]
            order_c = [ch for ch, _ in sorted(chars.items(), key=lambda kv: (kv[1].get("mark") or [0])[0])]
            shared_b = [ch for ch in order_b if ch in chars]
            shared_c = [ch for ch in order_c if ch in before]
            if len(shared_b) > 1 and shared_b != shared_c:
                out_p.append(f"{tag}: {' and '.join(shared_c)} swap sides from the shot before. Keep their marks, "
                             "or cut through a reverse")
        prev = s
    coded = [s for _, s in shots if s.get("episode_view")]
    if shots and len(coded) * 3 > len(shots):
        out_p.append(f"{len(coded)} of {len(shots)} shots are coded drawings (episode_view). At most a third: the film is "
                     "people acting on the stage, with the mechanism and documents drawn in code between them")
    if limits and shots:
        if len(shots) < int(limits.get("shots_min", 0)):
            out_p.append(f"{len(shots)} shots; this film needs at least {limits['shots_min']}")
        views = {(s.get("place"), s.get("look"), s.get("subject"), s.get("episode_view")) for _, s in shots}
        if len(views) < int(limits.get("views_min", 0)):
            out_p.append(f"{len(views)} distinct looks (place, look, subject); this film needs at least {limits['views_min']}")
        looks = {s.get("look") for _, s in shots}
        if len(shots) >= 6 and len(looks) < 3:
            out_p.append("the film uses fewer than three kinds of look. Cover a scene: wide to set it, closer for faces, "
                         "an insert for the thing, a reverse or an over-the-shoulder for the other side")
    if shots:
        out_p += first_draft_problems(plan, words, limits)
    return out_p


# ------------------------------------------------------------------ the first draft rules

def view_key(s: dict) -> str:
    """The view a shot shows, as the board names it (stage_shots): a coded drawing by its view."""
    if s.get("episode_view"):
        return str(s["episode_view"])
    return f"{s.get('place')}:{s.get('look')}:{s.get('subject', '') or ''}"


def cut_times(plan: dict, words: list[dict]) -> list[tuple[float, dict, dict]]:
    """Every shot with the time it cuts in, in film order, as stage_shots places it. A shot whose
    word is not in the voice is left out here (problems() names it)."""
    flat = []
    for ln in plan.get("lines") or []:
        lo, hi = _line_span(words, ln)
        for k, s in enumerate(ln.get("shots") or []):
            if s.get("on"):
                i = _word_index(words, s["on"], lo, hi)
                if i < 0:
                    continue
                at = float(words[i]["start"]) - LEAD_S
            elif k == 0:
                at = float(ln.get("start_s", 0.0)) - LEAD_S
            else:
                continue
            flat.append((max(0.0, at), ln, s))
    flat.sort(key=lambda x: x[0])
    if flat:
        flat[0] = (0.0,) + flat[0][1:]
    return flat


def story_end(words: list[dict], limits: dict | None) -> float:
    tail = float((limits or {}).get("story_tail_s", 0.9))
    return (float(words[-1]["end"]) if words else 0.0) + tail


def hold_limit(t0: float, limits: dict | None) -> float:
    """PLAYBOOK R1: no hold over 3 s in the first 10 s, none over 4 s after."""
    lim = limits or {}
    early = float(lim.get("hold_first_window_s", 10.0))
    return float(lim.get("hold_first_s", 3.0)) if t0 < early else float(lim.get("hold_s", 4.0))


def holds(plan: dict, words: list[dict], limits: dict | None) -> list[tuple[dict, dict, float, float, float]]:
    """(line, shot, t0, t1, limit) for every shot held past its limit. The last shot keeps the story
    tail on top of its limit (the payoff hold, L1), and one shot may name an `emotional_hold` (R3)."""
    flat = cut_times(plan, words)
    end = story_end(words, limits)
    tail = float((limits or {}).get("story_tail_s", 0.9))
    out = []
    for n, (t0, ln, s) in enumerate(flat):
        last = n + 1 == len(flat)
        t1 = end if last else flat[n + 1][0]
        limit = hold_limit(t0, limits) + (tail if last else 0.0)
        if str(s.get("emotional_hold") or "").strip():
            continue
        if t1 - t0 > limit + 1e-6:
            out.append((ln, s, t0, t1, limit))
    return out


def _acting(c: dict) -> bool:
    return bool(c.get("speaks") or c.get("cues") or c.get("walk_to"))


def _actor(s: dict) -> str | None:
    """Who a closer look can be on: the subject if they act, else whoever speaks, else whoever acts."""
    cast = s.get("cast") or []
    by = {c.get("char"): c for c in cast}
    if s.get("subject") in by and _acting(by[s["subject"]]):
        return s["subject"]
    for c in cast:
        if c.get("speaks"):
            return c.get("char")
    for c in cast:
        if _acting(c):
            return c.get("char")
    return None


def other_look(s: dict, uses: dict[str, int], most: int) -> dict | None:
    """The same scene from another look whose view is still under `most` uses, or None."""
    look = s.get("look")
    for alt in LOOK_LADDER.get(look, ()):
        t = dict(s)
        t["look"] = alt
        if alt in NEEDS_ACTOR:
            who = _actor(s)
            if not who:
                continue
            t["subject"] = who
            if alt == "ots" and not t.get("over"):
                other = next((c.get("char") for c in s.get("cast") or [] if c.get("char") != who), None)
                if other:
                    t["over"] = other          # over that person's shoulder onto the subject
        if uses.get(view_key(t), 0) < most:
            return t
    return None


def _line_of(plan: dict, words: list[dict], i: int) -> tuple[dict, int, int] | None:
    for ln in plan.get("lines") or []:
        lo, hi = _line_span(words, ln)
        if lo <= i < hi:
            return ln, lo, hi
    return None


def _abs(words: list[dict], ref, ln: dict) -> int:
    lo, hi = _line_span(words, ln)
    return _word_index(words, str(ref), lo, hi) if ref else -1


def _ref(words: list[dict], i: int, ln: dict) -> str | None:
    """A reference to word i that resolves to i from line `ln`, or None when none does."""
    lo, hi = _line_span(words, ln)
    w = norm(words[i]["word"])
    scope = (lo, hi) if lo <= i < hi else (0, len(words))
    nth = sum(1 for j in range(scope[0], i + 1) if norm(words[j]["word"]) == w)
    ref = w if nth == 1 else f"{w}#{nth}"
    return ref if _word_index(words, ref, lo, hi) == i else None


def split_shot(plan: dict, words: list[dict], ln: dict, s: dict, t0: float, t1: float, limit: float,
               uses: dict[str, int], most: int) -> str | None:
    """Split a held shot on a word inside it, the second part from another look of the same scene.
    Each part keeps the actions on its own words, and a part left with nobody acting gets a
    reaction on the word it cuts on. Returns what changed, or None when no word falls inside."""
    target = t0 + min(limit, (t1 - t0) / 2) - 0.2

    def cost(i: int) -> float:      # a cut lands on a word that carries meaning, not on "the"
        return abs(float(words[i]["start"]) - LEAD_S - target) + (0.6 if len(norm(words[i]["word"])) < 4 else 0.0)
    best = None
    for i, w in enumerate(words):
        at = float(w["start"]) - LEAD_S
        if t0 + 0.8 <= at <= t1 - 0.8 and (best is None or cost(i) < cost(best)):
            best = i
    if best is None:
        return None
    home = _line_of(plan, words, best)
    if home is None:
        return None
    hl = home[0]
    on = _ref(words, best, hl)
    if on is None:
        return None
    alt = other_look(s, uses, most) or dict(s)
    second = json.loads(json.dumps(alt))
    ids = {str(x.get("id")) for l2 in plan.get("lines") or [] for x in l2.get("shots") or []}
    sid, n = f"{s.get('id')}-b", 2
    while sid in ids:
        sid, n = f"{s.get('id')}-b{n}", n + 1
    second.update(id=sid, on=on, transition_in="cut")
    second.pop("emotional_hold", None)
    second["purpose"] = (" ".join(str(s.get("purpose") or "").split())
                         + f", then a {second.get('look')} on {words[best]['word']!r} so the shot never holds").strip(", ")

    def moved(refs_owner: dict, key: str, late: bool):
        """Keep the cues on this part's own side of the split; the late part's refs resolve from its line."""
        kept = []
        for q in refs_owner.get(key) or []:
            i = _abs(words, q.get("on"), ln)
            if i < 0 or (i >= best) != late:
                continue
            if late:
                ref = _ref(words, i, hl)
                if ref is None:
                    continue
                q = {**q, "on": ref}
            kept.append(q)
        refs_owner[key] = kept

    for part, late in ((s, False), (second, True)):
        for c in part.get("cast") or []:
            moved(c, "cues", late)
            if isinstance(c.get("speaks"), str):
                i = _abs(words, c["speaks"], ln)
                if i < 0 or (i >= best) != late:
                    c["speaks"] = False
                elif late and _abs(words, c["speaks"], hl) != i:
                    c["speaks"] = False
        for pr in part.get("props") or []:
            moved(pr, "cues", late)
        cam = dict(part.get("camera") or {})
        if cam.get("land_on"):
            i = _abs(words, cam["land_on"], ln)
            ref = _ref(words, i, hl) if (i >= 0 and late and i >= best) else None
            if i < 0 or (i >= best) != late or (late and ref is None):
                cam.pop("land_on")
            elif late:
                cam["land_on"] = ref
            part["camera"] = cam
    if not late_acts(second):
        who = _actor(second) or next((c.get("char") for c in second.get("cast") or []), None)
        if who:
            c = next(c for c in second["cast"] if c.get("char") == who)
            c.setdefault("cues", []).append({"on": on, "do": "react"})
        elif second.get("props"):
            second["props"][0].setdefault("cues", []).append({"on": on, "do": "show"})
    shots = hl.setdefault("shots", [])
    shots.append(second)
    start = float(hl.get("start_s", 0.0))
    shots.sort(key=lambda x: float(words[_abs(words, x["on"], hl)]["start"]) if x.get("on") and _abs(words, x["on"], hl) >= 0
               else start)
    uses[view_key(second)] = uses.get(view_key(second), 0) + 1
    return (f"shot {s.get('id')} held {t1 - t0:.1f}s from {t0:.1f}s (limit {limit:.1f}s), so it cuts to {sid}, a "
            f"{second.get('look')} on {words[best]['word']!r}")


def late_acts(s: dict) -> bool:
    return any(_acting(c) for c in s.get("cast") or []) or any(p.get("cues") for p in s.get("props") or [])


def autofix(plan: dict | None, words: list[dict], limits: dict | None) -> tuple[dict | None, list[str]]:
    """Correct the plan where a rule has one right answer, so the planner's draft clears the panel's
    two most repeated notes by itself: a view seen too often gets another look of the same scene,
    and a shot held too long is split on a word inside it. Never invents a place, a person or a word."""
    if not plan or not words:
        return plan, []
    plan = json.loads(json.dumps(plan))
    most = int((limits or {}).get("view_uses_max", 2))
    notes: list[str] = []
    uses: dict[str, int] = {}
    for _, ln, s in cut_times(plan, words):
        key = view_key(s)
        if uses.get(key, 0) >= most and not s.get("episode_view"):
            t = other_look(s, uses, most)
            if t is not None:
                notes.append(f"shot {s.get('id')}: {key} was on screen {uses[key]} times already, so it is now "
                             f"{view_key(t)}")
                s.clear()
                s.update(t)
                key = view_key(s)
        uses[key] = uses.get(key, 0) + 1
    stuck: set[str] = set()
    for _ in range(40):
        held = [h for h in holds(plan, words, limits) if not h[1].get("episode_view") and str(h[1].get("id")) not in stuck]
        if not held:
            break
        ln, s, t0, t1, limit = held[0]
        note = split_shot(plan, words, ln, s, t0, t1, limit, uses, most)
        if note:
            notes.append(note)
        else:
            stuck.add(str(s.get("id")))       # no word inside it to cut on: problems() names it for the planner
    return plan, notes


def first_draft_problems(plan: dict, words: list[dict], limits: dict | None) -> list[str]:
    """The panel's repeated notes as plan rules (see the module's FIRST DRAFT RULES)."""
    out: list[str] = []
    flat = cut_times(plan, words)
    if flat:
        _, ln, first = flat[0]
        if first.get("episode_view"):
            out.append(f"shot {first.get('id')} opens the film on a coded drawing ({first['episode_view']}). The hook "
                       "is a stage shot with a person from the cast on screen from the first frame, already doing "
                       "something (PLAYBOOK H1, H3). Open on them and cut to the drawing on a later word")
        elif not [c for c in first.get("cast") or [] if c.get("char")]:
            out.append(f"shot {first.get('id')} opens the film with nobody in it. The hook has a person from the cast on "
                       "screen from the first frame, already acting on the first words")
    for ln in plan.get("lines") or []:
        hit = HAND_VERB.search(str(ln.get("text") or ""))
        if not hit or str(ln.get("no_hands") or "").strip():
            continue
        shots = ln.get("shots") or []
        handled = any(p.get("kind") in HAND_PROPS or p.get("cues") for x in shots for p in x.get("props") or [])
        handled = handled or any(str(q.get("do", "")).split(":")[0] in HAND_ACTS
                                 for x in shots for c in x.get("cast") or [] for q in c.get("cues") or [])
        if shots and not handled:
            out.append(f"line {ln.get('line')} ({str(ln.get('text', ''))[:50]!r}) says {hit.group(0)!r} and no hand "
                       "does it. Restage it: put the thing in a hand (a prop of kind paper, strip, tablet, clipboard or "
                       "tool, or a phone) with a cue on the word, or a hold-up, show or point on it. If the word is not "
                       "an action here (a hand of cards, a road sign), say so in the line's `no_hands`")
    if limits:
        most = int(limits.get("view_uses_max", 2))
        uses: dict[str, int] = {}
        for _, _, s in flat:
            uses[view_key(s)] = uses.get(view_key(s), 0) + 1
        again = sorted(f"{v} x{n}" for v, n in uses.items() if n > most)
        if again:
            out.append(f"a view is on screen at most {most} times and these are more: {', '.join(again)}. Give the "
                       "later ones another look of the scene (a close, a reverse, an insert on the thing) or another view")
        for ln, s, t0, t1, limit in holds(plan, words, limits):
            out.append(f"shot {s.get('id')} holds {t1 - t0:.1f}s from {t0:.1f}s; no shot holds over {limit:.1f}s there "
                       "(PLAYBOOK R1). Cut it on a word inside it to another look, or name it the film's one "
                       "`emotional_hold` with the reason")
    return out


# ------------------------------------------------------------------ merge onto the clock

def envelope(vo: Path, lead_s: float, fps: int = 30) -> list[float]:
    """The voice's loudness per film frame (0 to 1), film-relative, for the mouths."""
    with wave.open(str(vo)) as w:
        rate, n, ch, width = w.getframerate(), w.getnframes(), w.getnchannels(), w.getsampwidth()
        raw = w.readframes(n)
    dtype = {1: np.int8, 2: np.int16, 4: np.int32}[width]
    a = np.frombuffer(raw, dtype).astype(np.float32)
    if ch > 1:
        a = a.reshape(-1, ch).mean(axis=1)
    hop = rate // fps
    frames = len(a) // hop
    rms = np.sqrt((a[: frames * hop].reshape(frames, hop) ** 2).mean(axis=1) + 1e-9)
    db = 20 * np.log10(rms / (np.percentile(rms, 95) + 1e-9))
    env = np.clip((db + 30) / 30, 0, 1)
    lead = int(round(lead_s * fps))
    return [0.0] * lead + [round(float(x), 3) for x in env]


def accents(words: list[dict], env: list[float], fps: int = 30) -> list[float]:
    """The stressed words: long content words said loud, at least 0.4 s apart. Heads nod and hands beat on them."""
    cands = []
    for w in words:
        if len(norm(w["word"])) < 4:
            continue
        a, b = int(float(w["start"]) * fps), max(int(float(w["start"]) * fps) + 1, int(float(w["end"]) * fps))
        peak = max(env[a:b] or [0])
        cands.append((peak + 0.02 * len(norm(w["word"])), round(float(w["start"]), 3)))
    if not cands:
        return []
    cut = sorted(c[0] for c in cands)[int(len(cands) * 0.6)]
    out: list[float] = []
    for score, t in sorted((c for c in cands if c[0] >= cut), key=lambda c: c[1]):
        if not out or t - out[-1] >= 0.4:
            out.append(t)
    return out


def _spans(words: list[dict], lo: int, hi: int, t0: float, t1: float) -> list[dict]:
    spans: list[dict] = []
    for w in words[lo:hi]:
        s, e = float(w["start"]), float(w["end"])
        if e <= t0 or s >= t1:
            continue
        if spans and s - spans[-1]["end"] <= SPAN_GAP_S:
            spans[-1]["end"] = round(e, 3)
        else:
            spans.append({"start": round(s, 3), "end": round(e, 3)})
    return spans


def stage_shots(plan: dict, words: list[dict], scenes: list[dict], story_end: float) -> list[dict]:
    """The plan's shots on the film's clock, each carrying its stage spec (video-engine/src/stage)."""
    flat = []
    for li, ln in enumerate(plan.get("lines") or []):
        lo, hi = _line_span(words, ln)
        for k, s in enumerate(ln.get("shots") or []):
            if s.get("on"):
                i = _word_index(words, s["on"], lo, hi)
                at = float(words[i]["start"]) - LEAD_S
            elif k == 0:
                at = float(ln["start_s"]) - LEAD_S
            else:
                raise PlanProblem(f"shot {s.get('id')}: only a line's first shot may leave out `on`")
            flat.append((max(0.0, at), ln, lo, hi, s))
    flat.sort(key=lambda x: x[0])
    if flat:
        flat[0] = (0.0,) + flat[0][1:]
    out = []
    for n, (t0, ln, lo, hi, s) in enumerate(flat):
        t1 = flat[n + 1][0] if n + 1 < len(flat) else story_end
        if t1 - t0 < 0.5:
            raise PlanProblem(f"shot {s.get('id')} is on screen for {t1 - t0:.2f}s. A shot holds at least half a second")

        def at(ref: str, offset: float = 0.0) -> float:
            i = _word_index(words, ref, lo, hi)
            return round(float(words[i]["start"]) + offset, 3)

        # a cut lands LEAD_S before its word, so the shot belongs to the scene of that word, not the one before
        tw = t0 + LEAD_S + 1e-3
        scene = next((sc for sc in scenes if sc["start_s"] - 1e-6 <= tw < sc["start_s"] + sc["duration_s"]), scenes[-1])
        if s.get("episode_view"):
            out.append({"id": s["id"], "scene_id": scene["id"], "framing": "detail", "view": s["episode_view"],
                        "cast": [], "purpose": s.get("purpose", ""), "line": ln.get("line"), "transition": "cut",
                        "start_s": round(t0, 3), "duration_s": round(t1 - t0, 3)})
            continue
        cast = []
        for c in s.get("cast") or []:
            p = {k: v for k, v in c.items() if k not in ("cues", "speaks")}
            p["cues"] = [{"t": at(q["on"], float(q.get("offset_s", 0))), "do": q["do"],
                          **({"hold": float(q["hold"])} if q.get("hold") is not None else {})}
                         for q in c.get("cues") or []]
            if c.get("speaks") is True:
                p["speaks"] = _spans(words, lo, hi, t0, t1)
            elif isinstance(c.get("speaks"), str):
                i = _word_index(words, c["speaks"], lo, hi)
                j = i + len(c["speaks"].split())
                p["speaks"] = _spans(words, i, j, 0, 1e9)
            if c.get("walk_t") is None and c.get("walk_to"):
                p["walk_t"] = [round(t0 + 0.2, 3), round(t1 - 0.2, 3)]
            cast.append(p)
        props = []
        for pr in s.get("props") or []:
            q = {k: v for k, v in pr.items() if k != "cues"}
            q["cues"] = [{"t": at(c["on"], float(c.get("offset_s", 0))), "do": c["do"]} for c in pr.get("cues") or []]
            props.append(q)
        cam = dict(s.get("camera") or {"move": "hold"})
        if cam.get("land_on"):
            cam["land_s"] = at(cam.pop("land_on"))
        spec = {"place": s["place"], "look": s["look"], "t0": round(t0, 3), "t1": round(t1, 3), "camera": cam,
                "cast": cast, "props": props, "transition_in": s.get("transition_in", "cut")}
        for key in ("subject", "over", "mirror"):
            if s.get(key) is not None:
                spec[key] = s[key]
        out.append({"id": s["id"], "scene_id": scene["id"], "framing": FRAMING.get(s["look"], "medium"),
                    "view": f"{s['place']}:{s['look']}:{s.get('subject', '')}",
                    "cast": [c.get("char") for c in s.get("cast") or []], "purpose": s.get("purpose", ""),
                    "line": ln.get("line"), "transition": s.get("transition_in", "cut"),
                    "start_s": round(t0, 3), "duration_s": round(t1 - t0, 3), "stage": spec})
    return out


def acting_notes(shots: list[dict]) -> list[str]:
    """Part-level motion as planned: what each stage shot moves inside its characters and objects."""
    notes = []
    for x in shots:
        st = x.get("stage") or {}
        parts = 0
        for c in st.get("cast") or []:
            parts += len(c.get("cues") or []) + len(c.get("speaks") or []) + (1 if c.get("walk_to") else 0)
        for p in st.get("props") or []:
            parts += len(p.get("cues") or [])
        if parts == 0:
            notes.append(f"shot {x['id']} moves no part of anyone or anything")
    return notes


# ------------------------------------------------------------------ selftest

def selftest() -> int:
    import tempfile
    fails = 0

    def ok(label, cond, extra=""):
        nonlocal fails
        print(f"  {'ok  ' if cond else 'FAIL'}  {label}{'' if cond else '  ' + str(extra)}")
        fails += 0 if cond else 1

    text = "She answers in her own language. It writes her words in English."
    words = [{"word": w, "start": round(0.5 + 0.4 * i + (0.6 if i >= 6 else 0), 3),
              "end": round(0.8 + 0.4 * i + (0.6 if i >= 6 else 0), 3)} for i, w in enumerate(text.split())]
    cues = [{"id": "c1", "start": 0.5, "end": 2.9, "text": "She answers in her own language."},
            {"id": "c2", "start": 3.5, "end": 5.9, "text": "It writes her words in English."}]
    with tempfile.TemporaryDirectory() as d:
        out = Path(d)
        try:
            scaffold(out, words, cues)
            ok("a plan before the voice is refused", False)
        except PlanProblem:
            ok("a plan before the voice is refused", True)
        sr = 16000
        tone = (np.sin(np.arange(sr * 7) / sr * 2 * np.pi * 220) * 8000).astype(np.int16)
        with wave.open(str(out / "vo.wav"), "w") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(tone.tobytes())
        (out / "words.json").write_text(json.dumps({"words": words}))
        plan = scaffold(out, words, cues)
        ok("the scaffold has one row per line, with the line's own times",
           [ln["line"] for ln in plan["lines"]] == ["c1", "c2"] and plan["lines"][1]["start_s"] == words[6]["start"],
           plan["lines"])
        ok("an empty plan is a work order", any("no shots" in p for p in problems(plan, out, words)))
        banks = {"char": "teacher-banks", "pose": "present", "mark": [-0.9, 4.6], "faces": "right"}
        reyes = {"char": "dr-reyes", "pose": "stand", "mark": [0.0, 4.9], "faces": "left"}
        plan["lines"][0]["shots"] = [{"id": "a", "purpose": "we see her say it in her own words",
                                      "look": "close", "place": "er-hallway", "subject": "teacher-banks",
                                      "camera": {"move": "push-in", "land_on": "language"},
                                      "cast": [{**banks, "speaks": True, "cues": [{"on": "own", "do": "nod"}]}, reyes]}]
        plan["lines"][1]["shots"] = [{"id": "b", "on": "writes", "purpose": "the screen types her words in English",
                                      "look": "insert", "place": "er-hallway", "subject": "monitor",
                                      "props": [{"kind": "monitor", "id": "monitor", "lines": ["x", "y"],
                                                 "cues": [{"on": "writes", "do": "type:1"}, {"on": "English", "do": "type:2"}]}],
                                      "cast": [banks, reyes]}]
        good = problems(plan, out, words)
        ok("a planned film passes", good == [], good)
        scenes = [{"id": "s1", "start_s": 0.0, "duration_s": 7.0}]
        shots = stage_shots(plan, words, scenes, 7.0)
        ok("the cut lands just before its word and every cue on its word",
           shots[1]["start_s"] == round(words[7]["start"] - LEAD_S, 3)
           and shots[0]["stage"]["cast"][0]["cues"][0]["t"] == words[4]["start"]
           and shots[0]["stage"]["camera"]["land_s"] == words[5]["start"], shots)
        ok("a speaker mouths exactly the words said in their shot",
           shots[0]["stage"]["cast"][0]["speaks"] == [{"start": words[0]["start"], "end": words[5]["end"]}],
           shots[0]["stage"]["cast"][0])
        bad = json.loads(json.dumps(plan))
        bad["lines"][0]["shots"][0]["purpose"] = ""
        bad["lines"][1]["shots"][0]["props"][0]["cues"] = []
        bad["lines"][1]["shots"][0]["cast"] = [{**banks, "faces": "left"}, reyes]
        bad["lines"][0]["shots"][0]["cast"][0]["cues"] = [{"on": "tomorrow", "do": "nod"}]
        got = problems(bad, out, words)
        ok("no purpose, a still frame, a jumped line and a word never said are each refused",
           sum(any(k in p for p in got) for k in ("no purpose", "nothing in the frame acts", "jumps the line",
                                                 "'tomorrow' is not in the voice")) == 4, got)
        stale = json.loads(json.dumps(plan))
        stale["voice"]["vo_sha256"] = "0" * 64
        stale["written_at"] = "2000-01-01T00:00:00Z"
        got = problems(stale, out, words)
        ok("a plan made for another voice, or before it, is refused",
           any("another voice" in p for p in got) and any("older than the voice" in p for p in got), got)
        env = envelope(out / "vo.wav", 0.5)
        ok("the voice envelope is film-relative, with the lead silent", env[:15] == [0.0] * 15 and max(env) > 0.9)

    # the first draft rules: the panel's repeated notes, held and corrected at plan time
    lines_txt = ["She holds the form up to the light.", "The clinic signs it.",
                 "Then the screen fills with every name the county keeps on file today."]
    fw, t = [], 0.2
    for k, ln in enumerate(lines_txt):
        for w in ln.split():
            fw.append({"word": w, "start": round(t, 3), "end": round(t + 0.38, 3)})
            t += 0.5
        t += 0.3
    lim = {"story_tail_s": 0.9, "hold_first_window_s": 10.0, "hold_first_s": 3.0, "hold_s": 4.0, "view_uses_max": 2}
    rows, k = [], 0
    for i, ln in enumerate(lines_txt):
        n = len(ln.split())
        rows.append({"line": f"c{i + 1}", "text": ln, "start_s": fw[k]["start"], "end_s": fw[k + n - 1]["end"], "shots": []})
        k += n
    banks = {"char": "teacher-banks", "pose": "present", "mark": [-0.9, 4.6], "faces": "right"}
    reyes = {"char": "dr-reyes", "pose": "stand", "mark": [0.0, 4.9], "faces": "left"}

    def close(sid, on=None, **kw):
        x = {"id": sid, "purpose": "we watch her say it to the doctor", "look": "close", "place": "er-hallway",
             "subject": "teacher-banks", "cast": [{**banks, "speaks": True}, reyes], **kw}
        if on:
            x["on"] = on
        return x
    fp = {"schema": SCHEMA, "lines": json.loads(json.dumps(rows))}
    fp["lines"][0]["shots"] = [close("a1"), close("a1b", on="up")]
    fp["lines"][1]["shots"] = [close("a2", on="clinic")]
    fp["lines"][2]["shots"] = [close("a3", on="Then")]
    got = first_draft_problems(fp, fw, lim)
    ok("a view on screen a third time, a shot held past R1 and a hand verb with no hand are each named",
       any("at most 2 times" in g for g in got) and any("PLAYBOOK R1" in g for g in got)
       and any("'holds'" in g for g in got) and any("'signs'" in g for g in got), got)
    fixed, notes = autofix(fp, fw, lim)
    uses = {}
    for _, _, x in cut_times(fixed, fw):
        uses[view_key(x)] = uses.get(view_key(x), 0) + 1
    ok("autofix gives a third use another look of the same scene and splits the long hold on a word",
       max(uses.values()) <= 2 and not holds(fixed, fw, lim) and len(notes) >= 2, (uses, notes))
    left = first_draft_problems(fixed, fw, lim)
    ok("after autofix only the hand verbs are left to restage",
       not any("at most 2" in g or "R1" in g for g in left) and any("'holds'" in g for g in left), left)
    split = [x for x in fixed["lines"][2]["shots"] if str(x["id"]).startswith("a3-b")]
    ok("the split's second part acts on its own words", bool(split) and late_acts(split[0]), split)
    fixed["lines"][0]["shots"][0]["props"] = [{"kind": "clipboard", "cues": [{"on": "holds", "do": "show"}]}]
    fixed["lines"][1]["no_hands"] = "the clinic signs as an institution, nobody's hand in this line"
    ok("a prop in a hand, or a reason in no_hands, settles a hand verb",
       not any("no hand" in g for g in first_draft_problems(fixed, fw, lim)), first_draft_problems(fixed, fw, lim))
    coded = {"schema": SCHEMA, "lines": json.loads(json.dumps(rows))}
    coded["lines"][0]["shots"] = [{"id": "m", "purpose": "the form as a diagram, its fields drawn", "episode_view": "form"},
                                  close("h", on="up")]
    ok("a film that opens on a coded diagram is refused at plan time (the hook is a person acting)",
       any("opens the film on a coded drawing" in g for g in first_draft_problems(coded, fw, None)))
    ok("hand-held props are stage props", all(k in PROP_KINDS for k in ("paper", "strip", "tablet", "clipboard", "tool")))
    print("\nshot_plan selftest: " + ("clean" if not fails else f"{fails} failure(s)"))
    return 1 if fails else 0


if __name__ == "__main__":
    import sys
    sys.exit(selftest() if "--selftest" in sys.argv else (print(__doc__) or 0))
