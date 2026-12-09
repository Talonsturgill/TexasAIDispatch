#!/usr/bin/env python3
"""THE ACTING CHECK (December 9th, 2026). The backstop that refuses a slideshow.

Owner T, December 9th: "I need a bullshit slideshow to never be made... block it if it's nonsense...
but it's not about blocking bad, it's about creating good." The engine (video-engine/src/stage) is
what makes the film act. This file only measures that it did, after the cut, so a film made the old
way (whole pictures sliding, panning and zooming over each other) can't go out by accident.

WHAT IT MEASURES. A slide, a pan, a zoom, a cutout drifting across a room: every one of them is a
picture moving RIGIDLY. A face that talks, an eye that blinks, an arm that swings, a screen that
types, a stretcher's wheels: those change the picture INSIDE a region in a way no rigid move
explains. So, on the decoded film (270 x 480 grey, 10 fps, lightly blurred):

  1. Each frame is cut into 30 x 30 pixel cells (the caption and title bands masked).
  2. For every cell, the best translation (within 6 px) that carries the previous frame onto this
     one is found by block matching. That is the cell's own rigid move, so a camera pan, a zoom
     (locally a shift), a parallax layer and a cutout sliding all cancel out.
  3. What is left in a cell after its own best move is the change no rigid move explains: the cell's
     RESIDUAL. Film grain leaves a small residual everywhere, so the floor is the frame's median cell.
  4. A frame pair ACTS when a few cells stand clearly above that floor (something inside a character
     or an object moved on its own). It is RIGID when the picture moved but every cell's move
     explained it. It is STILL when nothing moved. A hard cut is neither and is skipped.

THE VERDICT. Over the story (credits excluded), the share of moving frame pairs that act. Per shot of
the timed board, the same share, so the work order can name the shots to rebuild. A film whose
moving frames are mostly rigid is refused with a work order (lean.py check prints it as FIX lines);
the run rebuilds those shots on the stage the same day, with performer cues on their words, and cuts
again. It is never skipped.

The thresholds were set on two films (December 9th, 2026): the December 8th edition made with the
old slide rig (look3/Rig.tsx, now removed) and the rigged sample. See docs/engine.md.

Usage:
  python3 scripts/stage_motion.py FILM.mp4 [--board storyboard.json] [--json]
  python3 scripts/stage_motion.py --selftest
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

W, H, FPS = 270, 480, 10
CELL = 30
SEARCH = 6
# the caption bar and the place plate change by themselves (look3/CaptionBar.tsx, Plate.tsx)
MASKED_ROWS = ((0.58, 0.82), (0.03, 0.16))
OPENING_ROWS = (0.03, 0.32)   # the hook title types on over the first seconds
OPENING_S = 3.6
CUT_LEVEL = 22.0          # mean grey change of a hard cut (a camera move at 10 fps stays far under it)
MIX_LEVEL = 4.0           # a dissolve or a whip blur changes every cell at once: a join, not acting
SUBPIXEL = 0.5            # the share of a cell's mean gradient a half-pixel misfit can leave behind
MOVE_LEVEL = 0.6          # mean grey change before compensation: the picture moved at all
ACT_DELTA = 1.5           # a cell acts when its residual stands this many grey levels over the floor
ACT_CELLS = 1             # ... and at least this many cells do (a mouth in a close-up is one or two)
FILM_MIN = 0.55           # of the moving frame pairs, at least this share must act
SHOT_MIN = 0.30           # a shot whose moving frames act less than this is named in the work order
FLAGGED_MAX = 0.25        # a film with more than this share of its story time in named shots is refused


def decode(path: Path, seconds: float | None = None) -> np.ndarray:
    cmd = ["ffmpeg", "-v", "error", "-i", str(path)]
    if seconds:
        cmd += ["-t", f"{seconds:.3f}"]
    cmd += ["-vf", f"fps={FPS},scale={W}:{H},format=gray", "-f", "rawvideo", "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)


def _blur(img: np.ndarray) -> np.ndarray:
    # a 5-tap binomial blur each way: grain and sub-pixel edges stop reading as acting
    k = np.array([1, 4, 6, 4, 1], np.float32) / 16
    out = img
    for axis in (1, 2) if img.ndim == 3 else (0, 1):
        pad = [(0, 0)] * out.ndim
        pad[axis] = (2, 2)
        p = np.pad(out, pad, mode="edge")
        out = sum(k[i] * np.take(p, range(i, i + out.shape[axis]), axis=axis) for i in range(5))
    return out


def _mask() -> np.ndarray:
    rows = np.ones(H, bool)
    for a, b in MASKED_ROWS:
        rows[int(a * H):int(b * H)] = False
    return rows


def pair_stats(prev: np.ndarray, cur: np.ndarray, rows: np.ndarray) -> dict:
    """One frame pair: raw change, and each cell's residual after its own best rigid shift, less what
    a sub-pixel misfit of that shift could leave on the cell's edges."""
    ny, nx = H // CELL, W // CELL
    raw = float(np.abs(cur - prev)[rows].mean())
    s = SEARCH
    pp = np.pad(prev, s, mode="edge")
    best = np.full((ny, nx), np.inf, np.float32)
    usable = rows[: ny * CELL].reshape(ny, CELL).mean(axis=1) > 0.99
    c = cur[: ny * CELL, : nx * CELL]
    for dy in range(-s, s + 1):
        for dx in range(-s, s + 1):
            sh = pp[s + dy: s + dy + ny * CELL, s + dx: s + dx + nx * CELL]
            sad = np.abs(c - sh).reshape(ny, CELL, nx, CELL).mean(axis=(1, 3))
            np.minimum(best, sad, out=best)
    # the best whole-pixel shift can miss the true move by half a pixel, which leaves about half the
    # cell's mean gradient on its edges (a ceiling light, a door frame). That much is not acting.
    gy, gx = np.gradient(c)
    grad = (np.abs(gx) + np.abs(gy)).reshape(ny, CELL, nx, CELL).mean(axis=(1, 3))
    res = np.maximum(0.0, best - SUBPIXEL * grad)[usable]
    floor = float(np.median(res)) if res.size else 0.0
    acting = int((res > floor + ACT_DELTA).sum())
    return {"raw": raw, "floor": floor, "acting_cells": acting, "peak": float(res.max()) if res.size else 0.0}


def classify(st: dict) -> str:
    if st["raw"] >= CUT_LEVEL or st["floor"] >= MIX_LEVEL:
        return "cut"
    if st["acting_cells"] >= ACT_CELLS:
        return "acts"
    if st["raw"] >= MOVE_LEVEL:
        return "rigid"
    return "still"


def measure(frames: np.ndarray) -> list[dict]:
    rows = _mask()
    opening = rows.copy()
    opening[int(OPENING_ROWS[0] * H):int(OPENING_ROWS[1] * H)] = False
    f = _blur(frames)
    out = []
    for i in range(1, len(f)):
        st = pair_stats(f[i - 1], f[i], opening if i / FPS < OPENING_S else rows)
        st["t"] = round(i / FPS, 2)
        st["kind"] = classify(st)
        out.append(st)
    return out


def verdict(pairs: list[dict], shots: list[dict] | None = None, story_s: float | None = None) -> dict:
    """The film's acting share, each shot's, and the work order."""
    story = [p for p in pairs if story_s is None or p["t"] <= story_s]
    moving = [p for p in story if p["kind"] in ("acts", "rigid")]
    acts = sum(1 for p in moving if p["kind"] == "acts")
    share = acts / len(moving) if moving else 0.0
    counts = {k: sum(1 for p in story if p["kind"] == k) for k in ("acts", "rigid", "still", "cut")}
    per_shot, flagged, flagged_s = [], [], 0.0
    for sh in shots or []:
        t0 = float(sh.get("start_s", 0))
        t1 = t0 + float(sh.get("duration_s", 0))
        mine = [p for p in story if t0 + 0.15 < p["t"] <= t1]
        mv = [p for p in mine if p["kind"] in ("acts", "rigid", "still")]
        a = sum(1 for p in mv if p["kind"] == "acts")
        s_share = a / len(mv) if mv else 1.0
        row = {"id": sh.get("id"), "start_s": round(t0, 2), "end_s": round(t1, 2), "acting_share": round(s_share, 2)}
        per_shot.append(row)
        if mv and s_share < SHOT_MIN:
            flagged.append(row)
            flagged_s += t1 - t0
    total_s = story_s or (story[-1]["t"] if story else 0.0)
    work = []
    if moving and share < FILM_MIN:
        work.append(f"only {share:.0%} of the moving frames act; at least {FILM_MIN:.0%} must. The rest is whole "
                    "pictures sliding, panning or zooming. Rebuild the named shots on the stage "
                    "(shot_plan.json): a performer who speaks their line, gestures on a word, looks where the "
                    "action is, or a prop that acts on a word")
    if total_s and flagged_s / total_s > FLAGGED_MAX:
        work.append(f"{flagged_s:.1f}s of {total_s:.1f}s sits in shots where nothing inside the frame acts")
    for row in flagged:
        work.append(f"shot {row['id']} ({row['start_s']:.1f}s to {row['end_s']:.1f}s) acts in {row['acting_share']:.0%} "
                    "of its frames. Give it something that moves on its words: a speaker, a gesture, a nod, a "
                    "look, a typed screen, a ringing phone, a rolling stretcher")
    refused = bool(moving and share < FILM_MIN) or bool(total_s and flagged_s / total_s > FLAGGED_MAX)
    return {"acting_share": round(share, 3), "counts": counts, "shots": per_shot,
            "refused": refused, "work_order": work if refused else [], "notes": [] if refused else work}


def check_film(film: Path, board: dict | None = None) -> dict:
    story = float(board.get("runtime_s") or 0) if board else None
    pairs = measure(decode(film, (story or 0) + 0.5 if story else None))
    shots = (board or {}).get("shots") or []
    return verdict(pairs, shots, story or None)


# ------------------------------------------------------------------ selftest

def _scene(n: int, act: bool, seed: int = 1) -> np.ndarray:
    """A textured room that pans, with a painted figure that either slides rigidly or blinks and talks."""
    rng = np.random.default_rng(seed)
    room = _blur(rng.uniform(40, 200, (H + 80, W + 80)).astype(np.float32))
    room = _blur(_blur(room))
    room = (room - room.mean()) * 4 + 120
    fig = np.full((90, 60), 200.0, np.float32)
    fig[20:30, 12:22] = fig[20:30, 38:48] = 40        # eyes
    frames = []
    for i in range(n):
        ox = 40 - int(i * 0.8)                         # the camera pans
        img = room[20:20 + H, ox:ox + W].copy()
        f = fig.copy()
        if act:
            if i % 9 in (3, 4):                        # a blink
                f[20:30, 12:22] = f[20:30, 38:48] = 200
            f[60:60 + 4 + (i % 4) * 4, 6:54] = 30      # a mouth opening and closing
        x = 100 + (i if not act else 0)                # the slideshow slides its cutout instead
        img[180:270, x:x + 60] = f
        img += rng.normal(0, 1.2, img.shape)           # grain
        frames.append(np.clip(img, 0, 255))
    return np.stack(frames).astype(np.float32)


def selftest() -> int:
    fails = 0

    def ok(label, cond, extra=""):
        nonlocal fails
        print(f"  {'ok  ' if cond else 'FAIL'}  {label}{'' if cond else '  ' + str(extra)}")
        fails += 0 if cond else 1

    slide = verdict(measure(_scene(40, act=False)))
    acting = verdict(measure(_scene(40, act=True)))
    ok("a panning room with a cutout sliding across it is rigid motion, and refused",
       slide["refused"] and slide["acting_share"] < 0.2, slide)
    ok("the same room with a figure that blinks and talks acts, and passes",
       not acting["refused"] and acting["acting_share"] > 0.8, acting)
    shots = [{"id": "a", "start_s": 0.0, "duration_s": 2.0}, {"id": "b", "start_s": 2.0, "duration_s": 2.0}]
    mixed = measure(np.concatenate([_scene(20, act=True), _scene(20, act=False, seed=2)]))
    v = verdict(mixed, shots)
    ok("the work order names the shot that only slides, and not the one that acts",
       [r["id"] for r in v["shots"] if r["acting_share"] < SHOT_MIN] == ["b"], v["shots"])
    still = verdict(measure(np.repeat(_scene(1, act=False), 10, axis=0)))
    ok("a held frame is not counted as acting or as rigid", still["counts"]["acts"] == 0 and still["counts"]["rigid"] == 0,
       still["counts"])
    print("\nstage_motion selftest: " + ("clean" if not fails else f"{fails} failure(s)"))
    return 1 if fails else 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("film", nargs="?")
    ap.add_argument("--board")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--selftest", action="store_true")
    a = ap.parse_args()
    if a.selftest:
        return selftest()
    if not a.film:
        ap.error("give a film, or --selftest")
    board = json.loads(Path(a.board).read_text()) if a.board else None
    v = check_film(Path(a.film), board)
    if a.json:
        print(json.dumps(v, indent=2))
    else:
        print(f"acting share {v['acting_share']:.0%}  counts {v['counts']}")
        for r in v["shots"]:
            print(f"  {r['id']!s:<10} {r['start_s']:6.1f} to {r['end_s']:6.1f}  acts {r['acting_share']:.0%}")
        for w in v["work_order"]:
            print(f"  FIX   {w}")
        for w in v["notes"]:
            print(f"  note  {w}")
        print("refused" if v["refused"] else "passes")
    return 1 if v["refused"] else 0


if __name__ == "__main__":
    sys.exit(main())
