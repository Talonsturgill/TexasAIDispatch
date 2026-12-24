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
               "cues": [{"on": "own", "do": "nod"}, {"on": "language", "do": "gesture", "hold": 0.9}]},
              {"char": "dr-reyes", "pose": "stand", "mark": [0.0, 4.9], "faces": "left"}],
     "props": [{"kind": "monitor", "at": [-0.5, -1.55, 4.3], "lines": ["..."], "cues": [{"on": "writes", "do": "type:1"}]}]}

A shot may instead be a CODED DRAWING the day's episode draws (the mechanism, a document, a map
diagram): {"id": "s4-m", "on": "sorts", "purpose": "...", "episode_view": "mechanism-sort"}. The view goes
in the board's `wall_views`. Coded drawings and acting props carry the film. A library person is a whole
painting that is never bent or warped (video-engine/src/stage/puppet.ts), so shots of people with no prop
acting beside them fill at most PEOPLE_ONLY_MAX of the film.

WHAT IS REFUSED (each with its fix): a plan made before the voice, or for another voice; a shot with
no purpose (or one that only repeats the words); a look, place, move, pose or cue word that does not
exist; a shot where nothing inside the frame acts (no one gestures, leans, changes face or walks, and no
prop acts) since that is a slide with a camera move on it; a close or medium whose subject does nothing;
an actor who crosses the line between two shots in the same place without saying so; too few shots
or views for the film's length.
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
PROP_KINDS = ("phone", "monitor", "stretcher", "chart", "map")
PROP_ACTS = ("ring", "answer", "light", "type", "roll", "fill", "draw", "show", "shake")
# December 24th, 2026: people were warped to look alive and shipped distorted. Whole paintings do not move
# inside themselves, and the sound and motion check needs 70 percent of shot time in shots that act.
# Measured on that day's film, coded shots act in 68 to 100 percent of their frames and warped people in
# 29 to 63, so the coded shots and the props are what carry it.
PEOPLE_ONLY_MAX = 0.25
LEAD_S = 0.12          # a cut lands just before its word, so the picture is there when the word is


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
    geo = json.loads((STAGE / "places.json").read_text())["places"]
    places = set(geo)
    lm = json.loads((STAGE / "landmarks.json").read_text())
    pieces = lm["pieces"] if isinstance(lm, dict) and "pieces" in lm else lm
    poses: dict[str, set[str]] = {}
    for pid in pieces:
        char, _, pose = pid.partition("--")
        if pose and not pose.startswith("face-"):
            poses.setdefault(char, set()).add(pose)
    lib = json.loads((REPO / "config" / "library.json").read_text())
    plates = {str(i.get("id")) for i in lib.get("items") or [] if isinstance(i, dict)}
    return {"places": places, "poses": poses, "geo": geo, "plates": plates}


# A FACE LOOK AGAINST THE BACK WALL IS A VOID. The stage frames a close at the subject's eye line, so
# what stands behind the face is the little of the painting within a few metres of them. Against the
# back wall of an interior that is a smear of one colour (the "purple curtain" of December 17th, 2026);
# the engine widens the lens to find the room, and near the wall nothing wider is there. Same numbers
# as video-engine/src/stage/set.ts place(): the floor meets the back wall eye_m below the eye.
F0 = 1.2
WALL_CLEAR = 0.14


def near_ground_z(geo: dict) -> float:
    """Where the painted ground starts: the bottom of the painting, eye_m below the painter's eye. A
    person stood nearer has no painting under them, and on a high eye (9 m over Houston) the lens can
    only stay on the painting by zooming until their face falls under the captions."""
    return float(geo["eye_m"]) * F0 / max(0.02, 1 - float(geo["vp"][1]))


def back_wall_z(geo: dict) -> float | None:
    if geo.get("kind") != "interior" or not geo.get("back"):
        return None
    return float(geo["eye_m"]) * F0 / max(0.02, float(geo["back"][3]) - float(geo["vp"][1]))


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
        elif f"{s.get('place')}--bg" not in cat["plates"]:
            out_p.append(f"{tag}: place {s.get('place')!r} has no painted plate ({s.get('place')}--bg in "
                         "config/library.json). Without it the stage draws a blank backdrop. Paint the plate or "
                         "use a place that has one")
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
            if c.get("speaks"):
                out_p.append(f"{tag}: {ch} `speaks`. Nobody mouths the narrator's words: a painted mouth cannot open "
                             "without tearing the face. Drop `speaks` and give them a cue on a word")
            if cues or c.get("walk_to"):
                acting += 1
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
            out_p.append(f"{tag}: nothing in the frame acts. Someone gestures, nods, leans, changes face or walks on a word, "
                         "or a prop acts on a word. A picture with only a camera move on it is a slide")
        subj = s.get("subject")
        if look in ("close", "medium", "ots", "reverse") and subj in chars:
            c = chars[subj]
            if not (c.get("cues") or c.get("walk_to")):
                out_p.append(f"{tag}: the {look} is on {subj}, who does nothing in it. Give them an action on a word")
        geo = cat["geo"].get(s.get("place")) or {}
        if geo:
            edge = near_ground_z(geo)
            for ch, c in chars.items():
                for at in (c.get("mark"), c.get("walk_to")):
                    if isinstance(at, list) and len(at) > 1 and float(at[1]) < edge:
                        out_p.append(f"{tag}: {ch} stands at z {float(at[1]):g} m, in front of the painted ground of "
                                     f"{s.get('place')}, which starts at z {edge:.1f}. Nothing is painted under them. "
                                     f"Move the mark back past z {edge:.1f}")
                        break
        wall = back_wall_z(geo)
        if wall and look in ("close", "medium", "ots", "reverse", "two"):
            near = [subj] if look != "two" else list(chars)
            for ch in near:
                for at in ((chars.get(ch) or {}).get("mark"), (chars.get(ch) or {}).get("walk_to")):
                    if isinstance(at, list) and len(at) > 1 and float(at[1]) > wall * (1 - WALL_CLEAR):
                        out_p.append(f"{tag}: {ch} stands at z {float(at[1]):g} m, within {wall - float(at[1]):.1f} m "
                                     f"of the back wall of {s.get('place')} (z {wall:.1f}). A {look} there frames a "
                                     f"blank smear of wall. Move the mark forward of z {wall * (1 - WALL_CLEAR):.1f}")
                        break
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
    if limits and shots:
        share, alone = people_only(plan, words)
        if share > PEOPLE_ONLY_MAX:
            out_p.append(f"{share:.0%} of the film is library people with no prop acting beside them ({', '.join(alone)}). "
                         f"At most {PEOPLE_ONLY_MAX:.0%}: they are whole paintings, so the film's movement comes from code. "
                         "Turn some into coded drawings (episode_view) that act the words out, or give the shot a prop that "
                         "acts on a word")
        if len(shots) < int(limits.get("shots_min", 0)):
            out_p.append(f"{len(shots)} shots; this film needs at least {limits['shots_min']}")
        views = {(s.get("place"), s.get("look"), s.get("subject"), s.get("episode_view")) for _, s in shots}
        if len(views) < int(limits.get("views_min", 0)):
            out_p.append(f"{len(views)} distinct looks (place, look, subject); this film needs at least {limits['views_min']}")
        # A view may appear twice (lean.py plan_problems holds board films to this). A stage film returns
        # from plan_problems before that rule, so until December 17th, 2026 nothing held a stage film to it:
        # that night's film cut five closes of one face and four mediums of each person on one quay, and
        # both judges' first note was "the same picture held". The returns are planned out here, before
        # anything is rendered or judged.
        uses: dict[tuple, int] = {}
        for _, s in shots:
            key = (s.get("episode_view"),) if s.get("episode_view") else (s.get("place"), s.get("look"), s.get("subject"))
            uses[key] = uses.get(key, 0) + 1
        again = sorted(f"{' '.join(str(k) for k in key if k)} x{n}" for key, n in uses.items() if n > 2)
        if again:
            out_p.append("a view (place, look, subject) may appear twice. These appear more: " + ", ".join(again)
                         + ". Give a return a new picture: another look (wide, two, ots, reverse, insert), "
                         "another subject, or another place")
        looks = {s.get("look") for _, s in shots}
        if len(shots) >= 6 and len(looks) < 3:
            out_p.append("the film uses fewer than three kinds of look. Cover a scene: wide to set it, closer for faces, "
                         "an insert for the thing, a reverse or an over-the-shoulder for the other side")
    return out_p


def people_only(plan: dict, words: list[dict]) -> tuple[float, list[str]]:
    """The share of the film's time in stage shots where no prop acts, and those shots' ids."""
    starts = []
    for ln in plan.get("lines") or []:
        lo, hi = _line_span(words, ln)
        for s in ln.get("shots") or []:
            i = _word_index(words, str(s["on"]), lo, hi) if s.get("on") else lo
            starts.append((float(words[i if i >= 0 else lo]["start"]), s))
    if not starts or not words:
        return 0.0, []
    starts.sort(key=lambda x: x[0])
    end = float(words[-1]["end"])
    total = max(0.1, end - starts[0][0])
    spent, ids = 0.0, []
    for n, (t0, s) in enumerate(starts):
        if s.get("episode_view") or any(p.get("cues") for p in s.get("props") or []):
            continue
        spent += (starts[n + 1][0] if n + 1 < len(starts) else end) - t0
        ids.append(str(s.get("id")))
    return spent / total, ids


# ------------------------------------------------------------------ merge onto the clock

def envelope(vo: Path, lead_s: float, fps: int = 30) -> list[float]:
    """The voice's loudness per film frame (0 to 1), film-relative."""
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
            parts += len(c.get("cues") or []) + (1 if c.get("walk_to") else 0)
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
                                      "cast": [{**banks, "cues": [{"on": "own", "do": "nod"}]}, reyes]}]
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
        mouthed = json.loads(json.dumps(plan))
        mouthed["lines"][0]["shots"][0]["cast"][0]["speaks"] = True
        got = problems(mouthed, out, words)
        ok("a painted person who mouths the words is refused", any("Nobody mouths" in p for p in got), got)
        got = problems(plan, out, words, {"shots_min": 0, "views_min": 0})
        ok("a film mostly of painted people is refused", any("no prop acting beside them (a)" in p for p in got), got)
        drawn = json.loads(json.dumps(plan))
        drawn["lines"][0]["shots"] = [{"id": "a", "purpose": "the draft writes itself with a planted line",
                                       "episode_view": "draft"}]
        got = problems(drawn, out, words, {"shots_min": 0, "views_min": 0})
        ok("a film carried by coded drawings passes, with no cap on them", got == [], got)
        bad = json.loads(json.dumps(plan))
        bad["lines"][0]["shots"][0]["purpose"] = ""
        bad["lines"][1]["shots"][0]["props"][0]["cues"] = []
        bad["lines"][1]["shots"][0]["cast"] = [{**banks, "faces": "left"}, reyes]
        bad["lines"][0]["shots"][0]["cast"][0]["cues"] = [{"on": "tomorrow", "do": "nod"}]
        got = problems(bad, out, words)
        ok("no purpose, a still frame, a jumped line and a word never said are each refused",
           sum(any(k in p for p in got) for k in ("no purpose", "nothing in the frame acts", "jumps the line",
                                                 "'tomorrow' is not in the voice")) == 4, got)
        wall = json.loads(json.dumps(plan))
        wall["lines"][0]["shots"][0]["cast"][0]["mark"] = [-0.9, 26.5]
        got = problems(wall, out, words)
        ok("a close against the back wall of an interior (a blank backdrop) is refused",
           any("back wall" in p for p in got), got)
        front = json.loads(json.dumps(plan))
        front["lines"][0]["shots"][0]["cast"][0]["mark"] = [-0.9, 1.5]
        got = problems(front, out, words)
        ok("a mark in front of the painted ground is refused", any("in front of the painted ground" in p for p in got), got)
        bare = json.loads(json.dumps(plan))
        real = catalog
        try:
            globals()["catalog"] = lambda: {**real(), "plates": real()["plates"] - {"er-hallway--bg"}}
            got = problems(bare, out, words)
        finally:
            globals()["catalog"] = real
        ok("a place with no painted plate is refused, not drawn as a blank backdrop",
           any("no painted plate" in p for p in got), got)
        thrice = json.loads(json.dumps(plan))
        same = thrice["lines"][0]["shots"][0]
        thrice["lines"][0]["shots"] = [{**same, "id": f"a{i}"} for i in range(3)]
        got = problems(thrice, out, words, {"shots_min": 0, "views_min": 0})
        ok("a stage view used three times is refused, twice is not",
           any("may appear twice" in p and "x3" in p for p in got)
           and not any("may appear twice" in p for p in problems(plan, out, words, {"shots_min": 0, "views_min": 0})),
           got)
        stale = json.loads(json.dumps(plan))
        stale["voice"]["vo_sha256"] = "0" * 64
        stale["written_at"] = "2000-01-01T00:00:00Z"
        got = problems(stale, out, words)
        ok("a plan made for another voice, or before it, is refused",
           any("another voice" in p for p in got) and any("older than the voice" in p for p in got), got)
        env = envelope(out / "vo.wav", 0.5)
        ok("the voice envelope is film-relative, with the lead silent", env[:15] == [0.0] * 15 and max(env) > 0.9)
    print("\nshot_plan selftest: " + ("clean" if not fails else f"{fails} failure(s)"))
    return 1 if fails else 0


if __name__ == "__main__":
    import sys
    sys.exit(selftest() if "--selftest" in sys.argv else (print(__doc__) or 0))
