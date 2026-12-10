#!/usr/bin/python3.12
"""Preview without a browser: run each scene's draw(t) in node against a recording DOM shim, apply the
recorded attributes to the SVG with ElementTree, and rasterize with librsvg through ctypes.
Usage: preview.py <scene.html> <out.png> t1 [t2 ...]   (writes one PNG per t, side by side)
"""
import ctypes, json, re, subprocess, sys, xml.etree.ElementTree as ET
from pathlib import Path

SHIM = r"""
const rec = {};
const mk = id => ({ setAttribute(k, v){ (rec[id] ||= {})[k] = String(v); },
  set textContent(v){ (rec[id] ||= {})['#text'] = String(v); } });
globalThis.window = globalThis;
globalThis.document = { getElementById: id => mk(id), fonts: { ready: Promise.resolve() } };
"""

def run_js(script: str, t: float) -> dict:
    code = SHIM + script + f"\nfor (const k in rec) delete rec[k]; draw({t});\nconsole.log(JSON.stringify(rec));"
    out = subprocess.run(["node", "-e", code], capture_output=True, text=True)
    if out.returncode:
        raise SystemExit(out.stderr[-2000:])
    return json.loads(out.stdout.strip().splitlines()[-1])

ET.register_namespace("", "http://www.w3.org/2000/svg")
NS = "{http://www.w3.org/2000/svg}"

def svg_at(html: str, t: float) -> tuple[bytes, list]:
    svg = re.search(r"<svg id=\"art\".*?</svg>", html, re.S).group(0)
    scripts = re.findall(r"<script>(.*?)</script>", html, re.S)
    script = scripts[-1].split("window.txMotion")[0] if scripts else ""
    svg = svg.replace('<svg id="art"', '<svg xmlns="http://www.w3.org/2000/svg" id="art"', 1)
    root = ET.fromstring(svg)
    missing, bad = [], []
    if "function draw" in script:
        rec = run_js(script, t)
        byid = {e.get("id"): e for e in root.iter() if e.get("id")}
        for i, attrs in rec.items():
            e = byid.get(i)
            if e is None:
                missing.append(i); continue
            for k, v in attrs.items():
                if "NaN" in v or "undefined" in v or "Infinity" in v:
                    bad.append((i, k, v))
                if k == "#text":
                    e.text = v
                else:
                    e.set(k, v)
    # the words (kicker, headline) are HTML; preview shows the plate
    return ET.tostring(root), missing + [f"BAD {b}" for b in bad]

rsvg = ctypes.CDLL("librsvg-2.so.2")
cairo = ctypes.CDLL("libcairo.so.2")
rsvg.rsvg_handle_new_from_data.restype = ctypes.c_void_p
rsvg.rsvg_handle_new_from_data.argtypes = [ctypes.c_char_p, ctypes.c_size_t, ctypes.c_void_p]
cairo.cairo_image_surface_create.restype = ctypes.c_void_p
cairo.cairo_create.restype = ctypes.c_void_p
cairo.cairo_create.argtypes = [ctypes.c_void_p]
cairo.cairo_surface_write_to_png.argtypes = [ctypes.c_void_p, ctypes.c_char_p]

class Rect(ctypes.Structure):
    _fields_ = [("x", ctypes.c_double), ("y", ctypes.c_double), ("width", ctypes.c_double), ("height", ctypes.c_double)]

rsvg.rsvg_handle_render_document.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.POINTER(Rect), ctypes.c_void_p]

def raster(svg: bytes, out: str, w=540, h=675):
    h_ = rsvg.rsvg_handle_new_from_data(svg, len(svg), None)
    if not h_:
        raise SystemExit("librsvg could not parse the svg")
    surf = cairo.cairo_image_surface_create(0, w, h)
    cr = cairo.cairo_create(surf)
    ok = rsvg.rsvg_handle_render_document(h_, cr, ctypes.byref(Rect(0, 0, w, h)), None)
    cairo.cairo_surface_write_to_png(surf, out.encode())
    return ok

if __name__ == "__main__":
    src, out, *ts = sys.argv[1:]
    html = Path(src).read_text()
    parts = []
    for t in ts:
        svg, probs = svg_at(html, float(t))
        p = f"/tmp/prev_{Path(src).stem}_{t}.png"
        raster(svg, p)
        parts.append(p)
        if probs:
            print(Path(src).name, t, "problems:", probs[:8])
    subprocess.run(["convert", *parts, "+append", out], check=True)
    print(out)
