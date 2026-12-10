#!/usr/bin/env python3
"""lean.py: the daily lane. One fresh film a day, from a locked script to a delivered edition.

WHY THIS EXISTS (owner, November 12th, 2026). Nothing shipped between October 21st and November
12th. Editions took two to three days of repair, an unfinished edition blocked the next day's run,
and each day found a new refusal in a different ledger, lease, authorization or receipt. The
sibling Alaska routine ships daily with none of that. This file is the Texas engine and voice run
the same way: every step is one command, no step asks another step for permission, and nothing
here can refuse a film because of what a previous day did or did not finish.

Run it through the environment wrapper, from the repository root:

    bash scripts/run_with_env.sh python3 scripts/lean.py <command>

    init --date YYYY-MM-DD     start today's edition. Arms the run, clears nothing it did not make.
    script                     write vo_script.txt from the board's scene narration
    check --board              the board's mechanical faults, before any voice is paid for, and the
                               script's story notes (never a refusal)
    script-pass                out/dispatch/script_brief.md: the rubric's story axis, the standard's story
                               repeats, the word budget and the notes, for the writer and one script critic
    voice [--takes N]          Gemini TTS, soundcheck, forced alignment, the pace measured (one retake
                               outside the band), then `time` (a stage film: then `plan`)
    plan [--again]             AFTER the voice: out/dispatch/shot_plan.json, one row per voice line, for
                               the director to fill with stage shots (scripts/shot_plan.py)
    check --plan               the shot plan's faults: a shot with no purpose, a plan older than the
                               voice, a frame where nothing acts, a jumped line
    time                       put scenes, shots, events, sounds and captions on the measured clock
    still --at 1.5,7,12        render stills from the timed board, half size, to look at
    cut [--draft]              time, mix, render and mux. --draft is the fast rough cut
    frames                     contact sheets and stills from the finished film, for the panel
    check                      the film's mechanical faults. Exit 1 is a work order, never a stop
    spend --role make|review --agent NAME --tokens N [--usd X]   record one agent's tokens (the review budget)
    panel --scores a,b,c --defect "..."   record one panel round. SHIP at the bar, the round cap or the
                               review budget, else work orders
    fixed --order ID --how "..."          close a work order, saying what was done about it
    deliver                    copy the edition into runs/<date>/ and add it to the ledger
    feed --docket PATH --county C [--date YYYY-MM-DD]   add a released film to the feed
    feed-pending --docket PATH  compare released Daily films with Docket main, read-only
    email                      write runs/<date>/email.md and email.html for the Gmail draft
    commit                     stage and commit the edition, video files included
    receipt --draft-id ID      record the read-back draft. This is what ends the run
    no-exit                    exit 1 until the edition is delivered. Run before any stop
    status                     where the run is, always exit 0
    selftest [--render]

WHAT IT NEVER DOES. It never reads a budget, a lease, a capture authorization or a checkpoint. It
never resumes another date. It never sends email or posts. `check` and `deliver` can refuse only
for faults a run fixes in minutes: a film that does not play, narration the captions do not carry,
a claim with no source, loudness off target, a blank picture.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import tempfile
import sys
import time as clock
from datetime import datetime, timezone
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
OUT = REPO / "out" / "dispatch"
ENGINE = REPO / "video-engine"
MARKER = OUT / "lean_run.json"
CONFIG = REPO / "config" / "lean_routine.json"
PY = sys.executable
RAW = "https://raw.githubusercontent.com/Talonsturgill/TexasAIDispatch/main"
sys.path.insert(0, str(REPO / "scripts"))
import paid_outputs  # noqa: E402  every paid output is kept; a paid run that ships nothing fails
SITE = "https://texasaidocket.com/videos/"

BANNED_COPY = [
    (re.compile(r"[\u2013\u2014]"), "an em dash or en dash"),
    (re.compile(r"[\u2018\u2019\u201c\u201d]"), "a curly quote"),
    (re.compile(r"[\U0001F300-\U0001FAFF\u2600-\u27BF]"), "an emoji"),
    (re.compile(r";"), "a semicolon"),
    (re.compile(r"(?<!\d):(?!\d)"), "a colon"),
    (re.compile(r"\bcannot\b", re.I), '"cannot" (write "can\'t")'),
]


class Problem(Exception):
    """A fault with its fix in the message. Printed, exit 1, and the run carries on."""


def cfg() -> dict:
    return json.loads(CONFIG.read_text(encoding="utf-8"))


def read(path: Path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def write(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    tmp.replace(path)


def sha(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def run(cmd: list[str], cwd: Path = REPO, check: bool = True, quiet: bool = False) -> subprocess.CompletedProcess:
    proc = subprocess.run([str(c) for c in cmd], cwd=cwd, capture_output=True, text=True)
    if not quiet:
        tail = (proc.stdout + proc.stderr).strip().splitlines()[-12:]
        for line in tail:
            print("    " + line)
    if check and proc.returncode != 0:
        raise Problem(f"`{' '.join(str(c) for c in cmd[:4])} ...` exited {proc.returncode}:\n"
                      + (proc.stdout + proc.stderr).strip()[-1500:])
    return proc


def marker() -> dict:
    if not MARKER.is_file():
        raise Problem("no run is armed. Start one: lean.py init --date YYYY-MM-DD")
    m = read(MARKER)
    os.environ.setdefault("PAID_RUN_ID", f"dispatch-{m.get('date')}")
    return m


def run_dir(date: str) -> Path:
    return REPO / "runs" / date


def ffprobe(path: Path) -> dict:
    proc = subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json",
                           str(path)], capture_output=True, text=True)
    if proc.returncode != 0:
        raise Problem(f"{path} is not a playable media file: {proc.stderr.strip()[-300:]}")
    return json.loads(proc.stdout)


# ------------------------------------------------------------------ init

def cmd_init(a) -> int:
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", a.date):
        raise Problem("--date is YYYY-MM-DD, today's date in America/Chicago")
    if MARKER.is_file():
        old = read(MARKER)
        if old.get("date") == a.date:
            print(f"lean: {a.date} is already armed (started {old.get('started_at')}). Carrying on.")
            return 0
        # Another date's scratch is set aside whole, never deleted and never resumed.
        aside = REPO / "out" / f"aside-{old.get('date', 'unknown')}-{int(clock.time())}"
        OUT.rename(aside)
        print(f"lean: set the {old.get('date')} scratch aside at {aside.relative_to(REPO)}")
    elif OUT.exists() and any(OUT.iterdir()):
        aside = REPO / "out" / f"aside-unmarked-{int(clock.time())}"
        OUT.rename(aside)
        print(f"lean: set unmarked scratch aside at {aside.relative_to(REPO)}")
    OUT.mkdir(parents=True, exist_ok=True)
    write(MARKER, {"schema": "lean_run/1", "date": a.date, "started_at": now(),
                   "head": subprocess.run(["git", "rev-parse", "HEAD"], cwd=REPO, capture_output=True,
                                          text=True).stdout.strip()})
    sfx_dir = REPO / "assets" / "sfx"
    # build when the library is missing OR when a sound the committed catalog names has no wav yet,
    # so a checkout that built the library before a new sound landed (whip_whoosh) gets it too
    listed = [c.get("wav", "") for c in (json.loads((sfx_dir / "catalog.json").read_text())
                                        if (sfx_dir / "catalog.json").is_file() else [])]
    if not any(sfx_dir.glob("*.wav")) or any(w and not (REPO / w).is_file() for w in listed):
        print("lean: building the foley library")
        run([PY, "scripts/foley.py", "--build", "assets/sfx"], check=False)
    if run_dir(a.date).joinpath("dispatch.mp4").is_file():
        print(f"lean: runs/{a.date}/dispatch.mp4 already exists. This date shipped. Do not remake it.")
    # Owner, December 8th, 2026: "Don't you ever burn money and receive no output." A run that paid
    # and never shipped left its outputs on the paid-assets branch; bring them here to reuse first.
    os.environ["PAID_RUN_ID"] = f"dispatch-{a.date}"
    try:
        waiting = paid_outputs.latest_unpublished(REPO)
        if waiting:
            paid_outputs.restore(waiting, OUT / "carried")
            print(f"lean: {waiting} paid for outputs and shipped nothing. They are in "
                  f"out/dispatch/carried/. Use what fits today's film before paying for anything new.")
    except Exception as exc:  # noqa: BLE001
        print(f"lean: could not check the paid-assets branch ({exc}); carrying on.")
    # Owner, December 9th, 2026: "Why the fuck is most of the coaching getting lost in between runs?"
    # The standard carries his words and every earlier panel's findings into this run.
    try:
        sys.path.insert(0, str(REPO / "scripts"))
        import standards
        repeats = standards.brief(REPO)
        print("lean: READ knowledge/craft/TEXAS_STANDARD.md IN FULL before Phase 3: the owner's words, the model to "
              "match and what the judges keep finding. The repeats to plan out before the first frame:")
        for line in repeats:
            print(f"  REPEAT  {line}")
    except Exception as exc:  # noqa: BLE001
        print(f"lean: could not read the standard's findings ({exc}); read knowledge/craft/TEXAS_STANDARD.md anyway.")
    print(f"lean: armed {a.date}. Scratch is out/dispatch/. Author out/dispatch/board.json and "
          "out/dispatch/claims.json, then: lean.py check --board")
    return 0


# ------------------------------------------------------------------ the board

def board_path() -> Path:
    return OUT / "board.json"


def load_board() -> dict:
    if not board_path().is_file():
        raise Problem("out/dispatch/board.json does not exist yet. prompts/daily_routine.md, "
                      "THE BOARD, has its shape.")
    return read(board_path())


def script_of(board: dict) -> str:
    return "\n".join(" ".join(str(s.get("vo", "")).split()) for s in board.get("scenes", []))


def regions() -> set[str]:
    plates = read(ENGINE / "src" / "modern" / "placePlates.json")["plates"]
    return {p["region"] for p in plates.values()}


def copy_problems(label: str, text: str) -> list[str]:
    return [f"{label} carries {why}: {text.strip()[:70]!r}" for rx, why in BANNED_COPY if rx.search(text or "")]


def look_name(board: dict) -> str:
    """Mirrors the renderer: an explicit look wins, else the date decides (config look.v3_from, look.v2_from).
    The timed storyboard always carries the stamp, since src/look/tokens.ts and src/look3/art.tsx read only it."""
    if board.get("look") in ("v1", "v2", "v3"):
        return board["look"]
    look = cfg().get("look", {})
    date = str(board.get("date") or "")
    if date >= look.get("v3_from", "9999"):
        return "v3"
    return "v2" if date >= look.get("v2_from", "9999") else "v1"


def look_v2(board: dict) -> bool:
    """True for every film on the studio machinery (whip cuts, lit words, tone rotation). Look v3 is built on it."""
    return look_name(board) in ("v2", "v3")


def look_v3(board: dict) -> bool:
    return look_name(board) == "v3"


def stage_on(board: dict) -> bool:
    """The stage (video-engine/src/stage, December 9th, 2026): rigged puppets on painted sets, planned
    shot by shot against the locked voice. On for every board dated on or after look.stage_from, or one
    that says `"stage": true`."""
    if board.get("stage") is not None:
        return bool(board.get("stage"))
    return str(board.get("date") or "") >= str(cfg()["look"].get("stage_from", "9999"))


def load_plan() -> dict | None:
    path = OUT / "shot_plan.json"
    return read(path) if path.is_file() else None


def steer_plan(words: list[dict]) -> dict | None:
    """The shot plan with the corrections that have one right answer made for the planner
    (scripts/shot_plan.py autofix): a view seen a third time gets another look of its scene, and a
    shot held past PLAYBOOK R1 is cut on a word inside it. Written back, so every step sees one plan."""
    import shot_plan
    plan = load_plan()
    if plan is None or not words:
        return plan
    fixed, notes = shot_plan.autofix(plan, words, cfg()["film"])
    if notes:
        write(OUT / "shot_plan.json", fixed)
        print("lean: the shot plan was corrected so no view repeats and no shot holds too long:\n    "
              + "\n    ".join(notes))
    return fixed


def plan_check(board: dict | None = None) -> list[str]:
    import shot_plan
    words = read(OUT / "words.json")["words"] if (OUT / "words.json").is_file() else []
    return shot_plan.problems(steer_plan(words), OUT, words, cfg()["film"])


def painted_today(date: str) -> bool:
    """The painted look (scripts/paint.py, config/paint.json): on from its date once the owner says yes."""
    try:
        import paint
        return paint.active(date)
    except (ImportError, OSError, ValueError):
        return False


def recent_tones(date: str, days: int = 7) -> list[tuple[str, str]]:
    """(date, tone) for the shipped editions in the `days` before `date`, newest first."""
    out = []
    try:
        today = datetime.strptime(date, "%Y-%m-%d")
    except ValueError:
        return out
    for d in sorted((REPO / "runs").glob("????-??-??"), reverse=True):
        try:
            gap = (today - datetime.strptime(d.name, "%Y-%m-%d")).days
        except ValueError:
            continue
        if not 0 < gap < days:
            continue
        tone = ""
        for name in ("lean.json", "storyboard.json"):
            if (d / name).is_file():
                tone = str(read(d / name).get("tone") or "")
                if tone:
                    break
        if tone:
            out.append((d.name, tone))
    return out


def tone_problems(board: dict, date: str) -> list[str]:
    """The tone rotation and the first-frame hook (owner, November 13th, 2026). Look v2 boards only."""
    if not look_v2(board):
        return []
    look = cfg().get("look", {})
    tones = look.get("tones") or ["wonder", "explainer", "win", "watch", "people"]
    out = []
    tone = str(board.get("tone") or "")
    if tone not in tones:
        out.append(f"board.tone is {tone!r}; pick one of {tones}. The tone is how the story should leave a viewer")
    else:
        recent = recent_tones(date)
        if recent and recent[0][1] == tone:
            out.append(f"board.tone {tone!r} repeats the last edition ({recent[0][0]}). Rotate: find the {tone} story's "
                       "wonder, explainer, win or people angle, or pick another story")
        watch = sum(1 for _, t in recent if t == "watch") + (tone == "watch")
        if watch > int(look.get("watch_max_in_7", 2)):
            out.append(f"'watch' would be {watch} films in seven days; the cap is {look.get('watch_max_in_7', 2)}. "
                       "Lead with what is being built, solved or learned")
    hook = " ".join(str(board.get("hook") or "").split())
    if not hook:
        out.append("board.hook is missing. The first frame carries the film's question in at most "
                   f"{look.get('hook_words_max', 8)} words")
    else:
        n = len(hook.split())
        if n > int(look.get("hook_words_max", 8)):
            out.append(f"board.hook is {n} words; the cap is {look.get('hook_words_max', 8)}: {hook!r}")
        out += copy_problems("the hook", hook)
        if hook.lower().rstrip(".?!") == str(board.get("title") or "").lower().rstrip(".?!"):
            out.append("board.hook repeats the title. The hook is the question, the title is the answer")
    return out


# ------------------------------------------------------------------ look v3: art direction and variety

ART_PLATES = ("stencil", "ledger", "tag", "sign", "receipt", "blueprint", "index", "tape")
ART_TYPES = ("serif", "grotesk", "mono", "slab", "condensed")
ART_LIGHTS = ("noon", "golden", "overcast", "dusk", "night", "lamplit", "dawn", "fluorescent")
ART_TEXTURES = ("paper", "grain", "halftone", "none")
ART_PALETTE = ("paper", "ink", "accent", "accent2", "shade", "sky", "ground")
HEX = re.compile(r"^#[0-9a-fA-F]{6}$")
# a figure that counts up shows in-between values no source has and lands late (12-09: 0.9 s after its word)
COUNT_UP = re.compile(r"\b(counts? up|counting up|ticks? up|ticking up|rolls? up to|climbs? to|spins? up|tallies up|"
                      r"odometer|count-?up)\b", re.I)
FACE_WORDS = re.compile(r"\b(face|faces|eyes|smil\w*|grin\w*|frown\w*|mouth|wink\w*|cute|mascot)\b", re.I)
SOURCED = re.compile(r"\b(per|via|says|said)\b|·", re.I)
ROSTER_SPARE = {"hand", "hands", "crowd"}


def _rgb(hexcode: str) -> tuple[float, float, float]:
    return tuple(int(hexcode[i:i + 2], 16) / 255 for i in (1, 3, 5))


def _lum(hexcode: str) -> float:
    def lin(c):
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = (lin(c) for c in _rgb(hexcode))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a: str, b: str) -> float:
    la, lb = sorted((_lum(a), _lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def _hue(hexcode: str) -> tuple[float, float]:
    """(hue in degrees, saturation 0 to 1)"""
    import colorsys
    h, l, s = colorsys.rgb_to_hls(*_rgb(hexcode))
    return h * 360, s


def _hex(rgb: tuple[float, float, float]) -> str:
    return "#" + "".join(f"{max(0, min(255, round(c * 255))):02x}" for c in rgb)


def legible_accent(accent: str, back: str, want: float) -> str:
    """The accent moved in lightness only (its hue and saturation kept) until it reads at `want`:1
    on the background, by the smaller of the two moves: darker on a light background, lighter
    on a dark one."""
    import colorsys
    if contrast(accent, back) >= want:
        return accent
    h, l, s_ = colorsys.rgb_to_hls(*_rgb(accent))
    found = []
    for direction in (-1, 1):          # darker first: on light paper that is the nearer, and the asked-for, way
        x = l
        while 0.0 <= x <= 1.0:
            cand = _hex(colorsys.hls_to_rgb(h, x, s_))
            if contrast(cand, back) >= want:
                found.append((abs(x - l), cand))
                break
            x += 0.01 * direction
    return min(found)[1] if found else accent


def steer_board(board: dict) -> list[str]:
    """Corrections the board takes before anything is paid for, each with one right answer. The accent
    (and accent2) must read on the paper the coded drawings, labels and chips sit on, at
    accent_contrast_min: accents measured 1.99:1 on December 2nd, 3.33:1 on December 4th and 2.11:1
    on December 8th against their paper, and only ink on paper was checked."""
    notes = []
    art = board.get("art") if isinstance(board.get("art"), dict) else {}
    pal = art.get("palette") if isinstance(art.get("palette"), dict) else {}
    want = float(cfg()["film"].get("accent_contrast_min", 4.5))
    paper = str(pal.get("paper") or "")
    if not HEX.match(paper):
        return notes
    for key in ("accent", "accent2"):
        colour = str(pal.get(key) or "")
        if not HEX.match(colour) or contrast(colour, paper) >= want:
            continue
        fixed = legible_accent(colour, paper, want)
        if fixed != colour:
            pal[key] = fixed
            notes.append(f"art.palette.{key} {colour} read {contrast(colour, paper):.2f}:1 on the paper {paper}, so it "
                         f"is now {fixed} ({contrast(fixed, paper):.2f}:1), the same hue")
    return notes


def steer_and_save(board: dict) -> dict:
    notes = steer_board(board)
    if notes:
        write(board_path(), board)
        print("lean: the board was corrected before anything is paid for:\n    " + "\n    ".join(notes))
    return board


def art_problems(board: dict) -> list[str]:
    """Look v3 (owner, December 2nd, 2026): every film is art directed on its own, so no two days look alike
    and nothing is glass, candy or a gadget with a face. knowledge/craft/LOOK_V3.md is the blueprint."""
    out = []
    art = board.get("art")
    if not isinstance(art, dict):
        return ["board.art is missing. A look v3 film is art directed before it is boarded: world, palette, "
                "plate, type, light, texture, lead and signature_shot (knowledge/craft/LOOK_V3.md)"]
    if len(str(art.get("world") or "").split()) < 6:
        out.append("art.world needs one full sentence of where and when, as 'a Lubbock gin yard at first light in "
                   "October'")
    pal = art.get("palette") if isinstance(art.get("palette"), dict) else {}
    bad = [k for k in ART_PALETTE if not HEX.match(str(pal.get(k) or ""))]
    if bad:
        out.append(f"art.palette needs a #rrggbb colour for each of {list(ART_PALETTE)}; missing or malformed: {bad}")
    else:
        if contrast(pal["ink"], pal["paper"]) < 7.0:
            out.append(f"art.palette ink {pal['ink']} on paper {pal['paper']} is {contrast(pal['ink'], pal['paper']):.1f}:1. "
                       "Labels and captions need 7:1 or more")
        want = float(cfg()["film"].get("accent_contrast_min", 4.5))
        for key in ("accent", "accent2"):
            if contrast(legible_accent(pal[key], pal["paper"], want), pal["paper"]) < want:
                out.append(f"art.palette {key} {pal[key]} on the paper {pal['paper']} is "
                           f"{contrast(pal[key], pal['paper']):.2f}:1 and no lightness of that hue reaches {want}:1. "
                           "Pick another accent")
        if pal["ink"].lower() in ("#000000", "#111111"):
            out.append("art.palette ink is pure black. Pick the darkest colour of this world (a navy, an umber, a green)")
        sats = [_hue(pal[k])[1] for k in ART_PALETTE]
        if sum(1 for x in sats if x > 0.75) > 2:
            out.append("more than two palette colours are near full saturation. That is the old candy look. One "
                       "accent carries the colour, the rest are the world's own muted tones")
    for key, allowed in (("plate", ART_PLATES), ("type", ART_TYPES), ("light", ART_LIGHTS)):
        if art.get(key) not in allowed:
            out.append(f"art.{key} is {art.get(key)!r}; pick one of {list(allowed)}")
    if art.get("texture") is not None and art.get("texture") not in ART_TEXTURES:
        out.append(f"art.texture is {art.get('texture')!r}; pick one of {list(ART_TEXTURES)}")
    lead = art.get("lead") if isinstance(art.get("lead"), dict) else {}
    for key in ("name", "is", "stands_for"):
        if not str(lead.get(key) or "").strip():
            out.append(f"art.lead.{key} is missing. The lead is the one real object the film is remembered for "
                       "and what it stands for in the story")
    hero = board.get("hero") or {}
    for label, text in (("art.lead", " ".join(str(lead.get(k) or "") for k in ("name", "is"))),
                        ("board.hero", f"{hero.get('name', '')} {hero.get('why', '')}")):
        hit = FACE_WORDS.search(text)
        if hit:
            out.append(f"{label} gives a machine a {hit.group(0)!r}. In look v3 only people have faces. Draw the real "
                       "object and let a person react to it")
    shot = str(art.get("signature_shot") or "").strip()
    if not shot:
        out.append("art.signature_shot is missing: the one frame a viewer will remember, in a sentence")
    ask = " ".join(str(board.get("ask") or "").split())
    if not ask:
        out.append("board.ask is missing. The film ends on one specific question a Texan can answer in the "
                   "comments from their own life, as 'Would you let a drone pick your harvest day?'")
    else:
        if not ask.endswith("?"):
            out.append(f"board.ask must be a question: {ask!r}")
        if len(ask.split()) > 14:
            out.append(f"board.ask is {len(ask.split())} words; keep it to 14 or fewer: {ask!r}")
        if re.search(r"\b(what do you think|thoughts|let us know|comment below)\b", ask, re.I):
            out.append(f"board.ask is generic: {ask!r}. Ask the one thing this story makes a viewer want to answer")
        out += copy_problems("the ask", ask)
    scenes = board.get("scenes") or []
    if not any(s.get("mechanism") and s.get("visual_events") for s in scenes):
        out.append("no scene is marked \"mechanism\": true. One scene shows HOW the AI does its job (what goes in, "
                   "what it compares or counts, what comes out) as a drawn cutaway, in plain words")
    labels = [str(e.get("label") or "") for s in scenes for e in (s.get("visual_events") or []) if e.get("label")]
    sourced = [x for x in labels if SOURCED.search(x)]
    if labels and len(sourced) < 2:
        out.append(f"{len(sourced)} labels name their source. At least two of the film's numbers carry it, as "
                   "'1 IN 9 FLAGGED · PER UT HEALTH', so the film is sourced on screen")
    return out


def recent_boards(date: str, n: int = 2, runs: Path | None = None) -> list[tuple[str, dict]]:
    """(date, storyboard) for the last n shipped editions before `date`, newest first."""
    out = []
    for d in sorted((runs or REPO / "runs").glob("????-??-??"), reverse=True):
        if d.name >= date or not (d / "storyboard.json").is_file():
            continue
        try:
            out.append((d.name, read(d / "storyboard.json")))
        except (OSError, ValueError):
            continue
        if len(out) >= n:
            break
    return out


def _words(text: str) -> set[str]:
    stop = {"the", "a", "an", "of", "and", "with", "its", "his", "her", "their", "that", "this", "for", "on", "in"}
    return {w for w in re.findall(r"[a-z0-9']+", str(text).lower()) if w not in stop}


def _cast(board: dict) -> set[str]:
    return {str(c) for x in board.get("shots") or [] for c in (x.get("cast") or [])} - ROSTER_SPARE


def variety_problems(board: dict, date: str, runs: Path | None = None) -> list[str]:
    """No two days alike (owner, December 2nd, 2026: 'the same characters every single time. There's no real
    variety in between two days videos'). Held against the last two shipped films."""
    out = []
    past = recent_boards(date, 2, runs)
    if not past:
        return out
    art = board.get("art") if isinstance(board.get("art"), dict) else {}
    lead = art.get("lead") if isinstance(art.get("lead"), dict) else {}
    mine = _words(lead.get("name") or (board.get("hero") or {}).get("name") or "")
    for day, old in past:
        theirs = _words(((old.get("art") or {}).get("lead") or {}).get("name") or (old.get("hero") or {}).get("name") or "")
        if mine and theirs and len(mine & theirs) / len(mine | theirs) >= 0.5:
            out.append(f"the lead {lead.get('name') or (board.get('hero') or {}).get('name')!r} is the {day} film's "
                       "lead again. Lead with another object")
    again = sorted(_cast(board) & set().union(*(_cast(old) for _, old in past)))
    if len(again) > 1:
        out.append(f"{len(again)} cast ids were on screen in the last two films ({', '.join(again)}). The same id "
                   "draws the same person. Cast this story's own people as new role ids, as 'grower-ruiz' or "
                   "'nurse-okafor', with personFromSpec; at most one face may come back")
    day, last = past[0]
    old_art = last.get("art") if isinstance(last.get("art"), dict) else {}
    if old_art:
        for key in ("plate", "type", "light"):
            if art.get(key) and art.get(key) == old_art.get(key):
                out.append(f"art.{key} {art.get(key)!r} repeats the {day} film. Pick another, so tomorrow's film "
                           "does not look like yesterday's")
        a, b = str((art.get("palette") or {}).get("accent") or ""), str((old_art.get("palette") or {}).get("accent") or "")
        if HEX.match(a) and HEX.match(b):
            (ha, sa), (hb, sb) = _hue(a), _hue(b)
            gap = min(abs(ha - hb), 360 - abs(ha - hb))
            if gap < 40 and min(sa, sb) > 0.25:
                out.append(f"art.palette accent {a} sits {gap:.0f} degrees of hue from the {day} film's {b}. Move "
                           "the accent at least 40 degrees round the wheel")
    if str(board.get("episode") or "") and any(str(old.get("episode") or "") == str(board.get("episode")) for _, old in past):
        out.append(f"episode {board.get('episode')!r} was already used. Each film draws its own episode")
    return out


# ------------------------------------------------------------------ music rotation
#
# Owner, December 5th, 2026: "I do want you to start rotating fresh tracks and no two posts ever
# should use like the same track back to back." Films leaned on three favourites and could match
# the deck Reel the Docket posted the same morning. scripts/music_rotation.py is the one rotation
# both Texas repositories carry: the film may not use a track the Docket's deck or roundup Reels
# own next to its date, or the track of the film before it, and the freshest allowed come first.

def released_film_tracks(before: str) -> dict[str, str]:
    """date -> bed track of every film released before this edition."""
    out = {}
    for board in sorted((REPO / "runs").glob("*/storyboard.json")):
        date = board.parent.name
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date) or date >= before:
            continue
        try:
            music_spec = read(board).get("music") or {}
        except Exception:
            continue
        if music_spec.get("track") and music_spec.get("played") != "lyria":
            out[date] = str(music_spec["track"])
    return out


def lyria_turn(date) -> bool:
    """Owner, December 6th, 2026, on the first Lyria beat: "it's approved. I don't want to use it for
    every single post". scripts/music_rotation.py gives the film about one day in three (never two
    films in a row, never the deck Reel's day); on that day the film plays a fresh beat made for it
    alone, with no credit, and its rotation track waits as the fallback."""
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(date or "")):
        return False
    sys.path.insert(0, str(REPO / "scripts"))
    import music_rotation
    return music_rotation.lyria_turn("film", str(date))


def film_track_choices(date: str) -> tuple[list[str], dict[str, str], dict[str, dict]]:
    sys.path.insert(0, str(REPO / "scripts"))
    import music
    import music_rotation
    ready = {t["id"]: t for t in music.usable(music.load())}
    allowed, blocked = music_rotation.film_choices(date, list(ready), released_film_tracks(date))
    return allowed, blocked, ready


def rotation_problem(board: dict, date: str) -> str | None:
    track = (board.get("music") or {}).get("track")
    if not track or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(date or "")):
        return None
    allowed, blocked, _ = film_track_choices(date)
    if not allowed or track in allowed:
        return None
    why = blocked.get(track, "not a ready track")
    return (f"music.track {track!r} repeats a nearby Texas post ({why}). Pick one of these, freshest "
            f"first, by the film's mood: {', '.join(allowed)}")


def rotate_music(board: dict, date: str) -> tuple[dict, str | None]:
    """The safety net behind the board check: never let a repeated bed reach the mix or the credit."""
    track = (board.get("music") or {}).get("track")
    if not track or not rotation_problem(board, date):
        return board, None
    allowed, _, ready = film_track_choices(date)
    want = {str(m).lower() for m in (ready.get(track) or {}).get("moods", [])}
    pool = [t for t in allowed if "archival" not in ready[t].get("moods", []) or "archival" in want] or allowed
    pick = max(pool, key=lambda t: (len(want & {str(m).lower() for m in ready[t].get("moods", [])}),
                                    -pool.index(t)))
    music_spec = {k: v for k, v in board["music"].items() if k != "gap_db"}
    music_spec["track"] = pick
    return {**board, "music": music_spec}, f"music: {track!r} repeated a nearby Texas post, so the bed is {pick!r}"


def _library():
    import library  # scripts/library.py, the Texas library painted once
    return library


def stage_library_problems() -> list[str]:
    """The stage draws the painted library (scripts/library.py): it must be on disk before a frame is drawn."""
    lib = _library()
    if not lib.catalog_path(lib.cfg()).is_file():
        return ["the stage draws the painted library and it is not here. Run `library.py --fetch` first"]
    return []


def board_problems(board: dict, date: str) -> tuple[list[str], list[str]]:
    hard, soft = [], []
    rotation = rotation_problem(board, date)
    if rotation:
        hard.append(rotation)
    limits = cfg()["film"]
    if board.get("date") != date:
        hard.append(f"board.date is {board.get('date')!r}; this run is {date}")
    for key in ("title", "topic", "beat", "episode"):
        if not str(board.get(key) or "").strip():
            hard.append(f"board.{key} is missing")
    hard += copy_problems("the title", str(board.get("title") or ""))
    registry = (ENGINE / "src" / "daily" / "registry.tsx").read_text(encoding="utf-8")
    if board.get("episode") and f"'{board['episode']}'" not in registry:
        soft.append(f"episode {board['episode']!r} is not in video-engine/src/daily/registry.tsx yet")
    scenes = board.get("scenes") or []
    if not scenes:
        hard.append("the board has no scenes")
    claims = {}
    claims_file = OUT / "claims.json"
    if claims_file.is_file():
        data = read(claims_file)
        rows = data.get("claims", data) if isinstance(data, dict) else data
        claims = {str(c.get("id")): c for c in rows if isinstance(c, dict)}
    else:
        hard.append("out/dispatch/claims.json is missing. Every narrated fact traces to a fetched source.")
    known, ids = regions(), set()
    for i, s in enumerate(scenes):
        sid = str(s.get("id") or "")
        if not sid or sid in ids:
            hard.append(f"scene {i + 1} has a missing or repeated id")
        ids.add(sid)
        if s.get("region") not in known:
            hard.append(f"{sid}: region {s.get('region')!r} has no place plate. Use one of {sorted(known)}")
        if not str(s.get("county") or "").strip():
            hard.append(f"{sid}: county is missing")
        vo = str(s.get("vo") or "").strip()
        if not vo:
            hard.append(f"{sid}: no narration (vo)")
        hard += copy_problems(f"{sid} narration", vo)
        if re.match(r"^(And|But)\b", vo):
            hard.append(f"{sid}: narration opens with And or But")
        named = [str(c) for c in (s.get("vo_claims") or [])]
        if vo and not named:
            hard.append(f"{sid}: narration names no claim ids (vo_claims)")
        for cid in named:
            claim = claims.get(cid)
            if claims and not claim:
                hard.append(f"{sid}: claim {cid} is not in claims.json")
            elif claim and not (str(claim.get("url") or "").startswith("http") and str(claim.get("quote") or "").strip()):
                hard.append(f"claim {cid} needs a fetched url and the verbatim quote it rests on")
    if stage_on(board):
        hard += stage_library_problems()
    if stage_on(board) and board.get("shots"):
        hard.append("a stage film's shots are planned AFTER the voice, line by line, in out/dispatch/shot_plan.json "
                    "(`lean.py plan`). Take `shots` off the board")
    shot_ids = set()
    for shot in board.get("shots") or []:
        if shot.get("scene_id") not in ids:
            hard.append(f"shot {shot.get('id')}: scene_id {shot.get('scene_id')!r} is not a scene")
        if shot.get("id") in shot_ids:
            hard.append(f"shot id {shot.get('id')} repeats")
        shot_ids.add(shot.get("id"))
        if shot.get("framing") not in ("wide", "medium", "close", "detail", "overhead", "split"):
            hard.append(f"shot {shot.get('id')}: framing must be wide, medium, close, detail, overhead or split")
        if not str(shot.get("view") or "").strip():
            hard.append(f"shot {shot.get('id')}: view is missing")
        if shot.get("rig") is not None:
            hard.append(f"shot {shot.get('id')}: the slide rig (look3/Rig.tsx) is retired. Whole pictures sliding in and "
                        "swapping pose on a timer is a slideshow. Plan the shot on the stage after the voice "
                        "(`lean.py plan`, scripts/shot_plan.py)")
    words = len(script_of(board).split())
    lo, hi = limits["words_min"], limits["words_max"]
    if words and not lo <= words <= hi:
        hard.append(f"the narration is {words} words; the band is {lo} to {hi}. Add story or cut it, never pad")
    hard += plan_problems(board, limits, words, shots=not stage_on(board))
    hard += tone_problems(board, date)
    if look_v3(board):
        hard += art_problems(board) + variety_problems(board, date)
    if look_v3(board) and painted_today(date):
        import paint
        try:
            hard += paint.board_problems(board)
        except paint.Problem as exc:
            hard.append(str(exc))
    soft += script_notes(board)
    if not str(board.get("credits") or "").strip():
        soft.append("board.credits is empty. Sources and illustration credit go in the post caption "
                    "(credits.txt). The film has no end card (playbook L1).")
    try:
        entities = ",".join(board.get("entities") or [])
        if entities:
            proc = subprocess.run([PY, "scripts/dedupe.py", "check", "--entities", entities, "--today", date],
                                  cwd=REPO, capture_output=True, text=True)
            if proc.returncode == 1:
                soft.append("dedupe: " + proc.stdout.strip()[:240])
    except OSError:
        pass
    return hard, soft


def plan_problems(board: dict, limits: dict, words: int, shots: bool = True) -> list[str]:
    """The film on paper, held to the density the sibling Alaska films actually have.

    Every fault here is found before a voice is paid for or a frame is drawn, which is the cheapest
    place a thin film can be caught. The first Texas daily film was thin in exactly these ways."""
    out = []
    treatment = board.get("treatment") or {}
    for key in ("logline", "cold_open", "turn", "button"):
        if not str(treatment.get(key) or "").strip():
            out.append(f"treatment.{key} is missing. The film is pitched and chosen before it is boarded")
    hero = board.get("hero") or {}
    if not str(hero.get("name") or "").strip() or not str(hero.get("why") or "").strip():
        out.append("board.hero needs a name and a why: the ONE fresh drawing this film will be remembered for")
    through = board.get("throughline") or {}
    states = through.get("states") or []
    scene_ids = {s.get("id") for s in board.get("scenes") or []}
    if not str(through.get("object") or "").strip() or len(states) < limits["throughline_states_min"]:
        out.append(f"board.throughline needs one object and at least {limits['throughline_states_min']} states, "
                   "each in a named scene. It is on screen by the second scene and its last state is the button")
    elif any(st.get("scene_id") not in scene_ids or not str(st.get("state") or "").strip() for st in states):
        out.append("every throughline state names a real scene_id and says what the object looks like there")
    events = [(s.get("id"), e) for s in board.get("scenes") or [] for e in (s.get("visual_events") or [])]
    seconds = int(words / float(limits.get("words_per_second", 3.0)))
    need = max(1, -(-seconds // int(limits["beat_gap_s"])))
    if len(events) < need:
        out.append(f"{len(events)} beats for about {seconds} seconds. A new picture lands at least every "
                   f"{limits['beat_gap_s']:.0f} seconds, so this film needs {need} or more")
    labels = 0
    for sid, e in events:
        draw = e.get("draw") or {}
        if not str(draw.get("subject") or "").strip() or not str(draw.get("action") or "").strip():
            out.append(f"{sid} beat {e.get('id')}: draw needs a subject and an action, as 'X does Y'. "
                       "'A map is shown' is not a beat")
        # A sound is optional (PLAYBOOK A6: four to eight designed effects in 45 seconds, never one per
        # beat). Films carried 33 to 86 effects when every beat had to land with one.
        sound = str(e.get("sound") or "").strip()
        if sound and not (REPO / (sound if "/" in sound else f"assets/sfx/{sound.removesuffix('.wav')}.wav")).is_file():
            out.append(f"{sid} beat {e.get('id')}: sound {sound!r} is not in assets/sfx/. `ls assets/sfx` lists them")
        action = f"{draw.get('action', '')} {e.get('label', '')}"
        if COUNT_UP.search(action):
            out.append(f"{sid} beat {e.get('id')}: {COUNT_UP.search(action).group(0)!r}. A figure from a claim lands at its "
                       "quoted value on the word that says it, never counting up through numbers no source has. "
                       "Stamp, pop or fill it on the word")
        label = str(e.get("label") or "").strip()
        if label:
            labels += 1
            claim, _, source = label.partition("\u00b7")    # look v3 plates set "CLAIM \u00b7 PER SOURCE" on two lines
            if len(claim.strip()) > limits["label_chars_max"]:
                out.append(f"label {label!r} is over {limits['label_chars_max']} characters")
            if len(source.strip()) > 24:
                out.append(f"label {label!r}: the source after the dot is over 24 characters")
            out += copy_problems("a label", label)
    painted = painted_today(str(board.get("date") or ""))
    # A painted film tells its story in faces, not words on screen (knowledge/craft/PAINTED.md): the
    # study's one flop printed its moral on the picture. It keeps its two sourced labels (art_problems).
    if events and labels < len(events) / 2 and not painted:
        out.append(f"{labels} of {len(events)} beats carry a label. At least half do: the number, name or date "
                   "the narration just said, so a muted viewer can follow")
    for s in board.get("scenes") or []:
        if not s.get("visual_events"):
            out.append(f"{s.get('id')}: a scene with no beat is a held slide")
    if not shots:            # a stage film's shots are held to these floors in its shot plan (shot_plan.py)
        return out
    shots = board.get("shots") or []
    shots_min = limits["shots_min"]
    if painted:
        import paint
        shots_min = max(shots_min, int(paint.cfg().get("shots_min", shots_min)))
    if len(shots) < shots_min:
        out.append(f"{len(shots)} shots; this film needs at least {shots_min}"
                   + (", a new picture every two to three seconds" if painted else ""))
    views = {x.get("view") for x in shots}
    if len(views) < limits["views_min"]:
        out.append(f"{len(views)} distinct views; this film needs at least {limits['views_min']}")
    uses: dict[str, int] = {}
    for x in shots:
        uses[x.get("view", "")] = uses.get(x.get("view", ""), 0) + 1
    again = sorted(f"{v} x{n}" for v, n in uses.items() if n > 2)
    if again:
        out.append("a view may appear twice. These appear more: " + ", ".join(again))
    cast = sum(1 for x in shots if x.get("cast"))
    if shots and cast / len(shots) < limits["cast_share_min"]:
        out.append(f"{cast} of {len(shots)} shots name a person or character in `cast`. At least half do. This show "
                   "is somebody using a tool at work, and a film with no one in it has no one to care about")
    return out


def cmd_script(a) -> int:
    board = load_board()
    text = script_of(board)
    (OUT / "vo_script.txt").write_text(text + "\n", encoding="utf-8")
    print(f"lean: wrote out/dispatch/vo_script.txt, {len(text.split())} words, {len(board['scenes'])} scenes")
    return 0


# ------------------------------------------------------------------ the script pass (before any voice is paid for)
#
# The voice used to be locked before any panel saw the film, so the panel's story notes (a tense that
# drifts, a filler line, no date, no next step, the payoff buried before the numbers) came back after
# the take was paid for and were refused twelve times on December 9th alone. They are steered here,
# on paper, where a rewrite costs nothing. These notes never stop a run: a line that trips one is
# rewritten once in the script pass and the run goes on to the voice.

MONTHS = ("January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
          "November", "December")
DATED = re.compile(r"\b(" + "|".join(MONTHS) + r"|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|"
                   r"today|yesterday|tomorrow|tonight|this (week|month|morning|fall|spring|summer|winter|year)|"
                   r"last (week|month|year)|(19|20)\d\d)\b", re.I)
NEXT_STEP = re.compile(r"\b(next|will|starts?|begins?|deadline|vote|votes|hearing|due|launch(es)?|rolls? out|"
                       r"expands?|goes live|plans? to|scheduled|is set to|comes up|takes effect|opens|decides?)\b", re.I)
FIGURE_WORDS = re.compile(r"\b(hundred|thousand|million|billion|percent|dozen|twenty|thirty|forty|fifty|sixty|seventy|"
                          r"eighty|ninety)\b", re.I)
NUMBER = re.compile(r"(?<![\w-])\$?\d[\d,.]*(%|[a-z]+)?", re.I)
PREVIEW = re.compile(r"^(the (catch|twist|result|problem|answer|kicker|upshot|point|stakes|big one)|so what|why|wait|"
                     r"here'?s (why|how|the thing)|think about it|ready)\W*$", re.I)


def has_figure(sentence: str) -> bool:
    """A quantity, not a date or a road: '4,000', '37%', 'forty'. 'January 12th', '2027' and 'I-45' are not."""
    for m in NUMBER.finditer(sentence):
        tok, unit = m.group(0), (m.group(1) or "").lower()
        if unit in ("st", "nd", "rd", "th") or re.fullmatch(r"(19|20)\d\d", tok):
            continue
        return True
    return bool(FIGURE_WORDS.search(sentence))
FILLER = re.compile(r"\b(here'?s the thing|here'?s why|here'?s how|let'?s dive|let'?s break|stay tuned|think about that|"
                    r"let that sink in|time will tell|that'?s not all|it'?s a big deal|this is huge|buckle up|"
                    r"you won'?t believe|make no mistake|the bottom line|at the end of the day|game[- ]changer|"
                    r"and that matters|that matters|it matters|the stakes are high)\b", re.I)


def sentences(text: str) -> list[str]:
    return [x.strip() for x in re.split(r"(?<=[.?!])\s+", " ".join(text.split())) if x.strip()]


def script_notes(board: dict) -> list[str]:
    """The panel's story notes, as steering for the writer before the voice. Never a refusal."""
    lines = sentences(script_of(board))
    if not lines:
        return []
    out = []
    if not any(DATED.search(x) for x in lines):
        out.append("script: no line carries a date. One line says when this happened or happens, as "
                   "'On December 9th, the board voted' (the rubric's story axis asks for a dated actor)")
    if not any(NEXT_STEP.search(x) for x in lines[1:]):
        out.append("script: no line says what happens next. One concrete next step closes the story: who does what, "
                   "and when, from the claims")
    numeric = [i for i, x in enumerate(lines) if has_figure(x)]
    if numeric and numeric[-1] == len(lines) - 1:
        out.append(f"script: the film ends on a figure ({lines[-1]!r}). The numbers set up the turn, and the turn or "
                   "payoff comes after them as the last line")
    for x in lines:
        hit = FILLER.search(x)
        if hit:
            out.append(f"script: {x!r} is a filler line ({hit.group(0)!r}). Cut it or replace it with a fact")
        elif PREVIEW.match(x):
            out.append(f"script: {x!r} previews instead of telling. Every sentence carries one new fact (PLAYBOOK S4)")
    return out


def word_budget() -> tuple[int, int, int]:
    """(words_min, words_max, wpm) for the film's length band read at the voice's target pace."""
    film, voice = cfg()["film"], cfg()["voice"]
    wpm = int(voice.get("wpm_target", 170))
    lo = max(int(film["words_min"]), int(round(float(film["seconds_min"]) * wpm / 60)))
    hi = min(int(film["words_max"]), int(round(float(film["seconds_max"]) * wpm / 60)))
    return lo, max(lo, hi), wpm


def story_repeats(path: Path | None = None) -> list[str]:
    """TEXAS_STANDARD section 3's story findings (claims, the line never shown, the ending), read at run time."""
    path = path or REPO / "knowledge" / "craft" / "TEXAS_STANDARD.md"
    if not path.is_file():
        return []
    text = path.read_text(encoding="utf-8")
    out = []
    for block in re.split(r"\n(?=### )", text):
        head = block.splitlines()[0] if block.startswith("### ") else ""
        if head and re.search(r"claims|payoff|ending|the line|story|said", head, re.I):
            plan = re.search(r"\*\*Plan it out:\*\*\s*(.+)", block)
            out.append(head.removeprefix("### ").strip() + (f". {plan.group(1).strip()}" if plan else ""))
    return out


def script_brief(board: dict) -> str:
    """What the writer and the one script critic are given: the rubric's story and hook axes (read from
    the rubric, never copied), the standard's story repeats, the word budget and the current notes."""
    import yaml
    axes = yaml.safe_load((REPO / "config" / "dispatch_rubric.yaml").read_text(encoding="utf-8"))["rubric"]["axes"]
    lo, hi, wpm = word_budget()
    words = len(script_of(board).split())
    parts = ["# THE SCRIPT PASS", "",
             "The panel grades the film on these axes. The script is written to them before a voice is paid for.", ""]
    for name in ("hook", "story", "voice"):
        ax = axes.get(name) or {}
        parts.append(f"## {name} (weight {ax.get('weight')})")
        parts.append(" ".join(str(ax.get("asks") or "").split()))
        parts.append("")
    parts.append("## What the judges keep finding in the story (knowledge/craft/TEXAS_STANDARD.md section 3)")
    parts += [f"- {x}" for x in story_repeats()] or ["- (none recorded)"]
    parts += ["", "## The rules the script is checked against before the voice",
              "- one line carries a date (month and day, as 'December 9th')",
              "- one line says the concrete next step: who does what, and when",
              "- the turn or payoff comes after the numbers, and the film ends on it, not on a figure",
              "- no filler line: every sentence carries one new fact",
              "- one tense for the story's events, kept from first line to last",
              f"- the word budget: {lo} to {hi} words, the length band read at {wpm} words a minute. "
              f"This script is {words} words",
              "", "## Notes on this script now"]
    parts += [f"- {x.removeprefix('script: ')}" for x in script_notes(board)] or ["- none"]
    return "\n".join(parts) + "\n"


def cmd_script_pass(a) -> int:
    """Write out/dispatch/script_brief.md for the writer and the script critic, and print it. Exit 0 always."""
    board = load_board()
    text = script_brief(board)
    (OUT / "script_brief.md").write_text(text, encoding="utf-8")
    print(text)
    print("lean: wrote out/dispatch/script_brief.md. One critic round, the rewrites into board.json, then "
          "`lean.py check --board` and `lean.py voice`. These notes never stop the run.")
    return 0


# ------------------------------------------------------------------ voice

def lead_s() -> float:
    """Silence placed ahead of the take, so its first word lands at voice_lead_s (playbook H2:
    the first word by 0.3 s). A take that already opens on a breath of silence gets less."""
    want = float(cfg()["film"]["voice_lead_s"])
    if not (OUT / "vo.wav").is_file():
        return want
    import numpy as np
    x, rate = _mixlib().read_wav(OUT / "vo.wav")
    win = max(1, int(0.01 * rate))
    k = len(x) // win
    if k == 0:
        return want
    level = 20 * np.log10(np.sqrt((x[:k * win].reshape(k, win) ** 2).mean(axis=1)) + 1e-9)
    loud = np.where(level > -40.0)[0]
    onset = float(loud[0] * win / rate) if len(loud) else 0.0
    return round(max(0.0, want - onset), 3)


# lean.py voice exits with this when Gemini refused for credits or rate: the run parks, never blocks.
VOICE_PARK = 75


def local_transcript(wav: Path) -> str:
    """A verbatim transcript of a voice take made on this machine, with no paid call.

    The recognizer is the aligner's own pinned whisper model. It hears a long take as one
    stream and can drop or swap a word at a phrase seam, so the take is cut at its pauses and
    each phrase is heard alone with the room tone around it."""
    import tempfile
    import wave as wavemod
    sys.path.insert(0, str(REPO / "scripts"))
    import numpy as np
    import vo_align
    model = vo_align.alignment_model()
    exe = shutil.which("whisper-cli") or str(Path.home() / ".cache" / "texas-ai-dispatch" / "bin" / "whisper-cli")
    if not model.is_file() or not Path(exe).is_file():
        raise Problem("the local recognizer is not provisioned (whisper-cli and its model). Run "
                      "scripts/cloud_bootstrap.py --install, or pay for a new take.")
    x, rate = vo_align.read_wav(wav)
    runs = vo_align.speech_runs(x, rate)
    chunks: list[list[float]] = []
    for a0, b0 in runs:
        if chunks and a0 - chunks[-1][1] < 0.45:
            chunks[-1][1] = b0
        else:
            chunks.append([a0, b0])
    pieces = []
    with tempfile.TemporaryDirectory() as td:
        for i, (a0, b0) in enumerate(chunks):
            lo, hi = max(0, int((a0 - 0.30) * rate)), min(len(x), int((b0 + 0.30) * rate))
            seg = x[lo:hi]
            k = rate // 16000
            if rate % 16000 or k < 1:
                raise Problem(f"the saved take is {rate} Hz and must be a multiple of 16000")
            seg = seg[: len(seg) // k * k].reshape(-1, k).mean(axis=1)
            pad = np.zeros(int(0.6 * 16000))
            seg = np.concatenate([pad, seg, pad])
            path = Path(td) / f"c{i:02d}.wav"
            with wavemod.open(str(path), "wb") as w:
                w.setnchannels(1)
                w.setsampwidth(2)
                w.setframerate(16000)
                w.writeframes((np.clip(seg, -1, 1) * 32767).astype("<i2").tobytes())
            proc = subprocess.run([exe, "-m", str(model), "-f", str(path), "-l", "en", "-nt", "-np", "-bs", "5"],
                                  capture_output=True, text=True)
            if proc.returncode != 0:
                raise Problem(f"whisper-cli failed on phrase {i}: {(proc.stderr or proc.stdout)[-400:]}")
            text = " ".join(line.strip() for line in proc.stdout.splitlines() if line.strip())
            pieces.append(re.sub(r"\s+", " ", text).strip())
    return " ".join(p for p in pieces if p)


def lock_saved_take(a, board: dict) -> int:
    """`voice --take PATH`: lock a voice that was already paid for, with no call to Gemini.

    Owner, December 9th, 2026: "Reuse any paid Gemini output already saved before paying for new
    output." A take restored from the paid-assets branch goes through the same grade as a fresh
    one: measured here, heard by the local recognizer, and held to the script by the verbatim
    soundcheck. If it does not say the script, it is refused and nothing is locked."""
    sys.path.insert(0, str(REPO / "scripts"))
    import vo_synth_gemini as synth
    src = Path(a.take).expanduser().resolve()
    if not src.is_file():
        raise Problem(f"--take {src} does not exist")
    takes = OUT / "takes" / "saved1"
    takes.mkdir(parents=True, exist_ok=True)
    wav = takes / "take1.wav"
    shutil.copyfile(src, wav)
    import vo_align
    x, rate = vo_align.read_wav(wav)
    print(f"lean: locking the saved take {src.name} ({len(x) / rate:.2f} s). No Gemini call.")
    transcript = local_transcript(wav)
    print("lean: heard: " + transcript)
    entry = {"id": "take1", "model": "saved paid take", "voice": "saved", "wav": str(wav),
             **synth.measure(x, rate), "transcript": transcript, "source": str(src)}
    write(takes / "takes.json", [entry])
    script = (OUT / "vo_script.txt").read_text(encoding="utf-8")
    est = len(script.split()) / 2.3 + 8
    proc = run([PY, "scripts/vo_soundcheck.py", "--takes", takes / "takes.json", "--script",
                OUT / "vo_script.txt", "--cut", f"{est:.1f}"], check=False)
    if proc.returncode != 0 or not re.search(r"chose (take\d+)", proc.stdout):
        raise Problem("the saved take does not pass the verbatim soundcheck against today's script, so it "
                      "is not locked. Fix the board's narration to what the take says, or pay for a new take.")
    shutil.copyfile(wav, OUT / "vo.wav")
    align()
    if stage_on(board):
        (OUT / "shot_plan.json").unlink(missing_ok=True)
        print("lean: THE VOICE IS LOCKED (saved paid take). Now the picture, line by line: run `lean.py plan`, "
              "fill out/dispatch/shot_plan.json, then `lean.py check --plan` and `lean.py time`.")
        return 0
    return cmd_time(a)



def cmd_voice(a) -> int:
    date = marker()["date"]
    board = steer_and_save(load_board())
    hard, _ = board_problems(board, date)
    if hard:
        raise Problem("fix the board before paying for a voice:\n  " + "\n  ".join(hard))
    cmd_script(a)
    if getattr(a, "take", None):
        return lock_saved_take(a, board)
    backup = bool(getattr(a, "backup", False))
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key and not backup:
        raise Problem("GEMINI_API_KEY is not set in this environment. That is a HARD BLOCKER: "
                      "say so plainly in the run report. No silent film ships.")
    sys.path.insert(0, str(REPO / "scripts"))
    import vo_synth_gemini as synth
    import yaml
    # The daily lane pays for a call by making it. No ledger stands between the script and the voice.
    synth.budgeted_api = lambda url, payload, k, state, note: synth.call_api(url, payload, k)
    voice = yaml.safe_load((REPO / "config" / "voices.yaml").read_text(encoding="utf-8"))["voice"]["name"]
    script = (OUT / "vo_script.txt").read_text(encoding="utf-8")
    plan = read(OUT / "vo_direction.json") if (OUT / "vo_direction.json").is_file() else {}
    synth.LAST_REFUSAL = None

    def take(direction: dict, tag: str) -> Path | None:
        for attempt in range(1, int(cfg()["voice"]["max_attempts"]) + 1):
            takes = OUT / "takes" / f"{'backup' if backup else tag}{attempt}"
            takes.mkdir(parents=True, exist_ok=True)
            if backup:
                import vo_backup
                print(f"lean: BACKUP voice attempt {attempt} (Gemini refused the whole day)")
                code = vo_backup.run(script, takes, a.takes)
            else:
                print(f"lean: voice attempt {attempt} ({voice})")
                code = synth.run(script, direction, takes, a.takes, voice, key, OUT / "lean_voice_state.json",
                                 evidence_dir=None)
            if code != 0:
                if not backup and synth.LAST_REFUSAL == 402:
                    break                       # depleted credits: another call is refused the same way
                continue
            est = len(script.split()) / 2.3 + 8      # generous: the soundcheck refuses a take that overruns it
            proc = run([PY, "scripts/vo_soundcheck.py", "--takes", takes / "takes.json", "--script",
                        OUT / "vo_script.txt", "--cut", f"{est:.1f}"], check=False)
            found = re.search(r"chose (take\d+)", proc.stdout)
            if proc.returncode == 0 and found:
                return takes / f"{found.group(1)}.wav"
            print("lean: the soundcheck refused that take (wrong words, or a tag read aloud). Trying again.")
        return None

    chosen = take(plan, "try")
    if not chosen and not backup and synth.LAST_REFUSAL in (402, 429):
        # Owner, December 8th, 2026: a film blocked by credits goes out once they are back, and the
        # same day with the backup voice if they never come back. Waiting costs nothing: the run
        # parks and the routine's later firings try again (scripts/voice_wait.py).
        print(f"\nlean voice: GEMINI REFUSED THE VOICE (HTTP {synth.LAST_REFUSAL}, "
              f"{'prepaid credits are depleted' if synth.LAST_REFUSAL == 402 else 'rate limited'}). "
              "This is not a blocker. Run `python3 scripts/voice_wait.py park`, then end the run "
              "with a one-line report. The routine's later firings retry the voice and, at the "
              "day's last try, record the backup voice, then finish this same film.", file=sys.stderr)
        return VOICE_PARK
    if not chosen:
        raise Problem("no take passed the verbatim soundcheck. Read the soundcheck output above, "
                      "rewrite the line it stumbles on in board.json (spell out the hard token), and "
                      "run `lean.py voice` again. If Gemini itself is erroring on every call, that is "
                      "an API outage: wait ten minutes inside one command and retry before calling it a blocker.")
    shutil.copyfile(chosen, OUT / "vo.wav")
    align()
    if not backup:
        retake_for_pace(plan, take)
    if stage_on(board):
        (OUT / "shot_plan.json").unlink(missing_ok=True)   # a plan belongs to one voice
        print("lean: THE VOICE IS LOCKED. Now the picture, line by line: run `lean.py plan`, fill "
              "out/dispatch/shot_plan.json, then `lean.py check --plan` and `lean.py time`.")
        return 0
    return cmd_time(a)


def pace(words: list[dict]) -> tuple[float, float]:
    """(words a minute over the speech span, the longest gap between two words) from words.json."""
    ws = sorted((w for w in words if float(w.get("end", 0)) >= float(w.get("start", 0))), key=lambda w: float(w["start"]))
    if len(ws) < 2:
        return 0.0, 0.0
    span = float(ws[-1]["end"]) - float(ws[0]["start"])
    gap = max(float(b["start"]) - float(a["end"]) for a, b in zip(ws, ws[1:]))
    return (len(ws) / span * 60.0 if span > 0 else 0.0), max(0.0, gap)


def pace_miss(words: list[dict]) -> float:
    """How far a read is outside PLAYBOOK A11 (wpm band and longest gap), 0 when inside."""
    v = cfg()["voice"]
    wpm, gap = pace(words)
    lo, hi, most = float(v.get("wpm_min", 160)), float(v.get("wpm_max", 185)), float(v.get("pause_max_s", 1.2))
    return max(0.0, lo - wpm) + max(0.0, wpm - hi) + 20.0 * max(0.0, gap - most)


def pace_note(words: list[dict]) -> str:
    v = cfg()["voice"]
    wpm, gap = pace(words)
    target = int(v.get("wpm_target", 170))
    if wpm > float(v.get("wpm_max", 185)):
        return (f"Pace: the last read ran {wpm:.0f} words a minute, rushed. Read this one at about {target} words a "
                "minute, still brisk, every word landing.")
    return (f"Pace: the last read ran {wpm:.0f} words a minute"
            + (f" with a {gap:.1f} second gap between two lines" if gap > float(v.get("pause_max_s", 1.2)) else "")
            + f". Read this one at about {target} words a minute, brisk and conversational, like telling a friend "
            "the news, each sentence following the last closely.")


def retake_for_pace(plan: dict, take) -> None:
    """PLAYBOOK A11, 160 to 185 words a minute (words.json measured 130 to 177 to December 9th, seven of
    eleven slow). A take outside the band is taken ONCE more with a brisker director's note, and the
    better of the two reads is kept. Never a time-stretch (CLAUDE.md). Never a stop: a refused retake
    keeps the first take."""
    words = read(OUT / "words.json")["words"]
    miss = pace_miss(words)
    wpm, gap = pace(words)
    record = {"first": {"wpm": round(wpm, 1), "longest_gap_s": round(gap, 2)}, "band": [
        cfg()["voice"].get("wpm_min", 160), cfg()["voice"].get("wpm_max", 185)]}
    if miss <= 0:
        print(f"lean: the read is {wpm:.0f} words a minute, longest gap {gap:.1f}s. Inside the band.")
        write(OUT / "voice_pace.json", {**record, "kept": "first"})
        return
    note = pace_note(words)
    print(f"lean: the read is {wpm:.0f} words a minute, longest gap {gap:.1f}s, outside PLAYBOOK A11. One retake: {note}")
    keep = OUT / "takes" / "pace_first"
    keep.mkdir(parents=True, exist_ok=True)
    for name in ("vo.wav", "words.json", "captions.json"):
        shutil.copyfile(OUT / name, keep / name)
    direction = {**plan, "overall": (str(plan.get("overall") or "") + " " + note).strip()}
    try:
        second = take(direction, "pace")
    except Problem as exc:
        print(f"lean: the pace retake failed ({str(exc)[:160]}), so the first take stands.")
        second = None
    if second is None:
        write(OUT / "voice_pace.json", {**record, "kept": "first", "retake": "refused"})
        return
    shutil.copyfile(second, OUT / "vo.wav")
    try:
        align()
        words2 = read(OUT / "words.json")["words"]
    except Problem as exc:
        print(f"lean: the retake would not align ({str(exc)[:160]}), so the first take stands.")
        words2 = None
    if words2 is None or pace_miss(words2) >= miss:
        for name in ("vo.wav", "words.json", "captions.json"):
            shutil.copyfile(keep / name, OUT / name)
        kept = "first"
    else:
        kept = "retake"
    wpm2, gap2 = pace(words2) if words2 else (0.0, 0.0)
    write(OUT / "voice_pace.json", {**record, "retake": {"wpm": round(wpm2, 1), "longest_gap_s": round(gap2, 2)},
                                    "kept": kept})
    print(f"lean: the retake read {wpm2:.0f} words a minute. The {kept} take is locked.")


def cmd_plan(a) -> int:
    """After the voice: one row per voice line, its exact words and times, shots to fill."""
    marker()
    import shot_plan
    path = OUT / "shot_plan.json"
    for name in ("words.json", "captions.json"):
        if not (OUT / name).is_file():
            raise Problem(f"out/dispatch/{name} is missing. The voice comes first: run `lean.py voice`.")
    words = read(OUT / "words.json")["words"]
    cues = read(OUT / "captions.json")["cues"]
    try:
        fresh = shot_plan.scaffold(OUT, words, cues)
    except shot_plan.PlanProblem as exc:
        raise Problem(str(exc))
    if path.is_file() and not a.again:
        old = read(path)
        if (old.get("voice") or {}).get("vo_sha256") == fresh["voice"]["vo_sha256"]:
            print("lean: out/dispatch/shot_plan.json is already planned on this voice. Fill its shots, or "
                  "`lean.py plan --again` to start over (the shots are kept where their line is unchanged).")
            return 0
    if path.is_file():
        kept = {ln.get("text"): ln.get("shots") or [] for ln in (read(path).get("lines") or [])}
        for ln in fresh["lines"]:
            ln["shots"] = kept.get(ln["text"], [])
    write(path, fresh)
    print(f"lean: wrote out/dispatch/shot_plan.json, {len(fresh['lines'])} voice lines. For each line write the shots "
          "that show what its words need: a purpose, a look, a place, who acts on which word, what the camera does.")
    for ln in fresh["lines"]:
        print(f"    {ln['line']:<5} {ln['start_s']:6.2f} to {ln['end_s']:6.2f}  {ln['text']}")
    return 0


def vo_seconds() -> float:
    return float(ffprobe(OUT / "vo.wav")["format"]["duration"])


def align() -> None:
    """Forced alignment on the voice exactly where the mix will place it."""
    work = OUT / "align"
    if work.exists():
        shutil.rmtree(work)
    work.mkdir(parents=True)
    write(work / "sfx_events.json", [])
    total = lead_s() + vo_seconds() + float(cfg()["film"]["story_tail_s"])
    run([PY, "scripts/mix.py", "--vo", OUT / "vo.wav", "--sfx", work / "sfx_events.json", "--vo-at",
         str(lead_s()), "--out", work / "mix.wav", "--cut", f"{total:.3f}"])
    print("lean: forced alignment (about half a minute)")
    try:
        run([PY, "scripts/vo_align.py", "--wav", work / "mix.wav", "--script", OUT / "vo_script.txt",
             "--voice", work / "mix_vo.wav", "--out", work])
    except Problem as exc:
        # The strict aligner wants the recognizer to spell every word the way the script does. It
        # heard "line worker" for "lineworker" on November 12th and "a bridge" for "Abridge" two
        # days before, and each time it refused the whole film. The soundcheck has already proved
        # the take says the script, so the words are not in doubt, only their spelling. Align on
        # the recognizer's own measured word times instead.
        if not (work / "acoustic-asr.json").is_file():
            raise
        print("lean: the strict aligner disagreed with the recognizer's spelling, so the captions are\n"
              "      timed from the recognizer's measured word times instead. " + str(exc).splitlines()[-1][:160])
        tolerant_align(work)
    else:
        # The strict aligner measures every cue boundary but can model most words inside a phrase
        # by an even split. On December 1st it measured 34 of 118, and two panel judges proved the
        # lit word drifted off the read (a hard fail, "approximated rather than force-aligned").
        # When it models more words than it measures, time every word from the recognizer instead.
        strict = read(work / "words.json")
        if (isinstance(strict, dict) and strict.get("words_modelled", 0) > strict.get("words_anchored", 0)
                and (work / "acoustic-asr.json").is_file()):
            print(f"lean: the strict aligner measured {strict.get('words_anchored')} of {strict.get('words_total')} word "
                  "times, so every word is timed from the recognizer's measured word times instead.")
            tolerant_align(work)
    for name in ("words.json", "captions.json"):
        shutil.copyfile(work / name, OUT / name)


def match_times(tokens: list[str], heard: list[dict]) -> list[float]:
    """A measured centre time for every script word, in order.

    Words the recognizer spelled the same way take its time. A stretch it spelled differently
    ("line worker" for "lineworker") shares that stretch's own measured span. Nothing is scaled."""
    import difflib
    a = [norm(t) for t in tokens]
    b = [norm(h.get("text", "")) for h in heard]
    centers: list[float | None] = [None] * len(tokens)
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                centers[i1 + k] = float(heard[j1 + k]["center"])
        elif tag == "replace":
            lo, hi = float(heard[j1]["center"]), float(heard[j2 - 1]["center"])
            n = i2 - i1
            for k in range(n):
                centers[i1 + k] = lo + (hi - lo) * (k / (n - 1) if n > 1 else 0.5)
    known = [(i, c) for i, c in enumerate(centers) if c is not None]
    if len(known) < max(2, len(tokens) // 2):
        raise Problem("the recognizer matched under half the script, so the take does not say it. "
                      "Run `lean.py voice` again.")
    for i in range(len(tokens)):                      # a word it missed sits between its neighbours
        if centers[i] is None:
            before = max(((j, c) for j, c in known if j < i), default=None)
            after = min(((j, c) for j, c in known if j > i), default=None)
            if before and after:
                centers[i] = before[1] + (after[1] - before[1]) * (i - before[0]) / (after[0] - before[0])
            else:
                centers[i] = (before or after)[1] + (0.3 * (i - (before or after)[0]))
    for i in range(1, len(centers)):                  # never out of order
        centers[i] = max(centers[i], centers[i - 1] + 0.04)
    return [float(c) for c in centers]


# ------------------------------------------------------------------ caption boxes
#
# The v3 caption bar's own geometry (video-engine/src/look3/CaptionBar.tsx and the width estimate
# in src/lib/type.ts and src/look3/Plate.tsx), so the render manifest can say where every cue was
# drawn and video_gate.py can hold it to the playbook (T2, T4, T5). Change them together.
CAPTION_LEFT, CAPTION_RIGHT, CAPTION_BOTTOM = 120, 900, 1234
CAPTION_RISE = 6                       # the two-frame settle starts this far below CAPTION_BOTTOM
CAPTION_PAD_X, CAPTION_PAD_Y = 24, 12
CAPTION_SIZES = (64, 62, 60)
CAPTION_EM = {"upper": 0.74, "lower": 0.62, "digit": 0.65, "space": 0.30, "punct": 0.40}
CAPTION_BOLD = 1.08
CAPTION_MONO_ADVANCE = 0.6
# body weight, body tracking, mono, width scale (the slab alone is drawn at 0.95)
CAPTION_VOICES = {"serif": (700, 0.0, False, 1.0), "grotesk": (600, 0.0, False, 1.0),
                  "mono": (400, 0.0, True, 1.0), "slab": (500, 0.2, False, 0.95),
                  "condensed": (700, 0.0, False, 1.0)}


def caption_width(s: str, size: float, voice: str) -> float:
    weight, tracking, mono, scale = CAPTION_VOICES.get(voice, CAPTION_VOICES["grotesk"])
    if mono:
        return len(s) * (CAPTION_MONO_ADVANCE * size + tracking)
    em = 0.0
    for ch in s:
        em += CAPTION_EM["space" if ch == " " else "digit" if ch.isdigit() else
                         "upper" if "A" <= ch <= "Z" else "lower" if "a" <= ch <= "z" else "punct"]
    if weight >= 600:
        em *= CAPTION_BOLD
    return em * size * scale + len(s) * tracking


def caption_layout(text: str, voice: str = "grotesk") -> tuple[list[str], int]:
    """The lines and size CaptionBar.layoutCaption draws: two balanced lines at 64, 62 or 60 px,
    else the greedy wrap at 60 px (which the gate refuses past two lines)."""
    inner = (CAPTION_RIGHT - CAPTION_LEFT) - 2 * CAPTION_PAD_X
    words = text.split()

    def greedy(size):
        lines, line = [], ""
        for w in words:
            cand = f"{line} {w}" if line else w
            if line and caption_width(cand, size, voice) > inner:
                lines.append(line)
                line = w
            else:
                line = cand
        return (lines + [line]) if line else (lines or [""])
    for size in CAPTION_SIZES:
        g = greedy(size)
        if len(g) == 1:
            return g, size
        if len(g) > 2:
            continue
        best, worst = g, float("inf")
        for k in range(1, len(words)):
            a, b = " ".join(words[:k]), " ".join(words[k:])
            m = max(caption_width(a, size, voice), caption_width(b, size, voice))
            if m <= inner and m < worst:
                best, worst = [a, b], m
        return best, size
    return greedy(CAPTION_SIZES[-1])[:3], CAPTION_SIZES[-1]


def caption_voice(board: dict) -> str:
    voice = str((board.get("art") or {}).get("type") or "grotesk")
    return voice if voice in CAPTION_VOICES else "grotesk"


def fit_cues(cues: list[dict], words: list[dict], voice: str) -> list[dict]:
    """Every cue fits the bar in two lines (playbook T2). The cues the alignment wrote are joined back into
    sentences and each sentence is broken again as a whole, every cue timed from its own aligned words: the
    fits, none shorter than half a second, no number torn from its noun, no name torn apart and no cue ending on
    an article, a preposition, a possessive or an auxiliary (T3), none faster than 20 characters a second, every
    break after a comma or before a joining word where one can be, then the fewest cues, then even lengths. Breaking one cue at a time kept the alignment's own breaks, and they read wrong
    on their own: "Some flight / data arrives", "how much life / an engine has left", which reads as an engine
    leaving (December 9th edition, room round 2, T3). A cue that does not align keeps its text and times."""
    no_end = {norm(x) for x in _NO_END}
    units, cursor = [], 0
    for c in cues:
        toks = str(c["text"]).split()
        span = words[cursor:cursor + len(toks)]
        aligned = bool(toks) and len(span) == len(toks) and all(norm(w.get("word", "")) == norm(t) for w, t in zip(span, toks))
        if aligned:
            cursor += len(toks)
        units.append((c, toks, span if aligned else None))
    groups, cur = [], []
    for u in units:
        if u[2] is None:
            if cur:
                groups.append(cur)
                cur = []
            groups.append([u])
            continue
        cur.append(u)
        if re.search(r"[.!?][\"')]*$", u[1][-1]):
            groups.append(cur)
            cur = []
    if cur:
        groups.append(cur)
    out = []
    for g in groups:
        c0 = g[0][0]
        if g[0][2] is None:
            a, b = float(c0["start"]), float(c0["end"])
            out.append({**c0, "text": " ".join(g[0][1]), "start": round(a, 3), "end": round(max(b, a + 0.3), 3)})
            continue
        toks = [t for u in g for t in u[1]]
        sp = [w for u in g for w in u[2]]
        n, a0, b0 = len(toks), float(c0["start"]), float(g[-1][0]["end"])
        base_end, k = {}, 0
        for u in g:
            k += len(u[1])
            base_end[k] = float(u[0]["end"])

        def times(i, j):
            start = a0 if i == 0 else float(sp[i]["start"])
            if j == n:
                return start, b0
            end = float(sp[j]["start"]) - 0.04
            return start, min(base_end.get(j, end), end)

        def cost(i, j):
            start, end = times(i, j)
            txt = " ".join(toks[i:j])
            unfit = 1 if j - i > 1 and len(caption_layout(txt, voice)[0]) > 2 else 0
            short = 1 if end - start < CUE_MIN_S else 0
            unit = 1 if j < n and (splits_unit(toks[j - 1], toks[j]) or (norm(toks[j - 1]) in no_end
                                                                       and not re.search(r"[.!?,;:]$", toks[j - 1]))) else 0
            if j < n and not unit and not re.search(r"[.!?,;:]$", toks[j - 1]) and toks[j - 1][:1].isupper() and (
                    toks[j][:1].isupper() or (norm(toks[j]) in {"and", "or", "of"} and j + 1 < n and toks[j + 1][:1].isupper())):
                unit = 1        # inside a name: "the Army / and Air Force", "Texas / Tech"
            fast = 1 if len(txt) / max(0.3, end - start) > CUE_CPS_MAX else 0
            loose = 0 if j == n or re.search(r"[,;:]$", toks[j - 1]) or norm(toks[j]) in _JOINS else 1
            return (unfit, short, unit, fast, loose, 1, len(txt) ** 2)

        best: list = [None] * (n + 1)
        best[0] = ((0,) * 7, [])
        for j in range(1, n + 1):
            for i in range(j):
                if best[i] is None:
                    continue
                tot = tuple(x + y for x, y in zip(best[i][0], cost(i, j)))
                if best[j] is None or tot < best[j][0]:
                    best[j] = (tot, best[i][1] + [(i, j)])
        for i, j in best[n][1]:
            start, end = times(i, j)
            out.append({**c0, "text": " ".join(toks[i:j]), "start": round(start, 3), "end": round(max(end, start + 0.3), 3)})
    for i, c in enumerate(out):
        c["id"] = f"c{i + 1}"
        if i + 1 < len(out):
            nxt = out[i + 1]["start"]
            # the 0.3 s floor above may never reach into the next cue: two cues on screen at once.
            # A gap shorter than a breath is held over by the cue before it: the bar draws a cue only
            # while start <= t < end, so a 0.04 s seam blanked the caption for a frame at every split
            # (December 9th edition, room round 2, T1). Starts stay on the aligned words.
            if c["end"] > nxt or nxt - c["end"] < CUE_BRIDGE_S:
                c["end"] = round(max(c["start"] + 0.05, nxt), 3)
            # T2: a cue faster than 20 characters a second stays up into the silence after it, never past
            # the next cue. Its start stays on its aligned word (December 9th edition, judge, T2: "Both tools
            # have been handed to the Army." read at 20.6 a second with 0.48 s of silence after it)
            need = c["start"] + len(c["text"]) / CUE_CPS_MAX
            if c["end"] < need:
                c["end"] = round(min(need, nxt - 0.04 if nxt - c["end"] >= CUE_BRIDGE_S else nxt), 3)
    return out


CUE_MIN_S = 0.5          # playbook T2: no caption shorter than half a second
CUE_CPS_MAX = 20.0       # playbook T2: a caption reads at no more than 20 characters a second
CUE_BRIDGE_S = 0.4       # a silence shorter than this keeps the last caption up: no blank frame between cues
_HOLD_NEXT = {"a", "an", "the", "of", "to", "for", "and", "or", "with", "by", "in", "on", "at", "from"}
# a cue may well begin on one of these: a joining word starts the next thought (T3)
_JOINS = {"and", "but", "so", "because", "how", "what", "which", "that", "who", "where", "when", "why",
          "while", "with", "for", "to", "as", "if"}
# a cue never ends on one of these: the word belongs to what follows (T3, "still isn't / restored.")
_NO_END = _HOLD_NEXT | {
    "its", "his", "her", "their", "our", "your", "my", "this", "these", "those", "some", "each", "every", "no",
    "how", "what", "which", "who", "than", "more", "most", "much", "many", "very", "not",
    "is", "isn't", "are", "aren't", "was", "wasn't", "were", "weren't", "be", "been", "has", "have", "had",
    "hasn't", "haven't", "will", "won't", "can", "can't", "could", "would", "should", "may", "might", "must",
    "do", "does", "did", "don't", "doesn't", "didn't"}


def splits_unit(left: str, right: str) -> bool:
    """A line break here would split a number from its noun or an article from what it names (T3)."""
    lw, rw = norm(left), norm(right)
    if not lw or not rw or re.search(r"[.!?,;:]$", left):
        return False
    number = bool(re.fullmatch(r"\d[\d,.]*%?", left.strip()))
    quantity = lw in {"dozens", "hundreds", "thousands", "millions", "billions", "trillions"} and rw == "of"
    return lw in _HOLD_NEXT or lw == "than" or number or quantity


def caption_boxes(captions: list[dict], voice: str) -> list[dict]:
    """Where the bar draws each cue on the 1080x1920 frame, as the render manifest records it.
    The box spans the bar's full width and reaches down to where its first frame settles from."""
    boxes = []
    for c in captions:
        lines, size = caption_layout(str(c["text"]), voice)
        h = len(lines) * round(size * 1.22) + 2 * CAPTION_PAD_Y
        boxes.append({"start": float(c["start"]), "end": float(c["end"]), "text": str(c["text"]),
                      "lines": len(lines), "px": size, "x": CAPTION_LEFT, "y": CAPTION_BOTTOM - h,
                      "w": CAPTION_RIGHT - CAPTION_LEFT, "h": h + CAPTION_RISE})
    return boxes


def cue_spans(tokens: list[str], limit: int = 46) -> list[tuple[int, int]]:
    """Break the script into caption cues at sentence ends, then commas, then the middle."""
    spans, start = [], 0
    for i, tok in enumerate(tokens):
        if re.search(r"[.!?][\"')]*$", tok) or i == len(tokens) - 1:
            spans.append((start, i + 1))
            start = i + 1
    out = []
    for lo, hi in spans:
        stack = [(lo, hi)]
        while stack:
            a, b = stack.pop(0)
            text = " ".join(tokens[a:b])
            if len(text) <= limit or b - a < 4:
                out.append((a, b))
                continue
            commas = [k + 1 for k in range(a + 1, b - 2) if tokens[k].endswith(",")]
            mid = (a + b) // 2
            cut = min(commas, key=lambda k: abs(k - mid)) if commas else mid
            stack = [(a, cut), (cut, b)] + stack
    return sorted(out)


def tolerant_align(work: Path) -> None:
    sys.path.insert(0, str(REPO / "scripts"))
    import vo_align
    heard = vo_align.acoustic_words(read(work / "acoustic-asr.json"))
    tokens = (OUT / "vo_script.txt").read_text(encoding="utf-8").split()
    centers = match_times(tokens, heard)
    words = []
    for i, tok in enumerate(tokens):
        back = (centers[i] - centers[i - 1]) / 2 if i else 0.18
        ahead = (centers[i + 1] - centers[i]) / 2 if i + 1 < len(tokens) else 0.22
        words.append({"word": tok, "start": round(max(0.0, centers[i] - min(back, 0.32)), 3),
                      "end": round(centers[i] + min(ahead, 0.32), 3), "anchored": False})
    cues = []
    for n, (a, b) in enumerate(cue_spans(tokens), 1):
        cues.append({"id": f"c{n}", "start": words[a]["start"], "end": words[b - 1]["end"],
                     "text": " ".join(tokens[a:b]), "source": "recognizer_word_times"})
    for prev, cur in zip(cues, cues[1:]):             # a cue holds to the next, never past it
        prev["end"] = round(min(max(prev["end"], prev["start"] + 0.6), cur["start"] - 0.04), 3)
    write(work / "words.json", {"method": "recognizer_word_times", "words": words})
    write(work / "captions.json", {"method": "recognizer_word_times", "cues": cues})
    print(f"lean: {len(cues)} cues from {len(heard)} recognized words")


# ------------------------------------------------------------------ time

def norm(word: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", word.lower())


def phrase_index(tokens: list[str], phrase: str, lo: int, hi: int) -> int:
    want = [norm(w) for w in phrase.split() if norm(w)]
    if not want:
        raise Problem("an empty at_phrase")
    for i in range(lo, hi - len(want) + 1):
        if [norm(t) for t in tokens[i:i + len(want)]] == want:
            return i
    raise Problem(f"at_phrase {phrase!r} is not in its scene's narration, word for word")


def timed_board(board: dict, words: list[dict], cues: list[dict]) -> tuple[dict, list[dict]]:
    """Scenes cut in the pause before their first word. Everything else hangs off the scenes."""
    film = cfg()["film"]
    tokens = script_of(board).split()
    if len(tokens) != len(words):
        raise Problem(f"the board narrates {len(tokens)} words and the aligned voice has {len(words)}. "
                      "The narration changed after the voice was made. Run `lean.py voice` again.")
    scenes, cursor, spans = [], 0, []
    for s in board["scenes"]:
        n = len(" ".join(str(s.get("vo", "")).split()).split())
        spans.append((cursor, cursor + n))
        cursor += n
    story_end = round(float(words[-1]["end"]) + float(film["story_tail_s"]), 3)
    starts = []
    for i, (lo, hi) in enumerate(spans):
        if i == 0:
            starts.append(0.0)
        elif hi > lo:
            gap_from, gap_to = float(words[lo - 1]["end"]), float(words[lo]["start"])
            # Cut late in the pause, so the picture changes just ahead of the sentence it belongs to.
            starts.append(round(max(gap_from, gap_to - min(0.18, (gap_to - gap_from) * 0.5)), 3))
        else:
            starts.append(starts[-1])
    ends = starts[1:] + [story_end]
    out = dict(board)
    sfx, flat_shots = [], []
    authored_shots = board.get("shots") or []
    for s, (lo, hi), start, end in zip(board["scenes"], spans, starts, ends):
        dur = round(end - start, 3)
        if dur <= 0.2:
            raise Problem(f"scene {s['id']} has no time of its own. Give it narration or merge it.")
        scene = dict(s)
        scene.update(start_s=start, duration_s=dur)
        scene.setdefault("planes", [])
        scene.setdefault("interior", False)

        def offset(spec: dict, default: float) -> float:
            if spec.get("at_phrase"):
                return max(0.0, float(words[phrase_index(tokens, spec["at_phrase"], lo, hi)]["start"]) - start)
            if spec.get("at") is not None:
                return max(0.0, min(1.0, float(spec["at"]))) * dur
            return default

        events = []
        for e in s.get("visual_events") or []:
            at = offset(e, 0.0)
            length = float(e.get("duration_s") or 0.8)
            at = min(at, max(0.0, dur - 0.25))
            length = max(0.2, min(length, dur - at))
            events.append({**e, "at_s": round(at, 3), "duration_s": round(length, 3)})
        scene["visual_events"] = events
        by_id = {e.get("id"): e for e in events}
        declared = list(s.get("sound") or [])
        for e in events:                       # a beat names its sound in one word
            name = str(e.get("sound") or "").strip()
            if name and not any(x.get("event_id") == e.get("id") for x in declared):
                wav = name if "/" in name else f"assets/sfx/{name.removesuffix('.wav')}.wav"
                if (REPO / wav).is_file():
                    declared.append({"wav": wav, "event_id": e.get("id"), "gain": float(e.get("gain", sfx_gain())),
                                     "what": (e.get("draw") or {}).get("action", "")})
        for j, snd in enumerate(declared):
            anchor = by_id.get(snd.get("event_id"))
            at = start + (anchor["at_s"] if anchor else offset(snd, 0.0))
            sfx.append({"id": snd.get("id") or f"{s['id']}-snd{j + 1}", "event_id": snd.get("event_id") or "",
                        "wav": snd["wav"], "gain": float(snd.get("gain", sfx_gain())),
                        "what": snd.get("what", ""), "provenance": snd.get("provenance", "Original designed foley."),
                        "at_s": round(at, 3), "dur_s": float(snd.get("dur_s", 1.0))})
        mine = [x for x in authored_shots if x.get("scene_id") == s["id"]] or [
            {"id": f"{s['id']}-a", "scene_id": s["id"], "framing": "medium", "view": s.get("view") or "main"}]
        # A shot pinned to a phrase (or a fraction) starts there. The shots between two pins share
        # that stretch by their `share`. The first shot always opens the scene.
        pins = [offset(x, 0.0) if (x.get("at_phrase") or x.get("at") is not None) else None for x in mine]
        pins[0] = 0.0
        marks, k = list(pins), 0
        while k < len(mine):
            nxt = next((j for j in range(k + 1, len(mine)) if pins[j] is not None), len(mine))
            stop = pins[nxt] if nxt < len(mine) else dur
            weights = [float(x.get("share", 1)) for x in mine[k:nxt]]
            t = marks[k]
            for j, wgt in zip(range(k, nxt), weights):
                marks[j] = t
                t += (stop - marks[k]) * wgt / sum(weights)
            k = nxt
        for k in range(1, len(marks)):          # strictly increasing, each shot at least half a second
            marks[k] = max(marks[k], marks[k - 1] + 0.5)
        if marks[-1] > dur - 0.4 and len(marks) > 1:
            marks = [dur * k / len(marks) for k in range(len(marks))]
        for k, x in enumerate(mine):
            s0 = marks[k]
            s1 = marks[k + 1] if k + 1 < len(marks) else dur
            shot = {"transition": "cut", "purpose": "", "carry": "",
                    "event_id": (events[0]["id"] if events and events[0].get("id") else ""),
                    **x, "start_s": round(start + s0, 3), "duration_s": round(s1 - s0, 3)}
            flat_shots.append(shot)
        scenes.append(scene)
    if stage_on(board):
        # the shots come from the plan made against this voice (scripts/shot_plan.py), every cue on its word
        import shot_plan
        plan = steer_plan(words)
        found = shot_plan.problems(plan, OUT, words, cfg()["film"]) if plan else ["there is no shot plan"]
        if found:
            raise Problem("the shot plan is not ready (`lean.py check --plan`):\n  " + "\n  ".join(found))
        try:
            flat_shots = shot_plan.stage_shots(plan, words, scenes, story_end)
        except shot_plan.PlanProblem as exc:
            raise Problem(str(exc))
        env = shot_plan.envelope(OUT / "vo.wav", lead_s())
        out["stage_env"] = env
        out["stage_accents"] = shot_plan.accents(words, env)
        out["motion"] = "off"        # no whip, hit or opening drive over a stage film: its camera is its own
    sfx = cap_sfx(sfx + cut_whooshes(board, flat_shots, sfx), story_end)
    out["scenes"] = scenes
    out["shots"] = flat_shots
    out["runtime_s"] = story_end
    fitted = fit_cues(cues, words, caption_voice(board))
    out["captions"] = [{"id": c.get("id", f"c{i + 1}"), "start": float(c["start"]),
                        "end": min(float(c["end"]), story_end), "text": c["text"]}
                       for i, c in enumerate(fitted) if float(c["start"]) < story_end]
    # No outro card (playbook L1). The film ends on its last line. The credits text still goes
    # to credits.txt and to the post caption, never onto the picture.
    out["credits_s"] = 0.0
    # the renderer turns look v2 on only from this stamp, so a storyboard timed before it stays v1
    out["look"] = look_name(board)
    # the painted look (look3/Painted.tsx) draws a shot's `plate` in place of the code drawing
    out["paint"] = any(str(x.get("plate") or "") for x in flat_shots)
    # the stage (video-engine/src/stage): rigged puppets on painted sets
    out["stage"] = any(isinstance(x.get("stage"), dict) for x in flat_shots)
    # look v2 lights each word as it is said (src/look/Captions.tsx), from the forced alignment's own times
    out["words"] = [{"word": str(w.get("word", "")), "start": round(float(w["start"]), 3), "end": round(float(w["end"]), 3)}
                    for w in words if float(w["start"]) < story_end]
    # the studio motion lands chips, hook words and the light pulse on the bed's beats
    # (src/look/studio.tsx). A track with no clear beat leaves this empty and the film uses 120 BPM.
    # A Lyria day has no beat table (its beat is made after timing), so the film uses 120 BPM.
    out["beats"] = [] if lyria_turn(board.get("date")) else film_beats(board, story_end)
    out["timed_at"] = now()
    return out, sfx


BEAT_CONFIDENCE_MIN = 0.2


WHOOSH_WAV = "assets/sfx/whip_whoosh.wav"
WHOOSH_LEAD_S = 0.12      # the sound peaks 0.12 s in, so it starts that much before the cut
WHOOSH_GAIN = 0.09
WHOOSH_CLEAR_S = 0.35     # a designed sound starting in the lead-in already fills the air before the cut


def sfx_gain() -> float:
    """The level a designed effect plays at. Raised from 0.14 on December 10th, 2026: with the films
    carrying four to eight effects instead of forty, the few that play are heard under the voice."""
    return float(cfg()["film"].get("sfx_gain", 0.3))


def cap_sfx(sfx: list[dict], runtime_s: float) -> list[dict]:
    """PLAYBOOK A6: at most sfx_per_45s_max designed effects per 45 seconds and never two inside
    sfx_gap_s. Films carried 33 to 86 (20 of 43 on December 8th were automatic whooshes), which reads
    as Mickey-Mousing and buries the few that mean something. Designed sounds come first, spread over
    the film; a whoosh plays only where one still fits."""
    film = cfg()["film"]
    most = max(1, int(float(film.get("sfx_per_45s_max", 8)) * max(runtime_s, 1.0) / 45.0))
    gap = float(film.get("sfx_gap_s", 2.0))
    designed = sorted((x for x in sfx if not str(x.get("id", "")).endswith("-whoosh")), key=lambda x: float(x["at_s"]))
    spaced = []
    for x in designed:
        if not spaced or float(x["at_s"]) - float(spaced[-1]["at_s"]) >= gap:
            spaced.append(x)
    if len(spaced) > most:
        n = len(spaced)
        spaced = [spaced[round(i * (n - 1) / (most - 1))] for i in range(most)] if most > 1 else spaced[:1]
    kept = list(spaced)
    for x in sorted((x for x in sfx if str(x.get("id", "")).endswith("-whoosh")), key=lambda x: float(x["at_s"])):
        if len(kept) < most and all(abs(float(x["at_s"]) - float(y["at_s"])) >= gap for y in kept):
            kept.append(x)
    return sorted(kept, key=lambda x: float(x["at_s"]))


def cut_whooshes(board: dict, shots: list[dict], sfx: list[dict]) -> list[dict]:
    """The air of a wipe, and only a wipe. A cut on the action is silent (December 10th, 2026): a
    whoosh on every cut was 20 of the 43 effects on December 8th, and PLAYBOOK A6 allows four to eight
    in 45 seconds. A wipe, someone passing close across the lens, carries the air of that pass. A
    designed sound that starts in the lead-in already fills that air, so that wipe gets none."""
    if not look_v2(board) or str(board.get("motion") or "").lower() == "off":
        return []
    if not (REPO / WHOOSH_WAV).is_file():
        return []
    out = []
    for k, shot in enumerate(shots[1:], start=1):
        if str((shot.get("stage") or {}).get("transition_in") or shot.get("transition") or "") != "wipe":
            continue
        cut = float(shot["start_s"])
        if any(cut - WHOOSH_CLEAR_S <= float(x["at_s"]) < cut - 0.03 for x in sfx):
            continue
        out.append({"id": f"cut{k}-whoosh", "event_id": "", "wav": WHOOSH_WAV, "gain": WHOOSH_GAIN,
                    "what": f"the wipe into shot {shot.get('id', k)}",
                    "provenance": "Original designed foley.", "at_s": round(max(0.0, cut - WHOOSH_LEAD_S), 3),
                    "dur_s": 0.36})
    return out


def film_beats(board: dict, runtime_s: float) -> list[float]:
    track = (board.get("music") or {}).get("track")
    table_path = REPO / "config" / "music" / "beats.json"
    if not track or not table_path.exists():
        return []
    entry = json.loads(table_path.read_text()).get(track) or {}
    if float(entry.get("confidence") or 0) < BEAT_CONFIDENCE_MIN:
        return []
    from beat_grid import slice_for
    return slice_for(entry, runtime_s)


def music_credit(board: dict) -> str:
    track = (board.get("music") or {}).get("track")
    if not track:
        return ""
    proc = subprocess.run([PY, "scripts/music.py", "--credits", track], cwd=REPO, capture_output=True, text=True)
    return proc.stdout.strip() if proc.returncode == 0 else ""


def cmd_time(a) -> int:
    marker()
    board = load_board()
    for name in ("words.json", "captions.json"):
        if not (OUT / name).is_file():
            raise Problem(f"out/dispatch/{name} is missing. Run `lean.py voice` first.")
    words = read(OUT / "words.json")["words"]
    cues = read(OUT / "captions.json")["cues"]
    board = steer_and_save(board)
    board, swapped = rotate_music(board, marker()["date"])
    if swapped:
        write(board_path(), board)
        print(f"lean: {swapped}")
    timed, sfx = timed_board(board, words, cues)
    credit = music_credit(board) if (OUT / "music_bed.wav").is_file() or (board.get("music") or {}).get("track") else ""
    credits = str(board.get("credits") or "").rstrip()
    if credit and credit.splitlines()[-1] not in credits:
        credits = (credits + "\n" + credit).strip()
    timed["credits"] = credits
    write(OUT / "storyboard.json", timed)
    write(OUT / "sfx_events.json", sfx)
    (OUT / "credits.txt").write_text(credits + "\n", encoding="utf-8")
    print(f"lean: timed. Story {timed['runtime_s']:.2f}s with no end card, "
          f"{len(timed['scenes'])} scenes, {len(timed['shots'])} shots, {len(timed['captions'])} cues, {len(sfx)} sounds.")
    for s in timed["scenes"]:
        print(f"    {s['id']:<5} {s['start_s']:6.2f} to {s['start_s'] + s['duration_s']:6.2f}  {str(s.get('vo', ''))[:56]}")
    return 0


# ------------------------------------------------------------------ mix, render

def total_s(board: dict) -> float:
    credits = float(board.get("credits_s") or 0) if str(board.get("credits") or "").strip() else 0.0
    return float(board["runtime_s"]) + credits


def frames_of(board: dict) -> int:
    import math
    end = max(s["start_s"] + s["duration_s"] for s in board["scenes"])
    credits = math.ceil(float(board.get("credits_s") or 0) * 30) if str(board.get("credits") or "").strip() else 0
    return math.ceil(end * 30 - 1e-6) + credits


def voice_spans(words: list[dict], join_s: float = 0.35) -> list[list[float]]:
    """The voice's phrases on the film's clock: words closer than join_s merge into one span."""
    spans: list[list[float]] = []
    for w in words:
        a, b = float(w["start"]), float(w["end"])
        if spans and a - spans[-1][1] <= join_s:
            spans[-1][1] = max(spans[-1][1], b)
        else:
            spans.append([a, b])
    return [[round(a, 3), round(b, 3)] for a, b in spans]


def _mixlib():
    sys.path.insert(0, str(REPO / "scripts"))
    import mix as mixlib  # scripts/mix.py, the mixer and the film's linear master
    return mixlib


def film_meter(rate: int):
    """ffmpeg's ebur128, the meter video_gate.py reads, on a candidate master."""
    mixlib = _mixlib()

    def measure(x):
        with tempfile.TemporaryDirectory(prefix="lean_meter_") as td:
            path = Path(td) / "m.wav"
            mixlib.write_wav(path, x, rate)
            return loudness(path)
    return measure


def library_bed(board: dict, track: str):
    """The rotation track prepared, verified against its registry row and read at the voice's rate."""
    run([PY, "scripts/prepare_music.py", "--track", track, "--out", OUT / "music_bed.wav",
         "--manifest", OUT / "music_bed.json"], quiet=True)
    sys.path.insert(0, str(REPO / "scripts"))
    from prepare_music import verify
    probs = verify(OUT / "music_bed.json", str(track), OUT / "music_bed.wav")
    if probs:
        raise Problem("the prepared bed does not match its registry row: " + "; ".join(probs))
    bed, rate = _mixlib().read_wav(OUT / "music_bed.wav")
    return bed, rate


def lyria_beat(board: dict, cut: float, rate: int):
    """One fresh Lyria beat for the film as samples at the voice's rate, with its record.

    The beat is made once per edition and kept as out/dispatch/lyria_beat.* with its record in
    music_lyria.json, so a re-cut of the same film keeps the same beat and no other film reuses it.
    Raises when no beat can be made."""
    date = str(board.get("date") or "")
    record_path = OUT / "music_lyria.json"
    sys.path.insert(0, str(REPO / "scripts"))
    import facebook_music
    record = read(record_path) if record_path.is_file() else {}
    beat = Path(str(record.get("file") or ""))
    if not (record.get("date") == date and beat.is_file() and sha(beat) == record.get("beat_sha256")):
        text = " ".join(str(board.get(k) or "") for k in ("title", "topic", "beat"))
        record = facebook_music.make_beat(text, f"film:{date}", cut, OUT / "lyria_beat.mp3",
                                          under_voice=True, platform="linkedin")
        record["date"] = date
        beat = Path(record["file"])
    with tempfile.TemporaryDirectory(prefix="lean_lyria_") as td:
        fitted, mono = Path(td) / "bed.wav", Path(td) / "mono.wav"
        facebook_music.fit_bed(beat, cut, fitted)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(fitted), "-ac", "1", "-ar", str(rate),
                        "-c:a", "pcm_s16le", str(mono)], check=True, capture_output=True)
        bed, _ = _mixlib().read_wav(mono)
    return bed, record


def mix(board: dict) -> None:
    """The film's sound and the Pinterest copy's, mastered to the playbook (A1 to A4).

    mix.py places the voice and the sound effects (unmastered, with stems). master_film lays the
    bed, ducked 90 ms ahead of each line and set 13.5 dB under the voice, then one linear master
    takes both to -14 LUFS with the true peak under -1 dBTP."""
    cut = frames_of(board) / 30
    # mix.py loads any storyboard.json beside its output and holds a current-dated one to the
    # retired lane's whole contract. The daily mix is written to its own directory, where there
    # is no board to find, and copied back.
    audio = OUT / "audio"
    audio.mkdir(exist_ok=True)
    for stale in ("mix.wav", "mix.json", "mix_vo.wav", "mix_pinterest.wav", "stem_voice.wav", "stem_music.wav",
                  "stem_voice_pinterest.wav"):
        (OUT / stale).unlink(missing_ok=True)
    cmd = [PY, "scripts/mix.py", "--vo", OUT / "vo.wav", "--sfx", OUT / "sfx_events.json", "--vo-at",
           str(lead_s()), "--out", audio / "mix.wav", "--cut", f"{cut:.4f}", "--stems", "--no-master",
           "--sfx-duck-db", str(float(cfg()["film"].get("sfx_duck_db", -6.0)))]
    track = (board.get("music") or {}).get("track")
    if track and lyria_turn(board.get("date")) and lyria_mix(board, cmd, audio, cut):
        return
    (OUT / "music_lyria.json").unlink(missing_ok=True)
    run_mix(cmd)
    bed, music = None, {"source": "none", "track": "none"}
    if track:
        try:
            bed, r2 = library_bed(board, track)
            if r2 != _mixlib().read_wav(audio / "mix.wav")[1]:
                raise Problem(f"the prepared bed is {r2} Hz, not the voice's rate")
            music = {"source": "library", "track": track}
        except Problem as exc:
            # Music is never the reason a film does not ship. Without a bed the credit comes off too.
            print(f"lean: the bed {track!r} could not be prepared, so this cut has no music.\n{str(exc)[:300]}")
            (OUT / "music_bed.wav").unlink(missing_ok=True)
            bed = None
    master_film(audio, bed, music)


def run_mix(cmd: list):
    """mix.py, and if the louder effects make the unmastered sum clip, the effects come down 3 dB and
    it mixes again (three times at most). A clip is corrected here, never a reason the film stops."""
    for _ in range(3):
        try:
            return run(cmd)
        except Problem as exc:
            if "clips" not in str(exc) or not (OUT / "sfx_events.json").is_file():
                raise
        events = read(OUT / "sfx_events.json")
        for e in events:
            e["gain"] = round(float(e.get("gain", sfx_gain())) * 0.708, 4)
        write(OUT / "sfx_events.json", events)
        print("lean: the effects made the mix clip, so they come down 3 dB and it mixes again")
    return run(cmd)


def lyria_mix(board: dict, cmd: list, audio: Path, cut: float) -> bool:
    """The film's mix on a Lyria day: the voice and sound effects with no library bed, then one
    fresh Lyria beat laid under them and mastered like any bed. Returns False, having changed
    nothing that matters, when no beat can be made, and the rotation track plays with its credit
    as on any other day."""
    record_path = OUT / "music_lyria.json"
    try:
        run_mix(cmd)
        rate = _mixlib().read_wav(audio / "mix.wav")[1]
        bed, record = lyria_beat(board, cut, rate)
        master_film(audio, bed, {"source": "lyria", "track": f"lyria:{record.get('lane')}",
                                 "lane": record.get("lane")})
        record["mix"] = {"mode": "under voice", "master": "linear",
                         **{k: read(OUT / "mix.json")["music_bus"].get(k)
                            for k in ("voice_over_music_db", "bed_gain_db", "duck_db")},
                         "lufs": read(OUT / "mix.json")["master"]["lufs"]}
        write(record_path, record)
        (OUT / "music_bed.wav").unlink(missing_ok=True)   # no library bed, so its credit comes off
        print(f"lean: a Lyria day. A fresh {record['lane']} beat plays under the voice, with no credit.")
        return True
    except (Problem, RuntimeError, OSError, ValueError, KeyError, subprocess.SubprocessError) as exc:
        record_path.unlink(missing_ok=True)
        print(f"lean: no Lyria beat could be made, so the rotation track plays.\n{str(exc)[:300]}")
        return False


def master_floor_short(v, m, rate: int, spans: list, floor_db: float):
    """A gain curve (1 where fine) for the music bus that lifts every 3 s speech stretch of the
    mastered stems to floor_db, measured as video_gate.py measures it; None when none is short."""
    import numpy as np
    win = int(0.1 * rate)
    k = min(len(v), len(m)) // win
    if k < 30:
        return None
    def lv(x):
        return 20 * np.log10(np.sqrt(np.mean(np.square(x[:k * win].reshape(k, win)), axis=1)) + 1e-9)
    vdb, mdb = lv(v), lv(m)
    inside = np.zeros(k, dtype=bool)
    for a, b in spans:
        inside[max(0, int(a / 0.1)):min(k, int(np.ceil(b / 0.1)))] = True
    heard = (vdb > -40) & inside
    cut = np.zeros(k)
    for i in range(0, k, 5):
        sl = slice(i, min(k, i + 30))
        if heard[sl].sum() >= 10:
            local = float(np.median((vdb[sl] - mdb[sl])[heard[sl]]))
            if local < floor_db:
                cut[sl] = np.minimum(cut[sl], local - floor_db)
    if cut.min() >= 0:
        return None
    cut = np.minimum(cut, np.convolve(cut, np.ones(9) / 9, mode="same"))
    n = min(len(v), len(m))
    return 10 ** (np.interp(np.arange(n), np.arange(k) * win + win / 2, cut) / 20)


def master_tail_lift(v, m, rate: int, spans: list, want_db: float = 7.0):
    """A gain curve for the bed: 1 up to the last word, then rising over 0.25 s to the lift that puts
    the music on the hold (more than 0.4 s from any voice span) want_db over its median while the voice
    speaks, measured as video_gate.py measures it; None when the hold already sits there or is too short."""
    import numpy as np
    win = int(0.1 * rate)
    k = min(len(v), len(m)) // win
    if k < 30 or not spans:
        return None
    def lv(x):
        return 20 * np.log10(np.sqrt(np.mean(np.square(x[:k * win].reshape(k, win)), axis=1)) + 1e-9)
    vdb, mdb = lv(v), lv(m)
    t = np.arange(k) * 0.1
    inside = np.zeros(k, dtype=bool)
    near = np.zeros(k, dtype=bool)
    for a, b in spans:
        inside |= (t >= a) & (t < b)
        near |= (t >= a - 0.4) & (t < b + 0.4)
    talk = (vdb > -40) & inside
    hold = ~near & (t > 0.3)
    if talk.sum() < 5 or hold.sum() < 3:
        return None
    depth = float(np.median(mdb[hold]) - np.median(mdb[talk]))
    if depth >= want_db:
        return None
    lift_db = min(9.0, want_db - depth + 0.3)
    end = max(b for _, b in spans)
    n = min(len(v), len(m))
    ts = np.arange(n) / rate
    ramp = np.clip((ts - (end + 0.1)) / 0.25, 0.0, 1.0)
    return 10 ** (lift_db * ramp / 20)


BED_CARVE_DB = -10.0     # the bed's speech band (300 to 3400 Hz), against the rest of the bed


def carve_speech_band(bed, rate: int, gain_db: float = BED_CARVE_DB):
    """The bed with its speech band (300 to 3400 Hz) turned down, half an octave of ramp each side.

    The video gate wants the music to come back up 6 dB or more between lines (ducking that works),
    and the sound and motion check (owner, December 9th) wants the voice 10 dB or more over the music
    in the speech band, measured against the bed in the pauses. With the bed ducked 10 dB and set
    13.5 dB under the voice, the pauses held the bed only about 3.5 dB under the voice, so every film
    failed the check, and no duck depth passes both. Carving the band the voice lives in, as the
    check itself prescribes, passes both: the bed still swells between lines, but not over the words
    (December 9th edition, the shipping cut)."""
    import numpy as np
    if bed is None or len(bed) < 2:
        return bed
    spec = np.fft.rfft(np.asarray(bed, dtype=np.float64), axis=0)
    f = np.fft.rfftfreq(len(bed), 1.0 / rate)
    lo, hi = 300.0, 3400.0
    octs = np.zeros_like(f)
    with np.errstate(divide="ignore"):
        lf = np.log2(np.maximum(f, 1.0))
    ramp = 0.5
    rise = np.clip((lf - (np.log2(lo) - ramp)) / ramp, 0, 1)
    fall = np.clip(((np.log2(hi) + ramp) - lf) / ramp, 0, 1)
    octs = np.minimum(rise, fall)
    g = 10 ** (gain_db * octs / 20)
    out = np.fft.irfft(spec * (g if spec.ndim == 1 else g[:, None]), n=len(bed), axis=0)
    return out.astype(np.asarray(bed).dtype)


def mixlib_rate(audio: Path, mixlib) -> int:
    """The voice stem's sample rate, which the bed already matches."""
    for name in ("mix_stem_voice.wav", "mix.wav"):
        if (audio / name).is_file():
            return mixlib.read_wav(audio / name)[1]
    return 48000


def master_film(audio: Path, bed, music: dict) -> dict:
    """Lay the bed (or none) under mix.py's voice and sound effects and master the film.

    The stems are written at the master's own gain, so voice plus music is the mix sample for
    sample and the gate can prove the voice sits over the music."""
    import numpy as np
    mixlib = _mixlib()
    bed = carve_speech_band(bed, mixlib_rate(audio, mixlib)) if bed is not None else bed
    if (audio / "mix_stem_voice.wav").is_file() and (audio / "mix_stem_under.wav").is_file():
        voice, rate = mixlib.read_wav(audio / "mix_stem_voice.wav")
        under, _ = mixlib.read_wav(audio / "mix_stem_under.wav")
    else:                                  # a mix.py with no stems: the whole mix counts as the voice
        voice, rate = mixlib.read_wav(audio / "mix.wav")
        under = voice * 0.0
    words = read(OUT / "words.json")["words"] if (OUT / "words.json").is_file() else []
    meter = film_meter(rate)
    spans = voice_spans(words)
    bus, bus_report = mixlib.music_bus(voice, bed, under, rate, spans)
    v, m, master = mixlib.master_parts(voice, bus, rate, measure=meter)
    if bed is not None:
        # The limiter takes more off the voice's peaks than off the steady bed, so a 3 s stretch can
        # sit lower after the master than music_bus measured. Measure the mastered stems the way
        # video_gate.py does and ride the bed down where a stretch falls under the floor, then master again.
        for _ in range(3):
            short = master_floor_short(v, m, rate, spans, mixlib.VOICE_FLOOR_DB)
            if short is None:
                break
            u = np.pad(under[:len(bus)], (0, max(0, len(bus) - len(under))))
            g = np.pad(short, (0, max(0, len(bus) - len(short))), constant_values=1.0)[:len(bus)]
            bus = (bus - u) * g + u
            v, m, master = mixlib.master_parts(voice, bus, rate, measure=meter)
            bus_report["post_master_ride"] = round(float(20 * np.log10(short.min() + 1e-9)), 2)
        # The bed comes up on the hold after the last word. A take with few pauses leaves only that hold
        # between lines, and a track's own ending decays there, so the bed is lifted on the hold until it
        # sits DUCK_LIFT_DB over its level under the voice (at most 9 dB), measured as video_gate.py does.
        for _ in range(3):
            lift = master_tail_lift(v, m, rate, spans)
            if lift is None:
                break
            u = np.pad(under[:len(bus)], (0, max(0, len(bus) - len(under))))
            g = np.pad(lift, (0, max(0, len(bus) - len(lift))), constant_values=lift[-1])[:len(bus)]
            bus = (bus - u) * g + u
            v, m, master = mixlib.master_parts(voice, bus, rate, measure=meter)
            bus_report["tail_lift_db"] = round(float(20 * np.log10(g.max())), 2)
    mixlib.write_wav(OUT / "mix.wav", v + m, rate)
    mixlib.write_wav(OUT / "stem_voice.wav", v, rate)
    mixlib.write_wav(OUT / "stem_music.wav", m, rate)
    report = read(audio / "mix.json") if (audio / "mix.json").is_file() else {}
    report.update(lufs_target=master["lufs_target"], lufs_achieved=master["lufs"], limiter=True,
                  lufs_shortfall_db=round(max(0.0, master["lufs_target"] - master["lufs"]), 2),
                  master=master, music_bus=bus_report, music=music, master_file=str(OUT / "mix.wav"),
                  master_sha256=sha(OUT / "mix.wav"),
                  stems={"voice": str(OUT / "stem_voice.wav"), "music": str(OUT / "stem_music.wav")},
                  mix_notes=["A linear master (one gain and one limiter curve) applied to the voice and the "
                             "music alike, so the stems sum to the mix. Sample count unchanged."])
    if music.get("source") == "library":
        track = music["track"]
        report.update(bed=True, bed_track_id=track, bed_file=str(OUT / "music_bed.wav"),
                      bed_file_sha256=sha(OUT / "music_bed.wav"), bed_preparation_manifest=str(OUT / "music_bed.json"))
        report["tracks"] = [t for t in report.get("tracks", []) if t.get("role") != "bed"] + [
            {"id": track, "role": "bed", "time_stretch": 1.0, "gain_db": bus_report.get("bed_gain_db"),
             "voice_over_music_db": bus_report.get("voice_over_music_db")}]
    else:
        report.update(bed=music.get("source") == "lyria", bed_track_id=None)
    if (audio / "mix_vo.wav").is_file():
        shutil.copyfile(audio / "mix_vo.wav", OUT / "mix_vo.wav")
    report["pinterest"] = pinterest_mix(voice, under, rate, meter)
    write(OUT / "mix.json", report)
    print(f"lean: mastered to {master['lufs']} LUFS, true peak {master['true_peak_dbtp']} dBTP, the voice "
          f"{bus_report.get('voice_over_music_db')} dB over the music ({music.get('source')}).")
    return report


def pinterest_mix(voice, under, rate: int, meter) -> dict | None:
    """The Pinterest cut's audio: the same voice and sound effects, with no music bed, mastered
    to the same -14 LUFS.

    Owner, December 3rd, 2026: a Texas AI Docket video pinned to Pinterest was muted for its Kevin
    MacLeod track. Pinterest mutes music it does not see permission for and does not read credits.
    The owner limited the fix to Pinterest and chose no music there. Every other platform keeps the
    film's bed and its credit. A failure here never stops the film: Pinterest is then
    reported BLOCKED."""
    mixlib = _mixlib()
    try:
        pv, pu, pmaster = mixlib.master_parts(voice, under, rate, measure=meter)
        mixlib.write_wav(OUT / "mix_pinterest.wav", pv + pu, rate)
        mixlib.write_wav(OUT / "stem_voice_pinterest.wav", pv, rate)
        return {"master": pmaster, "music": "none", "stems": {"voice": str(OUT / "stem_voice_pinterest.wav")}}
    except (ValueError, Problem, OSError) as exc:
        print(f"lean: the Pinterest mix without music failed, so Pinterest gets no film today.\n{str(exc)[:300]}")
        (OUT / "mix_pinterest.wav").unlink(missing_ok=True)
        return None


def render(board_file: Path, output: Path, draft: bool) -> None:
    quality = cfg()["render"]["draft" if draft else "final"]
    silent = output.with_name(output.stem + "-silent.mp4")
    (OUT / "render-started").write_text(now(), encoding="utf-8")
    cmd = ["npx", "--no-install", "remotion", "render", "src/index.ts", "Daily", str(silent),
           f"--props={board_file}", "--codec=h264", f"--crf={quality['crf']}", "--pixel-format=yuv420p",
           "--muted", f"--image-format={quality['image_format']}", f"--scale={quality['scale']}",
           f"--concurrency={os.environ.get('DISPATCH_RENDER_CONCURRENCY', quality['concurrency'])}",
           "--log=error"]
    started = clock.time()
    print(f"lean: rendering {'the rough cut' if draft else 'the film'} ({frames_of(read(board_file))} frames)")
    proc = subprocess.run(cmd, cwd=ENGINE, capture_output=True, text=True)
    if proc.returncode != 0 or not silent.is_file():
        raise Problem("the render failed. The engine's message names the fault and usually the fix:\n"
                      + (proc.stdout + proc.stderr).strip()[-2500:])
    run(["ffmpeg", "-v", "error", "-y", "-i", silent, "-i", OUT / "mix.wav", "-map", "0:v:0", "-map", "1:a:0",
         "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", output], quiet=True)
    silent.unlink(missing_ok=True)
    print(f"lean: {output.relative_to(REPO) if output.is_relative_to(REPO) else output} in {clock.time() - started:.0f}s")


# ------------------------------------------------------------------ the room and the gate
#
# Every final cut is planned scene by scene against its voice line and argued by the director,
# critic and moderator room (docs/video/ROOM.md, scripts/director_room.py) before it renders, and
# watched and heard by scripts/video_gate.py before it ships (owner, December 9th, 2026:
# "characters sliding on screen that are completely irrelevant to the words being said").

def _director_room():
    sys.path.insert(0, str(REPO / "scripts"))
    import director_room
    return director_room


def _video_gate():
    sys.path.insert(0, str(REPO / "scripts"))
    import video_gate
    return video_gate


def plan_path(date: str) -> Path:
    return run_dir(date) / "scene_plan.json"


# The caps (owner, December 9th, 2026, PR #439): "by round five the best cut ships, no hold and no fail
# path." The room (PR #438, the same day) refused to render any plan its judge scored under the bar, and the
# video gate refused any cut its judge scored under the bar, even after the room's three rounds and the
# panel's five were used up. So a film the rounds could not lift to the bar could never ship: the December
# 9th run looped 32 rounds and lost its cut. At a cap the judges' scores are recorded and stay honest, and
# they no longer refuse the film. Every measured check still refuses, and a fact flag is never waived.
ROOM_JUDGED = ("the judge scored", "the judge found hard fails", "the moderator did not end the room on a pass")


def room_at_cap(room, plan: dict) -> str | None:
    """None when the room ran all its rounds and the moderator ended it at the cap with nothing open but the
    judge's own score and hard fails, else why not."""
    rounds = (plan.get("room") or {}).get("rounds") or []
    if len(rounds) != room.MAX_ROUNDS:
        return f"the room has run {len(rounds)} of its {room.MAX_ROUNDS} rounds"
    if (rounds[-1].get("moderator") or {}).get("ended") != "cap":
        return "the moderator did not end the room at its cap"
    seal = (plan.get("room") or {}).get("approval") or {}
    if seal.get("ruling") != "cap" or seal.get("plan_sha256") != room.plan_sha(plan):
        return "the moderator has not sealed this exact plan at the cap"
    left = room.plan_problems(plan) + [(k, w) for k, w in room.room_problems(plan)
                                       if not any(str(w).startswith(j) for j in ROOM_JUDGED)]
    if left:
        return "; ".join(f"[{k}] {w}" for k, w in left[:6])
    return None


def room_plan_check(path: Path):
    """director_room.approved, which also passes a plan sealed at the room's cap (above)."""
    room = _director_room()
    ok, why, digest = room.approved(path)
    if ok:
        return ok, why, digest
    try:
        plan = read(path)
    except (OSError, ValueError):
        return ok, why, digest
    return (True, "sealed at the room's cap", room.plan_sha(plan)) if room_at_cap(room, plan) is None else (ok, why, digest)


def room_cleared(date: str, board: dict, words: list[dict]) -> tuple[Path, str, list[dict]]:
    """The moderator's sealed plan for this narration, held to the voice's word times.
    Returns its path, its SHA-256 and the beats the cut must move on."""
    room = _director_room()
    path = plan_path(date)
    try:
        digest = room.require(path)
    except SystemExit as exc:
        capped = room_at_cap(room, read(path)) if path.is_file() else "there is no plan"
        if capped:
            raise Problem(f"{exc}. Plan the film scene by scene and run the room first "
                          f"(docs/video/ROOM.md): runs/{date}/scene_plan.json, sealed by "
                          "`director_room.py approve`, or at the room's cap by the moderator. "
                          f"Not at the cap: {capped}. A draft cut (--draft) needs no plan.") from None
        digest = room.plan_sha(read(path))
        judge = ((read(path).get("room") or {}).get("rounds") or [{}])[-1].get("judge") or {}
        print(f"lean: THE ROOM IS AT ITS CAP. The plan renders as sealed there, with its judge's score "
              f"{judge.get('score')} and hard fails {judge.get('hard_fails')} on the record (owner, December 9th).")
    plan = read(path)
    said = " ".join(str(ln.get("text", "")) for ln in room.lines_of(plan))
    if room.norm(said) != room.norm(script_of(board)):
        raise Problem("the approved plan's lines are not the board's narration word for word. The narration "
                      "changed after the room sealed the plan. Plan the new lines and run the room again.")
    timed = room.timing(plan, words)
    if not timed["ok"]:
        raise Problem("the voice does not say the plan's words where the plan acts on them:\n  "
                      + "\n  ".join(timed["problems"][:12]))
    return path, digest, timed["beats"]


def take_transcript() -> str:
    """What the recognizer heard in the take when the captions were aligned, for the gate's
    fallback when this machine has no transcriber of its own."""
    raw = OUT / "align" / "acoustic-asr.json"
    if not raw.is_file():
        return ""
    try:
        segs = read(raw).get("transcription", [])
    except (ValueError, AttributeError):
        return ""
    return " ".join(str(x.get("text", "")).strip() for x in segs
                    if not re.fullmatch(r"\[[A-Z0-9_ -]+\]", str(x.get("text", "")).strip(), flags=re.I)).strip()


def render_manifest(video: Path, kind: str, board: dict, plan: Path, plan_sha: str, beats: list[dict]) -> dict:
    """<video>.render.json, what video_gate.py reads: the script, where the voice speaks, the stems
    the mix was built from, the planned sounds, the plan and its beats, and every caption's box."""
    words = read(OUT / "words.json")["words"]
    report = read(OUT / "mix.json") if (OUT / "mix.json").is_file() else {}
    sfx = read(OUT / "sfx_events.json") if (OUT / "sfx_events.json").is_file() else []
    if kind == "pinterest":
        stems = {"voice": str(OUT / "stem_voice_pinterest.wav")}
        music = "none"
    else:
        stems = {"voice": str(OUT / "stem_voice.wav"), "music": str(OUT / "stem_music.wav")}
        music = str((report.get("music") or {}).get("track") or "none")
    manifest = {"lane": "film", "kind": kind, "script": script_of(board), "voice_spans": voice_spans(words),
                "stems": stems, "music": music,
                "sfx_cues": [round(float(e["at_s"]), 3) for e in sfx if isinstance(e, dict) and "at_s" in e],
                "plan": str(plan), "plan_sha256": plan_sha, "beats": beats,
                "captions": caption_boxes(board.get("captions") or [], caption_voice(board)), "text": label_boxes(board),
                "take": {"voice_sha256": sha(Path(stems["voice"])), "transcript": take_transcript()},
                "video_sha256": sha(video), "rendered_at": now()}
    write(video.with_name(video.name + ".render.json"), manifest)
    return manifest


def label_boxes(board: dict) -> list[dict]:
    """Every on-screen label a shot on the board names, with its box and its time on
    screen, so the gate holds the picture's own words to the safe area and sizes (playbook T4, T5)."""
    out = []
    for shot in board.get("shots") or []:
        end = float(shot["start_s"]) + float(shot["duration_s"])
        for lab in shot.get("labels") or []:
            out.append({"text": str(lab["text"]), "x": float(lab["x"]), "y": float(lab["y"]), "w": float(lab["w"]),
                        "h": float(lab["h"]), "px": float(lab["px"]), "start": float(lab["at"]),
                        "end": float(lab.get("until", end)), "shot": shot.get("id")})
    return out


def gate_env() -> None:
    """The gate listens with the aligner's own pinned whisper model when this machine holds it."""
    try:
        sys.path.insert(0, str(REPO / "scripts"))
        import vo_align
        model = vo_align.alignment_model()
        if model.is_file():
            os.environ.setdefault("DISPATCH_WHISPER_MODEL", str(model))
    except (OSError, ValueError, KeyError, ImportError):
        pass


CUT_JUDGED = ("the judge said", "the judge scored the cut", "the judge found hard fails", "the judge did not say yes")


def panel_said_ship() -> bool:
    """The panel said SHIP, at the bar or at its cap. After that no round is left to grade, so a cut
    reviewer's score can't be the thing that holds the film."""
    card = read(OUT / "report_card.json") if (OUT / "report_card.json").is_file() else None
    return bool(card) and card.get("verdict") == "ship" and card.get("release") in ("panel_pass", "round_cap")


def gate(video: Path, kind: str = "main") -> dict:
    gate_env()
    vg = _video_gate()
    res = vg.check(video, kind=kind, plan_check=room_plan_check)
    if panel_said_ship():
        # Once the panel says SHIP the cut ships (owner, December 9th). Its reviewer must still have watched this
        # exact file against this plan, and the review's score stays on the record, but it no longer refuses.
        res["problems"] = [(k, w) for k, w in res["problems"]
                           if not (k == "cut_review_ship" and any(str(w).startswith(j) for j in CUT_JUDGED))]
        res["ok"] = not res["problems"]
    vg.write_report(video, res)
    return res


def gate_lines(name: str, res: dict) -> list[str]:
    return [f"video gate refused {name}: [{rule}] {why}" for rule, why in res.get("problems", [])]


def cmd_cut(a) -> int:
    marker()
    cmd_time(a)
    board = read(OUT / "storyboard.json")
    room = None
    if not a.draft:
        room = room_cleared(board.get("date") or marker()["date"], board, read(OUT / "words.json")["words"])
    mix(board)
    if not (OUT / "music_bed.wav").is_file() and (board.get("music") or {}).get("track"):
        # the bed fell out, so its credit must not stay on the card
        credit = music_credit(board)
        if credit:
            board["credits"] = "\n".join(l for l in board["credits"].splitlines() if l not in credit.splitlines()).strip()
            write(OUT / "storyboard.json", board)
    output = OUT / ("roughcut.mp4" if a.draft else "film.mp4")
    render(OUT / "storyboard.json", output, a.draft)
    if not a.draft:
        at = float(board.get("poster_at_s") or min(2.0, board["runtime_s"] / 2))
        run(["ffmpeg", "-v", "error", "-y", "-ss", f"{at:.2f}", "-i", output, "-frames:v", "1", OUT / "poster.png"], quiet=True)
        write(OUT / "film.json", {"film_sha256": sha(output), "board_sha256": sha(OUT / "storyboard.json"),
                                  "rendered_at": now()})
        board = read(OUT / "storyboard.json")
        render_manifest(output, "main", board, *room)
        pin = OUT / "film-pinterest.mp4"
        pin.unlink(missing_ok=True)
        if (OUT / "mix_pinterest.wav").is_file():
            # the film's own 1080 picture over the voice and sound effects with no music
            run(["ffmpeg", "-v", "error", "-y", "-i", output, "-i", OUT / "mix_pinterest.wav", "-map", "0:v:0",
                 "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000",
                 "-movflags", "+faststart", pin], quiet=True)
            render_manifest(pin, "pinterest", board, *room)
        print("lean: NEXT: `python3 scripts/video_gate.py frames out/dispatch/film.mp4 --out out/dispatch/watch`, "
              "then the film-judge watches both cuts and writes their .review.json, then `lean.py check`.")
    else:
        print("lean: THE ROUGH CUT EXISTS. From here the only question is how good the film gets.")
    return 0


def cmd_paint(a) -> int:
    """Paint the board's people and shots (scripts/paint.py). Off until config/paint.json says on;
    `--proof` paints anyway for a proof render. Writes `plate` onto board.json's shots."""
    import paint
    board = load_board()
    date = marker()["date"]
    try:
        return paint_run(paint, board, date, a)
    except paint.Problem as exc:
        raise Problem(str(exc)) from exc


def paint_run(paint, board: dict, date: str, a) -> int:
    if a.plan:
        p = paint.plan(board)
        print(f"lean: {p['images']} pictures planned.")
        for n in p["notes"]:
            print(f"  note  {n}")
        return 0
    if not paint.active(date) and not a.proof:
        print("lean: the painted look is off for this date (config/paint.json). The film is drawn in code. Nothing spent.")
        return 0
    if not a.proof and not (OUT / "vo.wav").is_file():
        # December 8th, 2026: the paintings and clips ran first on the same Gemini key and used up its
        # prepaid credit, so the voice could not be recorded and no film shipped. The voice comes first.
        raise Problem("record the voice first (`lean.py voice`). The paintings and clips spend on the same "
                      "Gemini key, and a film with paintings but no voice cannot ship.")
    key = os.environ.get("GEMINI_API_KEY", "")
    if not key:
        raise Problem("GEMINI_API_KEY is not set. Run lean.py through scripts/run_with_env.sh.")
    painted, ledger = paint.run(board, key)
    # painting takes minutes and the run may edit the board meanwhile (`lean.py paint` runs in the
    # background), so the plates go onto the board as it is NOW, by shot id
    fresh = load_board()
    by_id = {str(x.get("id")): x for x in painted.get("shots") or []}
    for shot in fresh.get("shots") or []:
        got = by_id.get(str(shot.get("id"))) or {}
        for k in ("plate", "clip", "clip_s"):
            if k in got:
                shot[k] = got[k]
            else:
                shot.pop(k, None)
    fresh["paint"] = True
    write(board_path(), fresh)
    write(OUT / "paint.json", ledger)
    new = sum(1 for x in ledger["pictures"] if not x["reused"])
    print(f"lean: painted {len(ledger['pictures'])} pictures, {new} new, ${ledger['usd_spent']:.2f} spent. "
          "Run `lean.py time` so the storyboard carries the plates.")
    for n in ledger["notes"]:
        print(f"  note  {n}")
    return 0


def cmd_still(a) -> int:
    marker()
    if not (OUT / "storyboard.json").is_file():
        cmd_time(a)
    out = OUT / "stills"
    out.mkdir(exist_ok=True)
    for raw in a.at.split(","):
        t = float(raw)
        target = out / f"t{t:06.2f}.png"
        proc = subprocess.run(["npx", "--no-install", "remotion", "still", "src/index.ts", "Daily", str(target),
                               f"--props={OUT / 'storyboard.json'}", f"--frame={int(round(t * 30))}",
                               f"--scale={a.scale}", "--log=error"], cwd=ENGINE, capture_output=True, text=True)
        if proc.returncode != 0:
            raise Problem(f"the still at {t}s failed to render:\n" + (proc.stdout + proc.stderr).strip()[-2000:])
        print(f"    {target.relative_to(REPO)}")
    return 0


def cmd_frames(a) -> int:
    marker()
    film = OUT / "film.mp4" if (OUT / "film.mp4").is_file() else OUT / "roughcut.mp4"
    if not film.is_file():
        raise Problem("there is no cut yet. Run `lean.py cut --draft`.")
    review = OUT / "review"
    if review.exists():
        shutil.rmtree(review)
    review.mkdir()
    duration = float(ffprobe(film)["format"]["duration"])
    step = max(1.0, duration / 36)      # three sheets of twelve: a 100 second film, a frame every 3 seconds
    run(["ffmpeg", "-v", "error", "-y", "-i", film, "-vf", f"fps=1/{step:.3f},scale=360:-2,tile=6x2",
         review / "sheet-%02d.png"], quiet=True)
    run(["ffmpeg", "-v", "error", "-y", "-i", film, "-vf", f"fps=1/{max(2.0, duration / 14):.3f},scale=540:-2",
         review / "frame-%02d.png"], quiet=True)
    names = sorted(p.name for p in review.iterdir())
    print(f"lean: {len(names)} review images in out/dispatch/review/ from {film.name}: " + ", ".join(names))
    return 0


# ------------------------------------------------------------------ check

def loudness(film: Path) -> tuple[float, float]:
    proc = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(film), "-af", "ebur128=peak=true",
                           "-f", "null", "-"], capture_output=True, text=True)
    text = proc.stderr[proc.stderr.rfind("Summary:"):]
    i = re.search(r"I:\s+(-?[\d.]+) LUFS", text)
    p = re.search(r"Peak:\s+(-?[\d.]+) dBFS", text)
    if not i or not p:
        raise Problem("ffmpeg could not measure the film's loudness")
    return float(i.group(1)), float(p.group(1))


def film_problems(date: str) -> tuple[list[str], list[str], dict]:
    hard, soft, facts = [], [], {}
    board = read(OUT / "storyboard.json") if (OUT / "storyboard.json").is_file() else None
    film = OUT / "film.mp4"
    if board is None or not film.is_file():
        return ["there is no finished film. Run `lean.py cut`."], soft, facts
    b_hard, b_soft = board_problems(load_board(), date)
    hard += b_hard
    soft += b_soft
    meta = ffprobe(film)
    kinds = {s["codec_type"] for s in meta["streams"]}
    if kinds != {"video", "audio"}:
        hard.append(f"the film has streams {sorted(kinds)}; it needs one video and one audio")
    duration = float(meta["format"]["duration"])
    facts["duration_s"] = round(duration, 2)
    want = frames_of(board) / 30
    if abs(duration - want) > 0.35:
        hard.append(f"the film runs {duration:.2f}s and the board says {want:.2f}s. Run `lean.py cut` again.")
    video = next((s for s in meta["streams"] if s["codec_type"] == "video"), {})
    if (video.get("width"), video.get("height")) != (1080, 1920):
        hard.append(f"the film is {video.get('width')}x{video.get('height')}, not 1080x1920")
    film_meta = read(OUT / "film.json") if (OUT / "film.json").is_file() else {}
    if film_meta.get("board_sha256") != sha(OUT / "storyboard.json") or film_meta.get("film_sha256") != sha(film):
        hard.append("the board changed after the film was rendered. Run `lean.py cut` again.")
    limits = cfg()["film"]
    if not limits["seconds_min"] <= float(board["runtime_s"]) <= limits["seconds_max"]:
        soft.append(f"the story runs {board['runtime_s']:.0f}s; the band is {limits['seconds_min']} to {limits['seconds_max']}")
    lufs, peak = loudness(film)
    facts.update(lufs=lufs, peak_dbfs=peak)
    audio = cfg()["audio"]
    if abs(lufs - audio["lufs_target"]) > audio["lufs_tolerance"]:
        hard.append(f"loudness is {lufs:.1f} LUFS; the target is {audio['lufs_target']} within {audio['lufs_tolerance']}")
    if peak > audio["peak_max_dbfs"]:
        hard.append(f"the peak is {peak:.1f} dBFS; the ceiling is {audio['peak_max_dbfs']}")
    spoken = [norm(w) for w in script_of(board).split() if norm(w)]
    shown = [norm(w) for c in board.get("captions", []) for w in c["text"].split() if norm(w)]
    if spoken != shown:
        hard.append("the captions do not carry the narration word for word. Run `lean.py voice` again.")
    for c in board.get("captions", []):
        if c["end"] - c["start"] < 0.25:
            hard.append(f"caption {c.get('id')} is on screen for under a quarter second")
    proc = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(film), "-vf",
                           "blackdetect=d=0.6:pic_th=0.98:pix_th=0.08", "-an", "-f", "null", "-"],
                          capture_output=True, text=True)
    for m in re.finditer(r"black_start:([\d.]+) black_end:([\d.]+)", proc.stderr):
        if float(m.group(1)) < float(board["runtime_s"]) - 0.2:
            hard.append(f"the picture is black from {float(m.group(1)):.1f}s to {float(m.group(2)):.1f}s. "
                        "A dark frame is a render fault. Look at a still there and fix the scene.")
    registry = (ENGINE / "src" / "daily" / "registry.tsx").read_text(encoding="utf-8")
    if f"'{board.get('episode')}'" not in registry:
        hard.append(f"episode {board.get('episode')!r} is not registered")
    hard += source_problems()
    hard += beat_problems(board)
    soft += pacing_notes(board)
    if stage_on(load_board()):
        hard += plan_check()
    # the stillness check (scripts/motion_check.py): where the picture itself stops moving
    try:
        from motion_check import notes as stillness_notes
        soft += stillness_notes(film, float(board.get("runtime_s") or 0) or None)
    except Exception as exc:   # a note, never a blocker: a decode hiccup must not stop delivery
        soft.append(f"the stillness check could not run ({exc})")
    # The sound and motion check (owner, December 9th, 2026): the film is watched and listened to as
    # the helper will before it posts. It is also the acting check: a film of whole pictures sliding,
    # panning or zooming fails it, and its work orders name the dead stretches to rebuild on the stage. A failure is a blocker with its work orders, so the run remakes
    # the film rather than finding out at the upload. The verdict is cached beside the film by SHA256.
    try:
        import sound_motion_check
        verdict = sound_motion_check.cached(film, OUT / "words.json" if (OUT / "words.json").is_file() else None)
        facts["sound_motion"] = {"passed": verdict["passed"], "sound": verdict["sound"],
                                 "motion": {k: v for k, v in verdict["motion"].items() if k != "dead_shots"}}
        for problem, order in zip(verdict["problems"], verdict["work_orders"]):
            hard.append(f"sound and motion check: {problem}. Work order: {order}")
        for order in verdict["work_orders"][len(verdict["problems"]):]:
            hard.append(f"sound and motion check work order: {order}")
    except Exception as exc:   # an unreadable film is never posted, so it is never delivered either
        hard.append(f"the sound and motion check could not read the film ({str(exc)[:200]}). Run `lean.py cut` again.")
    return hard, soft, facts


def source_problems() -> list[str]:
    """What CI will refuse about the episode source, found here before the film is final.

    On November 12th an episode shipped two colour literals the engine lint refuses. CI caught them
    after delivery, the fix landed after the render, and the committed source no longer matched the
    film. Checked here, the fix lands before the last cut."""
    out = []
    lint = subprocess.run([PY, "scripts/engine_lint.py"], cwd=REPO, capture_output=True, text=True)
    if lint.returncode != 0:
        out.append("scripts/engine_lint.py fails on the episode source. Fix it, then `lean.py cut` again:\n"
                   + (lint.stdout + lint.stderr).strip()[-700:])
    tsc = subprocess.run(["npx", "--no-install", "tsc", "--noEmit"], cwd=ENGINE, capture_output=True, text=True)
    if tsc.returncode != 0:
        out.append("the engine does not typecheck:\n" + (tsc.stdout + tsc.stderr).strip()[-700:])
    return out


def beat_problems(board: dict) -> list[str]:
    """On the measured clock: the hook moves at once and no stretch goes without a new picture."""
    gap = float(cfg()["film"]["beat_gap_s"]) + 1.0
    starts = sorted(s["start_s"] + e["at_s"] for s in board["scenes"] for e in s.get("visual_events") or [])
    out = []
    if not starts:
        return ["the film has no beats"]
    if starts[0] > 1.3:
        out.append(f"the first beat lands at {starts[0]:.1f}s. The hook is moving by 1.3 seconds")
    marks = starts + [float(board["runtime_s"])]
    for a, b in zip(marks, marks[1:]):
        if b - a > gap:
            out.append(f"nothing new happens from {a:.1f}s to {b:.1f}s. Add a beat there (edit board.json, "
                       f"then `lean.py cut`, no new voice needed)")
    return out


def pacing_notes(board: dict) -> list[str]:
    """The two faults the first daily panel named, counted so a run sees them before a judge does."""
    notes = []
    shots = board.get("shots") or []
    uses: dict[str, int] = {}
    for shot in shots:
        uses[shot.get("view", "")] = uses.get(shot.get("view", ""), 0) + 1
    repeated = sorted(v for v, n in uses.items() if n > 2)
    if repeated:
        notes.append("these views are used more than twice, which reads as the same frame again: "
                     + ", ".join(f"{v} x{uses[v]}" for v in repeated))
    held = [f"{x['id']} ({x['duration_s']:.1f}s)" for x in shots if float(x.get("duration_s", 0)) > 6.0]
    if held:
        notes.append("these shots hold longer than six seconds. Cut inside them or give them a second action: "
                     + ", ".join(held))
    return notes


def cmd_check(a) -> int:
    date = marker()["date"]
    if a.plan:
        hard, soft, facts = plan_check(), [], {}
    elif a.board:
        hard, soft = board_problems(steer_and_save(load_board()), date)
        facts = {}
    else:
        hard, soft, facts = film_problems(date)
        if (OUT / "film.mp4").is_file():
            res = gate(OUT / "film.mp4")
            facts["gate"] = {"ok": res["ok"], "facts": res.get("facts", {})}
            hard += gate_lines("film.mp4", res)
            pin = OUT / "film-pinterest.mp4"
            if pin.is_file():
                res = gate(pin, "pinterest")
                facts["gate_pinterest"] = {"ok": res["ok"]}
                hard += gate_lines("film-pinterest.mp4", res)
            else:
                soft.append("there is no Pinterest cut (the mix without music failed). Report Pinterest BLOCKED.")
    write(OUT / ("check-plan.json" if a.plan else "check-board.json" if a.board else "check.json"),
          {"date": date, "checked_at": now(), "hard": hard, "soft": soft, "facts": facts,
           "film_sha256": sha(OUT / "film.mp4") if not (a.board or a.plan) and (OUT / "film.mp4").is_file() else None})
    for p in hard:
        print(f"  FIX   {p}")
    for p in soft:
        print(f"  note  {p}")
    if facts:
        print(f"  facts {facts}")
    if not a.board:
        made = sync_check_orders(hard)
        for o in made:
            print(f"  work order {o['id']} opened")
    if hard:
        print(f"\nlean check: {len(hard)} thing(s) to fix. This is a work order. Fix them and run it again.")
        return 1
    print("\nlean check: clean." + (" Notes above are judgement calls, not blockers." if soft else ""))
    return 0


# ------------------------------------------------------------------ panel

def bar() -> float:
    import yaml
    return float(yaml.safe_load((REPO / "config" / "dispatch_rubric.yaml").read_text(encoding="utf-8"))
                 ["rubric"]["ship_threshold"])


# THE EDITING LOOP (owner, December 9th, 2026, voice): "If something fails, it just needs to get improved
# until it passes." Every defect a judge names, every hard fail and every blocker `lean.py check` finds
# becomes a work order in out/dispatch/work_orders.json. The next round grades only a new cut, and only
# once every open work order says what was done about it (`lean.py fixed`). THE LOOP IS BOUNDED TWICE.
# round_cap (five, owner, December 9th: "It should only have five review rounds ... there's no option for
# failure") and the review budget (owner, December 10th: review may cost at most review_budget_share of
# the run, because review is a backstop and the first draft is built to clear the bar). The round that
# meets either bound ships that cut; there is no hold, skip or fail. The bar is never moved and a score
# is never rewritten.

SPEND = OUT / "spend.jsonl"


def cmd_spend(a) -> int:
    """Record one agent call's tokens: make (writing, planning, building) or review (a panel judge,
    film-judge, a critic of a finished cut). Never fails a run: a bad record is skipped when read."""
    marker()
    row = {"at": now(), "role": a.role, "agent": " ".join(str(a.agent).split())[:80], "tokens": max(0, int(a.tokens))}
    if a.usd is not None:
        row["usd"] = round(float(a.usd), 4)
    OUT.mkdir(parents=True, exist_ok=True)
    with SPEND.open("a", encoding="utf-8") as fh:
        fh.write(json.dumps(row) + "\n")
    share = review_share()
    print(f"lean spend: {row['role']} {row['agent']} {row['tokens']} tokens recorded"
          + (f". Review is {share['share'] * 100:.1f}% of {share['total']} tokens so far" if share else ""))
    return 0


def review_share(path: Path | None = None) -> dict | None:
    """{review, make, total, share} from the run's spend records, or None when there is nothing to
    measure (no file, no make records). Missing or broken records never block anything."""
    path = path or SPEND
    if not path.is_file():
        return None
    review = make = 0
    for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
        try:
            row = json.loads(line)
            n = max(0, int(row.get("tokens") or 0))
        except (ValueError, TypeError, AttributeError):
            continue
        if row.get("role") == "review":
            review += n
        elif row.get("role") == "make":
            make += n
    if make <= 0:
        return None
    total = review + make
    return {"review": review, "make": make, "total": total, "share": review / total}


def budget_spent(spend: dict | None, rounds_graded: int, budget: float) -> bool:
    """True when another panel round would take review past `budget` of the run's tokens. One round's
    cost is the run's review tokens so far over the rounds graded, this one included. No records: False."""
    if not spend or rounds_graded < 1 or budget <= 0:
        return False
    per_round = spend["review"] / rounds_graded
    return (spend["review"] + per_round) / (spend["total"] + per_round) > budget


def review_budget() -> float:
    return float(cfg()["panel"].get("review_budget_share", 0.10))


def load_orders() -> dict:
    path = OUT / "work_orders.json"
    return read(path) if path.is_file() else {"orders": []}


def open_orders(book: dict, kinds: tuple[str, ...] = ("defect", "hard_fail", "check")) -> list[dict]:
    return [o for o in book["orders"] if o["status"] == "open" and o["kind"] in kinds]


def _overlap(a: str, b: str) -> float:
    wa, wb = _words(a) - STOP_WORDS, _words(b) - STOP_WORDS
    return len(wa & wb) / max(1, min(len(wa), len(wb)))


STOP_WORDS = {"the", "a", "an", "and", "of", "to", "in", "on", "at", "is", "it", "its", "with", "for", "this",
              "that", "shot", "scene", "film", "s", "fix", "make", "more", "be", "are", "from", "as", "by"}


def add_orders(book: dict, round_no: int, kind: str, items: list[str]) -> list[dict]:
    """Each item becomes a work order. A defect that repeats an earlier round's names the earlier fix
    as one that did not work, so the next fix changes the approach instead of adjusting the same shot."""
    made = []
    for text in items:
        text = " ".join(str(text).split())
        if not text:
            continue
        before = [o for o in book["orders"] if o["kind"] in ("defect", "hard_fail") and o["round"] < round_no
                  and _overlap(o["what"], text) >= 0.6]
        order = {"id": f"r{round_no}-{kind[0]}{sum(1 for o in book['orders'] if o['round'] == round_no) + 1}",
                 "round": round_no, "kind": kind, "what": text, "status": "open", "opened_at": now(),
                 "repeat_of": [o["id"] for o in before]}
        if before:
            order["instruction"] = (f"named before ({', '.join(o['id'] for o in before)}) and the fix "
                                    f"({before[-1].get('fix') or 'none recorded'}) did not work. Change the approach: "
                                    "rebuild or redraw the shot, do not adjust it again.")
        book["orders"].append(order)
        made.append(order)
    return made


def round_cap() -> int:
    """Five review rounds (owner, December 9th, 2026). Read from config/lean_routine.json, never above five."""
    return max(1, min(5, int(cfg()["panel"].get("round_cap", 5))))


def grade_round(card: dict, book: dict, scores: list[float], film_hash: str, defects: list[str],
                hard_fails: list[str], need: float, cap: int = 5, budget_out: bool = False) -> dict:
    """One panel round. Pure: updates the report card and the work orders and returns the round.
    THE CAP (owner, December 9th, 2026): the editing loop has five rounds to clear the bar, and the
    run's definition of done is the film shipping inside them. The round that reaches the cap ships,
    whatever its score; a hard fail found there is fixed on that cut and then it ships. A sixth round
    is refused, so a run can never grade without end again. THE REVIEW BUDGET (owner, December 10th,
    2026): when `budget_out` says another round would take review past its share of the run, this
    round is the last and ships by the same path as the cap."""
    if card["rounds"] and card["rounds"][-1]["film_sha256"] == film_hash:
        raise Problem("this exact film was already graded. A new round grades a new cut.")
    if card.get("verdict") == "ship" or len(card["rounds"]) >= cap:
        raise Problem(f"the panel has graded its {len(card['rounds'])} round(s) and the film ships. There is no "
                      "round after the cap. Run `lean.py check`, then `lean.py deliver`.")
    still_open = open_orders(book, ("defect", "hard_fail"))
    if still_open:
        raise Problem("these work orders from the last round are still open. Fix each, then record what you "
                      "did with `lean.py fixed --order ID --how \"...\"`, cut again and grade the new cut:\n  "
                      + "\n  ".join(f"{o['id']}: {o['what']}" for o in still_open))
    median = sorted(scores)[len(scores) // 2]
    passed = median >= need and not hard_fails
    if not passed and not defects and not hard_fails:
        raise Problem("a round under the bar names its defects. Pass each judge's ranked defects with "
                      "--defect \"<what is wrong, where, and the fix>\"; every one becomes a work order.")
    number = len(card["rounds"]) + 1
    entry = {"round": number, "scores": sorted(scores), "median": median, "film_sha256": film_hash,
             "hard_fails": hard_fails, "defects": defects, "graded_at": now()}
    card["rounds"].append(entry)
    at_cap = (number >= cap or budget_out) and not passed
    if at_cap:
        entry["last_because"] = "round_cap" if number >= cap else "review_budget"
    entry["work_orders"] = [o["id"] for o in add_orders(book, number, "hard_fail", hard_fails)
                            + ([] if passed or at_cap else add_orders(book, number, "defect", defects))]
    card.update(bar_source="config/dispatch_rubric.yaml", median=median, passed=passed,
                shortfall=round(max(0.0, need - median), 2), round_cap=cap,
                verdict="ship" if passed or at_cap else "revise",
                release="panel_pass" if passed else ("round_cap" if at_cap else None))
    if at_cap:
        card["capped_by"] = entry["last_because"]
    return entry


def cmd_panel(a) -> int:
    date = marker()["date"]
    if not (OUT / "film.mp4").is_file():
        raise Problem("the panel grades the finished film. Run `lean.py cut` first.")
    scores = sorted(float(x) for x in a.scores.split(","))
    judges = int(cfg()["panel"]["judges"])
    if len(scores) != judges:
        raise Problem(f"a round is {judges} independent scores, got {len(scores)}")
    path = OUT / "report_card.json"
    card = read(path) if path.is_file() else {"date": date, "rounds": []}
    book = load_orders()
    defects = [d for d in (a.defect or []) if d and d.strip()]
    if a.defects:
        defects += [d.strip() for d in re.split(r"\s*\|\s*|\n+", a.defects) if d.strip()]
    spend = review_share()
    budget = review_budget()
    out_of_budget = budget_spent(spend, len(card["rounds"]) + 1, budget)
    entry = grade_round(card, book, scores, sha(OUT / "film.mp4"), defects,
                        [x for x in (a.hard_fail or []) if x], bar(), round_cap(), budget_out=out_of_budget)
    if spend:
        entry["review_share"] = round(spend["share"], 4)
        card["review_share"] = round(spend["share"], 4)
    card["review_budget_share"] = budget
    write(path, card)
    write(OUT / "work_orders.json", book)
    r, median = entry["round"], entry["median"]
    cap = card["round_cap"]
    if card["verdict"] == "ship" and card["release"] == "round_cap":
        fixes = [o for o in book["orders"] if o["id"] in entry["work_orders"]]
        if entry.get("last_because") == "review_budget":
            print(f"lean panel: review has cost {spend['share'] * 100:.1f}% of this run's tokens and another round "
                  f"would take it past {budget * 100:.0f}% (config/lean_routine.json review_budget_share). Review is "
                  "a backstop, so this round is the last.")
        print(f"lean panel: round {r} of {cap}, median {median}. This is the last round and THIS CUT SHIPS TODAY. "
              "Stop editing." + (" Fix only these hard fails on this cut, record each with `lean.py fixed`, "
              "then `lean.py cut`:\n  " + "\n  ".join(f"{o['id']}: {o['what']}" for o in fixes) if fixes else "")
              + " Then `lean.py check` and deliver.")
        return 0
    if card["verdict"] == "ship":
        print(f"lean panel: round {r}, median {median}. SHIP. Stop editing. Run `lean.py check`, then deliver.")
        return 0
    medians = [x["median"] for x in card["rounds"]]
    stalled = len(medians) >= 3 and max(medians[-3:]) <= max(medians[:-3] or [0.0])
    print(f"lean panel: round {r} of {cap}, median {median}, {card['shortfall']} under the bar. REVISE. "
          f"{cap - r} round(s) left to clear it. Fix EVERY work order below, not the top two. Work orders:")
    for oid in entry["work_orders"]:
        order = next(o for o in book["orders"] if o["id"] == oid)
        print(f"  {oid} [{order['kind']}] {order['what']}" + (f"\n      {order['instruction']}" if order.get("instruction") else ""))
    if stalled:
        print("  The median has not risen in three rounds. Stop polishing: rebuild the weakest scenes from the "
              "board (new staging, new acting, new camera), then grade the rebuilt cut.")
    print("Fix each, record it with `lean.py fixed --order ID --how \"...\"`, then `lean.py cut`, `lean.py check`, "
          "`lean.py frames` and grade again.")
    return 0


def cmd_fixed(a) -> int:
    marker()
    book = load_orders()
    order = next((o for o in book["orders"] if o["id"] == a.order), None)
    if order is None:
        raise Problem(f"there is no work order {a.order!r}. `lean.py status` lists the open ones.")
    how = " ".join((a.how or "").split())
    if len(how) < 12:
        raise Problem("say what was done about it, in a sentence: the shot, what changed, and how")
    order.update(status="fixed", fix=how, fixed_at=now(),
                 film_sha256_before=sha(OUT / "film.mp4") if (OUT / "film.mp4").is_file() else None)
    write(OUT / "work_orders.json", book)
    left = open_orders(book)
    print(f"lean fixed: {order['id']} closed. {len(left)} work order(s) still open"
          + (": " + ", ".join(o["id"] for o in left) if left else ". Cut again and grade the new cut."))
    return 0


def sync_check_orders(hard: list[str]) -> list[dict]:
    """`lean.py check` blockers are work orders too: new ones open, ones the latest check no longer
    finds close themselves, because the check itself is the proof that they were fixed."""
    book = load_orders()
    current = {" ".join(h.split())[:600] for h in hard}
    for o in book["orders"]:
        if o["kind"] == "check" and o["status"] == "open" and o["what"] not in current:
            o.update(status="fixed", fix="lean.py check no longer finds it", fixed_at=now())
    known = {o["what"] for o in book["orders"] if o["kind"] == "check" and o["status"] == "open"}
    number = len(read(OUT / "report_card.json")["rounds"]) + 1 if (OUT / "report_card.json").is_file() else 1
    made = []
    for text in sorted(current - known):
        made += add_orders(book, number, "check", [text])
    write(OUT / "work_orders.json", book)
    return made


# ------------------------------------------------------------------ deliver

def cmd_deliver(a) -> int:
    date = marker()["date"]
    hard, soft, facts = film_problems(date)
    if hard:
        raise Problem("the film has mechanical faults. Fix them, then deliver:\n  " + "\n  ".join(hard))
    refused = gate_lines("film.mp4", gate(OUT / "film.mp4"))
    if (OUT / "film-pinterest.mp4").is_file():
        refused += gate_lines("film-pinterest.mp4", gate(OUT / "film-pinterest.mp4", "pinterest"))
    if refused:
        for line in refused:
            print(f"  FIX   {line}")
        raise Problem("the video gate refused the cut, so nothing ships. Each line above names the playbook "
                      "rule and why. The reports are out/dispatch/film.mp4.gate.json and "
                      "film-pinterest.mp4.gate.json.")
    card_path = OUT / "report_card.json"
    card = read(card_path) if card_path.is_file() else None
    film = OUT / "film.mp4"
    capped = bool(card) and card.get("verdict") == "ship" and card.get("release") == "round_cap"
    last = card["rounds"][-1] if card and card.get("rounds") else {}
    # At the cap the graded cut ships. The only edits allowed after it fix what must be fixed on that cut:
    # the hard fails the panel named, and the blockers `lean.py check` found on it after the last round
    # (a mechanical fault, a failed sound or motion check). Without the second, a capped cut that fails
    # the check could neither ship nor be fixed (December 9th edition: the music masked the voice and a
    # beat gap was found only after round five).
    post_cap = capped and any(o["kind"] in ("check", "hard_fail") and int(o.get("round", 0)) > len(card["rounds"])
                              for o in load_orders()["orders"])
    if not card or card.get("verdict") != "ship" or (last.get("film_sha256") != sha(film)
                                                    and not (capped and (last.get("hard_fails") or post_cap))):
        raise Problem("the panel has not said SHIP for this exact cut. Grade it: lean.py frames, three "
                      "scorers, then lean.py panel --scores a,b,c")
    if not capped and (not card.get("passed") or card.get("release") != "panel_pass"
                       or last["median"] < bar() or last["hard_fails"]):
        raise Problem("this cut has not cleared the bar and the five rounds are not used up: fix every work "
                      "order, cut again and grade again.")
    left = open_orders(load_orders(), ("hard_fail", "check") if capped else ("defect", "hard_fail", "check"))
    if left:
        raise Problem("work orders are still open:\n  " + "\n  ".join(f"{o['id']}: {o['what']}" for o in left))
    post = OUT / "post.txt"
    if not post.is_file() or len(post.read_text(encoding="utf-8").strip()) < 80:
        raise Problem("out/dispatch/post.txt, the social caption, is missing or under 80 characters")
    # the MUSIC credit block is deliver's own addition (below), URL and all, so a second deliver run
    # checks the caption without it (December 9th edition: the credit's own colon refused the caption)
    bad = copy_problems("the caption", re.split(r"\n\s*MUSIC\s*\n", post.read_text(encoding="utf-8"))[0])
    if bad:
        raise Problem("fix the caption:\n  " + "\n  ".join(bad))
    hashes = [str(r.get("film_sha256", "")) for r in card["rounds"]]
    stamps = [r.get("graded_at") for r in card["rounds"]]
    if (any(not re.fullmatch(r"[0-9a-f]{64}", h) for h in hashes) or len(set(hashes)) != len(hashes)
            or len(set(stamps)) != len(stamps)):
        soft.append("the panel record was not written round by round by `lean.py panel`, so its earlier "
                    "rounds can't be tied to the cuts they graded")
    dest = run_dir(date)
    if (dest / "dispatch.mp4").is_file() and sha(dest / "dispatch.mp4") != sha(film) and not (dest / "lean.json").is_file():
        raise Problem(f"runs/{date}/ already holds a different shipped film. Shipped artifacts are never overwritten.")
    dest.mkdir(parents=True, exist_ok=True)
    board = read(OUT / "storyboard.json")
    board["run_id"] = date
    lyria = read(OUT / "music_lyria.json") if (OUT / "music_lyria.json").is_file() else None
    # No end card (playbook L1), so the caption carries the library track's attribution. It is added
    # when missing and never dropped. A Lyria beat or a film with no bed credits nothing.
    credit = music_credit(board) if (OUT / "music_bed.wav").is_file() and not lyria else ""
    caption = post.read_text(encoding="utf-8").rstrip()
    if credit and credit.strip().splitlines()[-1] not in caption:
        post.write_text(caption + "\n\n" + credit.strip() + "\n", encoding="utf-8")
        print("lean: the music credit was missing from post.txt, so it was added at the end.")
    if lyria and isinstance(board.get("music"), dict):
        # the rotation track waited unplayed, so the rotation never counts it as this film's
        board["music"] = {**board["music"], "played": "lyria", "lyria_lane": lyria.get("lane")}
    write(dest / "storyboard.json", board)
    shutil.copyfile(film, dest / "dispatch.mp4")
    shutil.copyfile(OUT / "poster.png", dest / "poster.png")
    for name in ("claims.json", "captions.json", "words.json", "mix.json", "sfx_events.json", "vo_script.txt",
                 "credits.txt", "report_card.json", "post.txt", "vo_direction.json", "check.json", "work_orders.json"):
        if (OUT / name).is_file():
            shutil.copyfile(OUT / name, dest / name)
    for stale in ("dispatch-720.mp4", "poster-540.jpg", "dispatch-pinterest.mp4", "dispatch-pinterest.mp4.music.json",
                  "dispatch-facebook.mp4", "dispatch-facebook.mp4.music.json"):
        (dest / stale).unlink(missing_ok=True)
        for side in (".render.json", ".review.json", ".gate.json"):
            (dest / (stale + side)).unlink(missing_ok=True)
    ship_evidence(film, dest / "dispatch.mp4", dest, "dispatch")
    sys.path.insert(0, str(REPO / "scripts"))
    import publish_feed
    publish_feed.renditions(dest)
    pinterest = pinterest_cut(dest)
    facebook = facebook_cut(dest, board, date)
    write(dest / "lean.json", {
        "schema": "lean_edition/1", "date": date, "title": board.get("title"), "episode": board.get("episode"),
        "tone": board.get("tone") or "", "look": look_name(board),
        "film_sha256": sha(dest / "dispatch.mp4"), "duration_s": facts.get("duration_s"),
        "lufs": facts.get("lufs"), "peak_dbfs": facts.get("peak_dbfs"),
        "panel": {"median": card["median"], "rounds": len(card["rounds"]), "release": card["release"],
                  "shortfall": card["shortfall"], "work_orders": len(load_orders()["orders"])},
        "pinterest_sha256": pinterest, "facebook": facebook,
        "music": ({"source": "lyria", "lane": lyria.get("lane"), "model": lyria.get("model"),
                   "beat_sha256": lyria.get("beat_sha256"), "credit": ""} if lyria else
                  {"source": "library", "track": (board.get("music") or {}).get("track"),
                   "credit": music_credit(board) if (OUT / "music_bed.wav").is_file() else ""}),
        "notes": soft, "delivered_at": now()})
    history = read(REPO / "ledger" / "dispatch_history.json")
    if not any(e.get("date") == date and e.get("slug") == publish_feed.slug(board["title"]) for e in history["dispatches"]):
        history["dispatches"].append({
            "date": date, "topic": board.get("topic") or board["title"], "slug": publish_feed.slug(board["title"]),
            "beat": board.get("beat") or "", "entities": board.get("entities") or [],
            "fingerprint": board.get("fingerprint") or {}, "palette": (board.get("fingerprint") or {}).get("palette", "")})
        (REPO / "ledger" / "dispatch_history.json").write_text(json.dumps(history, indent=2, ensure_ascii=False) + "\n",
                                                                encoding="utf-8")
    # Carry this film's panel findings forward: the next run reads them before it plans (TEXAS_STANDARD.md).
    try:
        import standards
        standards.build(REPO)
        print("lean: knowledge/craft/TEXAS_STANDARD.md now counts this film's panel findings. Add a line to its "
              "section 4 for each finding a better plan would have prevented.")
    except Exception as exc:  # noqa: BLE001
        print(f"lean: could not update the standard's findings ({exc}); the film ships anyway.")
    size = (dest / "dispatch.mp4").stat().st_size / 1e6
    paid_outputs.mark_published()   # this run's paid voice and beat shipped; the next run starts clean
    print(f"lean: runs/{date}/ holds the edition ({size:.1f} MB). NEXT: lean.py email, commit, push, open a READY "
          f"pull request, merge it, then the Docket feed, the Gmail draft and the social posts.")
    return 0


def ship_evidence(src: Path, dst: Path, dest: Path, stem: str) -> None:
    """Copy a cut's render manifest, judge's review and gate report beside its shipped file, with the
    manifest's stems copied too (as <stem>.voice.wav and <stem>.music.wav) and its paths pointed at
    the copies, so the gate can run again on runs/<date>/ at publish time."""
    m = src.with_name(src.name + ".render.json")
    if not m.is_file():
        return
    manifest = read(m)
    stems = {}
    for role, path in (manifest.get("stems") or {}).items():
        if path and Path(path).is_file():
            copy = dest / f"{stem}.{role}.wav"
            # the Facebook copy is the released master itself, whose manifest already names these copies
            # (December 9th edition: SameFileError at delivery), so a stem is copied only from elsewhere
            if Path(path).resolve() != copy.resolve():
                shutil.copyfile(path, copy)
            stems[role] = str(copy)
    manifest["stems"] = stems
    if manifest.get("plan") and Path(manifest["plan"]).is_file():
        planned = dest / "scene_plan.json"
        if Path(manifest["plan"]).resolve() != planned.resolve():
            shutil.copyfile(manifest["plan"], planned)
        manifest["plan"] = str(planned)
    write(dst.with_name(dst.name + ".render.json"), manifest)
    for side in (".review.json", ".gate.json"):
        if src.with_name(src.name + side).is_file():
            shutil.copyfile(src.with_name(src.name + side), dst.with_name(dst.name + side))


def pinterest_cut(dest: Path) -> str | None:
    """runs/<date>/dispatch-pinterest.mp4, the only file Pinterest gets: the film's own 1080 picture
    over the mix with no music bed (made by `lean.py cut`, gated and reviewed like the film), and a
    sidecar recording its SHA-256 and that it carries no music. The Upload-Post helper refuses a
    Pinterest video without that sidecar. Returns the cut's SHA-256, or None when there is none."""
    made = OUT / "film-pinterest.mp4"
    out = dest / "dispatch-pinterest.mp4"
    if not made.is_file():
        print("lean: no cut without music, so no Pinterest cut. Report Pinterest BLOCKED.")
        return None
    try:
        shutil.copyfile(made, out)
        ship_evidence(made, out, dest, "dispatch-pinterest")
        seconds = lambda f: float(subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)],
            capture_output=True, text=True).stdout.strip() or 0)
        if abs(seconds(out) - seconds(dest / "dispatch.mp4")) > 0.25:
            raise Problem("the Pinterest cut runs a different length from the film")
    except (Problem, OSError, ValueError) as exc:
        out.unlink(missing_ok=True)
        print(f"lean: the Pinterest cut failed, so Pinterest gets no film today.\n{str(exc)[:300]}")
        return None
    digest = sha(out)
    write(out.with_name(out.name + ".music.json"), {"video_sha256": digest, "source": "none"})
    print(f"  {out.name}  {out.stat().st_size / 1e6:.1f} MB, no music")
    return digest


def facebook_cut(dest: Path, board: dict, date: str) -> dict | None:
    """runs/<date>/dispatch-facebook.mp4, the only film Facebook gets (feed and Stories).

    Owner, December 6th, 2026: Facebook gets music again. The morning's copyright claims were
    occasional and voice only was an overreaction, so the Facebook copy is the released master itself,
    byte for byte, with its music (and no end card, playbook L1), plus a sidecar naming what it plays (`library` with
    the track, `lyria` with the lane, or `none`) that the Upload-Post helper checks. A failure here
    never stops the film: Facebook is then reported BLOCKED."""
    out = dest / "dispatch-facebook.mp4"
    master = dest / "dispatch.mp4"
    lyria = read(OUT / "music_lyria.json") if (OUT / "music_lyria.json").is_file() else None
    track = (board.get("music") or {}).get("track")
    if lyria:
        music_spec = {"source": "lyria", "lane": lyria.get("lane"), "model": lyria.get("model")}
    elif track and (credit := music_credit(board)) and credit.splitlines()[-1] in str(board.get("credits") or ""):
        music_spec = {"source": "library", "track": track}
    else:
        music_spec = {"source": "none", "reason": "the film carries no music bed"}
    try:
        sys.path.insert(0, str(REPO / "scripts"))
        import facebook_music
        made = facebook_music.facebook_copy(master, out, music_spec)
    except (Problem, OSError, ValueError, RuntimeError, subprocess.SubprocessError) as exc:
        out.unlink(missing_ok=True)
        out.with_name(out.name + ".music.json").unlink(missing_ok=True)
        print(f"lean: the Facebook copy failed, so Facebook gets no film today.\n{str(exc)[:300]}")
        return None
    music = made["music"]
    if made["sha256"] == sha(master):     # the same bytes, so the same manifest, review and gate report
        ship_evidence(master, out, dest, "dispatch")
    print(f"  {out.name}  {out.stat().st_size / 1e6:.1f} MB, the master with its music ({music['source']}"
          + (f", {music.get('track') or music.get('lane')}" if music.get("track") or music.get("lane") else "") + ")")
    return {"sha256": made["sha256"], "source": music["source"], "track": music.get("track"),
            "lane": music.get("lane")}


def git_read(repo: Path, *args: str) -> bytes:
    proc = subprocess.run(["git", *args], cwd=repo, capture_output=True)
    if proc.returncode:
        raise Problem("feed reconciliation could not read Git: " + proc.stderr.decode(errors="replace")[-400:])
    return proc.stdout


def main_snapshot(repo: Path) -> tuple[str, set[str]]:
    """No fetch or checkout here. The caller fetches; all reads then use one immutable main."""
    revision = git_read(repo, "rev-parse", "--verify", "origin/main^{commit}").decode().strip()
    paths = git_read(repo, "ls-tree", "-r", "--name-only", "-z", revision).decode().split("\0")
    return revision, set(paths)


def released_feed_info(repo: Path, revision: str, paths: set[str], date: str) -> tuple[dict, dict]:
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date):
        raise Problem("feed --date must be YYYY-MM-DD")
    prefix = f"runs/{date}"
    needed = {f"{prefix}/{name}" for name in ("lean.json", "storyboard.json", "dispatch.mp4", "poster.png")}
    if not needed <= paths:
        raise Problem(f"{date} is not a complete released Daily edition on origin/main")
    try:
        info = json.loads(git_read(repo, "show", f"{revision}:{prefix}/lean.json"))
        board = json.loads(git_read(repo, "show", f"{revision}:{prefix}/storyboard.json"))
    except (ValueError, TypeError) as exc:
        raise Problem(f"invalid released edition metadata for {date}") from exc
    if (info.get("schema") != "lean_edition/1" or info.get("date") != date
            or not re.fullmatch(r"[0-9a-f]{64}", str(info.get("film_sha256", "")))
            or not board.get("title") or board.get("title") != info.get("title")):
        raise Problem(f"released edition identity is inconsistent for {date}")
    return info, board


def feed_rows(feed: dict | list) -> list[dict]:
    rows = feed.get("videos") if isinstance(feed, dict) else feed
    if not isinstance(rows, list) or any(not isinstance(row, dict) for row in rows):
        raise Problem("Docket feed is not a list of video entries")
    return rows


def feed_identity_status(feed: dict | list, expected: dict) -> str:
    """Keep editorial copy intact. A same-path/id collision is work, never a second card."""
    base = feed.get("media_base", RAW).rstrip("/") if isinstance(feed, dict) else RAW

    def media(value):
        value = str(value or "")
        return base + value if value.startswith("/") else value

    matches = [row for row in feed_rows(feed) if row.get("id") == expected["id"]
               or row.get("video") == expected["video"]
               or media(row.get("video")) == RAW + expected["video"]]
    if not matches:
        return "missing"
    if len(matches) != 1:
        return "conflict"
    row = matches[0]
    return "listed" if (row.get("id") == expected["id"] and row.get("title") == expected["title"]
                        and row.get("date") == expected["date"] and media(row.get("video")) == RAW + expected["video"]
                        and media(row.get("poster")) == RAW + expected["poster"]) else "conflict"


def pending_feeds(repo: Path, docket: Path) -> dict:
    """Main's released artifacts and main's feed are the durable queue, not today's scratch."""
    import publish_feed
    dispatch_rev, paths = main_snapshot(repo)
    docket_rev, _ = main_snapshot(docket)
    feed = json.loads(git_read(docket, "show", f"{docket_rev}:docs/videos/videos.json"))
    feed_rows(feed)
    rows = []
    for path in sorted(paths):
        match = re.fullmatch(r"runs/(\d{4}-\d{2}-\d{2})/lean.json", path)
        if not match:
            continue
        date = match[1]
        info, board = released_feed_info(repo, dispatch_rev, paths, date)
        expected = publish_feed.entry(date, board, "", "", False, False)
        rows.append({"date": date, "id": expected["id"], "video": expected["video"],
                     "film_sha256": info["film_sha256"], "status": feed_identity_status(feed, expected)})
    return {"dispatch_main": dispatch_rev, "docket_main": docket_rev,
            "pending": [row for row in rows if row["status"] != "listed"],
            "listed": [row for row in rows if row["status"] == "listed"]}


def cmd_feed_pending(a) -> int:
    print(json.dumps(pending_feeds(REPO, Path(a.docket)), indent=2))
    return 0


def cmd_feed(a) -> int:
    # Explicit date is feed-only recovery, never init/voice/render of an older edition.
    date = a.date or marker()["date"]
    revision, paths = main_snapshot(REPO)
    info, board = released_feed_info(REPO, revision, paths, date)
    import publish_feed
    caption = (a.caption or "").strip() or board.get("feed_caption", "")
    fails = publish_feed.check_caption(caption)
    if fails:
        raise Problem("the feed caption (one or two plain sentences under the title): " + "; ".join(fails))
    docket = Path(a.docket)
    target = docket / "docs" / "videos" / "videos.json"
    if not target.is_file():
        raise Problem(f"{target} does not exist. --docket is the TexasAIDocket checkout.")
    before = target.read_bytes()
    feed = json.loads(before)
    entry = publish_feed.entry(date, board, caption, a.county,
                               f"runs/{date}/dispatch-720.mp4" in paths, f"runs/{date}/poster-540.jpg" in paths)
    status = feed_identity_status(feed, entry)
    if status == "listed":
        print(f"lean: {entry['id']} is already present. No feed or released artifact changed.")
        return 0
    if status == "conflict":
        raise Problem("the feed already has a conflicting card for this released film; inspect its existing PR, do not overwrite it")
    if isinstance(feed, dict) and feed.get("media_base", RAW).rstrip("/") != RAW:
        raise Problem("Docket media_base is not the released Dispatch main URL; do not add relative media under another host")
    if git_read(docket, "status", "--porcelain").strip():
        raise Problem("Docket worktree is not clean; reuse its existing feed PR or a separate clean worktree, never overwrite another worker")
    # Confirm the immutable main film, not a same-named local/scratch replacement.
    if hashlib.sha256(git_read(REPO, "show", f"{revision}:runs/{date}/dispatch.mp4")).hexdigest() != info["film_sha256"]:
        raise Problem("released film bytes do not match lean.json on origin/main")
    if target.read_bytes() != before:
        raise Problem("Docket feed changed during preparation; reread it before editing")
    if not isinstance(feed, dict):
        feed = {"videos": feed}
    # Recovering an old film must not put it ahead of newer films. Leave all existing
    # rows and their relative order/copy untouched; insert only this missing entry.
    rows = feed_rows(feed)
    index = next((i for i, row in enumerate(rows) if str(row.get("date", "")) < date), len(rows))
    feed["videos"] = rows[:index] + [entry] + rows[index:]
    feed.setdefault("media_base", RAW)
    target.write_text(json.dumps(feed, indent=2) + "\n", encoding="utf-8")
    print(f"lean: {entry['id']} is in {target}. The feed holds {len(feed['videos'])} films.")
    return 0


def cmd_email(a) -> int:
    date = marker()["date"]
    dest = run_dir(date)
    info, board = read(dest / "lean.json"), read(dest / "storyboard.json")
    post = (dest / "post.txt").read_text(encoding="utf-8").strip()
    base = f"{RAW}/runs/{date}"
    panel = info["panel"]
    score = (f"Panel median {panel['median']} after {panel['rounds']} round(s)."
             + (f" {panel['work_orders']} work order(s) fixed on the way." if panel.get("work_orders") else ""))
    claims = read(dest / "claims.json") if (dest / "claims.json").is_file() else {"claims": []}
    rows = claims.get("claims", claims) if isinstance(claims, dict) else claims
    urls = list(dict.fromkeys(str(c.get("url")) for c in rows if isinstance(c, dict) and c.get("url")))
    credits = (dest / "credits.txt").read_text(encoding="utf-8").strip() if (dest / "credits.txt").is_file() else ""
    subject = f"Texas AI Dispatch {date} - {board['title']}"
    lines = [subject, "", f"Video (1080x1920): {base}/dispatch.mp4", f"Phone copy (720p): {base}/dispatch-720.mp4",
             f"Poster: {base}/poster.png", f"On the site: {SITE}", "",
             f"Runtime {info['duration_s']} seconds. {score}", "", "-----BEGIN CAPTION-----", post,
             "-----END CAPTION-----", "", "SOURCES"] + urls + ["", "CREDITS", credits]
    for extra in info.get("notes") or []:
        lines += ["", f"Note: {extra}"]
    if (OUT / "social.json").is_file():
        lines += ["", "SOCIAL", json.dumps(read(OUT / "social.json"), indent=2)]
    (dest / "email.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    esc = lambda s: (s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"))
    html = [f"<h2>{esc(board['title'])}</h2>",
            f'<p><a href="{base}/dispatch.mp4"><img src="{base}/poster-540.jpg" width="270" alt="poster"></a></p>',
            f'<p><a href="{base}/dispatch.mp4"><b>Download the video (1080x1920)</b></a> &middot; '
            f'<a href="{base}/dispatch-720.mp4">Phone copy (720p)</a> &middot; <a href="{SITE}">On the site</a></p>',
            f"<p>Runtime {info['duration_s']} seconds. {esc(score)}</p>", "<h3>Caption, ready to paste</h3>",
            f'<pre style="white-space:pre-wrap;font-family:inherit">{esc(post)}</pre>', "<h3>Sources</h3><ul>"]
    html += [f'<li><a href="{u}">{esc(u)}</a></li>' for u in urls]
    html += ["</ul>", "<h3>Credits</h3>", f'<pre style="white-space:pre-wrap;font-family:inherit">{esc(credits)}</pre>']
    (dest / "email.html").write_text("\n".join(html) + "\n", encoding="utf-8")
    print(f"lean: runs/{date}/email.md and email.html. Subject: {subject}\n"
          "Create the Gmail DRAFT with email.html as htmlBody, addressed to the connected profile's own "
          "address, read it back, then: lean.py receipt --draft-id <id>")
    return 0


def cmd_commit(a) -> int:
    """Stage and commit the edition. `--sparse` matters: a plain `git add` silently skips the
    video files in a sparse checkout, and the pull request then ships an edition with no film."""
    date = marker()["date"]
    dest = run_dir(date)
    if not (dest / "lean.json").is_file():
        raise Problem("deliver first: lean.py deliver")
    git = lambda *args: subprocess.run(["git", *args], cwd=REPO, capture_output=True, text=True)
    git("config", "user.name", "Talon Sturgill")
    git("config", "user.email", "Talon.sturgill@gmail.com")
    paths = [f"runs/{date}", "ledger/dispatch_history.json", "video-engine/src/daily", "video-engine/public",
             "knowledge/craft/TEXAS_STANDARD.md"]
    added = git("add", "--sparse", "--", *paths)
    if added.returncode != 0:
        raise Problem("git add failed: " + added.stderr.strip()[-400:])
    staged = git("diff", "--cached", "--name-only").stdout.split()
    tracked = git("ls-files", "--", f"runs/{date}/dispatch.mp4").stdout.strip()
    if f"runs/{date}/dispatch.mp4" not in staged and not tracked:
        raise Problem("the film did not stage. Run: git add --sparse -f runs/%s/dispatch.mp4" % date)
    if not staged:
        print("lean: nothing new to commit.")
        return 0
    title = read(dest / "storyboard.json").get("title", "")
    done = git("commit", "-m", a.message or f"Dispatch {date}: {title}")
    if done.returncode != 0:
        raise Problem("git commit failed: " + (done.stdout + done.stderr).strip()[-600:])
    print(f"lean: committed {len(staged)} files for {date}. Push the branch and open a READY pull request.")
    return 0


def cmd_receipt(a) -> int:
    date = marker()["date"]
    if not (run_dir(date) / "lean.json").is_file():
        raise Problem("deliver first: lean.py deliver")
    write(OUT / "delivered.json", {"date": date, "draft_id": a.draft_id, "pull_request": a.pr or "",
                                   "merged": bool(a.merged), "recorded_at": now()})
    print(f"lean: {date} is delivered. The run may end after the short retro.")
    return 0


def state(date: str) -> list[tuple[str, bool]]:
    return [("board", board_path().is_file()), ("voice", (OUT / "vo.wav").is_file()),
            ("timed board", (OUT / "storyboard.json").is_file()), ("rough cut", (OUT / "roughcut.mp4").is_file()),
            ("film", (OUT / "film.mp4").is_file()), ("panel says ship", (OUT / "report_card.json").is_file()
             and read(OUT / "report_card.json").get("verdict") == "ship"),
            ("edition in runs/", (run_dir(date) / "lean.json").is_file()),
            ("draft read back", (OUT / "delivered.json").is_file())]


def cmd_status(a) -> int:
    if not MARKER.is_file():
        print("lean: no run is armed.")
        return 0
    date = read(MARKER)["date"]
    print(f"lean: {date}")
    for label, done in state(date):
        print(f"    {'done' if done else '....'}  {label}")
    left = open_orders(load_orders())
    for o in left:
        print(f"    open  {o['id']} [{o['kind']}] {o['what'][:160]}")
    print(f"    {hours_left(date):.1f} hours left in the edition's day")
    return 0


def hours_left(date: str) -> float:
    """Hours until the edition's day ends (UTC, the day the scheduler fired). The editing loop runs
    inside it: the routine fires at 05:00 UTC, so a film has about 19 hours to clear the bar."""
    end = datetime.fromisoformat(date).replace(tzinfo=timezone.utc).timestamp() + 86400
    return max(0.0, (end - datetime.now(timezone.utc).timestamp()) / 3600)


def cmd_no_exit(a) -> int:
    date = marker()["date"]
    rows = state(date)
    if rows[-1][1]:
        print(f"lean no-exit: {date} is delivered. The run may end.")
        return 0
    todo = next(label for label, done in rows if not done)
    paid_outputs.verify(0)   # loud when this run paid for outputs and has shipped none of them
    card = read(OUT / "report_card.json") if (OUT / "report_card.json").is_file() else {"rounds": []}
    capped = card.get("release") == "round_cap"
    left = open_orders(load_orders(), ("hard_fail", "check") if capped else ("defect", "hard_fail", "check"))
    print(f"lean no-exit: {date} IS NOT DELIVERED. Next thing owed: {todo}."
          + (f" {len(left)} work order(s) open: {', '.join(o['id'] for o in left)}." if left else "")
          + f" Panel round {len(card.get('rounds', []))} of {round_cap()}. There is no stop state short of a "
          "delivered film. Each round fixes every open work order; at round five the cut ships. Out of time, "
          "context or budget means simpler scenes done well, never a skipped day. Carry on.")
    return 1


# ------------------------------------------------------------------ selftest

def cmd_selftest(a) -> int:
    fails = 0

    def ok(label, cond, extra=""):
        nonlocal fails
        print(f"  {'ok  ' if cond else 'FAIL'}  {label}{'' if cond else '  ' + str(extra)}")
        fails += 0 if cond else 1

    try:
        sys.path.insert(0, str(REPO / "scripts"))
        import standards
        block = standards.render(REPO)
        ok("the standard's findings rebuild from the shipped panel records",
           block.startswith(standards.START) and block.endswith(standards.END) and "### 1." in block)
        ok("the standard is in place with its findings block", standards.main(["", "check"]) == 0)
    except Exception as exc:  # noqa: BLE001
        ok("the standard's findings rebuild from the shipped panel records", False, exc)
    board = {"date": "2026-11-12", "title": "T", "episode": "daily-sample", "credits": "X", "scenes": [
        {"id": "s1", "county": "Taylor", "region": "rolling_plains", "vo": "One two three four.",
         "vo_claims": ["c1"], "visual_events": [{"id": "e1", "at_phrase": "three", "duration_s": 9}],
         "sound": [{"wav": "assets/sfx/x.wav", "event_id": "e1"}]},
        {"id": "s2", "county": "Taylor", "region": "rolling_plains", "vo": "Five six seven.", "vo_claims": ["c1"]}],
        "shots": [{"id": "a", "scene_id": "s1", "framing": "wide", "view": "v1"},
                  {"id": "b", "scene_id": "s1", "framing": "close", "view": "v2", "at_phrase": "three"},
                  {"id": "c", "scene_id": "s2", "framing": "medium", "view": "v3"}]}
    times = [0.5, 0.9, 1.4, 1.9, 3.0, 3.4, 3.9]
    words = [{"word": w, "start": t, "end": t + 0.3} for w, t in zip("One two three four. Five six seven.".split(), times)]
    cues = [{"start": 0.5, "end": 2.2, "text": "One two three four."}, {"start": 3.0, "end": 4.2, "text": "Five six seven."}]
    timed, sfx = timed_board(board, words, cues)
    s1, s2 = timed["scenes"]
    ok("the first scene starts at zero", s1["start_s"] == 0.0)
    ok("the second scene cuts in the pause before its first word", 2.2 <= s2["start_s"] < 3.0, s2["start_s"])
    ok("scenes tile the story with no hole", abs(s1["start_s"] + s1["duration_s"] - s2["start_s"]) < 1e-6
       and abs(s2["start_s"] + s2["duration_s"] - timed["runtime_s"]) < 1e-6)
    e = s1["visual_events"][0]
    ok("an event lands on its phrase", abs(e["at_s"] - 1.4) < 1e-6, e)
    ok("an event is clamped inside its scene", e["at_s"] + e["duration_s"] <= s1["duration_s"] + 1e-6, e)
    ok("a sound rides its event", sfx and abs(sfx[0]["at_s"] - 1.4) < 1e-6, sfx)
    shots = timed["shots"]
    ok("shots are in order and cover every scene", [x["id"] for x in shots] == ["a", "b", "c"]
       and abs(shots[1]["start_s"] - 1.4) < 1e-6 and abs(shots[2]["start_s"] - s2["start_s"]) < 1e-6, shots)
    ok("no shot is shorter than a blink", all(x["duration_s"] >= 0.4 for x in shots), shots)
    try:
        timed_board(board, words[:-1], cues)
        ok("a narration edit after the voice is refused", False)
    except Problem:
        ok("a narration edit after the voice is refused", True)
    ok("house style catches a dash and a colon and leaves a clock time",
       len(copy_problems("x", "A \u2014 b: c at 9:30")) == 2, copy_problems("x", "A \u2014 b: c at 9:30"))
    limits = cfg()["film"]
    thin = plan_problems(board, limits, 120)
    fb = film_beats({"music": {"track": "amazing_plan"}}, 30.0)
    ok("a film with a beat-led bed carries its beats, in order and inside the film",
       len(fb) > 30 and fb == sorted(fb) and fb[-1] <= 30.0, fb[:4])
    ok("a bed with no clear beat, or no bed, carries none (the film falls back to 120 BPM)",
       film_beats({"music": {"track": "echoes_of_time_v2"}}, 30.0) == [] and film_beats({}, 30.0) == [])
    cut_shots = [{"id": "a", "start_s": 0.0}, {"id": "b", "start_s": 3.0}, {"id": "c", "start_s": 6.0}]
    hits = cut_whooshes({"look": "v2"}, cut_shots, [{"at_s": 5.8}, {"at_s": 3.0}])
    ok("no film whooshes on every cut any more (PLAYBOOK A6): a plain cut is silent", hits == [], hits)
    wipe_shots = [{"id": "a", "start_s": 0.0}, {"id": "b", "start_s": 3.0, "transition": "wipe"},
                  {"id": "c", "start_s": 6.0, "transition": "wipe"}]
    hits = cut_whooshes({"look": "v2"}, wipe_shots, [{"at_s": 5.8}])
    have = (REPO / WHOOSH_WAV).is_file()
    ok("a wipe carries its whoosh, and a wipe whose lead-in already has a sound gets none",
       (not have and hits == []) or ([h["at_s"] for h in hits] == [round(3.0 - WHOOSH_LEAD_S, 3)]), hits)
    ok("a film with the studio off, or on look v1, gets no whoosh",
       cut_whooshes({"look": "v2", "motion": "off"}, cut_shots, []) == []
       and cut_whooshes({"look": "v1"}, cut_shots, []) == [])
    ok("a thin board is caught on paper: no treatment, no throughline, no one on screen, too few beats",
       sum(any(k in p for p in thin) for k in ("treatment.logline", "throughline", "beats for about",
                                               "shots name a person", "draw needs a subject")) == 5, thin)
    n = 12
    rich = {"treatment": {k: "x" for k in ("logline", "cold_open", "turn", "button")},
            "hero": {"name": "the pole camera", "why": "it is the machine the story is about"},
            "throughline": {"object": "the clipboard", "states": [{"scene_id": f"s{i}", "state": "changed"} for i in (1, 5, 12)]},
            "scenes": [{"id": f"s{i}", "visual_events": [
                {"id": f"s{i}-{j}", "draw": {"subject": "the lineworker", "action": "points at the pole"},
                 "sound": __file__, "label": "Crack found" if j == 0 else ""} for j in range(2)]} for i in range(1, n + 1)],
            "shots": [{"id": f"h{i}", "scene_id": f"s{i // 2 + 1}", "framing": "wide", "view": f"v{i // 2}",
                       "cast": ["lineworker"] if i % 3 else []} for i in range(2 * n)]}
    ok("a board with the full plan passes", plan_problems(rich, limits, 300) == [], plan_problems(rich, limits, 300))
    v3_from = cfg()["look"].get("v3_from", "9999")
    ok("the look is stamped from the dates, and an explicit look wins",
       look_name({"date": v3_from}) == "v3" and look_name({"date": "2026-11-20"}) == "v2"
       and look_name({"date": "2026-10-01"}) == "v1" and look_name({"date": v3_from, "look": "v2"}) == "v2"
       and look_v2({"look": "v3"}) and not look_v3({"look": "v2"}))
    art = {"world": "a Lubbock gin yard at first light in October", "plate": "stencil", "type": "slab",
           "light": "golden", "texture": "grain", "signature_shot": "the bale rises past the sun",
           "palette": {"paper": "#efe6d2", "ink": "#1f2a2e", "accent": "#d0662a", "accent2": "#3d6d7a",
                       "shade": "#5a5566", "sky": "#e9d7b4", "ground": "#b99a6a"},
           "lead": {"name": "the moisture probe", "is": "a steel rod in the module", "stands_for": "the model"}}
    good = {**rich, "hero": {"name": "the moisture probe", "why": "it decides the day"}, "art": art,
            "ask": "Would you let a probe pick your harvest day?",
            "scenes": [{**sc, "mechanism": i == 3, "visual_events": [
                {**e, "label": "1 IN 9 WET · PER AGRILIFE" if j == 0 else e["label"]}
                for j, e in enumerate(sc["visual_events"])]} for i, sc in enumerate(rich["scenes"])]}
    ok("a fully art directed v3 board passes", art_problems(good) == [], art_problems(good))
    candy = {**good, "hero": {"name": "Gizmo, the drone with a face", "why": "it smiles"}, "ask": "Thoughts",
             "art": {**art, "plate": "glass", "palette": {**art["palette"], "accent": "#ff00ff", "accent2": "#00ffff",
                                                          "sky": "#ffff00", "ink": "#9a9a9a"}},
             "scenes": [{k: v for k, v in sc.items() if k != "mechanism"} for sc in rich["scenes"]]}
    bad = art_problems(candy)
    ok("v3 catches a gadget face, candy colour, weak ink, a bad plate, no mechanism, unsourced numbers and a "
       "generic ask", sum(any(k in p for p in bad) for k in ("a 'face'", "saturation", "ink #9a9a9a", "art.plate",
                                                           "mechanism", "name their source", "must be a question"))
       == 7, bad)
    ok("a v3 board with no art is told to art direct", "board.art is missing" in art_problems({})[0])
    hist = REPO / "out" / "selftest-runs"
    shutil.rmtree(hist, ignore_errors=True)
    for day, lead, cast, plate in (("2026-12-01", "the digital twin", ["farmer", "owner"], "tag"),
                                   ("2026-12-02", "the moisture probe", ["scientist"], "stencil")):
        (hist / day).mkdir(parents=True)
        write(hist / day / "storyboard.json", {"date": day, "episode": f"ep-{day}", "hero": {"name": lead},
                                               "art": {**art, "plate": plate, "lead": {"name": lead}},
                                               "shots": [{"id": "x", "cast": cast}]})
    same = {**good, "date": "2026-12-03", "episode": "ep-2026-12-02",
            "shots": good["shots"] + [{"id": "z", "cast": ["farmer", "scientist", "hand"]}]}
    vp = variety_problems(same, "2026-12-03", hist)
    ok("variety catches yesterday's lead, plate, type, light and accent, two returning faces and a reused episode",
       sum(any(k in p for p in vp) for k in ("lead again", "art.plate", "art.type", "art.light", "accent",
                                             "cast ids", "already used")) == 7, vp)
    fresh = {**same, "episode": "ep-new", "shots": good["shots"] + [{"id": "z", "cast": ["grower-ruiz", "farmer"]}],
             "art": {**art, "plate": "ledger", "type": "serif", "light": "overcast",
                     "palette": {**art["palette"], "accent": "#3f7d4a"}, "lead": {**art["lead"], "name": "the gin's camera"}}}
    ok("a fresh film after the same two days passes variety", variety_problems(fresh, "2026-12-03", hist) == [],
       variety_problems(fresh, "2026-12-03", hist))
    shutil.rmtree(hist, ignore_errors=True)
    held = {"runtime_s": 30.0, "scenes": [{"start_s": 0.0, "visual_events": [{"at_s": 0.0}, {"at_s": 4.0}]},
                                          {"start_s": 12.0, "visual_events": [{"at_s": 9.5}]}]}
    ok("a stretch with no new picture is named on the measured clock",
       len(beat_problems(held)) == 2 and "4.0s to 21.5s" in beat_problems(held)[0], beat_problems(held))
    said = "The lineworker ticks the first box, and then she waits for the crew.".split()
    heard = [{"text": w, "center": 1.0 + 0.4 * i} for i, w in enumerate(
        "The line worker ticks the first box and then she waits for the crew".split())]
    got = match_times(said, heard)
    ok("a word the recognizer split still gets a measured time, in order",
       len(got) == len(said) and got == sorted(got) and abs(got[2] - heard[3]["center"]) < 1e-6, got)
    spans = cue_spans(said)
    ok("captions break at the comma and carry every word once",
       [w for a, b in spans for w in said[a:b]] == said and len(spans) == 2, spans)
    ok("the bar is read from the rubric", bar() > 0)
    ok("the config parses", cfg()["panel"]["judges"] >= 1)
    ok("the round cap is five", round_cap() == 5 and cfg()["panel"].get("round_cap") == 5, cfg()["panel"])
    # The editing loop: five rounds, every defect a work order, and the fifth round's cut ships.
    card, book, need = {"date": "2030-01-01", "rounds": []}, {"orders": []}, 7.0
    for n in range(1, 9):
        try:
            grade_round(card, book, [6.0, 6.0, 6.5], "%064x" % n, [f"defect {n} at 3s: the nurse stands still"], [], need, 5)
        except Problem:
            break
        for o in open_orders(book):
            o.update(status="fixed", fix="redrew it")
    ok("the loop stops at five rounds and the fifth cut ships",
       len(card["rounds"]) == 5 and card["verdict"] == "ship" and card["release"] == "round_cap", card.get("verdict"))
    ok("every defect of rounds one to four became a work order", len([o for o in book["orders"] if o["kind"] == "defect"]) == 4)
    ok("a defect named again points at the fix that did not work",
       book["orders"][-1].get("repeat_of") and "did not work" in book["orders"][-1].get("instruction", ""))
    card, book = {"date": "2030-01-01", "rounds": []}, {"orders": []}
    grade_round(card, book, [6.0, 6.0, 6.0], "%064x" % 99, ["the map is flat"], [], need)
    try:
        grade_round(card, book, [8.0, 8.0, 8.0], "%064x" % 100, [], [], need)
        blocked = False
    except Problem:
        blocked = True
    ok("the next round waits until every open work order says what was done", blocked)
    for o in open_orders(book):
        o.update(status="fixed", fix="drew the lines on")
    grade_round(card, book, [7.0, 7.5, 8.0], "%064x" % 100, [], [], need)
    ok("a cut that clears the bar ships", card["verdict"] == "ship" and card["release"] == "panel_pass")
    # THE REVIEW BUDGET (owner, December 10th, 2026): review is a backstop, at most a share of the run
    with tempfile.TemporaryDirectory() as d:
        sp = Path(d) / "spend.jsonl"
        ok("no spend records measure nothing and never block", review_share(sp) is None
           and not budget_spent(None, 3, 0.10))
        sp.write_text("\n".join(json.dumps(r) for r in [
            {"role": "make", "agent": "writer", "tokens": 400000}, {"role": "review", "agent": "judge-1", "tokens": 20000},
            {"role": "review", "agent": "judge-2", "tokens": 20000}, "not json", {"role": "review", "tokens": "x"}]
            if isinstance(r, dict)) + "\nnot json\n")
        got = review_share(sp)
        ok("review share is review tokens over all tokens, broken lines skipped",
           got and got["review"] == 40000 and got["total"] == 440000, got)
        ok("one round at 9 percent leaves room for none more at 10 percent, two rounds at 20 percent do not",
           budget_spent(got, 1, 0.10) and not budget_spent(got, 1, 0.20), got)
        sp.write_text(json.dumps({"role": "review", "agent": "judge", "tokens": 9}) + "\n")
        ok("review records with no make records measure nothing (a run never stops on missing records)",
           review_share(sp) is None)
    card, book = {"date": "2030-01-01", "rounds": []}, {"orders": []}
    grade_round(card, book, [6.0, 6.0, 6.0], "%064x" % 7, ["s3 the nurse stands still: give her the line"], [], need, 5,
                budget_out=True)
    ok("out of review budget, this round is the last and ships by the round cap's path",
       card["verdict"] == "ship" and card["release"] == "round_cap" and card.get("capped_by") == "review_budget"
       and len(card["rounds"]) == 1 and not open_orders(book, ("defect",)), card)
    ok("the review budget is a share in config, starting at ten percent", review_budget() == 0.10, review_budget())
    # THE FIRST DRAFT RULES: the panel's repeated notes, applied on paper before anything is paid for
    talk = {"scenes": [{"vo": "A clinic in Lubbock uses an AI scribe on I-27."},
                       {"vo": "Here's the thing. The catch. It writes 4,000 notes a week."}]}
    notes = script_notes(talk)
    ok("the script pass names a missing date, a missing next step, an ending on a figure and filler lines",
       sum(any(k in n for n in notes) for k in ("no line carries a date", "what happens next", "ends on a figure",
                                                "filler line", "previews instead")) == 5, notes)
    ok("a date or a road is not a figure, a count is", not has_figure("The vote is January 12th, 2027 on I-45.")
       and has_figure("It flags 37% of them.") and has_figure("Forty clinics use it."))
    good = {"scenes": [{"vo": "On December 9th, a clinic in Lubbock started using an AI scribe."},
                       {"vo": "It writes 4,000 notes a week, and doctors sign each one."},
                       {"vo": "The county votes in January on whether every clinic gets it."}]}
    ok("a dated script with its next step after the numbers has no notes", script_notes(good) == [], script_notes(good))
    lo, hi, wpm = word_budget()
    ok("the writer's word budget is the length band read at the target pace",
       wpm == 170 and lo == max(cfg()["film"]["words_min"], round(cfg()["film"]["seconds_min"] * 170 / 60))
       and hi == min(cfg()["film"]["words_max"], round(cfg()["film"]["seconds_max"] * 170 / 60)), (lo, hi, wpm))
    ok("the script critic is handed the standard's story repeats, read at run time", len(story_repeats()) >= 1,
       story_repeats())
    brief = script_brief(good)
    ok("the script brief carries the rubric's story axis as the rubric words it", "story" in brief and " ".join(
        str(__import__("yaml").safe_load((REPO / "config" / "dispatch_rubric.yaml").read_text())["rubric"]["axes"]
            ["story"]["asks"]).split())[:40] in brief)
    slow = [{"word": "w", "start": round(i * 0.4, 3), "end": round(i * 0.4 + 0.3, 3)} for i in range(120)]
    brisk = [{"word": "w", "start": round(i * 0.35, 3), "end": round(i * 0.35 + 0.3, 3)} for i in range(120)]
    ok("the pace is measured over the speech span: 150 a minute is slow, 171 is inside the band",
       pace_miss(slow) > 0 and pace_miss(brisk) == 0 and 149 < pace(slow)[0] < 152, (pace(slow), pace(brisk)))
    gappy = [dict(w) for w in brisk]
    for w in gappy[60:]:
        w["start"] += 2.0
        w["end"] += 2.0
    ok("a long gap inside the read is outside the band too, and the note asks for a closer read",
       pace_miss(gappy) > 0 and "gap" in pace_note(gappy), pace(gappy))
    accent = legible_accent("#dba128", "#f1efe6", 4.5)       # December 2nd: 1.99:1 on its paper
    ok("an amber accent at 2:1 on light paper is darkened, same hue, to 4.5:1",
       contrast(accent, "#f1efe6") >= 4.5 and abs(_hue(accent)[0] - _hue("#dba128")[0]) < 4, accent)
    ok("an accent on dark paper is lightened instead", contrast(legible_accent("#5a3a10", "#1d2430", 4.5), "#1d2430") >= 4.5)
    pal_board = {"art": {"palette": {"accent": "#e0962f", "accent2": "#2f7a8c", "paper": "#f4ede1"}}}  # December 8th
    ok("the board's accent is corrected at plan time and says so", steer_board(pal_board)
       and contrast(pal_board["art"]["palette"]["accent"], "#f4ede1") >= 4.5)
    many = [{"id": f"s{i}-snd", "at_s": i * 0.9, "wav": "x"} for i in range(60)] + [
        {"id": "cut3-whoosh", "at_s": 20.05, "wav": "x"}]
    kept = cap_sfx(many, 50.0)
    ok("a film carries at most eight designed effects in 45 seconds, never two inside two seconds",
       len(kept) <= int(8 * 50 / 45) and all(b["at_s"] - a["at_s"] >= 2.0 for a, b in zip(kept, kept[1:])), kept)
    quiet = {"date": "2026-12-10", "scenes": [{"id": "s1", "vo": "x", "visual_events": [
        {"id": "e1", "draw": {"subject": "the clerk", "action": "stamps the form"}},
        {"id": "e2", "draw": {"subject": "the counter", "action": "counts up to 4,000"}}]}]}
    got = plan_problems(quiet, limits, 20, shots=False)
    ok("a beat needs no sound, and a figure that counts up is restaged to land on its word",
       not any("no sound" in g for g in got) and any("counts up" in g for g in got), got)
    try:
        grade_round({"date": "x", "rounds": []}, {"orders": []}, [5, 5, 5], "%064x" % 1, [], [], need)
        silent = False
    except Problem:
        silent = True
    ok("a round under the bar must name its defects", silent)
    hard = {"date": "x", "rounds": []}
    grade_round(hard, {"orders": []}, [9, 9, 9], "%064x" % 2, [], ["typo on the card at 12s"], need)
    ok("a hard fail before the cap goes back for a fix, whatever the score", hard["verdict"] == "revise")
    last = {"date": "x", "rounds": []}
    hb = {"orders": []}
    for n in range(1, 6):
        grade_round(last, hb, [6, 6, 6], "%064x" % (200 + n), ["flat map"], ["typo at 12s"] if n == 5 else [], need, 5)
        for o in open_orders(hb, ("defect",)):
            o.update(status="fixed", fix="redrew it")
        if n < 5:
            for o in open_orders(hb):
                o.update(status="fixed", fix="redrew it")
    ok("a hard fail in round five is fixed on that cut and it ships, with no sixth round",
       last["verdict"] == "ship" and last["release"] == "round_cap" and len(open_orders(hb, ("hard_fail",))) == 1)
    if a.render:
        work = REPO / "out" / "selftest"
        work.mkdir(parents=True, exist_ok=True)
        ref = read(REPO / "runs" / "2026-10-21" / "storyboard.json")
        ref["episode"] = "reference-2026-10-21"
        ref["shots"] = ref["film_direction"]["shots"]   # Remotion merges props over the default board
        write(work / "reference.json", ref)
        for name, props, frame in (("default", None, 60), ("reference", work / "reference.json", 300)):
            target = work / f"{name}.png"
            target.unlink(missing_ok=True)
            cmd = ["npx", "--no-install", "remotion", "still", "src/index.ts", "Daily", str(target),
                   f"--frame={frame}", "--scale=0.5", "--log=error"] + ([f"--props={props}"] if props else [])
            proc = subprocess.run(cmd, cwd=ENGINE, capture_output=True, text=True)
            ok(f"the Daily composition renders the {name} board", proc.returncode == 0 and target.is_file()
               and target.stat().st_size > 20000, (proc.stdout + proc.stderr)[-600:])
    stage_from = cfg()["look"].get("stage_from", "9999")
    ok("the stage is on from its date, and a board can say so itself",
       stage_on({"date": stage_from}) and not stage_on({"date": "2026-12-08"}) and stage_on({"date": "2026-12-08", "stage": True})
       and not stage_on({"date": stage_from, "stage": False}))
    import shot_plan
    ok("the shot plan holds (voice first, a purpose on every shot, cues on their words)", shot_plan.selftest() == 0)
    whoosh_shots = [{"start_s": 0.0, "stage": {}}, {"start_s": 3.0, "stage": {"transition_in": "cut"}},
                    {"start_s": 6.0, "stage": {"transition_in": "wipe"}}]
    whooshes = cut_whooshes({"date": stage_from, "look": "v3"}, whoosh_shots, [])
    ok("a stage film's cuts on the action are silent; only its wipe carries a whoosh",
       not (REPO / WHOOSH_WAV).is_file() or [w["at_s"] for w in whooshes] == [round(6.0 - WHOOSH_LEAD_S, 3)],
       str(whooshes))
    print("\nlean selftest: " + ("clean" if not fails else f"{fails} failure(s)"))
    import music_rotation
    ok("the shared music rotation holds", music_rotation.self_test() == 0)
    taken = {"date": "2026-12-06", "music": {"track": "deep_haze"}}
    ok("a film on the deck Reel's track the same day is refused", bool(rotation_problem(taken, "2026-12-06")))
    swapped, note = rotate_music(dict(taken), "2026-12-06")
    ok("the last resort swap lands on an allowed track",
       note and not rotation_problem(swapped, "2026-12-06"), (note, swapped.get("music")))
    ok("a board with no music is left alone", rotation_problem({"date": "2026-12-06"}, "2026-12-06") is None)
    return 1 if fails else 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("init"); p.add_argument("--date", required=True); p.set_defaults(fn=cmd_init)
    sub.add_parser("script").set_defaults(fn=cmd_script)
    p = sub.add_parser("voice"); p.add_argument("--takes", type=int, default=1); p.add_argument("--backup", action="store_true")
    p.add_argument("--take", help="lock a paid take already on disk instead of paying for a new one"); p.set_defaults(fn=cmd_voice)
    sub.add_parser("time").set_defaults(fn=cmd_time)
    p = sub.add_parser("paint"); p.add_argument("--plan", action="store_true"); p.add_argument("--proof", action="store_true")
    p.set_defaults(fn=cmd_paint)
    p = sub.add_parser("still"); p.add_argument("--at", required=True); p.add_argument("--scale", default="0.5"); p.set_defaults(fn=cmd_still)
    p = sub.add_parser("cut"); p.add_argument("--draft", action="store_true"); p.set_defaults(fn=cmd_cut)
    sub.add_parser("frames").set_defaults(fn=cmd_frames)
    p = sub.add_parser("check"); p.add_argument("--board", action="store_true"); p.add_argument("--plan", action="store_true")
    p.set_defaults(fn=cmd_check)
    p = sub.add_parser("plan"); p.add_argument("--again", action="store_true"); p.set_defaults(fn=cmd_plan)
    sub.add_parser("script-pass").set_defaults(fn=cmd_script_pass)
    p = sub.add_parser("spend"); p.add_argument("--role", required=True, choices=("make", "review"))
    p.add_argument("--agent", required=True); p.add_argument("--tokens", required=True, type=int)
    p.add_argument("--usd", type=float); p.set_defaults(fn=cmd_spend)
    p = sub.add_parser("panel"); p.add_argument("--scores", required=True)
    p.add_argument("--hard-fail", action="append"); p.add_argument("--defect", action="append")
    p.add_argument("--defects", help="several defects separated by | or new lines"); p.set_defaults(fn=cmd_panel)
    p = sub.add_parser("fixed"); p.add_argument("--order", required=True); p.add_argument("--how", required=True)
    p.set_defaults(fn=cmd_fixed)
    sub.add_parser("deliver").set_defaults(fn=cmd_deliver)
    p = sub.add_parser("feed"); p.add_argument("--docket", required=True); p.add_argument("--county", required=True)
    p.add_argument("--caption"); p.add_argument("--date"); p.set_defaults(fn=cmd_feed)
    p = sub.add_parser("feed-pending"); p.add_argument("--docket", required=True); p.set_defaults(fn=cmd_feed_pending)
    sub.add_parser("email").set_defaults(fn=cmd_email)
    p = sub.add_parser("commit"); p.add_argument("--message"); p.set_defaults(fn=cmd_commit)
    p = sub.add_parser("receipt"); p.add_argument("--draft-id", required=True); p.add_argument("--pr")
    p.add_argument("--merged", action="store_true"); p.set_defaults(fn=cmd_receipt)
    sub.add_parser("status").set_defaults(fn=cmd_status)
    sub.add_parser("no-exit").set_defaults(fn=cmd_no_exit)
    p = sub.add_parser("selftest"); p.add_argument("--render", action="store_true"); p.set_defaults(fn=cmd_selftest)
    a = ap.parse_args()
    try:
        return a.fn(a)
    except Problem as exc:
        print(f"\nlean {a.cmd}: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
