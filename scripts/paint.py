#!/usr/bin/env python3
"""paint.py: the painted look for the daily film (December 8th, 2026).

WHY

The owner, December 7th, 2026: "our humans are like super ... deformed" and "I want it to be like
showstopper. Like when they watch our videos, the last thing they care about is that it's AI."
The study that day (knowledge/craft/PAINTED.md) found the films he admired are generated
feature-animation frames cut every 1.3 to 2.4 seconds on faces, in deep warm-against-cool colour,
with no words on screen. Ours are drawn in code. More tuning of code drawings does not reach that,
so a painted film generates its people and places as stills and the engine moves them with its own
camera, light and cuts (look3/Painted.tsx).

WHAT IT DOES

Reads out/dispatch/board.json and paints, with config/paint.json's model:

  1. One character sheet per person in `board.cast_bible` (at most max_cast_sheets), so the same
     person looks the same in every shot. A sheet is the person standing, front and three quarter,
     on a plain backdrop, in the house style.
  2. One painting per shot that carries `paint` (what the frame shows: who, doing what, feeling
     what, where, in what light). The sheets of the people the shot casts go with the request as
     reference images. A shot with `paint_from: "<shot id>"` reuses that shot's painting with its
     own framing and move, so a film cuts every two or three seconds on fewer paintings.

It writes each picture under video-engine/public/generated/daily/<date>/ and stamps `plate` on the
board's shots, so `lean.py time` carries it into the storyboard and the film draws it. Text never
goes in a painting: every number, name, label and caption stays renderer native and sourced.

NO VIDEO GENERATION

The owner, December 8th, 2026: "I wanted you to create the library and then use code to make videos
from the library" and "You can code video. That's what the whole purpose is of this whole media
publication." The December 8th run animated every painting with a paid video model and spent its
credit before the voice, so no film shipped. No video model is called from this repository: the
film moves its pictures in code (look3/Painted.tsx, video-engine/src/stage).

QUALITY, NOT COST

The owner, December 8th, 2026: "I don't want to place limits on ourselves" and "I care about having
the best ... videos on the planet." There is no per-film spending ceiling: the plan is never cut for
price. max_paintings only stops a broken board from asking for hundreds of pictures. A
picture already made for the same request is reused from disk, so a rerun after a board fix makes
only what changed. The ledger is out/dispatch/paint.json.

    paint.py --active [--date D] exit 0 if the day is painted (config enabled and from <= date)
    paint.py --plan              what would be painted and what it costs, no calls
    paint.py --run               paint (needs GEMINI_API_KEY); refuses when the look is off
    paint.py --run --proof       paint even while the look is off, for a proof render
    paint.py --self-test         offline, with a fake transport
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import threading
import json
import os
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Callable

REPO = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import paid_outputs  # noqa: E402

CONFIG = REPO / "config" / "paint.json"
OUT = REPO / "out" / "dispatch"
REGIONS = REPO / "config" / "county_regions.json"

# What each region looks like, for the prompt. Style is free, place is not (CLAUDE.md): the
# Panhandle and Houston do not share a green. Kept to what the engine's own region drawings show.
PLACE = {
    "high_plains": "the flat High Plains of the Texas Panhandle: a huge sky, dry short-grass and irrigated circle fields, grain elevators and wind turbines on the horizon, caliche roads",
    "rolling_plains": "the Rolling Plains of north Texas: red soil, mesquite and low rolling rangeland, pump jacks and stock tanks, a big sky",
    "trans_pecos": "the Trans-Pecos desert of far west Texas: creosote and lechuguilla, red and tan mesas, distant blue mountains, a dry wash",
    "hill_country": "the Texas Hill Country: limestone ledges, live oak and Ashe juniper on rolling green-brown hills, a clear spring-fed creek",
    "blackland": "the Blackland Prairie of central Texas: dark black soil, long crop rows and tallgrass, small towns with water towers",
    "cross_timbers": "the Cross Timbers of north central Texas: post oak and blackjack oak woods breaking into pasture, rocky sandy ground",
    "post_oak": "the Post Oak Savannah of east central Texas: scattered post oaks over sandy grassland, small creeks",
    "piney_woods": "the Piney Woods of east Texas: tall loblolly pines, red clay roads, thick green understory, a still bayou",
    "gulf": "the Texas Gulf Coast: flat coastal prairie and marsh, bayous, refinery and port silhouettes, brown-green Gulf water, never tropical blue",
    "south_texas": "the South Texas brush country: thorny mesquite and huisache brush, sandy caliche ground, prickly pear, a long straight farm road",
}
INDOORS = "indoors, with the region visible through a window only if the shot calls for it"


class Problem(Exception):
    pass


def cfg() -> dict:
    return json.loads(CONFIG.read_text(encoding="utf-8"))


def active(date: str, conf: dict | None = None) -> bool:
    c = conf or cfg()
    start = c.get("from")
    return bool(c.get("enabled")) and bool(start) and str(date) >= str(start)


def county_region(county: str) -> str:
    try:
        data = json.loads(REGIONS.read_text(encoding="utf-8"))["counties"]
    except (OSError, KeyError, ValueError):
        return ""
    row = data.get(str(county or "").strip()) or {}
    return str(row.get("region") or "")


# ------------------------------------------------------------------ prompts

def palette_words(art: dict) -> str:
    p = (art or {}).get("palette") or {}
    keys = [k for k in ("accent", "accent2", "sky", "ground", "shade") if p.get(k)]
    if not keys:
        return ""
    return "Colour script built around " + ", ".join(f"{k} {p[k]}" for k in keys) + ", pushed deep and rich."


def light_words(art: dict) -> str:
    light = str((art or {}).get("light") or "")
    return {
        "golden": "Low golden-hour sun, long warm light, cool blue shadows.",
        "overcast": "Soft overcast light with one warm practical lamp or window for contrast.",
        "dusk": "Dusk: violet sky, the last warm light on faces, cool shadows.",
        "night": "Night: deep blue ambient light with warm pools from lamps and windows.",
        "lamplit": "Warm lamplight inside against cool blue light from outside.",
        "dawn": "Early dawn: pink and pale gold light, cool blue shadows.",
        "fluorescent": "Cool fluorescent overheads with one warm accent light on the face.",
        "noon": "Bright midday sun with warm bounce light and crisp cool shadows.",
    }.get(light, "A warm key light against a cool fill.")


def cast_sheet_prompt(cid: str, who: str, conf: dict) -> str:
    return (f"{conf['house_style']} A character model sheet of one adult person, {who.strip()}. "
            "The same person shown twice side by side, front view and three-quarter view, full body, "
            "standing relaxed, a warm friendly neutral expression, on a plain soft grey backdrop with "
            f"even studio light. {conf['never']}")


def shot_prompt(board: dict, scene: dict, shot: dict, conf: dict, cast_names: list[str]) -> str:
    art = board.get("art") or {}
    region = str(scene.get("region") or county_region(str(scene.get("county") or "")))
    where = INDOORS if scene.get("interior") else PLACE.get(region, "Texas")
    world = str(art.get("world") or "").strip()
    framing = str(shot.get("framing") or "medium")
    lens = {"wide": "a wide establishing shot", "medium": "a medium shot", "close": "a close-up on the face",
            "detail": "an extreme close-up on the detail", "overhead": "an overhead shot",
            "split": "a composition split clearly in two halves"}.get(framing, "a medium shot")
    refs = ""
    if cast_names:
        refs = (" The attached character sheets are " + ", ".join(cast_names) +
                ": keep each person's face, build, hair, skin tone and clothes exactly as on their sheet.")
    return (f"{conf['house_style']} {lens.capitalize()}. {str(shot['paint']).strip().rstrip('.')}. "
            f"Setting: {world + ', in ' if world else ''}{where}. {light_words(art)} {palette_words(art)}"
            f"{refs} {conf['never']}").replace("  ", " ")


# ------------------------------------------------------------------ the plan

def digest(*parts: str | bytes) -> str:
    h = hashlib.sha256()
    for p in parts:
        h.update(p if isinstance(p, bytes) else p.encode("utf-8"))
        h.update(b"\0")
    return h.hexdigest()[:16]


def plan(board: dict, conf: dict | None = None) -> dict:
    """Every picture the board asks for. Never cut for price. No calls, no files."""
    c = conf or cfg()
    date = str(board.get("date") or "")
    scenes = {s.get("id"): s for s in board.get("scenes") or []}
    price = float(c["price_per_image_usd"])
    bible = board.get("cast_bible") or {}
    if not isinstance(bible, dict):
        raise Problem("board.cast_bible must map a cast id to a one-line look of that person")
    sheets, notes = [], []
    for cid, who in list(bible.items()):
        if len(sheets) >= int(c["max_cast_sheets"]):
            notes.append(f"cast sheet {cid} skipped: at most {c['max_cast_sheets']} sheets a film")
            continue
        if not str(who).strip():
            notes.append(f"cast {cid} has no look in cast_bible, so it gets no sheet")
            continue
        sheets.append({"kind": "sheet", "id": cid, "prompt": cast_sheet_prompt(cid, str(who), c)})
    sheet_ids = {s["id"] for s in sheets}
    paints, reused = [], []
    for shot in board.get("shots") or []:
        if shot.get("paint_from"):
            reused.append({"shot": shot.get("id"), "from": shot["paint_from"]})
            continue
        if not str(shot.get("paint") or "").strip():
            continue
        if len(paints) >= int(c["max_paintings"]):
            notes.append(f"shot {shot.get('id')} not painted: at most {c['max_paintings']} paintings a film")
            continue
        scene = scenes.get(shot.get("scene_id")) or {}
        cast = [x for x in shot.get("cast") or [] if x in sheet_ids]
        paints.append({"kind": "shot", "id": str(shot.get("id")), "cast": cast,
                       "prompt": shot_prompt(board, scene, shot, c, cast)})
    known = {p["id"] for p in paints}
    for r in reused:
        if r["from"] not in known:
            notes.append(f"shot {r['shot']} reuses {r['from']}, which is not painted")
    jobs = sheets + paints
    return {"date": date, "jobs": jobs, "reused": reused, "notes": notes,
            "images": len(jobs), "usd_max": round(len(jobs) * price, 3)}


# ------------------------------------------------------------------ the calls

ASPECT_ENUM = {"9:16": "ASPECT_RATIO_NINE_BY_SIXTEEN", "16:9": "ASPECT_RATIO_SIXTEEN_BY_NINE",
               "1:1": "ASPECT_RATIO_ONE_BY_ONE", "3:4": "ASPECT_RATIO_THREE_BY_FOUR",
               "4:3": "ASPECT_RATIO_FOUR_BY_THREE"}
SIZE_ENUM = {"512": "IMAGE_SIZE_FIVE_TWELVE", "1K": "IMAGE_SIZE_ONE_K", "2K": "IMAGE_SIZE_TWO_K"}


def find_image(obj) -> tuple[bytes, str] | None:
    if isinstance(obj, dict):
        mime = str(obj.get("mime_type") or obj.get("mimeType") or "")
        if mime.startswith("image/") and isinstance(obj.get("data"), str):
            return base64.b64decode(obj["data"]), mime
        for v in obj.values():
            got = find_image(v)
            if got:
                return got
    elif isinstance(obj, list):
        for v in obj:
            got = find_image(v)
            if got:
                return got
    return None


PAINT_ENV = "TEXAS_LIBRARY_PAINT"


def asks_for_image(url: str, body: dict) -> bool:
    """True when a request would make a picture or a clip: an image model, or IMAGE/VIDEO output."""
    u = url.lower()
    if "image" in u or "imagen" in u or "veo" in u or "omni" in u or "/interactions" in u:
        return True
    mods = ((body or {}).get("generationConfig") or {}).get("responseModalities") or []
    return any(str(m).upper() in {"IMAGE", "VIDEO"} for m in mods)


def http_post(url: str, key: str, body: dict) -> tuple[int, str]:
    """Owner, December 8th, 2026: films reuse the painted library, no paid painting per film.
    A picture call goes out only from the hand-run library workflow, which sets TEXAS_LIBRARY_PAINT=1.
    Scheduled film runs never set it, so they cannot reach the image model at all."""
    paid_outputs.refuse_request(url, body)     # no video model or video output, even when painting
    if asks_for_image(url, body) and os.environ.get(PAINT_ENV) != "1":
        raise PermissionError("image model refused: films reuse the library; painting runs only "
                              "from the library-build workflow (TEXAS_LIBRARY_PAINT=1)")
    import requests
    r = requests.post(url, headers={"x-goog-api-key": key}, json=body, timeout=300)
    return r.status_code, r.text


def request_image(prompt: str, refs: list[bytes], conf: dict, key: str,
                  post: Callable[[str, str, dict], tuple[int, str]] = http_post) -> bytes:
    """One generateContent call. The documented imageConfig shape first (Google's image guide,
    read December 8th, 2026); if the endpoint refuses that field, the protobuf enum shape
    scripts/generated_media.py found it accepting in October."""
    parts = [{"text": prompt}] + [{"inline_data": {"mime_type": "image/jpeg",
                                                   "data": base64.b64encode(r).decode()}} for r in refs]
    url = f"{conf['endpoint']}/models/{conf['image_model']}:generateContent"
    shapes = [
        {"responseModalities": ["IMAGE"],
         "imageConfig": {"aspectRatio": conf["aspect_ratio"], "imageSize": conf["image_size"]}},
        {"responseModalities": ["IMAGE"],
         "responseFormat": {"image": {"aspectRatio": ASPECT_ENUM[conf["aspect_ratio"]],
                                      "imageSize": SIZE_ENUM[conf["image_size"]]}}},
    ]
    last = ""
    for k, gen in enumerate(shapes):
        for attempt in range(2):          # one retry on a server error; a refusal is not retried
            status, text = post(url, key, {"contents": [{"parts": parts}], "generationConfig": gen})
            if status < 500:
                break
        if status == 200:
            got = find_image(json.loads(text))
            if not got:
                raise Problem(f"{conf['image_model']} returned no image: {text[:300]}")
            return got[0]
        last = f"HTTP {status}: {text[:400]}"
        if status != 400 or k == len(shapes) - 1:
            break
    raise Problem(f"{conf['image_model']} refused the request, {last}")


def to_jpeg(data: bytes, dest: Path, quality: int) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".img", delete=False) as tmp:
        tmp.write(data)
    try:
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp.name, "-q:v", str(quality), str(dest)],
                       check=True)
    finally:
        os.unlink(tmp.name)


# ------------------------------------------------------------------ the run

def run(board: dict, key: str, conf: dict | None = None, *,
        post: Callable[[str, str, dict], tuple[int, str]] = http_post,
        jpeg: Callable[[bytes, Path, int], None] = to_jpeg, root: Path = REPO) -> tuple[dict, dict]:
    c = conf or cfg()
    p = plan(board, c)
    date = p["date"]
    folder = root / c["dir"] / date
    public = root / "video-engine" / "public"
    ledger = {"date": date, "model": c["image_model"], "pictures": [], "notes": list(p["notes"]),
              "usd_spent": 0.0, "usd_max": p["usd_max"]}
    made: dict[str, Path] = {}
    broke = threading.Event()     # the key is out of prepaid credit: every further call would fail too

    def paint_one(job: dict) -> tuple[dict, Path | None, dict | None, str | None]:
        refs = [made[x].read_bytes() for x in job.get("cast") or [] if x in made]
        key_hash = digest(c["image_model"], c["image_size"], c["aspect_ratio"], job["prompt"], *refs)
        dest = folder / f"{job['kind']}-{job['id']}-{key_hash}.jpg"
        if dest.is_file():
            return job, dest, {"id": job["id"], "kind": job["kind"], "file": str(dest.relative_to(public)),
                               "reused": True, "usd": 0.0}, None
        if broke.is_set():
            return job, None, None, f"{job['kind']} {job['id']} not painted: the key is out of credit"
        try:
            data = request_image(job["prompt"], refs, c, key, post)
            jpeg(data, dest, int(c["jpeg_quality"]))
        except (Problem, subprocess.CalledProcessError, OSError, ValueError) as exc:
            # one refused picture never stops the film: that shot keeps its code drawing
            if "HTTP 402" in str(exc):
                broke.set()
            return job, None, None, f"{job['kind']} {job['id']} not painted: {exc}"
        return job, dest, {"id": job["id"], "kind": job["kind"], "file": str(dest.relative_to(public)),
                           "reused": False, "usd": float(c["price_per_image_usd"])}, None

    def settle(results) -> None:
        for job, dest, row, note in results:
            if note:
                ledger["notes"].append(note)
                continue
            made[job["id"]] = dest
            ledger["pictures"].append(row)
            ledger["usd_spent"] = round(ledger["usd_spent"] + row["usd"], 3)

    # the sheets first, since every shot that casts a person carries that person's sheet;
    # then the shots side by side, so a twenty-picture film paints in minutes
    workers = max(1, int(c.get("workers", 4)))
    with ThreadPoolExecutor(max_workers=workers) as pool:
        settle(list(pool.map(paint_one, [j for j in p["jobs"] if j["kind"] == "sheet"])))
        settle(list(pool.map(paint_one, [j for j in p["jobs"] if j["kind"] != "sheet"])))
    plates = {x["id"]: x["file"] for x in ledger["pictures"] if x["kind"] == "shot"}
    out = dict(board)
    shots = []
    for shot in board.get("shots") or []:
        s = dict(shot)
        src = plates.get(str(s.get("id"))) or plates.get(str(s.get("paint_from") or ""))
        if src:
            s["plate"] = src
        else:
            s.pop("plate", None)
        s.pop("clip", None)
        s.pop("clip_s", None)
        shots.append(s)
    out["shots"] = shots
    out["paint"] = True
    return out, ledger


# ------------------------------------------------------------------ board rules for lean.py

def board_problems(board: dict, conf: dict | None = None) -> list[str]:
    """What a painted board must carry. lean.py check --board adds these when the look is on."""
    c = conf or cfg()
    out = []
    shots = board.get("shots") or []
    painted = [s for s in shots if str(s.get("paint") or "").strip()]
    if len(painted) < int(c["paintings_min"]):
        out.append(f"{len(painted)} shots carry `paint`. A painted film paints at least {c['paintings_min']} "
                   "of its shots: one line each of who is in frame, doing what, feeling what, where, in what light")
    bible = board.get("cast_bible") or {}
    cast = {x for s in shots for x in s.get("cast") or []}
    missing = sorted(x for x in cast if x not in bible)
    if missing:
        out.append("these cast ids have no look in `cast_bible`, so they would change face from shot to shot: "
                   + ", ".join(missing))
    ids = {s.get("id") for s in shots}
    for s in shots:
        if s.get("paint_from") and s["paint_from"] not in ids:
            out.append(f"shot {s.get('id')} reuses {s['paint_from']!r}, which is not a shot")
        text = str(s.get("paint") or "")
        if any(w in text.lower() for w in ("sign reading", "text reading", "the words", "a label that says",
                                           "caption", "headline")):
            out.append(f"shot {s.get('id')} asks the painting for words. A painting carries no text; "
                       "put the words on a label or the caption")
    faces = [s for s in painted if s.get("framing") in ("close", "medium") and s.get("cast")]
    if painted and len(faces) * 2 < len(painted):
        out.append(f"{len(faces)} of {len(painted)} painted shots are a close or medium shot on a person. "
                   "At least half are faces: the feeling lands on a face")
    return out


# ------------------------------------------------------------------ self test

def self_test() -> int:
    fails = []

    def ok(label: str, cond: bool, detail: str = "") -> None:
        print(("  ok   " if cond else "  FAIL ") + label + (f"  ({detail})" if detail and not cond else ""))
        if not cond:
            fails.append(label)

    c = cfg()
    ok("config parses, and an enabled look names its first date",
       isinstance(c["enabled"], bool) and (not c["enabled"] or bool(c["from"])), str((c["enabled"], c["from"])))
    ok("no per-film spending ceiling (owner, December 8th, 2026)", "max_usd_per_film" not in c)
    ok("no video model anywhere in the config (owner, December 8th, 2026: films are coded video)",
       not any(k.startswith(("video_", "clip")) or k == "max_clips" for k in c))
    on = dict(c, enabled=True, **{"from": "2026-12-09"})
    off = dict(c, enabled=False)
    ok("active only from its date", active("2026-12-09", on) and not active("2026-12-08", on)
       and not active("2026-12-09", off))
    board = {
        "date": "2026-12-09",
        "art": {"world": "a cotton gin yard outside Lubbock", "light": "golden",
                "palette": {"accent": "#d2642a", "accent2": "#3b6e74", "sky": "#e6dcc4",
                            "ground": "#b59468", "shade": "#6a5f6e"}},
        "cast_bible": {"ginner-alvarez": "a Latina gin manager in her fifties, short grey hair, reading glasses on a cord, denim work shirt",
                       "tech-boateng": "a Black field technician in his thirties, close beard, orange safety vest, tablet in hand"},
        "scenes": [{"id": "s1", "county": "Lubbock", "region": "high_plains"},
                   {"id": "s2", "county": "Lubbock", "interior": True}],
        "shots": [
            {"id": "s1-a", "scene_id": "s1", "framing": "wide", "cast": ["ginner-alvarez"],
             "paint": "the gin manager walks between towering cotton modules at sunrise, coffee in hand"},
            {"id": "s1-b", "scene_id": "s1", "framing": "close", "cast": ["ginner-alvarez"],
             "paint": "the gin manager squints at a module, worried"},
            {"id": "s1-c", "scene_id": "s1", "framing": "medium", "paint_from": "s1-b"},
            {"id": "s2-a", "scene_id": "s2", "framing": "medium", "cast": ["tech-boateng", "ginner-alvarez"],
             "paint": "the technician shows the manager his tablet in the gin office, both leaning in"},
            {"id": "s2-b", "scene_id": "s2", "framing": "detail", "view": "diagram"},
        ]}
    p = plan(board, c)
    ok("plan has two sheets and three paintings", p["images"] == 5
       and p["usd_max"] == round(5 * c["price_per_image_usd"], 3),
       json.dumps(p["jobs"])[:200])
    shot2 = next(j for j in p["jobs"] if j["id"] == "s2-a")
    ok("a two-person shot carries both sheets", shot2["cast"] == ["tech-boateng", "ginner-alvarez"])
    ok("the place is the county's region", "High Plains" in next(j for j in p["jobs"] if j["id"] == "s1-a")["prompt"])
    ok("an interior shot says indoors", "indoors" in shot2["prompt"])
    ok("every prompt forbids words", all("No words" in j["prompt"] for j in p["jobs"]))
    ok("the plan holds pictures only, never a clip", "clips" not in p)
    calls = []
    pixel = base64.b64encode(b"fake-image-bytes").decode()

    def fake_post(url: str, key: str, body: dict) -> tuple[int, str]:
        assert "interactions" not in url, "no video model is ever called"
        calls.append(body)
        gen = body["generationConfig"]
        if "imageConfig" in gen and len(calls) == 1:
            return 400, '{"error": "Unknown name imageConfig"}'
        return 200, json.dumps({"candidates": [{"content": {"parts": [
            {"inlineData": {"mimeType": "image/png", "data": pixel}}]}}]})

    def fake_jpeg(data: bytes, dest: Path, q: int) -> None:
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)

    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        (root / "video-engine" / "public").mkdir(parents=True)
        painted, ledger = run(board, "k", c, post=fake_post, jpeg=fake_jpeg, root=root)
        ok("falls back to the enum shape once on a 400", "responseFormat" in calls[1]["generationConfig"],
           json.dumps(calls[1]["generationConfig"]))
        ok("five pictures, all paid", len(ledger["pictures"]) == 5
           and abs(ledger["usd_spent"] - 5 * c["price_per_image_usd"]) < 1e-6,
           str(ledger["usd_spent"]))
        refs = [b for b in calls if len(b["contents"][0]["parts"]) == 3]
        ok("the two-person painting sends both sheets as references", len(refs) == 1)
        plates = {s["id"]: s.get("plate") for s in painted["shots"]}
        ok("plates land on the board, reuse included", plates["s1-c"] == plates["s1-b"] and plates["s1-a"]
           and plates["s2-b"] is None and painted["paint"] is True, json.dumps(plates))
        ok("plate paths sit under public/generated/daily/<date>",
           str(plates["s1-a"]).startswith("generated/daily/2026-12-09/"), str(plates["s1-a"]))
        def refusing(url: str, key: str, body: dict) -> tuple[int, str]:
            return 400, '{"error": "blocked"}'
        with tempfile.TemporaryDirectory() as tmp2:
            r2 = Path(tmp2); (r2 / "video-engine" / "public").mkdir(parents=True)
            p2, l2 = run(board, "k", c, post=refusing, jpeg=fake_jpeg, root=r2)
            ok("a refused picture is a note and the shot keeps its drawing",
               l2["usd_spent"] == 0 and all(s.get("plate") is None for s in p2["shots"]) and l2["notes"])
        n = len(calls)
        _, again = run(board, "k", c, post=fake_post, jpeg=fake_jpeg, root=root)
        ok("a rerun reuses every picture and spends nothing", len(calls) == n and again["usd_spent"] == 0.0)

    ok("board rules: a thin painted board is named", len(board_problems(board, c)) >= 1)
    thin = dict(board, shots=board["shots"] + [{"id": "x", "cast": ["nobody"], "paint": "a sign reading OPEN"}])
    probs = " ".join(board_problems(thin, c))
    ok("board rules: missing look and asked-for words are named", "nobody" in probs and "carries no text" in probs)
    saved = os.environ.pop(PAINT_ENV, None)
    try:
        http_post("https://generativelanguage.googleapis.com/v1beta/models/gemini-3-pro-image:generateContent",
                  "k", {})
        blocked = False
    except PermissionError:
        blocked = True
    finally:
        if saved is not None:
            os.environ[PAINT_ENV] = saved
    ok("a film run cannot reach the image model", blocked)
    ok("a voice call is not a picture call", not asks_for_image(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-tts:generateContent",
        {"generationConfig": {"responseModalities": ["AUDIO"]}}))
    print("paint self-test: " + ("clean" if not fails else f"{len(fails)} failed"))
    return 1 if fails else 0


# ------------------------------------------------------------------ cli

def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--active", action="store_true")
    g.add_argument("--plan", action="store_true")
    g.add_argument("--run", action="store_true")
    g.add_argument("--self-test", action="store_true")
    ap.add_argument("--proof", action="store_true", help="paint while the look is off, for a proof render")
    ap.add_argument("--board", default=str(OUT / "board.json"))
    ap.add_argument("--date", help="with --active: the run's date, when there is no board yet")
    a = ap.parse_args()
    if a.self_test:
        return self_test()
    if a.active and a.date:
        on = active(a.date)
        print(f"paint: the painted look is {'ON' if on else 'off'} for {a.date}")
        return 0 if on else 1
    board = json.loads(Path(a.board).read_text(encoding="utf-8"))
    date = str(board.get("date") or "")
    if a.active:
        on = active(date)
        print(f"paint: the painted look is {'ON' if on else 'off'} for {date}")
        return 0 if on else 1
    if a.plan:
        p = plan(board)
        print(json.dumps({k: p[k] for k in ("images", "usd_max", "notes", "reused")}, indent=2))
        for j in p["jobs"]:
            print(f"  {j['kind']:<5} {j['id']:<18} refs={','.join(j.get('cast') or []) or '-'}")
        return 0
    if not active(date) and not a.proof:
        print("paint: the painted look is off (config/paint.json enabled/from). Nothing painted, nothing spent.")
        return 1
    key = os.environ.get("GEMINI_API_KEY", "")
    if not key:
        raise Problem("GEMINI_API_KEY is not set. Run it as `bash scripts/run_with_env.sh python3 scripts/paint.py --run`.")
    painted, ledger = run(board)
    Path(a.board).write_text(json.dumps(painted, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "paint.json").write_text(json.dumps(ledger, indent=2) + "\n", encoding="utf-8")
    new = sum(1 for x in ledger["pictures"] if not x["reused"])
    print(f"paint: {len(ledger['pictures'])} pictures and clips, {new} new, ${ledger['usd_spent']:.2f} on "
          "stills. Plates and clips are on the board's shots.")
    for n in ledger["notes"]:
        print(f"  note  {n}")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Problem as exc:
        print(f"paint: {exc}", file=sys.stderr)
        sys.exit(1)
