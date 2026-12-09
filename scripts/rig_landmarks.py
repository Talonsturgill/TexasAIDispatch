#!/usr/bin/env python3
"""rig_landmarks.py: where the face, eyes, mouth and joints are on every painted library piece.

WHY (owner, December 9th, 2026). "that's not coding at all ... You're literally making a fucking
slideshow ... Our moat is the coding ability." The library (scripts/library.py) paints each Texan once
as five full-body poses and five head-and-shoulders faces. The old rig slid those whole pictures on
and swapped them on a timer. The stage rig (video-engine/src/stage/) instead cuts each picture into a
moving puppet in code: a head that turns and nods on its neck, eyelids that blink, eyes that look,
a jaw and lips that speak the voice, arms that gesture at the elbow and shoulder. To do that it needs
to know where those parts are on each painting. This script finds them once and writes them to
video-engine/src/stage/landmarks.json, which is checked in. Nothing is painted and no image or video
model is called. Two small local detectors read the pixels: MediaPipe Face Mesh (478 points with
depth, irises included) and MediaPipe Pose (33 joints).

    python rig_landmarks.py --build      needs mediapipe==0.10.21 in the Python that runs it
                                          (a dev tool, run when the library changes, never per film)
    python rig_landmarks.py --check      offline: the checked-in JSON is complete and sane
    python rig_landmarks.py --overlay ID draw the points on one piece, to look at

Coordinates are fractions of the piece's own width and height (z is a fraction of its width, toward
the viewer negative, as MediaPipe gives it). The face mesh topology (which points make triangles) is
the same for every piece, so it is stored once.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
LIB = REPO / "video-engine" / "public" / "library"
OUT = REPO / "video-engine" / "src" / "stage" / "landmarks.json"
SCHEMA = "stage_landmarks/1"

# MediaPipe Pose joints the rig uses, by its own index
POSE = {"nose": 0, "eye_l": 2, "eye_r": 5, "ear_l": 7, "ear_r": 8, "mouth_l": 9, "mouth_r": 10,
        "shoulder_l": 11, "shoulder_r": 12, "elbow_l": 13, "elbow_r": 14, "wrist_l": 15, "wrist_r": 16,
        "hip_l": 23, "hip_r": 24, "knee_l": 25, "knee_r": 26, "ankle_l": 27, "ankle_r": 28}


def tessellation_triangles(mp) -> list[list[int]]:
    """MediaPipe ships the face mesh as edges. The triangles are the 3-cliques of that edge graph that
    are faces of the canonical surface; a clique that encloses another point is not a face."""
    edges = mp.solutions.face_mesh_connections.FACEMESH_TESSELATION
    adj: dict[int, set[int]] = {}
    for a, b in edges:
        adj.setdefault(a, set()).add(b)
        adj.setdefault(b, set()).add(a)
    tris = set()
    for a, nb in adj.items():
        for b in nb:
            if b <= a:
                continue
            for c in nb & adj[b]:
                if c > b:
                    tris.add((a, b, c))
    return [list(t) for t in sorted(tris)]


def drop_non_faces(tris: list[list[int]], pts: list[list[float]]) -> list[list[int]]:
    """Remove cliques that are not faces of the surface. On a surface every edge borders at most two
    faces, so a clique whose three edges each border two others already is a separating triangle (a
    "triangle" drawn across a fan of real ones). Drop those, largest first (by 3-D area on a reference
    face). A 2-D containment test does not work: where the face turns away (the nose's wings, the
    cheek's edge) real faces overlap in the picture, and that test punched holes there."""
    import numpy as np
    from collections import Counter
    P = np.array([[p[0], p[1], p[2] if len(p) > 2 else 0.0] for p in pts[:468]])

    def edges(t):
        a, b, c = t
        return [tuple(sorted((a, b))), tuple(sorted((b, c))), tuple(sorted((a, c)))]

    def area(t):
        A, B, C = P[t[0]], P[t[1]], P[t[2]]
        return float(np.linalg.norm(np.cross(B - A, C - A)))

    cnt = Counter(e for t in tris for e in edges(t))
    keep = [list(t) for t in tris]
    changed = True
    while changed:
        changed = False
        for t in sorted(keep, key=area, reverse=True):
            if all(cnt[e] > 2 for e in edges(t)):
                keep.remove(t)
                for e in edges(t):
                    cnt[e] -= 1
                changed = True
    return sorted(keep)


def composite(path: Path, max_h: int):
    from PIL import Image
    import numpy as np
    im = Image.open(path).convert("RGBA")
    s = min(1.0, max_h / im.height)
    small = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS)
    bg = Image.new("RGB", small.size, (186, 186, 190))
    bg.paste(small, (0, 0), small)
    return im, np.array(bg), np.array(small)[:, :, 3]


def face_points(fm, rgb) -> list[list[float]] | None:
    r = fm.process(rgb)
    if not r.multi_face_landmarks:
        return None
    return [[p.x, p.y, p.z] for p in r.multi_face_landmarks[0].landmark]


def detect(path: Path, kind: str, fm, pose):
    """Face mesh and pose for one piece, in fractions of the piece. A full-body piece's face is small,
    so the head is cropped from the pose's nose and ears and enlarged before the face mesh reads it."""
    from PIL import Image
    import numpy as np
    full, rgb, alpha = composite(path, 1400)
    h, w = alpha.shape
    rec: dict = {"w": full.width, "h": full.height, "kind": kind}
    ys, xs = np.nonzero(alpha > 40)
    rec["bbox"] = [round(xs.min() / w, 4), round(ys.min() / h, 4), round(xs.max() / w, 4), round(ys.max() / h, 4)]
    pr = pose.process(rgb)
    joints = {}
    if pr.pose_landmarks:
        lm = pr.pose_landmarks.landmark
        for name, i in POSE.items():
            joints[name] = [round(lm[i].x, 4), round(lm[i].y, 4), round(lm[i].visibility, 3)]
    rec["pose"] = joints
    pts = None
    if kind == "face":
        pts = face_points(fm, rgb)
    if pts is None and "nose" in joints:
        # crop a square around the head, enlarge it, read the face there, map back
        nx, ny = joints["nose"][0] * w, joints["nose"][1] * h
        ex = [joints[k][0] * w for k in ("ear_l", "ear_r", "eye_l", "eye_r") if k in joints]
        span = max(60.0, (max(ex) - min(ex)) * 2.6) if ex else w * 0.3
        x0, y0 = max(0, int(nx - span / 2)), max(0, int(ny - span * 0.6))
        x1, y1 = min(w, int(nx + span / 2)), min(h, int(ny + span * 0.5))
        crop = Image.fromarray(rgb[y0:y1, x0:x1]).resize((768, int(768 * (y1 - y0) / max(1, x1 - x0))), Image.LANCZOS)
        cp = face_points(fm, np.array(crop))
        if cp:
            sx, sy = (x1 - x0), (y1 - y0)
            pts = [[(x0 + p[0] * sx) / w, (y0 + p[1] * sy) / h, p[2] * sx / w] for p in cp]
    if pts is None:
        rec["face"] = None
        return rec
    rec["face"] = [[round(p[0], 5), round(p[1], 5), round(p[2], 5)] for p in pts]
    # facing: where the nose tip sits between the cheeks (-1 looking to screen left, +1 to screen right)
    left, right, nose = pts[234][0], pts[454][0], pts[1][0]
    mid = (left + right) / 2
    rec["yaw"] = round((nose - mid) / max(1e-6, (right - left) / 2), 3)
    return rec


# The eye's own contour, then the rings of skin around it, inner to outer (MediaPipe face mesh indices).
EYES = [
    {"upper": [246, 161, 160, 159, 158, 157, 173], "lower": [7, 163, 144, 145, 153, 154, 155], "corners": [33, 133],
     "rings": [[247, 30, 29, 27, 28, 56, 190, 130, 25, 110, 24, 23, 22, 26, 112, 243],
               [113, 225, 224, 223, 222, 221, 189, 226, 31, 228, 229, 230, 231, 232, 233, 244]]},
    {"upper": [466, 388, 387, 386, 385, 384, 398], "lower": [249, 390, 373, 374, 380, 381, 382], "corners": [263, 362],
     "rings": [[467, 260, 259, 257, 258, 286, 414, 359, 255, 339, 254, 253, 252, 256, 341, 463],
               [342, 445, 444, 443, 442, 441, 413, 446, 261, 448, 449, 450, 451, 452, 453, 464]]},
]


def refine_eyes(face: list[list[float]], path: Path) -> list[float]:
    """The face mesh was trained on real faces, and a feature-animation eye is far bigger than a real
    one: its contour lands inside the painted opening, so closing it would leave sclera showing. Each
    lid point is moved out along the ray from the eye's centre to the inner edge of the dark lash line
    the painter drew, and the two rings of skin around it are pushed out ahead of it so no triangle
    folds over. Returns the scale found for each eye (1.0 when the painting gave no clear lash line)."""
    from PIL import Image
    import numpy as np
    im = Image.open(path).convert("RGBA")
    W, H = im.size
    a = np.asarray(im).astype(np.float32)
    lum = (0.299 * a[:, :, 0] + 0.587 * a[:, :, 1] + 0.114 * a[:, :, 2]) * (a[:, :, 3] / 255.0)
    px = lambda i: np.array([face[i][0] * W, face[i][1] * H])

    def sample(p) -> float:
        x, y = int(round(p[0])), int(round(p[1]))
        if 0 <= x < W and 0 <= y < H:
            return float(lum[max(0, y - 1):y + 2, max(0, x - 1):x + 2].mean())
        return 255.0

    scales = []
    for eye in EYES:
        contour = eye["corners"][:1] + eye["upper"] + eye["corners"][1:] + eye["lower"]
        c = np.mean([px(i) for i in eye["upper"] + eye["lower"]], axis=0)
        found = {}
        for i in contour:
            p = px(i)
            d = p - c
            r0 = float(np.hypot(*d))
            if r0 < 2:
                continue
            u = d / r0
            rs = np.linspace(0.85, 1.9, 60) * r0
            vals = np.array([sample(c + u * r) for r in rs])
            k = int(vals.argmin())
            lo, start = vals[k], vals[: max(1, k)].max()
            if start - lo < 25:       # no clear lash line on this ray
                continue
            edge = next((j for j in range(k + 1) if vals[j] < lo + 0.35 * (start - lo)), k)
            found[i] = float(rs[edge] / r0)
        if len(found) < 6:
            scales.append(1.0)
            continue
        ordered = [found.get(i) for i in contour]
        med = float(np.median([v for v in ordered if v is not None]))
        sm = []
        n = len(contour)
        for j in range(n):
            win = [ordered[(j + o) % n] for o in (-1, 0, 1) if ordered[(j + o) % n] is not None]
            sm.append(min(1.9, max(0.95, float(np.median(win)) if win else med)))
        for j, i in enumerate(contour):
            p = px(i)
            q = c + (p - c) * sm[j]
            face[i][0], face[i][1] = round(float(q[0] / W), 5), round(float(q[1] / H), 5)
        # the rings ride out ahead of the contour: never inside it, with the old gap kept
        ang = []
        for i in contour:
            d = px(i) - c
            ang.append((float(np.arctan2(d[1], d[0])), float(np.hypot(*d))))
        ang.sort()
        th = np.array([x for x, _ in ang] + [ang[0][0] + 2 * np.pi])
        rr = np.array([y for _, y in ang] + [ang[0][1]])

        def contour_r(t: float) -> float:
            t = t if t >= th[0] else t + 2 * np.pi
            return float(np.interp(t, th, rr))

        for depth, ring in enumerate(eye["rings"]):
            for i in ring:
                p = px(i)
                d = p - c
                r = float(np.hypot(*d))
                need = contour_r(float(np.arctan2(d[1], d[0]))) * (1.14 + 0.16 * depth)
                if r < need:
                    q = c + d / max(r, 1e-6) * need
                    face[i][0], face[i][1] = round(float(q[0] / W), 5), round(float(q[1] / H), 5)
        scales.append(round(med, 3))
    return scales


MOUTH_SKIN = (205, 425, 199, 164, 57, 287, 18, 200)


def skin_color(face: list[list[float]], path: Path, points=(50, 280, 205, 425, 151, 9)) -> list[int]:
    """The mean colour of the cheeks and forehead (or, with MOUTH_SKIN, of the skin round the mouth), so
    a mouth or a brow borrowed from another painting of the same person is graded to this one's light
    before it is blended in."""
    from PIL import Image
    import numpy as np
    im = Image.open(path).convert("RGBA")
    W, H = im.size
    a = np.asarray(im).astype(np.float32)
    fw = abs(face[454][0] - face[234][0]) * W
    r = max(2, int(fw * 0.04))
    acc = []
    for i in points:
        x, y = int(face[i][0] * W), int(face[i][1] * H)
        patch = a[max(0, y - r):y + r, max(0, x - r):x + r]
        if patch.size:
            m = patch[:, :, 3] > 200
            if m.any():
                acc.append(patch[:, :, :3][m].mean(axis=0))
    if not acc:
        return [200, 160, 130]
    return [int(v) for v in np.median(np.array(acc), axis=0)]


def build(only: list[str]) -> int:
    try:
        import mediapipe as mp
    except ImportError:
        print("rig_landmarks: --build needs mediapipe==0.10.21 (a dev tool). Use --check offline.")
        return 2
    cat = json.loads((LIB / "catalog.json").read_text(encoding="utf-8"))["pieces"]
    old = json.loads(OUT.read_text(encoding="utf-8")) if OUT.is_file() else {}
    pieces = dict(old.get("pieces") or {})
    fm = mp.solutions.face_mesh.FaceMesh(static_image_mode=True, max_num_faces=1, refine_landmarks=True,
                                         min_detection_confidence=0.2)
    pose = mp.solutions.pose.Pose(static_image_mode=True, model_complexity=2, min_detection_confidence=0.2)
    misses = []
    for pid, p in sorted(cat.items()):
        if p.get("kind") not in ("pose", "face") or (only and pid not in only):
            continue
        f = REPO / "video-engine" / "public" / p["file"]
        if not f.is_file():
            misses.append(f"{pid}: file missing")
            continue
        rec = detect(f, p["kind"], fm, pose)
        rec["char"] = p.get("char")
        if rec.get("face"):
            rec["eye_scale"] = refine_eyes(rec["face"], f)
            rec["skin"] = skin_color(rec["face"], f)
            rec["skin_mouth"] = skin_color(rec["face"], f, MOUTH_SKIN)
        pieces[pid] = rec
        if not rec.get("face"):
            misses.append(f"{pid}: no face found")
        print(f"  {pid:34s} face {'yes' if rec.get('face') else 'NO '} joints {len(rec['pose']):2d} yaw {rec.get('yaw')}")
    ref = pieces.get("dr-reyes--face-neutral") or next(v for v in pieces.values() if v.get("face"))
    tris = drop_non_faces(tessellation_triangles(mp), ref["face"])
    data = {"schema": SCHEMA, "made_with": "mediapipe 0.10.21 face mesh (refined irises) and pose (heavy)",
            "triangles": tris, "pieces": pieces}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"rig_landmarks: {len(pieces)} pieces, {len(tris)} face triangles -> {OUT.relative_to(REPO)}")
    for m in misses:
        print(f"  note  {m}")
    return 0


def refine_from(raw: Path) -> int:
    """Re-run only the eye refinement on a saved raw detection (no mediapipe needed)."""
    data = json.loads(raw.read_text(encoding="utf-8"))
    cat = json.loads((LIB / "catalog.json").read_text(encoding="utf-8"))["pieces"]
    for pid, rec in data["pieces"].items():
        if rec.get("face"):
            f = REPO / "video-engine" / "public" / cat[pid]["file"]
            rec["eye_scale"] = refine_eyes(rec["face"], f)
            rec["skin"] = skin_color(rec["face"], f)
            rec["skin_mouth"] = skin_color(rec["face"], f, MOUTH_SKIN)
    OUT.write_text(json.dumps(data, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"rig_landmarks: refined the eyes of {len(data['pieces'])} pieces")
    return 0


def places() -> int:
    """The light of each painted room: the mean colour of its middle, where people stand, so a person
    cut from a neutral studio painting takes on the room's colour (video-engine/src/stage/places.json)."""
    from PIL import Image
    import numpy as np
    path = REPO / "video-engine" / "src" / "stage" / "places.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    cat = json.loads((LIB / "catalog.json").read_text(encoding="utf-8"))["pieces"]
    amb = {}
    for pid in data["places"]:
        piece = cat.get(f"{pid}--bg")
        if not piece:
            continue
        im = Image.open(REPO / "video-engine" / "public" / piece["file"]).convert("RGB").resize((96, 172))
        a = np.asarray(im).astype(np.float32)
        mid = a[40:140, 10:86].reshape(-1, 3)
        amb[pid] = [int(v) for v in mid.mean(axis=0)]
    data["ambient"] = amb
    path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print(f"rig_landmarks: the light of {len(amb)} rooms -> {path.relative_to(REPO)}")
    return 0


def problems(data: dict) -> list[str]:
    out = []
    if data.get("schema") != SCHEMA:
        out.append(f"schema is {data.get('schema')!r}, expected {SCHEMA}")
    tris = data.get("triangles") or []
    if len(tris) < 800:
        out.append(f"only {len(tris)} face triangles; the canonical mesh has about 850")
    pieces = data.get("pieces") or {}
    chars: dict[str, int] = {}
    for pid, p in pieces.items():
        face = p.get("face")
        if face is not None:
            if len(face) != 478:
                out.append(f"{pid}: {len(face)} face points, expected 478")
                continue
            bad = [i for i, q in enumerate(face) if not (-0.2 <= q[0] <= 1.2 and -0.2 <= q[1] <= 1.2)]
            if bad:
                out.append(f"{pid}: {len(bad)} face points outside the piece")
            if face[152][1] <= face[10][1]:
                out.append(f"{pid}: the chin is above the forehead")
            chars[p.get("char") or "?"] = chars.get(p.get("char") or "?", 0) + 1
        elif p.get("kind") == "face":
            out.append(f"{pid}: a face piece with no face mesh")
        if p.get("kind") == "pose" and not {"shoulder_l", "shoulder_r", "elbow_l", "wrist_l"} <= set(p.get("pose") or {}):
            out.append(f"{pid}: a body pose with no shoulder, elbow and wrist")
    for c, n in chars.items():
        if n < 5:
            out.append(f"{c}: only {n} pieces carry a face mesh; a character needs its five faces to speak and emote")
    return out


def check() -> int:
    if not OUT.is_file():
        print(f"rig_landmarks: {OUT.relative_to(REPO)} is missing. Run --build with mediapipe.")
        return 1
    data = json.loads(OUT.read_text(encoding="utf-8"))
    bad = problems(data)
    for b in bad:
        print(f"  {b}")
    n = len(data.get("pieces") or {})
    print(f"rig_landmarks: {n} pieces, {len(data.get('triangles') or [])} triangles, {len(bad)} problems")
    return 1 if bad else 0


def selftest() -> int:
    ok = {"schema": SCHEMA, "triangles": [[0, 1, 2]] * 850, "pieces": {}}
    face = [[0.5, 0.3 + i / 2000, 0.0] for i in range(478)]
    face[10] = [0.5, 0.2, 0]
    face[152] = [0.5, 0.6, 0]
    for e in ("neutral", "talking", "smile", "surprised", "worried"):
        ok["pieces"][f"x--face-{e}"] = {"kind": "face", "char": "x", "face": face, "pose": {}}
    assert problems(ok) == [], problems(ok)
    broken = json.loads(json.dumps(ok))
    broken["pieces"]["x--face-talking"]["face"] = face[:400]
    broken["pieces"]["y--stand"] = {"kind": "pose", "char": "y", "face": None, "pose": {"nose": [0.5, 0.1, 1]}}
    found = problems(broken)
    assert any("400 face points" in f for f in found), found
    assert any("no shoulder" in f for f in found), found
    assert any("only 4 pieces" in f for f in found), found
    print("rig_landmarks self-test: ok")
    return 0


def overlay(pid: str, out: Path) -> int:
    from PIL import Image, ImageDraw
    data = json.loads(OUT.read_text(encoding="utf-8"))
    p = data["pieces"][pid]
    cat = json.loads((LIB / "catalog.json").read_text(encoding="utf-8"))["pieces"][pid]
    im = Image.open(REPO / "video-engine" / "public" / cat["file"]).convert("RGBA")
    bg = Image.new("RGBA", im.size, (150, 150, 155, 255))
    bg.alpha_composite(im)
    d = ImageDraw.Draw(bg)
    W, H = im.size
    if p.get("face"):
        for a, b, c in data["triangles"]:
            q = [(p["face"][k][0] * W, p["face"][k][1] * H) for k in (a, b, c)]
            d.polygon(q, outline=(0, 255, 120, 255))
        for k in list(range(468, 478)):
            x, y = p["face"][k][0] * W, p["face"][k][1] * H
            d.ellipse([x - 4, y - 4, x + 4, y + 4], fill=(255, 40, 40, 255))
    for name, (x, y, v) in (p.get("pose") or {}).items():
        d.ellipse([x * W - 10, y * H - 10, x * W + 10, y * H + 10], fill=(255, 200, 0, 255))
        d.text((x * W + 12, y * H - 8), name, fill=(255, 255, 0, 255))
    bg.convert("RGB").save(out)
    print(out)
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--build", action="store_true")
    ap.add_argument("--only", nargs="*", default=[])
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--self-test", action="store_true")
    ap.add_argument("--overlay")
    ap.add_argument("--refine-from")
    ap.add_argument("--places", action="store_true")
    ap.add_argument("--out", default="out/dispatch/landmarks-overlay.jpg")
    a = ap.parse_args()
    if a.self_test:
        return selftest()
    if a.build:
        return build(a.only)
    if a.places:
        return places()
    if a.refine_from:
        return refine_from(Path(a.refine_from))
    if a.overlay:
        return overlay(a.overlay, REPO / a.out)
    return check()


if __name__ == "__main__":
    sys.exit(main())
