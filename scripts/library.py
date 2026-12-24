#!/usr/bin/env python3
"""library.py: the Texas library, painted once and moved in code (December 8th, 2026).

WHY

The owner, December 8th, 2026: "why don't you just use it to, like, create a bunch of assets for
us? And then we just reuse a bunch of stuff on videos", "It just needs to all be like movable" and
"I wanted you to create the library and then use code to make videos from the library ... You can
code video." The run that morning painted every shot fresh and animated each with a paid video
model, spent the key's credit before the voice and shipped nothing.

WHAT IT IS

config/library.json lists every piece: ten recurring Texans (a reference sheet, five full-body poses
and five faces each) and sixteen Texas places (a backdrop and a foreground layer each). Poses, faces
and foreground layers are painted on chroma green and keyed to transparent PNG cutouts, so the film
(video-engine/src/stage, placed by scripts/rig_landmarks.py) stands people on the places as whole paintings.
No video model is ever called. Icons, maps, county shapes and lower thirds are drawn in code.

Every picture lands in video-engine/public/library/ with catalog.json, and is pushed to the
`library-texas` branch on GitHub every few pictures and at the end, without touching the working
tree or the index, so a run that dies never throws away paid art. `--fetch` brings it back.

    library.py --fetch                  restore the library from the library branch
    library.py --status                 exit 0 when every piece in the config is in the catalog
    library.py --plan                   what a build would paint and what it costs, no calls
    library.py --build [--board B]      paint what is missing (needs GEMINI_API_KEY), plus up to
                                        max_new_per_film pieces the board asks for in `library_add`
    library.py --list                   the catalog, compact, for the board writer
    library.py --self-test              offline: fake transport, a real chroma key, a real git push
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import tempfile
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Callable

REPO = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO / "scripts"))
import paint  # noqa: E402  (house style, words rule, the image call)

CONFIG = REPO / "config" / "library.json"


class Problem(Exception):
    pass


def cfg() -> dict:
    return json.loads(CONFIG.read_text(encoding="utf-8"))


def lib_dir(c: dict, root: Path = REPO) -> Path:
    return root / c["dir"]


def catalog_path(c: dict, root: Path = REPO) -> Path:
    return lib_dir(c, root) / "catalog.json"


def load_catalog(c: dict, root: Path = REPO) -> dict:
    p = catalog_path(c, root)
    if p.is_file():
        try:
            return json.loads(p.read_text(encoding="utf-8"))
        except ValueError:
            pass
    return {"schema": "texas_library_catalog/1", "pieces": {}, "spent_usd": 0.0, "notes": []}


# ------------------------------------------------------------------ prompts

GREEN = ("Isolated on a flat, uniform, pure chroma-key green background (#00FF00) that fills the whole frame "
         "edge to edge: no gradient, no floor, no ground shadow, no other objects or people. Nothing on the "
         "subject is green: no green clothes, eyes, props or reflections. Crisp clean edges.")


def prompt_for(item: dict, c: dict, pc: dict) -> str:
    style, never = pc["house_style"], pc["never"]
    kind = item["kind"]
    if kind == "sheet":
        return (f"{style} A character model sheet of one adult person, {item['look']}. The same person shown "
                "twice side by side, front view and three-quarter view, full body head to toe, standing relaxed, "
                f"a warm friendly neutral expression, on a plain soft grey backdrop with even studio light. {never}")
    if kind == "pose":
        return (f"{style} The person on the attached character sheet, exactly the same face, build, hair, skin "
                f"tone and clothes, {item['act']}. Full body from the top of the head to the soles of the shoes, "
                f"centred. The whole figure fits inside the frame with clear green space above the hair and below "
                f"the shoes; the shoes are fully visible and nothing touches any edge of the frame. No phone, screen or "
                f"device frame around the picture, no border, no text. {GREEN} {never}")
    if kind == "face":
        return (f"{style} A head-and-shoulders portrait of the person on the attached character sheet, exactly "
                f"the same face, hair, skin tone and clothes: {item['act']}. Large expressive eyes, the face "
                f"sharp and well lit, clear green space above the hair or hat, shoulders cut by the bottom edge of "
                f"the frame. No bars, borders or frames at the top or bottom, no text. {GREEN} {never}")
    if kind == "backdrop":
        return (f"{style} An empty environment painting with no people in it: {item['where']}. Deep space; the "
                "lower half of the frame is open floor or ground where characters can stand, the horizon or "
                "back wall in the upper middle. A feature-film background plate, rich and detailed. A tall vertical "
                "9:16 painting that fills the entire frame edge to edge: no borders, no letterbox, no blurred or "
                "stretched bands at the top or bottom, no text, titles, logos or lettering anywhere. "
                f"{never}")
    if kind == "layer":
        return (f"{style} Only the near foreground of this place, as if right in front of the camera and slightly "
                f"out of focus: {item['fore']}, matching the attached background painting's light and colour. "
                "No people, characters or figures of any kind. Do not redraw the room or the scene: draw only those "
                "foreground objects, large and softly blurred, along the bottom edge and the sides of the frame. "
                "Everything else, the whole middle and the whole upper half of the frame, is empty chroma green. "
                f"No text. {GREEN} {never}")
    raise Problem(f"unknown library piece kind {kind!r}")


def keyed(item: dict) -> bool:
    return item["kind"] in ("pose", "face", "layer")


def ref_of(item: dict) -> str | None:
    if item["kind"] in ("pose", "face"):
        return f"{item['char']}--sheet"
    if item["kind"] == "layer":
        return f"{item['place']}--bg"
    return None


# ------------------------------------------------------------------ the chroma key

def probe_size(path: Path) -> tuple[int, int]:
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                          "stream=width,height", "-of", "csv=p=0:s=x", str(path)],
                         capture_output=True, text=True, check=True).stdout.strip()
    w, h = out.split("x")[:2]
    return int(w), int(h)


def alpha_box(path: Path, threshold: int = 40) -> tuple[int, int, int, int, float] | None:
    """The opaque box of a PNG (x, y, w, h) and the opaque share of the frame, from raw RGBA."""
    w, h = probe_size(path)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "rawvideo", "-pix_fmt", "rgba", "-"],
                         capture_output=True, check=True).stdout
    alpha = raw[3::4]
    table = bytes(1 if v > threshold else 0 for v in range(256))
    mask = alpha.translate(table)
    top = bottom = None
    left, right = w, -1
    solid = mask.count(1)
    for r in range(h):
        row = mask[r * w:(r + 1) * w]
        a = row.find(1)
        if a < 0:
            continue
        b = row.rfind(1)
        top = r if top is None else top
        bottom = r
        left, right = min(left, a), max(right, b)
    if top is None:
        return None
    return left, top, right - left + 1, bottom - top + 1, solid / float(w * h)


def key_out(src: Path, dest: Path, chroma: str, crop: bool) -> dict:
    """Chroma green to transparent, green spill pulled out of the edges, cropped to the subject."""
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(".keying.png")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(src), "-vf",
                    f"format=rgba,colorkey={chroma}:0.30:0.10,despill=type=green:mix=0.6:expand=0.05",
                    "-pix_fmt", "rgba", str(tmp)], check=True)
    box = alpha_box(tmp)
    if not box:
        tmp.unlink(missing_ok=True)
        raise Problem("the key left nothing: the picture was all green")
    x, y, w, h, share = box
    try:
        edges = frame_edges(tmp)
    except ImportError:
        edges = None
    if share > 0.92:
        tmp.unlink(missing_ok=True)
        raise Problem(f"the key removed almost nothing ({share:.0%} still solid): the background was not green")
    if crop:
        W, H = probe_size(tmp)
        pad = 12
        x0, y0 = max(0, x - pad), max(0, y - pad)
        x1, y1 = min(W, x + w + pad), min(H, y + h + pad)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(tmp), "-vf",
                        f"crop={x1 - x0}:{y1 - y0}:{x0}:{y0}", "-pix_fmt", "rgba", str(dest)], check=True)
        tmp.unlink(missing_ok=True)
    else:
        tmp.replace(dest)
    fw, fh = probe_size(dest)
    out = {"w": fw, "h": fh, "solid": round(share, 3)}
    if edges:
        out["edges"] = edges
    return out


# ------------------------------------------------------------------ quality gates
# Dec 8 first build: 7 of 16 backdrops came back as a square picture padded with blurred bands, 16 of 16
# foreground layers painted people across the middle of the frame, and 14 poses were cut by the frame
# edge (one inside a phone mock-up). Each gate below is measured against that build.

GATE_VERSION = 2


def frame_edges(png: Path) -> dict:
    """Opaque shares of a full-frame (uncropped) keyed PNG: the four edge bands and the upper middle."""
    import numpy as np
    from PIL import Image
    a = np.asarray(Image.open(png).convert("RGBA"))[:, :, 3] > 40
    h, w = a.shape
    by, bx = max(2, int(h * 0.015)), max(2, int(w * 0.01))
    share = lambda m: float(m.mean()) if m.size else 0.0
    return {"top": round(share(a[:by]), 4), "bottom": round(share(a[-by:]), 4),
            "left": round(share(a[:, :bx]), 4), "right": round(share(a[:, -bx:]), 4),
            "middle": round(share(a[: int(h * 0.6), int(w * 0.25): int(w * 0.75)]), 4),
            "solid": round(share(a), 4)}


def letterbox_seam(jpg: Path) -> float:
    """How hard the picture breaks along a full-width line where padding would end, scaled so 1.0 is the
    line between a padded picture and a whole one. Two measures, both from the Dec 8 build: a break where a
    padded square ends (one side is enough, threshold 13), and a matched pair of breaks mirrored top and
    bottom anywhere in the outer third (threshold 10; a whole painting's best pair was 7)."""
    import numpy as np
    from PIL import Image
    g = np.asarray(Image.open(jpg).convert("L").resize((216, 384)), dtype=float)
    d = np.median(np.abs(np.diff(g, axis=0)), axis=1)
    h = g.shape[0]
    square = max(d[int(h * 0.17): int(h * 0.26)].max(), d[int(h * 0.74): int(h * 0.83)].max())
    mirrored = 0.0
    for r in range(int(h * 0.06), int(h * 0.34)):
        rb = h - 2 - r
        mirrored = max(mirrored, min(d[max(0, r - 2): r + 3].max(), d[rb - 2: rb + 3].max()))
    return float(max(square / 13.0, mirrored / 10.0))


def gate(item: dict, raw: Path, edges: dict | None) -> str | None:
    """Why a painted piece is not fit for a film, or None. Measured on the Dec 8 build (see above)."""
    kind = item["kind"]
    if kind == "backdrop":
        seam = letterbox_seam(raw)
        return f"letterboxed: blurred bands at the top or bottom (seam {seam:.2f})" if seam >= 1 else None
    if not edges:
        return None
    if kind == "pose":
        if edges["top"] > 0.01 or edges["bottom"] > 0.01:
            return "the figure is cut by the top or bottom of the frame"
        if edges["left"] > 0.05 or edges["right"] > 0.05:
            return "the figure runs off the side of the frame"
    if kind == "face" and edges["top"] > 0.02:
        return "the head is cut by the top of the frame"
    if kind == "layer" and (edges["middle"] > 0.08 or edges["solid"] > 0.6):
        return f"covers the middle of the frame ({edges['middle']:.0%} of the upper middle is solid)"
    return None


def to_png(data: bytes, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".img", delete=False) as tmp:
        tmp.write(data)
    try:
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tmp.name, str(dest)], check=True)
    finally:
        os.unlink(tmp.name)


def to_jpeg(data: bytes, dest: Path) -> None:
    paint.to_jpeg(data, dest, 2)


# ------------------------------------------------------------------ durable storage (git, no work tree)

def git(root: Path, *args: str, env: dict | None = None, check: bool = True) -> str:
    e = dict(os.environ)
    e.update(env or {})
    return subprocess.run(["git", *args], cwd=root, capture_output=True, text=True, env=e, check=check).stdout.strip()


IDENTITY = {"GIT_AUTHOR_NAME": "Talon Sturgill", "GIT_AUTHOR_EMAIL": "Talon.sturgill@gmail.com",
            "GIT_COMMITTER_NAME": "Talon Sturgill", "GIT_COMMITTER_EMAIL": "Talon.sturgill@gmail.com"}


def remote_tip(root: Path, branch: str, remote: str = "origin") -> str:
    out = git(root, "ls-remote", remote, f"refs/heads/{branch}", check=False)
    return out.split()[0] if out else ""


def save(root: Path, c: dict, message: str, remote: str = "origin") -> str:
    """Commit everything under the library folder onto the library branch and push it. Uses its own
    index file, so the run's working tree and index are never touched."""
    branch = c["branch"]
    folder = lib_dir(c, root)
    files = sorted(p for p in folder.rglob("*") if p.is_file() and not p.name.endswith(".keying.png"))
    if not files:
        return ""
    tip = remote_tip(root, branch, remote)
    with tempfile.TemporaryDirectory() as tmp:
        env = {"GIT_INDEX_FILE": str(Path(tmp) / "index"), **IDENTITY}
        if tip:
            git(root, "fetch", "-q", remote, f"refs/heads/{branch}")
            git(root, "read-tree", tip, env=env)
        else:
            git(root, "read-tree", "--empty", env=env)
        for f in files:
            sha = git(root, "hash-object", "-w", str(f))
            git(root, "update-index", "--add", "--cacheinfo", f"100644,{sha},{f.relative_to(root).as_posix()}", env=env)
        tree = git(root, "write-tree", env=env)
        if tip and git(root, "rev-parse", f"{tip}^{{tree}}") == tree:
            return tip
        commit = git(root, "commit-tree", tree, *(["-p", tip] if tip else []), "-m", message, env=env)
        git(root, "push", "-q", remote, f"{commit}:refs/heads/{branch}")
        return commit


def fetch(root: Path, c: dict, remote: str = "origin") -> int:
    """Bring the library back from its branch into the working tree, never into the index."""
    tip = remote_tip(root, c["branch"], remote)
    if not tip:
        return 0
    git(root, "fetch", "-q", remote, f"refs/heads/{c['branch']}")
    tar = subprocess.run(["git", "archive", tip, c["dir"]], cwd=root, capture_output=True, check=True).stdout
    subprocess.run(["tar", "-x", "-C", str(root)], input=tar, check=True)
    return len(load_catalog(c, root)["pieces"])


# ------------------------------------------------------------------ the build

def wanted(c: dict, board: dict | None = None) -> tuple[list[dict], list[str]]:
    items = [dict(x) for x in c["items"] if x["kind"] != "layer" or c.get("paint_layers", True)]
    notes = []
    known = {x["id"] for x in items}
    adds = (board or {}).get("library_add") or []
    for add in adds[: int(c["max_new_per_film"])]:
        if not isinstance(add, dict) or not add.get("id") or add["id"] in known:
            continue
        kind = add.get("kind")
        if kind in ("pose", "face") and f"{add.get('char')}--sheet" in known and str(add.get("act") or "").strip():
            items.append({"id": add["id"], "kind": kind, "char": add["char"], "act": add["act"],
                          "tags": ["cast", add["char"], "added"] + list(add.get("tags") or [])})
        elif kind == "backdrop" and str(add.get("where") or "").strip():
            items.append({"id": add["id"], "kind": "backdrop", "place": add.get("place") or add["id"],
                          "where": add["where"], "tags": list(add.get("tags") or []) + ["added"]})
        else:
            notes.append(f"library_add {add.get('id')} skipped: a pose or face needs a known char and an act, "
                         "a backdrop needs where")
            continue
        known.add(add["id"])
    if len(adds) > int(c["max_new_per_film"]):
        notes.append(f"{len(adds) - int(c['max_new_per_film'])} library_add pieces skipped: at most "
                     f"{c['max_new_per_film']} new pieces a film")
    return items, notes


def missing(c: dict, root: Path = REPO, board: dict | None = None) -> tuple[list[dict], list[str]]:
    items, notes = wanted(c, board)
    cat = load_catalog(c, root)
    have = cat["pieces"]
    given_up = {k for k, v in (cat.get("rejected") or {}).items() if int(v.get("n", 0)) >= 3}
    for k in sorted(given_up - set(have)):
        notes.append(f"{k} gave up after 3 rejected paints: {cat['rejected'][k].get('why')}")
    return [x for x in items if x["id"] not in have and x["id"] not in given_up], notes


def reject(cat: dict, pid: str, why: str) -> int:
    rj = cat.setdefault("rejected", {}).setdefault(pid, {"n": 0})
    rj["n"] = int(rj.get("n", 0)) + 1
    rj["why"] = why
    return rj["n"]


def audit(c: dict, cat: dict, root: Path = REPO,
          keyer: Callable[[Path, Path, str, bool], dict] = None) -> list[str]:
    """Run the quality gates over pieces painted before the gates existed; drop the ones that fail
    so the build repaints them. Free: no paint call, only the key and pixel checks."""
    keyer = keyer or key_out
    pub = root / "video-engine" / "public"
    out = []
    for pid, row in list((cat.get("pieces") or {}).items()):
        if row.get("gated") == GATE_VERSION:
            continue
        raw = pub / row.get("raw", row["file"])
        edges, why = None, None
        if not raw.exists():
            why = "its painting is missing from the library"
        elif keyed(row):
            with tempfile.TemporaryDirectory() as td:
                try:
                    edges = keyer(raw, Path(td) / "full.png", c["chroma"], False).get("edges")
                except (Problem, subprocess.CalledProcessError, OSError) as exc:
                    why = str(exc)
        why = why or gate(row, raw, edges)
        if why:
            del cat["pieces"][pid]
            if row.get("file") != row.get("raw"):
                (pub / row["file"]).unlink(missing_ok=True)
            reject(cat, pid, why)
            out.append(f"{pid}: {why}")
        else:
            row["gated"] = GATE_VERSION
    return out


def build(c: dict, key: str, *, root: Path = REPO, board: dict | None = None,
          post: Callable = None, png: Callable[[bytes, Path], None] = to_png,
          keyer: Callable[[Path, Path, str, bool], dict] = key_out,
          saver: Callable[[Path, dict, str], str] = save, pause: Callable[[float], None] = time.sleep,
          gater: Callable[[dict, Path, dict | None], str | None] = None) -> dict:
    post = post or paint.http_post
    gater = gater or (gate if png is to_png else (lambda *_: None))
    pc = paint.cfg()
    cat = load_catalog(c, root)
    folder = lib_dir(c, root)
    dropped = audit(c, cat, root, keyer) if png is to_png else []
    if dropped:
        folder.mkdir(parents=True, exist_ok=True)
        catalog_path(c, root).write_text(json.dumps(cat, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    todo, notes = missing(c, root, board)
    cat["notes"] = [f"failed a quality gate, repainting: {d}" for d in dropped] + notes
    price = float(c["price_per_image_usd"])
    lock = threading.Lock()
    broke = threading.Event()
    since = [0]

    def spend_ok() -> bool:
        return float(cat.get("spent_usd", 0.0)) + price <= float(c["budget_usd"]) + 1e-9

    def write_catalog() -> None:
        folder.mkdir(parents=True, exist_ok=True)
        catalog_path(c, root).write_text(json.dumps(cat, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    def persist(message: str) -> None:
        try:
            saver(root, c, message)
        except (subprocess.CalledProcessError, OSError) as exc:
            cat["notes"].append(f"save to the library branch failed, will retry at the next save: {exc}")

    def one(item: dict, tries: int = 0) -> None:
        if broke.is_set():
            return
        with lock:
            if not spend_ok():
                cat["notes"].append(f"{item['id']} not painted: the library budget of ${c['budget_usd']:.2f} is spent")
                broke.set()
                return
            cat["spent_usd"] = round(float(cat.get("spent_usd", 0.0)) + price, 3)   # reserve before the call
        ref = ref_of(item)
        refs = []
        if ref:
            got = cat["pieces"].get(ref)
            if not got:
                with lock:
                    cat["spent_usd"] = round(cat["spent_usd"] - price, 3)
                    cat["notes"].append(f"{item['id']} waits: its reference {ref} is not painted yet")
                return
            raw_ref = root / "video-engine" / "public" / got.get("raw", got["file"])
            refs = [raw_ref.read_bytes()] if raw_ref.suffix == ".jpg" else []
            if not refs:
                with tempfile.NamedTemporaryFile(suffix=".jpg", delete=False) as t:
                    tmpj = Path(t.name)
                subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw_ref), "-q:v", "2", str(tmpj)], check=True)
                refs = [tmpj.read_bytes()]
                tmpj.unlink(missing_ok=True)
        aspect, size = c["sizes"][item["kind"]]
        conf = dict(pc, image_model=c["image_model"], endpoint=c["endpoint"], aspect_ratio=aspect, image_size=size)
        data = None
        for attempt in range(4):
            try:
                data = paint.request_image(prompt_for(item, c, pc), refs, conf, key, post)
                break
            except paint.Problem as exc:
                msg = str(exc)
                if "HTTP 402" in msg:
                    broke.set()
                    with lock:
                        cat["spent_usd"] = round(cat["spent_usd"] - price, 3)
                        cat["notes"].append(f"stopped: the key is out of prepaid credit ({item['id']})")
                    return
                if "HTTP 429" in msg and attempt < 3:
                    pause(20 * (attempt + 1))
                    continue
                with lock:
                    cat["spent_usd"] = round(cat["spent_usd"] - price, 3)
                    cat["notes"].append(f"{item['id']} not painted: {msg[:300]}")
                return
        if data is None:
            with lock:
                cat["spent_usd"] = round(cat["spent_usd"] - price, 3)
            return
        raw = folder / "raw" / f"{item['id']}.jpg"
        try:
            paint.to_jpeg(data, raw, 2) if png is to_png else png(data, raw)
            row = {"id": item["id"], "kind": item["kind"], "tags": item.get("tags", []),
                   "raw": raw.relative_to(root / "video-engine" / "public").as_posix()}
            for k in ("char", "place"):
                if item.get(k):
                    row[k] = item[k]
            if keyed(item):
                cut = folder / f"{item['id']}.png"
                dims = keyer(raw, cut, c["chroma"], item["kind"] != "layer")
                row.update(file=cut.relative_to(root / "video-engine" / "public").as_posix(), **dims)
            else:
                row["file"] = row["raw"]
                row["w"], row["h"] = (probe_size(raw) if png is to_png else (0, 0))
        except (Problem, subprocess.CalledProcessError, OSError, ValueError) as exc:
            with lock:
                cat["notes"].append(f"{item['id']} painted but not usable, kept raw for a re-key: {exc}")
                cat.setdefault("unkeyed", []).append(item["id"])
                write_catalog()
            return
        why = gater(item, raw, row.pop("edges", None))
        if why:
            with lock:
                n = reject(cat, item["id"], why)
                cat["notes"].append(f"{item['id']} rejected, paint {n}: {why}")
                write_catalog()
            if row.get("file") != row.get("raw"):
                (root / "video-engine" / "public" / row["file"]).unlink(missing_ok=True)
            if tries < 1:
                one(item, tries + 1)
            return
        row["gated"] = GATE_VERSION
        with lock:
            cat["pieces"][item["id"]] = row
            write_catalog()
            since[0] += 1
            if since[0] >= int(c["save_every"]):
                since[0] = 0
                persist(f"library: {len(cat['pieces'])} pieces, ${cat['spent_usd']:.2f} spent")

    workers = max(1, int(c.get("workers", 4)))
    first = [x for x in todo if x["kind"] in ("sheet", "backdrop")]
    then = [x for x in todo if x["kind"] not in ("sheet", "backdrop")]
    with ThreadPoolExecutor(max_workers=workers) as pool:
        list(pool.map(one, first))
    with ThreadPoolExecutor(max_workers=workers) as pool:
        list(pool.map(one, then))
    write_catalog()
    persist(f"library: {len(cat['pieces'])} pieces, ${cat['spent_usd']:.2f} spent")
    return cat


# ------------------------------------------------------------------ the board's side

def listing(c: dict, root: Path = REPO) -> str:
    cat = load_catalog(c, root)["pieces"]
    chars: dict[str, list[str]] = {}
    places: dict[str, list[str]] = {}
    for pid, row in sorted(cat.items()):
        if row["kind"] in ("pose", "face"):
            chars.setdefault(row["char"], []).append(pid.split("--", 1)[1])
        elif row["kind"] in ("backdrop", "layer"):
            places.setdefault(row["place"], []).append(pid)
    looks = {x["char"]: x["look"] for x in cfg()["items"] if x["kind"] == "sheet"}
    wheres = {x["place"]: (x["where"], x.get("tags", [])) for x in cfg()["items"] if x["kind"] == "backdrop"}
    out = ["CAST (who: pieces, then their look)"]
    for ch, ps in sorted(chars.items()):
        out.append(f"  {ch}: {', '.join(sorted(ps))}  | {looks.get(ch, '')}")
    out.append("PLACES (id: bg and fg layer ids, tags, what it is)")
    for pl, ps in sorted(places.items()):
        w, tags = wheres.get(pl, ("", []))
        out.append(f"  {pl}: {', '.join(sorted(ps))}  [{', '.join(tags)}] {w}")
    return "\n".join(out)


def resolve_rig(rig: dict, cat: dict) -> tuple[dict | None, list[str]]:
    """A board shot's `rig` (piece ids) as the film draws it (files and sizes)."""
    probs = []
    pieces = cat.get("pieces") or {}

    def piece(pid: str, kinds: tuple[str, ...]) -> dict | None:
        row = pieces.get(str(pid or ""))
        if not row:
            probs.append(f"rig piece {pid!r} is not in the library (library.py --list)")
            return None
        if row["kind"] not in kinds:
            probs.append(f"rig piece {pid!r} is a {row['kind']}, not a {' or '.join(kinds)}")
            return None
        return {"file": row["file"], "w": int(row.get("w") or 0), "h": int(row.get("h") or 0), "kind": row["kind"]}

    out: dict = {"actors": []}
    if rig.get("bg"):
        out["bg"] = piece(rig["bg"], ("backdrop",))
    if rig.get("fg"):
        out["fg"] = piece(rig["fg"], ("layer",))
    for a in rig.get("actors") or []:
        got = piece(a.get("piece"), ("pose", "face"))
        if not got:
            continue
        # Timing comes from the voice, never from the shot's length (owner, December 9th, 2026:
        # "characters sliding on screen that are completely irrelevant to the words being said").
        # lean.py time turns enter_at_phrase and then_at_phrase into enter_s and then_s.
        keep = ("x", "y", "height", "flip", "entrance", "enter", "enter_at_phrase", "enter_s",
                "then_at_phrase", "then_s")
        actor = {**got, **{k: a[k] for k in keep if k in a}}
        if a.get("then"):
            nxt = piece(a["then"], ("pose", "face"))
            if nxt:
                actor["then"] = nxt
        out["actors"].append(actor)
    if not out.get("bg") and not out["actors"]:
        probs.append("a rig needs a backdrop or at least one actor")
        return None, probs
    return out, probs


# ------------------------------------------------------------------ self test

def self_test() -> int:
    fails = []

    def ok(label: str, cond: bool, detail: str = "") -> None:
        print(("  ok   " if cond else "  FAIL ") + label + (f"  ({detail})" if detail and not cond else ""))
        if not cond:
            fails.append(label)

    c = cfg()
    ids = [x["id"] for x in c["items"]]
    ok("every piece id is unique", len(ids) == len(set(ids)))
    ok("the library fits its budget", len(ids) * c["price_per_image_usd"] <= c["budget_usd"],
       f"{len(ids)} pieces")
    ok("every pose and face has its person's sheet",
       all(f"{x['char']}--sheet" in ids for x in c["items"] if x["kind"] in ("pose", "face")))
    ok("every foreground layer has its backdrop",
       all(f"{x['place']}--bg" in ids for x in c["items"] if x["kind"] == "layer"))
    pc = paint.cfg()
    ok("every prompt forbids words", all("No words" in prompt_for(x, c, pc) for x in c["items"]))
    ok("every cutout asks for chroma green", all("#00FF00" in prompt_for(x, c, pc) for x in c["items"] if keyed(x)))
    ok("no video model in the library config", not any("video" in k or "clip" in k for k in c))

    with tempfile.TemporaryDirectory() as tmp:
        t = Path(tmp)
        src = t / "green.png"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "color=c=0x00FF00:s=300x400",
                        "-vf", "drawbox=x=100:y=80:w=90:h=250:color=0x8a3b2a:t=fill", "-frames:v", "1", str(src)],
                       check=True)
        dims = key_out(src, t / "cut.png", c["chroma"], True)
        ok("the key cuts the figure out and crops to it", abs(dims["w"] - 114) <= 6 and abs(dims["h"] - 274) <= 6,
           json.dumps(dims))
        box = alpha_box(t / "cut.png")
        ok("the green is gone", box is not None and box[4] > 0.6, str(box))
        flat = t / "flat.png"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "color=c=0x884422:s=200x200",
                        "-frames:v", "1", str(flat)], check=True)
        try:
            key_out(flat, t / "bad.png", c["chroma"], True)
            ok("a picture with no green is refused", False)
        except Problem:
            ok("a picture with no green is refused", True)

        # a whole small build on a fake transport, saved to a real bare remote
        remote = t / "remote.git"
        subprocess.run(["git", "init", "-q", "--bare", str(remote)], check=True)
        root = t / "repo"
        root.mkdir()
        git(root, "init", "-q")
        git(root, "remote", "add", "origin", str(remote))
        small = dict(c, items=[x for x in c["items"] if x["id"] in
                               ("dr-reyes--sheet", "dr-reyes--stand", "dr-reyes--face-smile", "er-hallway--bg",
                                "er-hallway--fg")], save_every=2, workers=2, paint_layers=True)
        calls = []
        sample = t / "sample.png"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "color=c=0x00FF00:s=180x320",
                        "-vf", "drawbox=x=40:y=40:w=80:h=240:color=0x334488:t=fill", "-frames:v", "1",
                        str(sample)], check=True)
        pixel = __import__("base64").b64encode(sample.read_bytes()).decode()
        fore = t / "fore.png"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "color=c=0x00FF00:s=180x320",
                        "-vf", "drawbox=x=0:y=250:w=180:h=70:color=0x553311:t=fill", "-frames:v", "1",
                        str(fore)], check=True)
        fore_px = __import__("base64").b64encode(fore.read_bytes()).decode()

        def fake_post(url: str, key: str, body: dict) -> tuple[int, str]:
            assert "interactions" not in url
            calls.append(body)
            px = fore_px if "Do not redraw the room" in json.dumps(body) else pixel
            return 200, json.dumps({"candidates": [{"content": {"parts": [
                {"inlineData": {"mimeType": "image/png", "data": px}}]}}]})

        cat = build(small, "k", root=root, post=fake_post, pause=lambda s: None)
        ok("five pieces painted and catalogued", len(cat["pieces"]) == 5 and len(calls) == 5, json.dumps(cat["notes"]))
        ok("spend is counted per picture", abs(cat["spent_usd"] - 5 * c["price_per_image_usd"]) < 1e-6)
        ok("a pose is a cutout, the backdrop is not", cat["pieces"]["dr-reyes--stand"]["file"].endswith(".png")
           and cat["pieces"]["er-hallway--bg"]["file"].endswith(".jpg"))
        withref = [b for b in calls if len(b["contents"][0]["parts"]) == 2]
        ok("poses, faces and layers carry their reference", len(withref) == 3, str(len(withref)))
        tip = remote_tip(root, small["branch"])
        listed = git(root, "ls-tree", "-r", "--name-only", tip) if tip else ""
        ok("everything is pushed to the library branch", "video-engine/public/library/catalog.json" in listed
           and "video-engine/public/library/dr-reyes--stand.png" in listed, listed[:200])
        ok("the working tree's index is untouched", git(root, "ls-files") == "")
        n = len(calls)
        again = build(small, "k", root=root, post=fake_post, pause=lambda s: None)
        ok("a rebuild paints nothing new", len(calls) == n and len(again["pieces"]) == 5)
        import shutil
        shutil.rmtree(lib_dir(small, root))
        ok("fetch brings the library back", fetch(root, small) == 5
           and (lib_dir(small, root) / "dr-reyes--stand.png").is_file())

        def no_credit(url: str, key: str, body: dict) -> tuple[int, str]:
            calls.append(body)
            return 402, '{"error": "Your prepayment credits are depleted."}'
        root2 = t / "repo2"
        root2.mkdir()
        git(root2, "init", "-q")
        n = len(calls)
        cat2 = build(dict(small, workers=1), "k", root=root2, post=no_credit, pause=lambda s: None,
                     saver=lambda r, cc, m: "")
        ok("out of credit stops the build at the first refusal", len(calls) - n == 1 and cat2["spent_usd"] == 0.0,
           str(len(calls) - n))
        tight = dict(small, budget_usd=0.3, workers=1)
        root3 = t / "repo3"
        root3.mkdir()
        cat3 = build(tight, "k", root=root3, post=fake_post, pause=lambda s: None, saver=lambda r, cc, m: "")
        ok("the build stops before it passes the budget", len(cat3["pieces"]) == 2 and cat3["spent_usd"] <= 0.3,
           str(cat3["spent_usd"]))

        # the quality gates, measured on the Dec 8 build
        ok("a pose cut by the bottom of the frame fails", bool(gate({"kind": "pose"}, sample, {
            "top": 0, "bottom": 0.3, "left": 0, "right": 0, "middle": 0.2, "solid": 0.3})))
        e_pose = key_out(sample, t / "k_pose.png", c["chroma"], False)["edges"]
        e_fore = key_out(fore, t / "k_fore.png", c["chroma"], False)["edges"]
        ok("a whole pose passes", gate({"kind": "pose"}, sample, e_pose) is None, json.dumps(e_pose))
        ok("a layer across the middle fails, one along the bottom passes",
           bool(gate({"kind": "layer"}, sample, e_pose)) and gate({"kind": "layer"}, fore, e_fore) is None,
           json.dumps(e_fore))
        boxed = t / "boxed.jpg"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "testsrc2=s=432x432", "-vf",
                        "pad=432:768:0:168:color=0x887766", "-frames:v", "1", str(boxed)], check=True)
        ok("a square picture padded into the tall frame fails", bool(gate({"kind": "backdrop"}, boxed, None)),
           f"seam {letterbox_seam(boxed):.1f}")
        root4 = t / "repo4"
        root4.mkdir()
        one_item = dict(small, items=[x for x in small["items"] if x["id"] == "er-hallway--bg"], workers=1)
        n = len(calls)
        cat4 = build(one_item, "k", root=root4, post=fake_post, pause=lambda s: None, saver=lambda r, cc, m: "",
                     gater=lambda item, raw, edges: "always wrong")
        ok("a rejected piece is painted once more, then left missing", len(calls) - n == 2
           and not cat4["pieces"] and cat4["rejected"]["er-hallway--bg"]["n"] == 2, str(len(calls) - n))
        cat4["rejected"]["er-hallway--bg"]["n"] = 3
        catalog_path(one_item, root4).write_text(json.dumps(cat4), encoding="utf-8")
        ok("after three rejected paints it stops trying", not missing(one_item, root4)[0])
        old = load_catalog(small, root)
        old["pieces"]["er-hallway--fg"].pop("gated", None)
        old["pieces"]["er-hallway--fg"]["raw"] = "library/raw/dr-reyes--stand.jpg"
        dropped = audit(small, old, root)
        ok("the audit drops an old piece that fails a gate and keeps the rest",
           [d.split(":")[0] for d in dropped] == ["er-hallway--fg"] and "dr-reyes--stand" in old["pieces"],
           json.dumps(dropped))

        rig, probs = resolve_rig({"bg": "er-hallway--bg", "fg": "er-hallway--fg",
                                  "actors": [{"piece": "dr-reyes--stand", "x": 0.4, "then": "dr-reyes--face-smile"},
                                             {"piece": "nobody--stand"}]}, cat)
        ok("a rig resolves to files and names what is missing", rig and rig["bg"]["file"].endswith(".jpg")
           and len(rig["actors"]) == 1 and rig["actors"][0]["then"]["file"].endswith(".png")
           and any("nobody--stand" in p for p in probs), json.dumps(probs))
    items, notes = wanted(dict(c, paint_layers=True), {"library_add": [
        {"id": "dr-reyes--phone", "kind": "pose", "char": "dr-reyes", "act": "on the phone, pacing"},
        {"id": "x1", "kind": "backdrop", "where": "a Lubbock gin yard"},
        {"id": "x2", "kind": "backdrop", "where": "a"}, {"id": "x3", "kind": "backdrop", "where": "b"},
        {"id": "x4", "kind": "backdrop", "where": "c"}]})
    ok("a board adds at most max_new_per_film pieces", len(items) - len(c["items"]) == c["max_new_per_film"]
       and any("skipped" in n for n in notes), str(len(items) - len(c["items"])))
    print("library self-test: " + ("clean" if not fails else f"{len(fails)} failed"))
    return 1 if fails else 0


# ------------------------------------------------------------------ cli

def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    g = ap.add_mutually_exclusive_group(required=True)
    for flag in ("--fetch", "--status", "--plan", "--build", "--list", "--audit", "--self-test"):
        g.add_argument(flag, action="store_true")
    ap.add_argument("--board", help="with --build or --plan: also paint the board's library_add pieces")
    a = ap.parse_args()
    c = cfg()
    if a.self_test:
        return self_test()
    board = json.loads(Path(a.board).read_text(encoding="utf-8")) if a.board else None
    if a.fetch:
        n = fetch(REPO, c)
        print(f"library: {n} pieces restored from the {c['branch']} branch" if n else
              f"library: the {c['branch']} branch does not exist yet; run library.py --build")
        return 0
    if a.list:
        print(listing(c))
        return 0
    if a.audit:
        cat = load_catalog(c)
        dropped = audit(c, cat)
        for d in dropped:
            print(f"  fails  {d}")
        print(f"library: {len(dropped)} pieces fail the quality gates (catalog not changed; --build repaints them)")
        return 0 if not dropped else 2
    todo, notes = missing(c, REPO, board)
    if a.status or a.plan:
        have = len(load_catalog(c)["pieces"])
        print(f"library: {have} pieces in the catalog, {len(todo)} missing, about "
              f"${len(todo) * c['price_per_image_usd']:.2f} to paint them")
        for n in notes:
            print(f"  note  {n}")
        if a.plan:
            for x in todo:
                print(f"  {x['kind']:9} {x['id']}")
        return 0 if (a.plan or not todo) else 1
    key = os.environ.get("GEMINI_API_KEY", "")
    if not key:
        raise Problem("GEMINI_API_KEY is not set. Run library.py through scripts/run_with_env.sh.")
    fetch(REPO, c)
    cat = build(c, key, board=board)
    left, _ = missing(c, REPO, board)
    print(f"library: {len(cat['pieces'])} pieces, {len(left)} missing, ${cat['spent_usd']:.2f} spent in all, "
          f"saved to the {c['branch']} branch")
    for n in cat.get("notes", []):
        print(f"  note  {n}")
    return 0 if not left else 2


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Problem as exc:
        print(f"library: {exc}", file=sys.stderr)
        sys.exit(1)
