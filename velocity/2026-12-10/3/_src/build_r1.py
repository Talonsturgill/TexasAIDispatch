"""Round 1 director rebuild of velocity-2026-12-10-3: writes scene-01.html ... scene-06.html.

Run: python3 _src/build_r1.py (from anywhere). hero.html is not touched (build.py still owns it).

Layout rule for every scene (deck_reel.Scene.frame places the 1080x1350 plate at reel y 700 with a
1.08 to 1.156 scale, so scene y maps to reel y = 700 - 26p + y * 1.08 * (1 + 0.07p)):
  scene y 0 to 190    the art's top fade into the headline band, only background here
  scene y 190 to 310  the stage: faces, acting hands, every prop word and key number
  scene y 310 to 500  under the caption band (reel 1036 to 1248): bodies and set only
  scene y 500 down    below reel 1248 (the feed's buttons): floor and furniture only
  words sit inside scene x 180 to 850 (reel x 120 to 900 at any push).
Prop words are 50 px or more (54 px in the reel), key numbers 84 px or more (90 px in the reel).

PEAK times are seconds from each scene's start: the word's start in words.json (whisper, the
recorded voice) minus the scene's start in animatic.json timeline.starts (0, 5.99, 10.98, 16.91,
23.4, 32.04). Round 2 re-keyed them all. Labels sit at scene y 204 to 304 so the art's top fade
(ART_FADE, to scene y 222) never dims their words and they stay above the caption box (reel 1038).
"""
import json
from pathlib import Path

from PIL import ImageFont

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
LIB = (HERE / "lib.js").read_text()
COPY = json.loads((OUT / "copy.json").read_text())["slides"]
FONT = Path("/home/claude/texasaidocket/assets/fonts/Archivo-Var.ttf")
if not FONT.is_file():
    FONT = OUT.parents[3] / "assets/fonts/Archivo-Var.ttf"
_f = ImageFont.truetype(str(FONT), 100)
_f.set_variation_by_axes([800, 64])


def w(s, size):
    """Width in px of s in Archivo 800 at 64% width, the face every label is set in."""
    return round(_f.getlength(s) * size / 100, 1)


HEAD = """<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>{title}</title>
<link rel="stylesheet" href="@@ASSETS@@/fonts/fonts.css">
<style>
html, body {{ margin: 0; padding: 0; width: 1080px; height: 1350px; overflow: hidden; background: #1E2B3B; }}
#art {{ position: absolute; left: 0; top: 0; width: 1080px; height: 1350px; display: block; }}
.kick {{ position: absolute; left: 80px; top: 48px; font-family: "JetBrains Mono"; font-weight: 700; font-size: 34px;
  line-height: 1; letter-spacing: 0.06em; color: #E4622B; }}
.hook {{ position: absolute; left: 80px; top: 92px; width: 920px; font-family: "Archivo"; font-weight: 800;
  font-stretch: 75%; font-size: 64px; line-height: 1.02; color: #E9E4D3; }}
</style></head>
<body>
<svg id="art" viewBox="0 0 1080 1350" width="1080" height="1350"></svg>
<script>
{lib}
</script>
<script>
{scene}
</script>
</body></html>
"""

EXTRA = r"""
/* ---- round 1 helpers ---- */
/* Two-bone reach for a person's arm. dx, dy: target from the shoulder in the person's own units.
 * bend +1 or -1 picks the elbow side. Returns [upper, fore] in pose() degrees. */
function ik(dx, dy, bend) {
  var L1 = 96, L2 = 98, d = Math.sqrt(dx * dx + dy * dy);
  var dc = Math.max(Math.abs(L1 - L2) + 1, Math.min(L1 + L2 - 1, d));
  var base = Math.atan2(-dx, dy);
  var a = Math.acos((L1 * L1 + dc * dc - L2 * L2) / (2 * L1 * dc));
  var tu = base + bend * a;
  var ex = -L1 * Math.sin(tu), ey = L1 * Math.cos(tu);
  var tf = Math.atan2(-(dx - ex), dy - ey);
  return [tu * 180 / Math.PI, (tf - tu) * 180 / Math.PI];
}
function lerp(a, b, u) { return a + (b - a) * u; }
/* The in-scene camera: scene point (fx, fy) lands at (sx, sy), scaled k. */
function setView(g, v) {
  attr(g, "transform", "translate(" + v.sx.toFixed(2) + " " + v.sy.toFixed(2) + ") scale(" + v.k.toFixed(4) +
    ") translate(" + (-v.fx).toFixed(2) + " " + (-v.fy).toFixed(2) + ")");
}
function mixView(a, b, u) {
  var k = Math.exp(lerp(Math.log(a.k), Math.log(b.k), u));
  return {k: k, fx: lerp(a.fx, b.fx, u), fy: lerp(a.fy, b.fy, u), sx: lerp(a.sx, b.sx, u), sy: lerp(a.sy, b.sy, u)};
}
/* A label row: parts [{s, size, w, fill}] with widths measured in Archivo 800 at 64% (build_r1.py).
 * Box top at y, 100 px tall, baseline at y + 78. Hidden until stampIn() lands it on its word. */
function label(parent, x, y, parts) {
  var g = el("g", {class: "lbl", opacity: 0}, parent);
  var total = 36;
  parts.forEach(function (p) { total += p.w; });
  el("rect", {x: x, y: y, width: total.toFixed(1), height: 100, fill: P.nightShade, stroke: P.wall, "stroke-width": 3}, g);
  var cx = x + 18;
  parts.forEach(function (p) {
    txt(g, cx.toFixed(1), y + 78, p.s, {"font-family": "Archivo", "font-weight": 800, "font-stretch": "64%",
      "font-size": p.size, fill: p.fill || P.wall});
    cx += p.w;
  });
  g._cx = x + total / 2; g._cy = y + 50;
  return g;
}
/* Lands a label on its word: up from 1.12x with a small overshoot, opacity in 3 frames before it. */
function stampIn(g, t, at) {
  var a = at - 0.1;
  if (t < a) { attr(g, "opacity", 0); return; }
  var k = 1 + 0.12 * (1 - Ease.back(seg(t, a, at + 0.14)));
  attr(g, "opacity", Math.min(1, (t - a) / 0.1).toFixed(3));
  attr(g, "transform", "translate(" + (g._cx * (1 - k)).toFixed(2) + " " + (g._cy * (1 - k)).toFixed(2) + ") scale(" + k.toFixed(4) + ")");
}
/* A work badge card held in a hand group, the right way up when the forearm points up. */
function heldCard(hand) {
  var g = el("g", {transform: "rotate(180 0 52)"}, hand);
  el("rect", {x: -30, y: 12, width: 60, height: 80, rx: 6, fill: P.wall, stroke: P.ink, "stroke-width": 2.6}, g);
  el("rect", {x: -21, y: 22, width: 24, height: 28, fill: P.wallShade, stroke: P.ink, "stroke-width": 2}, g);
  el("circle", {cx: -9, cy: 32, r: 6, fill: P.mud}, g);
  el("path", {d: "M-18 50 C-15 41 -3 41 0 50 Z", fill: P.mud}, g);
  el("rect", {x: 8, y: 26, width: 13, height: 5, fill: P.ink}, g);
  el("rect", {x: 8, y: 36, width: 10, height: 5, fill: P.ink}, g);
  el("rect", {x: -21, y: 60, width: 42, height: 12, fill: P.orange}, g);
  el("rect", {x: -21, y: 78, width: 28, height: 5, fill: P.ink}, g);
  // the fist closes over the bottom of the card
  el("path", {d: "M-15 -6 C-17 10 -13 22 0 24 C13 22 17 10 15 -6 Z", fill: "none"}, hand);
  return g;
}
/* The agreement page, in its own coordinates (x 120 to 940, y 112 to 1512). The site plan across the
 * top: 35 turbines (the permit's count), the power line, the computer hall. The empty approval box
 * at x 450 to 630, y 772 to 858. */
function agreement(parent) {
  var g = el("g", {}, parent);
  el("rect", {x: 136, y: 128, width: 820, height: 1400, fill: P.ink, opacity: 0.35}, g);
  el("rect", {x: 120, y: 112, width: 820, height: 1400, fill: P.wall, stroke: P.ink, "stroke-width": LW}, g);
  el("rect", {x: 160, y: 140, width: 300, height: 14, fill: P.wallShade}, g);
  el("rect", {x: 760, y: 140, width: 140, height: 14, fill: P.wallShade}, g);
  el("rect", {x: 150, y: 176, width: 760, height: 134, fill: P.salt, stroke: P.ink, "stroke-width": 2.6}, g);
  var gas = el("path", {d: "M150 300 H600", stroke: P.teal, "stroke-width": 8, "stroke-dasharray": "18 12"}, g);
  var rotors = [];
  for (var r = 0; r < 5; r++) for (var c = 0; c < 7; c++) {
    var x = 186 + c * 56 + (r % 2) * 18, y = 196 + r * 22;
    el("circle", {cx: x, cy: y, r: 10, fill: P.teal, stroke: P.ink, "stroke-width": 1.8}, g);
    var rot = el("path", {d: "M0 -8 L2.5 0 L0 8 L-2.5 0 Z M-8 0 L0 -2.5 L8 0 L0 2.5 Z", fill: P.wall}, g);
    rotors.push({n: rot, x: x, y: y, k: 1 + hash(r * 7 + c) * 0.5});
  }
  var power = el("path", {d: "M590 244 H706", stroke: P.orange, "stroke-width": 8, "stroke-dasharray": "14 10"}, g);
  el("rect", {x: 708, y: 188, width: 192, height: 112, fill: P.night, stroke: P.ink, "stroke-width": 2.6}, g);
  var leds = [];
  for (var k = 0; k < 4; k++) {
    var rx = 718 + k * 46;
    el("rect", {x: rx, y: 196, width: 38, height: 96, fill: P.nightShade, stroke: P.ink, "stroke-width": 1.6}, g);
    for (var row = 0; row < 7; row++) for (var col = 0; col < 2; col++)
      leds.push(el("rect", {x: rx + 5 + col * 16, y: 202 + row * 13, width: 12, height: 7, fill: P.tealShade}, g));
  }
  for (var i = 0; i < 13; i++) el("rect", {x: 160, y: 346 + i * 30, width: 700 - (i % 4) * 60, height: 10, fill: P.wallShade}, g);
  el("path", {d: "M170 858 H400 M680 858 H900", stroke: P.ink, "stroke-width": 3}, g);
  el("rect", {x: 450, y: 772, width: 180, height: 86, fill: "none", stroke: P.ink, "stroke-width": 3, "stroke-dasharray": "10 7"}, g);
  var mark = el("g", {opacity: 0}, g);
  el("rect", {x: 456, y: 778, width: 168, height: 74, fill: "none", stroke: P.orange, "stroke-width": 7}, mark);
  el("path", {d: "M500 815 L528 840 L584 790", fill: "none", stroke: P.orange, "stroke-width": 11,
    "stroke-linecap": "round", "stroke-linejoin": "round"}, mark);
  for (var j = 0; j < 12; j++) el("rect", {x: 160, y: 900 + j * 30, width: 680 - (j % 3) * 80, height: 10, fill: P.wallShade}, g);
  return {g: g, rotors: rotors, leds: leds, mark: mark, gas: gas, power: power};
}
function runPlan(A, t, lit) {
  A.rotors.forEach(function (r) { tr(r.n, r.x, r.y, (t * 260 * r.k) % 360); });
  attr(A.gas, "stroke-dashoffset", (-t * 60).toFixed(1));
  attr(A.power, "stroke-dashoffset", (-t * 90).toFixed(1));
  A.leds.forEach(function (l, i) {
    var on = (i / A.leds.length) < lit && hash(i * 7 + Math.floor(t * 8)) > 0.3;
    attr(l, "fill", on ? P.wall : P.tealShade);
  });
}
var LOOKS = {
  L: {skin: "#C68B67", skinShade: "#A8714F", hair: "#2B1E17", style: "bun", jacket: P.teal, jacketShade: P.tealShade, shirt: P.wall},
  C: {skin: "#E2B497", skinShade: "#C4967A", hair: "#6B5B4A", style: "short", glasses: true, jacket: P.night, jacketShade: P.nightShade, shirt: P.wall, tie: P.mudShade},
  R: {skin: "#8D5A3F", skinShade: "#734630", hair: "#1A1412", style: "bald", beard: true, jacket: P.mud, jacketShade: P.mudShade, shirt: P.salt}
};
"""

# ------------------------------------------------------------------ scene 1: the tax break and the stamp
S1 = r"""
var PEAK = {spacex: 1.06, billion: 2.48, campus: 3.96, who: 4.70, yes: 5.40};
var CUT = PEAK.who;                               // s1-b starts on "Who"
var VA = {k: 1, fx: 540, fy: 250, sx: 540, sy: 250};
var VB = {k: 1.4, fx: 540, fy: 815, sx: 540, sy: 252};   // the approval box fills the stage
var S = {};
function build() {
  var svg = document.getElementById("art");
  el("rect", {x: 0, y: 0, width: 1080, height: 1350, fill: P.mud}, svg);
  S.cam = el("g", {}, svg);
  for (var i = 0; i < 9; i++) el("path", {d: "M-200 " + (60 + i * 170) + " C300 " + (40 + i * 170) + " 700 " + (90 + i * 170) + " 1300 " + (70 + i * 170),
    stroke: P.mudShade, "stroke-width": 6, fill: "none"}, S.cam);
  S.A = agreement(S.cam);
  S.tag = label(S.cam, 190, 204, [{s: "$24B", size: 84, w: @@W24@@}, {s: " · PER CITY NOTICE", size: 50, w: @@WCITY@@, fill: P.salt}]);
  // the hand with the rubber stamp, screen-fixed, seen only in the close
  S.hand = el("g", {visibility: "hidden"}, svg);
  el("path", {d: "M560 150 C600 60 700 -20 820 -80 L960 -10 C840 40 700 110 640 190 Z", fill: P.teal, stroke: P.ink, "stroke-width": LW, "stroke-linejoin": "round"}, S.hand);
  el("path", {d: "M600 168 C640 120 700 76 760 44", stroke: P.tealShade, "stroke-width": 10, fill: "none"}, S.hand);
  el("rect", {x: 418, y: 196, width: 244, height: 76, rx: 8, fill: P.mud, stroke: P.ink, "stroke-width": LW}, S.hand);
  el("rect", {x: 412, y: 268, width: 256, height: 34, rx: 4, fill: P.ink}, S.hand);
  el("rect", {x: 524, y: 120, width: 32, height: 80, fill: P.mudShade, stroke: P.ink, "stroke-width": 2.6}, S.hand);
  el("ellipse", {cx: 540, cy: 112, rx: 48, ry: 30, fill: P.mud, stroke: P.ink, "stroke-width": LW}, S.hand);
  el("path", {d: "M500 132 C498 96 520 78 548 80 C584 82 600 110 596 140 C590 170 520 176 504 156 Z", fill: "#C68B67", stroke: P.ink, "stroke-width": LW, "stroke-linejoin": "round"}, S.hand);
  el("path", {d: "M512 120 C530 116 556 118 586 124 M510 140 C530 136 556 138 584 142", stroke: P.ink, "stroke-width": 2.2, fill: "none"}, S.hand);
  words(KICK, HOOK);
}
function frame(t) {
  var close = t >= CUT;
  setView(S.cam, close ? VB : VA);
  attr(S.hand, "visibility", close ? "visible" : "hidden");
  runPlan(S.A, t, Ease.out(seg(t, PEAK.campus - 0.55, PEAK.campus)));
  // round 3 (H8): the orange power line draws from the turbines into the computer hall and reaches it on "SpaceX's"
  attr(S.A.power, "d", "M590 244 H" + lerp(590, 706, Ease.out(seg(t, PEAK.spacex - 0.4, PEAK.spacex))).toFixed(1));
  stampIn(S.tag, t, PEAK.billion);
  // the stamp: already coming down at the cut, a short lift for the swing, the slam on "yes", then up off the page
  var hover = -150 + 8 * wave(t, 1.3);
  var rise = -60 * Ease.out(seg(t, PEAK.yes - 0.42, PEAK.yes - 0.14));
  var slam = (150 + 60) * Ease.inn(seg(t, PEAK.yes - 0.14, PEAK.yes));
  var settle = Ease.bump(t, PEAK.yes, PEAK.yes + 0.16) * -10;
  var lift = -170 * Ease.out(seg(t, PEAK.yes + 0.2, PEAK.yes + 0.75));
  var enter = -60 * (1 - Ease.out(seg(t, CUT, CUT + 0.35)));
  var dy = t < PEAK.yes ? hover + rise + slam + enter : settle + lift + 6 * wave(t, 1.7) * seg(t, PEAK.yes + 0.75, PEAK.yes + 1.2);
  tr(S.hand, 0, dy, 0);
  attr(S.A.mark, "opacity", t >= PEAK.yes ? 1 : 0);
}
rig(12, build, frame);
"""

# ------------------------------------------------------------------ scene 2: who runs Starbase
S2 = r"""
var PEAK = {who: 0.04, starbase: 0.68, two: 1.71, work: 3.56, spacex: 4.26};
var SC = 1.35, EYE = 252, NECK = EYE + 97 * SC;
var V0 = {k: 1, fx: 540, fy: 252, sx: 540, sy: 252};
var V1 = {k: 1.2, fx: 690, fy: 252, sx: 560, sy: 252};   // the push toward the two who work for SpaceX
var S = {};
function build() {
  var svg = document.getElementById("art");
  el("rect", {x: 0, y: 0, width: 1080, height: 1350, fill: P.night}, svg);
  S.cam = el("g", {}, svg);
  var c = S.cam;
  el("rect", {x: -400, y: 0, width: 1880, height: 1350, fill: P.wall}, c);
  el("rect", {x: -400, y: 132, width: 1880, height: 16, fill: P.wallShade, stroke: P.ink, "stroke-width": 2}, c);
  el("rect", {x: -400, y: 148, width: 1880, height: 1200, fill: P.wallShade}, c);
  for (var v = -2; v < 10; v++) el("path", {d: "M" + (70 + v * 160) + " 148 V1350", stroke: P.wall, "stroke-width": 4}, c);
  [250, 540, 830].forEach(function (x) {
    el("rect", {x: x - 128, y: 210, width: 256, height: 700, rx: 28, fill: P.tealShade, stroke: P.ink, "stroke-width": LW}, c);
  });
  S.L = person(c, 250, NECK, SC, Object.assign({cut: 330}, LOOKS.L));
  S.C = person(c, 540, NECK, SC, Object.assign({cut: 330}, LOOKS.C));
  S.R = person(c, 830, NECK, SC, Object.assign({cut: 330}, LOOKS.R));
  // the work badges, held in the left hand
  S.cards = [S.C, S.R].map(function (p) { return {p: p, card: heldCard(p.L.hand)}; });
  // the desk, below the feed's buttons line
  el("rect", {x: -400, y: 640, width: 1880, height: 60, fill: P.salt, stroke: P.ink, "stroke-width": LW}, c);
  el("rect", {x: -400, y: 700, width: 1880, height: 700, fill: P.mud, stroke: P.ink, "stroke-width": LW}, c);
  words(KICK, HOOK);
}
function arms(p, t, u, seed) {
  // u 0: the left hand on the desk, the card face down; u 1: the card held up beside the face
  // the elbow drops out to the side and the forearm stands up, the badge beside the face
  var aim = [26, 154];
  var rU = lerp(20, aim[0], u), rF = lerp(-74, aim[1], u);
  var rH = lerp(0, -4, u);
  return {lU: rU, lF: rF, lH: rH};
}
function frame(t) {
  var push = Ease.io(seg(t, PEAK.two, PEAK.two + 1.0));
  setView(S.cam, mixView(V0, V1, push));
  // all three look up from the agenda on "Starbase"
  var up = Ease.out(seg(t, PEAK.starbase - 0.45, PEAK.starbase));
  // the two lift their badges on "work"
  var lift = Ease.back(seg(t, PEAK.work - 0.42, PEAK.work + 0.06));
  var look = Ease.io(seg(t, PEAK.work - 0.1, PEAK.work + 0.3));
  pose(S.L, t, {seed: 2, headY: 12 * (1 - up), headR: 9 * look, headX: 7 * look, mouth: 0.1,
    lU: 20, lF: -74, rU: -20, rF: 74 + 3 * wave(t, 2.4)});
  [S.C, S.R].forEach(function (p, i) {
    var a = arms(p, t, lift, i);
    pose(p, t, {seed: 3 + i, headY: 12 * (1 - up) - 3 * lift, headR: (i ? -3 : 2) * lift, mouth: 0.1,
      lU: a.lU, lF: a.lF, lH: a.lH, rU: -20, rF: 74 + 3 * wave(t, 2.1, i * 0.4)});
  });
}
rig(12, build, frame);
"""

# ------------------------------------------------------------------ scene 3: the county will not hear it
S3 = r"""
var PEAK = {spacex: 0.02, county: 1.51, it: 2.52, voted: 2.73, three: 3.13, two: 3.74, against: 4.00, hearing: 5.06};
var CUT = PEAK.it;                                // s3-b, the wide on the vote, starts on "It"
var CUT2 = PEAK.against;                          // round 3 (R2): s3-c, the close on the board and the member, cuts in on "against"
var VW = {k: 1, fx: 540, fy: 245, sx: 540, sy: 245};
var VC = {k: 1.4, fx: 590, fy: 242, sx: 540, sy: 245};   // the board and the member on the right fill the stage
var SC = 1.25, EYE = 258, NECK = EYE + 97 * SC;
var S = {};
function build() {
  var svg = document.getElementById("art");
  el("rect", {x: 0, y: 0, width: 1080, height: 1350, fill: P.night}, svg);
  // s3-a, the insert: the bench top under the county's wall plaque, the request slid across it
  S.a = el("g", {}, svg);
  el("rect", {x: 0, y: 0, width: 1080, height: 250, fill: P.mud}, S.a);
  for (var i = 0; i < 7; i++) el("rect", {x: -40 + i * 170, y: 10, width: 140, height: 226, fill: P.mudShade, stroke: P.ink, "stroke-width": 2}, S.a);
  el("rect", {x: 354, y: 180, width: @@WPLAQUE@@ + 36, height: 78, fill: P.salt, stroke: P.ink, "stroke-width": LW}, S.a);
  txt(S.a, 372, 240, "CAMERON COUNTY", {"font-family": "Archivo", "font-weight": 800, "font-stretch": "64%", "font-size": 50, fill: P.ink});
  el("path", {d: "M0 250 L1080 250 L1080 330 L0 330 Z", fill: P.salt, stroke: P.ink, "stroke-width": LW}, S.a);
  el("rect", {x: 0, y: 330, width: 1080, height: 1020, fill: P.mudShade, stroke: P.ink, "stroke-width": LW}, S.a);
  el("path", {d: "M0 346 H1080", stroke: P.mud, "stroke-width": 8}, S.a);
  S.folderA = el("g", {}, S.a);
  el("path", {d: "M0 262 L230 262 L238 312 L-8 312 Z", fill: P.wallShade, stroke: P.ink, "stroke-width": LW, "stroke-linejoin": "round"}, S.folderA);
  el("path", {d: "M6 256 L226 256 L232 304 L0 304 Z", fill: P.wall, stroke: P.ink, "stroke-width": 2.6, "stroke-linejoin": "round"}, S.folderA);
  el("rect", {x: 160, y: 246, width: 56, height: 14, fill: P.orange, stroke: P.ink, "stroke-width": 2}, S.folderA);
  // the hand that pushes it, an orange cuff on a dark sleeve, from the left edge
  el("path", {d: "M-400 300 L-20 270 L-14 312 L-400 340 Z", fill: P.night, stroke: P.ink, "stroke-width": LW}, S.folderA);
  el("rect", {x: -34, y: 266, width: 22, height: 48, fill: P.orange, stroke: P.ink, "stroke-width": 2.4}, S.folderA);
  el("path", {d: "M-14 268 C10 262 24 276 22 292 C20 308 4 316 -14 312 Z", fill: "#B07752", stroke: P.ink, "stroke-width": 2.6}, S.folderA);
  // s3-b, the wide: the vote board between two members of the court
  S.b = el("g", {visibility: "hidden"}, svg);
  el("rect", {x: 0, y: 0, width: 1080, height: 1350, fill: P.mud}, S.b);
  for (var k = 0; k < 7; k++) el("rect", {x: -40 + k * 170, y: 40, width: 140, height: 560, fill: P.mudShade, stroke: P.ink, "stroke-width": 2}, S.b);
  el("rect", {x: 300, y: 180, width: 480, height: 124, rx: 8, fill: P.ink, stroke: P.salt, "stroke-width": 4}, S.b);
  S.dL = txt(S.b, 340, 284, "0", {"font-family": "Archivo", "font-weight": 800, "font-stretch": "64%", "font-size": 100, fill: P.wall});
  txt(S.b, 396, 284, "–", {"font-family": "Archivo", "font-weight": 800, "font-stretch": "64%", "font-size": 100, fill: P.wall});
  S.dR = txt(S.b, 440, 284, "0", {"font-family": "Archivo", "font-weight": 800, "font-stretch": "64%", "font-size": 100, fill: P.wall});
  S.ag = txt(S.b, 540, 270, "AGAINST", {"font-family": "Archivo", "font-weight": 800, "font-stretch": "64%", "font-size": 56, fill: P.orange, opacity: 0});
  S.flipL = el("rect", {x: 334, y: 196, width: 52, height: 0, fill: P.nightShade}, S.b);
  S.flipR = el("rect", {x: 434, y: 196, width: 52, height: 0, fill: P.nightShade}, S.b);
  [175, 905].forEach(function (x) {
    el("rect", {x: x - 120, y: 214, width: 240, height: 700, rx: 26, fill: P.nightShade, stroke: P.ink, "stroke-width": LW}, S.b);
  });
  S.J = person(S.b, 175, NECK, SC, {skin: "#B9805C", skinShade: "#9C6645", hair: "#1E1712", style: "long", jacket: P.night, jacketShade: P.nightShade, shirt: P.wall, cut: 330});
  S.M = person(S.b, 905, NECK, SC, {skin: "#E6BC9C", skinShade: "#C99E80", hair: "#B9B2A6", style: "short", glasses: true, jacket: P.teal, jacketShade: P.tealShade, shirt: P.wall, tie: P.night, cut: 330});
  // the judge's gavel, in the right hand
  var gv = el("g", {}, S.J.R.hand);
  el("rect", {x: -5, y: 4, width: 10, height: 78, rx: 4, fill: P.mudShade, stroke: P.ink, "stroke-width": 2.4}, gv);
  el("rect", {x: -28, y: 74, width: 56, height: 28, rx: 6, fill: P.salt, stroke: P.ink, "stroke-width": LW}, gv);
  // the bench and the request folder in front of the judge
  el("rect", {x: 0, y: 560, width: 1080, height: 50, fill: P.salt, stroke: P.ink, "stroke-width": LW}, S.b);
  el("rect", {x: 0, y: 610, width: 1080, height: 740, fill: P.mudShade, stroke: P.ink, "stroke-width": LW}, S.b);
  S.folderB = el("g", {}, S.b);
  el("path", {d: "M150 548 L360 548 L366 576 L144 576 Z", fill: P.wall, stroke: P.ink, "stroke-width": 2.6}, S.folderB);
  el("rect", {x: 300, y: 540, width: 44, height: 10, fill: P.orange, stroke: P.ink, "stroke-width": 1.6}, S.folderB);
  words(KICK, HOOK);
}
function digit(node, flip, t, at, to) {
  // a split-flap leaf falls over the digit and the new number shows under it, landing on its word
  var u = seg(t, at - 0.22, at);
  node.textContent = String(t >= at - 0.11 ? to : 0);
  var h = 96 * Ease.bump(t, at - 0.22, at);
  attr(flip, "height", h.toFixed(1));
}
function frame(t) {
  var wide = t >= CUT;
  attr(S.a, "visibility", wide ? "hidden" : "visible");
  attr(S.b, "visibility", wide ? "visible" : "hidden");
  setView(S.b, t >= CUT2 ? VC : VW);
  // s3-a: the folder slides in from the left and stops on "County"
  var x = lerp(-60, 430, Ease.out(seg(t, 0, PEAK.county)));
  attr(S.folderA, "transform", "translate(" + x.toFixed(1) + " 296) scale(1.4) translate(0 -284)");
  // s3-b: the board counts the vote, then AGAINST lights
  digit(S.dL, S.flipL, t, PEAK.three, 3);
  digit(S.dR, S.flipR, t, PEAK.two, 2);
  attr(S.ag, "opacity", seg(t, CUT2, CUT2 + 0.1).toFixed(3));   // lights on the close's first frames (cut on action)
  // the judge watches the board, raises the gavel on "voted" and brings it down on "hearing"
  var up = Ease.out(seg(t, PEAK.voted - 0.3, PEAK.voted + 0.2));
  var down = Ease.inn(seg(t, PEAK.hearing - 0.18, PEAK.hearing));
  var raise = up * (1 - down) + 0.15 * Ease.bump(t, PEAK.hearing, PEAK.hearing + 0.25);
  var aim = ik(40 - 80, -160 - 14, 1), rest = [-10, 60];
  pose(S.J, t, {seed: 4, headR: 6, headX: 5, headY: -2, mouth: 0.1,
    rU: lerp(rest[0], aim[0], raise), rF: lerp(rest[1], aim[1], raise), rH: lerp(-20, 150 - aim[0] - aim[1], raise),
    lU: 18, lF: -66});
  // the other member reads the lit board, then shakes their head: the shake starts 0.2 s after AGAINST lights
  // (C11, cause before reaction), and the mouth stays shut so it never mouths the narrator. The shake is
  // over by 4.95, before the judge's gavel comes down on "hearing" at the close's left edge.
  var shake = Math.sin(2 * Math.PI * (t - PEAK.against - 0.2) / 0.42) * Ease.bump(t, PEAK.against + 0.2, PEAK.against + 0.95);
  pose(S.M, t, {seed: 5, headR: -5 + 9 * shake, headX: -4, mouth: 0.1,
    lU: 16, lF: -66, rU: -16, rF: 66 + 3 * wave(t, 2.2)});
}
rig(12, build, frame);
"""

# ------------------------------------------------------------------ scene 4: what SpaceX promises
S4 = r"""
var PEAK = {promises: 1.72, at: 2.42, five: 3.09, billion: 3.62, hundred: 5.08, jobs: 6.31};
var CUT = PEAK.at;                                // s4-b, the steel going up, starts on "At"
var S = {};
function lattice(parent, x0, y0, x1, y1, vertical) {
  var d = "";
  if (vertical) for (var y = y0; y < y1; y += 34) d += "M" + x0 + " " + y + " L" + x1 + " " + (y + 34) + " M" + x1 + " " + y + " L" + x0 + " " + (y + 34) + " ";
  else for (var x = x0; x < x1; x += 34) d += "M" + x + " " + y0 + " L" + (x + 34) + " " + y1 + " M" + x + " " + y1 + " L" + (x + 34) + " " + y0 + " ";
  el("path", {d: d, stroke: P.mudShade, "stroke-width": 3, fill: "none"}, parent);
}
function beam(parent, w) {
  var g = el("g", {}, parent);
  el("rect", {x: -w / 2, y: 0, width: w, height: 40, fill: P.orangeShade, stroke: P.ink, "stroke-width": LW}, g);
  el("path", {d: "M" + (-w / 2) + " 7 H" + (w / 2) + " M" + (-w / 2) + " 33 H" + (w / 2), stroke: P.orange, "stroke-width": 5}, g);
  return g;
}
function sky(parent, seed) {
  el("rect", {x: -300, y: -300, width: 1680, height: 2000, fill: P.night}, parent);
  for (var k = 0; k < 44; k++) el("rect", {x: (-100 + hash(k * 3.1 + seed) * 1280).toFixed(1), y: (20 + hash(k * 7.7 + seed) * 300).toFixed(1), width: 3, height: 3, fill: P.wallShade}, parent);
}
function build() {
  var svg = document.getElementById("art");
  el("rect", {x: 0, y: 0, width: 1080, height: 1350, fill: P.night}, svg);
  // s4-a: the crane on the empty site, its hook swinging a steel beam up into the light
  S.a = el("g", {}, svg);
  S.camA = el("g", {}, S.a);
  var a = S.camA;
  sky(a, 0);
  el("rect", {x: -300, y: 590, width: 1680, height: 22, fill: P.teal}, a);
  el("rect", {x: -300, y: 612, width: 1680, height: 1200, fill: P.salt, stroke: P.ink, "stroke-width": LW}, a);
  for (var f = 0; f < 9; f++) {
    var fx = 40 + f * 130, fy = 660 + (f % 3) * 36;
    el("path", {d: "M" + fx + " " + fy + " V" + (fy - 50), stroke: P.ink, "stroke-width": 4}, a);
    el("path", {d: "M" + fx + " " + (fy - 50) + " l26 8 l-26 8 Z", fill: P.orange, stroke: P.ink, "stroke-width": 1.8}, a);
  }
  el("rect", {x: 820, y: 86, width: 60, height: 1300, fill: P.mud, stroke: P.ink, "stroke-width": LW}, a);
  lattice(a, 822, 90, 878, 1380, true);
  el("rect", {x: 100, y: 58, width: 920, height: 28, fill: P.mud, stroke: P.ink, "stroke-width": LW}, a);
  lattice(a, 100, 60, 1018, 84, false);
  el("rect", {x: 930, y: 86, width: 86, height: 52, fill: P.mudShade, stroke: P.ink, "stroke-width": LW}, a);
  el("rect", {x: 790, y: 86, width: 30, height: 60, fill: P.salt, stroke: P.ink, "stroke-width": 2.6}, a);
  el("rect", {x: 404, y: 86, width: 52, height: 16, fill: P.ink}, a);
  S.cable = el("path", {d: "", stroke: P.ink, "stroke-width": 4, fill: "none"}, a);
  S.beamA = el("g", {}, a);
  el("path", {d: "M0 -60 L-170 0 M0 -60 L170 0", stroke: P.ink, "stroke-width": 3, fill: "none"}, S.beamA);
  el("rect", {x: -14, y: -76, width: 28, height: 22, rx: 4, fill: P.orange, stroke: P.ink, "stroke-width": 2.4}, S.beamA);
  beam(S.beamA, 400);
  // s4-b: the low wide on the steel frame going up, a second beam lowered onto it
  S.b = el("g", {visibility: "hidden"}, svg);
  S.camB = el("g", {}, S.b);
  var b = S.camB;
  sky(b, 40);
  el("rect", {x: -300, y: 640, width: 1680, height: 20, fill: P.teal}, b);
  el("rect", {x: -300, y: 660, width: 1680, height: 1200, fill: P.salt, stroke: P.ink, "stroke-width": LW}, b);
  [150, 390, 630, 870].forEach(function (x) {
    el("rect", {x: x - 17, y: 300, width: 34, height: 380, fill: P.orangeShade, stroke: P.ink, "stroke-width": LW}, b);
    el("path", {d: "M" + x + " 304 V676", stroke: P.orange, "stroke-width": 6}, b);
  });
  [[270, 470], [510, 470], [750, 470], [270, 290], [510, 290]].forEach(function (q) {
    var g = beam(b, 274); tr(g, q[0], q[1], 0);
  });
  S.cableB = el("path", {d: "", stroke: P.ink, "stroke-width": 4, fill: "none"}, b);
  S.beamB = el("g", {}, b);
  el("path", {d: "M0 -54 L-120 0 M0 -54 L120 0", stroke: P.ink, "stroke-width": 3, fill: "none"}, S.beamB);
  el("rect", {x: -14, y: -70, width: 28, height: 22, rx: 4, fill: P.orange, stroke: P.ink, "stroke-width": 2.4}, S.beamB);
  beam(S.beamB, 274);
  S.sparks = [];
  for (var i = 0; i < 10; i++) S.sparks.push(el("rect", {x: -3, y: -3, width: 6, height: 6, fill: P.orange, opacity: 0}, b));
  // the two labels, screen-fixed in the stage
  S.money = label(svg, 186, 204, [{s: "$5B", size: 84, w: @@W5B@@}, {s: " · PER KRGV", size: 50, w: @@WKRGV@@, fill: P.salt}]);
  S.jobs = el("g", {class: "lbl", opacity: 0}, svg);
  el("rect", {x: 560, y: 204, width: 282, height: 100, fill: P.nightShade, stroke: P.wall, "stroke-width": 3}, S.jobs);
  txt(S.jobs, 576, 282, "100", {"font-family": "Archivo", "font-weight": 800, "font-stretch": "64%", "font-size": 84, fill: P.wall});
  S.jobs._cx = 701; S.jobs._cy = 254;
  S.hats = [];
  for (var r = 0; r < 10; r++) for (var q = 0; q < 10; q++) {
    var hx = 700 + q * 13.6, hy = 218 + r * 8.2;
    S.hats.push(el("path", {d: "M" + (hx - 5.5) + " " + (hy + 3) + " C" + (hx - 5.5) + " " + (hy - 4) + " " + (hx + 5.5) + " " + (hy - 4) + " " + (hx + 5.5) + " " + (hy + 3) + " L" + (hx + 6.5) + " " + (hy + 4.5) + " L" + (hx - 6.5) + " " + (hy + 4.5) + " Z",
      fill: P.orange, opacity: 0}, S.jobs));
  }
  words(KICK, HOOK);
}
function frame(t) {
  var wide = t >= CUT;
  attr(S.a, "visibility", wide ? "hidden" : "visible");
  attr(S.b, "visibility", wide ? "visible" : "hidden");
  // s4-a: a slow push in while the beam swings up off the ground and lands in the light on "promises"
  setView(S.camA, mixView({k: 1, fx: 540, fy: 300, sx: 540, sy: 300}, {k: 1.06, fx: 470, fy: 280, sx: 540, sy: 300}, Ease.io(seg(t, 0, CUT))));
  var up = Ease.out(seg(t, 0.1, PEAK.promises));
  var sway = Math.sin(2 * Math.PI * t / 2.2);
  var by = lerp(560, 228, up), bx = 430 + 10 * sway * (1 - 0.5 * up);
  tr(S.beamA, bx, by, 2.5 * sway);
  attr(S.cable, "d", "M430 102 L" + bx.toFixed(1) + " " + (by - 76).toFixed(1));
  // s4-b: a slow drift while the next beam is lowered onto the frame, seated on "$5"
  setView(S.camB, mixView({k: 1, fx: 540, fy: 300, sx: 540, sy: 300}, {k: 1.05, fx: 560, fy: 300, sx: 540, sy: 300}, Ease.io(seg(t, CUT, 6.3))));
  var down = Ease.out(seg(t, CUT, PEAK.five));
  var y2 = lerp(-80, 290, down) + 4 * Ease.bump(t, PEAK.five, PEAK.five + 0.2);
  tr(S.beamB, 750, y2, 0);
  attr(S.cableB, "d", "M750 -300 L750 " + (y2 - 70).toFixed(1));
  // the welder's sparks at the new joint, once it is seated
  S.sparks.forEach(function (n, i) {
    var t0 = PEAK.five + 0.05 + (i % 5) * 0.12, u = seg(t, t0, t0 + 0.45);
    var on = u > 0 && u < 1 && t < 5.2;
    var ang = -2.6 + hash(i * 5.3) * 2.2, sp = 40 + hash(i * 2.1) * 50;
    attr(n, "opacity", on ? (1 - u).toFixed(2) : 0);
    tr(n, 630 + Math.cos(ang) * sp * u, 300 + Math.sin(ang) * sp * u + 60 * u * u, 0);
  });
  stampIn(S.money, t, PEAK.billion);
  stampIn(S.jobs, t, PEAK.hundred);
  // one hard hat for each of the 100 jobs, filled in reading order, the last on "jobs"
  S.hats.forEach(function (h, i) {
    var at = PEAK.hundred - 0.05 + i * (PEAK.jobs - PEAK.hundred) / 100;
    attr(h, "opacity", t >= at ? 1 : 0);
  });
}
rig(12, build, frame);
"""

# ------------------------------------------------------------------ scene 5: what Starbase gets
S5 = r"""
var PEAK = {starbase: 0.10, side: 1.01, deal: 1.73, over: 2.31, million: 3.58, n26: 4.54, y2051: 7.09};
var CUT = PEAK.over;                              // s5-b, the close on the payments tray, starts on "Over"
var SC = 1.35, EYE = 232, NECK = EYE + 97 * SC;
var CX = 300;                                     // the clerk
var PM = 0.2;                                     // the agreement page held up, at 0.2 scale (164 x 280)
var S = {};
function build() {
  var svg = document.getElementById("art");
  el("rect", {x: 0, y: 0, width: 1080, height: 1350, fill: P.night}, svg);
  // s5-a: the clerk at Starbase city hall holds up the signed agreement
  S.a = el("g", {}, svg);
  S.camA = el("g", {}, S.a);
  var a = S.camA;
  el("rect", {x: -300, y: -300, width: 1680, height: 2000, fill: P.teal}, a);
  for (var v = -1; v < 9; v++) el("path", {d: "M" + (60 + v * 150) + " -300 V470", stroke: P.tealShade, "stroke-width": 4}, a);
  el("rect", {x: 640, y: 36, width: 320, height: 240, fill: P.night, stroke: P.wall, "stroke-width": 12}, a);
  el("path", {d: "M840 276 L847 104 L875 104 L882 276 Z", fill: P.nightShade, stroke: P.ink, "stroke-width": 2.6}, a);
  S.tl = el("circle", {cx: 861, cy: 94, r: 8, fill: P.wall, stroke: P.ink, "stroke-width": 2}, a);
  el("path", {d: "M640 236 H960 V276 H640 Z", fill: P.salt}, a);
  el("path", {d: "M800 36 V276", stroke: P.wall, "stroke-width": 10}, a);
  S.C = person(a, CX, NECK, SC, {skin: "#B47E5E", skinShade: "#966248", hair: "#2A1D16", style: "bun", jacket: P.night,
    jacketShade: P.nightShade, shirt: P.wall, cut: 330});
  S.page = el("g", {}, a);
  var dg = el("g", {transform: "scale(" + PM + ") translate(-120 -112)"}, S.page);
  var A = agreement(dg); A.mark.setAttribute("opacity", 1);
  S.A = A;
  // the counter, in front of the clerk and the page's foot
  el("rect", {x: -300, y: 470, width: 1680, height: 40, fill: P.salt, stroke: P.ink, "stroke-width": LW}, a);
  el("rect", {x: -300, y: 510, width: 1680, height: 1200, fill: P.mud, stroke: P.ink, "stroke-width": LW}, a);
  el("path", {d: "M-300 530 H1380", stroke: P.mudShade, "stroke-width": 8}, a);
  // s5-b: the payments tray on the counter, the vouchers stacking up
  S.b = el("g", {visibility: "hidden"}, svg);
  S.camB = el("g", {}, S.b);
  var b = S.camB;
  el("rect", {x: -300, y: -300, width: 1680, height: 2000, fill: P.tealShade}, b);
  for (var w = -1; w < 9; w++) el("path", {d: "M" + (20 + w * 150) + " -300 V440", stroke: P.teal, "stroke-width": 4}, b);
  el("rect", {x: -300, y: 440, width: 1680, height: 40, fill: P.salt, stroke: P.ink, "stroke-width": LW}, b);
  el("rect", {x: -300, y: 480, width: 1680, height: 1200, fill: P.mud, stroke: P.ink, "stroke-width": LW}, b);
  // the ledger, open on the counter under the label
  el("path", {d: "M150 452 L520 452 L540 476 L130 476 Z", fill: P.wall, stroke: P.ink, "stroke-width": 2.6}, b);
  el("path", {d: "M335 452 V476", stroke: P.ink, "stroke-width": 2}, b);
  // the tray
  el("rect", {x: 760, y: 214, width: 160, height: 230, fill: P.wallShade, stroke: P.ink, "stroke-width": 2.6}, b);
  S.stack = el("g", {}, b);
  el("path", {d: "M752 444 L928 444 L922 404 L758 404 Z", fill: P.ink}, b);
  S.v = [];
  for (var i = 0; i < 26; i++) {
    var g = el("g", {opacity: 0}, S.stack);
    el("rect", {x: -72, y: -8, width: 144, height: 9, fill: i % 2 ? P.wall : P.salt, stroke: P.ink, "stroke-width": 1.4}, g);
    el("rect", {x: -62, y: -6, width: 30, height: 5, fill: P.orange}, g);
    S.v.push(g);
  }
  // the clip that binds the 26 payments, set on the stack on "2051"
  S.clip = el("g", {}, b);
  el("rect", {x: -50, y: -14, width: 100, height: 22, rx: 4, fill: P.night, stroke: P.ink, "stroke-width": 2.6}, S.clip);
  el("path", {d: "M-30 -14 L-22 -44 L22 -44 L30 -14", fill: "none", stroke: P.wallShade, "stroke-width": 5}, S.clip);
  S.cash = label(svg, 184, 204, [{s: "OVER ", size: 50, w: @@WOVER@@}, {s: "$556M", size: 84, w: @@W556@@}, {s: " · PER KRGV", size: 50, w: @@WKRGV@@, fill: P.salt}]);
  words(KICK, HOOK);
}
function frame(t) {
  var close = t >= CUT;
  attr(S.a, "visibility", close ? "hidden" : "visible");
  attr(S.b, "visibility", close ? "visible" : "hidden");
  attr(S.tl, "fill", Math.sin(2 * Math.PI * t / 1.6) > 0 ? P.wall : P.nightShade);
  setView(S.camA, mixView({k: 1, fx: 540, fy: 300, sx: 540, sy: 300}, {k: 1.07, fx: 470, fy: 290, sx: 540, sy: 300}, Ease.io(seg(t, 0, CUT))));
  runPlan(S.A, t, 1);
  // the clerk raises the signed page from behind the counter, up beside the face on "deal"
  var up = Ease.back(seg(t, PEAK.deal - 0.75, PEAK.deal + 0.05));
  var top = lerp(480, 196, up);                   // the page's top edge
  var px = 470;                                   // the page's left edge
  tr(S.page, px, top, lerp(-8, 0, up));
  var hx = px + 4, hy = top + 150;                // the grip, on the page's left edge
  var aim = ik((hx - CX) / SC - 80, (hy - NECK) / SC - 14, 1);
  pose(S.C, t, {seed: 6, headR: 4 + 4 * up, headX: 4 * up, headY: 6 * (1 - up), mouth: 0.1 + 0.2 * Ease.bump(t, PEAK.deal, PEAK.deal + 0.4),
    rU: aim[0], rF: aim[1], rH: -90 - aim[0] - aim[1], lU: 18, lF: -64 + 3 * wave(t, 2.3)});
  // s5-b: a slow drift while the vouchers stack, the first on "Over", the 26th on "26"
  setView(S.camB, mixView({k: 1, fx: 540, fy: 300, sx: 540, sy: 300}, {k: 1.05, fx: 560, fy: 300, sx: 560, sy: 300}, Ease.io(seg(t, CUT, 9.0))));
  S.v.forEach(function (g, i) {
    var land = PEAK.over + i * (PEAK.n26 - PEAK.over) / 25;
    var u = Ease.inn(seg(t, land - 0.26, land));
    var rest = 400 - i * 8;
    var y = lerp(rest - 300, rest, u) - 3 * Ease.bump(t, land, land + 0.14);
    attr(g, "opacity", t >= land - 0.26 ? 1 : 0);
    tr(g, 840 + (hash(i + 3) - 0.5) * 8, y, (hash(i + 11) - 0.5) * 4 * (1.4 - u));
  });
  // the clip drops onto the finished stack and snaps shut on "2051"
  var c = Ease.inn(seg(t, PEAK.y2051 - 0.3, PEAK.y2051));
  var topY = 400 - 25 * 8 - 8;
  tr(S.clip, 840, lerp(topY - 260, topY, c) - 4 * Ease.bump(t, PEAK.y2051, PEAK.y2051 + 0.16), 0);
  attr(S.clip, "opacity", t >= PEAK.y2051 - 0.3 ? 1 : 0);
  stampIn(S.cash, t, PEAK.million);
}
rig(12, build, frame);
"""

# ------------------------------------------------------------------ scene 6: the question, and the loop back to frame 0
S6 = r"""
var PEAK = {should: 0.0, workers: 1.10, vote: 1.67, on: 2.03, brk: 3.20};
var CUT = PEAK.on;                                // s6-b, the payoff hold on the posted page, cuts in on "on"
var SC = 1.4, EYE = 250, NECK = EYE + 97 * SC;
var BX = 452, BY = 172, M = 176 / 820;           // the posted agreement on the notice board, at 0.215 scale
var V0 = {k: 1, fx: 540, fy: 250, sx: 540, sy: 250};
// s6-b: the posted page framed exactly where frame 0 shows the agreement, locked off to the end
var VE = {k: 1 / M, fx: BX + (540 - 120) * M, fy: BY + (600 - 112) * M, sx: 540, sy: 600};
var S = {};
function build() {
  var svg = document.getElementById("art");
  el("rect", {x: 0, y: 0, width: 1080, height: 1350, fill: P.night}, svg);
  S.cam = el("g", {}, svg);
  var c = S.cam;
  el("rect", {x: -400, y: -300, width: 1900, height: 2000, fill: P.night}, c);
  for (var i = 0; i < 30; i++) el("rect", {x: (hash(i + 11) * 1080).toFixed(1), y: (10 + hash(i + 57) * 110).toFixed(1), width: 3, height: 3, fill: P.wallShade}, c);
  // city hall's long front with its lit windows
  el("rect", {x: -400, y: 130, width: 1900, height: 380, fill: P.mud, stroke: P.ink, "stroke-width": LW}, c);
  el("rect", {x: -400, y: 130, width: 1900, height: 18, fill: P.mudShade}, c);
  S.wins = [];
  [-20, 660, 900].forEach(function (x) {
    S.wins.push(el("rect", {x: x, y: 176, width: 150, height: 104, fill: P.salt, stroke: P.ink, "stroke-width": 2.6}, c));
    el("path", {d: "M" + (x + 75) + " 176 V280 M" + x + " 228 H" + (x + 150), stroke: P.mudShade, "stroke-width": 6}, c);
  });
  el("rect", {x: -400, y: 510, width: 1900, height: 1200, fill: P.saltShade, stroke: P.ink, "stroke-width": LW}, c);
  // the notice board on its post, the agreement pinned to it
  el("rect", {x: 534, y: 340, width: 12, height: 600, fill: P.mudShade, stroke: P.ink, "stroke-width": 2.4}, c);
  el("rect", {x: BX - 14, y: BY - 14, width: 176 + 28, height: 196, fill: P.teal, stroke: P.ink, "stroke-width": LW}, c);
  el("clipPath", {id: "pin"}, c).appendChild(el("rect", {x: BX, y: BY, width: 176, height: 168}));
  var holder = el("g", {"clip-path": "url(#pin)"}, c);
  var dg = el("g", {transform: "translate(" + BX + " " + BY + ") scale(" + M + ") translate(-120 -112)"}, holder);
  S.A = agreement(dg); S.A.mark.setAttribute("opacity", 1);
  el("circle", {cx: BX + 88, cy: BY + 8, r: 5, fill: P.orange, stroke: P.ink, "stroke-width": 1.6}, c);
  // two neighbours on the sidewalk: one works for SpaceX and carries the badge, one does not
  S.W = person(c, 250, NECK, SC, {skin: "#C9946E", skinShade: "#AC7A55", hair: "#3B2A1E", style: "side", jacket: P.night,
    jacketShade: P.nightShade, shirt: P.wall, cut: 330});
  S.N = person(c, 830, NECK, SC, {skin: "#9A6446", skinShade: "#7F4F34", hair: "#211814", style: "curly", jacket: P.teal,
    jacketShade: P.tealShade, shirt: P.salt, cut: 330});
  S.card = heldCard(S.W.L.hand);
  words(KICK, HOOK);
}
function frame(t) {
  // s6-a locked off on the two neighbours; s6-b cuts to the posted page and holds it (the payoff hold, R3)
  setView(S.cam, t >= CUT ? VE : V0);
  runPlan(S.A, t, 1);
  // the worker lifts the badge on "workers" and raises the other hand on "vote", and keeps it up to the cut
  var show = Ease.back(seg(t, PEAK.workers - 0.4, PEAK.workers + 0.05));
  // after the cut the hand is down again, so no arm reaches into the held page's frame
  var hand = t >= CUT ? 0 : Ease.back(seg(t, PEAK.vote - 0.38, PEAK.vote + 0.06));
  var aimL = [26, 154], aimR = ik(118 - 80, -150 - 14, 1);
  var lU = lerp(16, aimL[0], show), lF = lerp(-20, aimL[1], show), lH = lerp(0, -4, show);
  pose(S.W, t, {seed: 9, headR: 3 * hand, mouth: 0.1,
    lU: lU, lF: lF, lH: lH, rU: lerp(-12, aimR[0], hand), rF: lerp(16, aimR[1], hand), rH: lerp(0, 168 - aimR[0] - aimR[1], hand)});
  // the neighbour glances at the badge on "workers", then turns to the raised hand on "vote"
  var glance = Ease.io(seg(t, PEAK.workers - 0.1, PEAK.workers + 0.3));
  var look = Ease.io(seg(t, PEAK.vote, PEAK.vote + 0.3));
  pose(S.N, t, {seed: 10, headR: -5 * glance - 9 * look, headX: -3 * glance - 6 * look, mouth: 0.1 + 0.2 * look,
    lU: 12, lF: -14 + 3 * wave(t, 3.2), rU: -12, rF: 14 + 3 * wave(t, 2.6, 0.4)});
}
rig(12, build, frame);
"""

SCENES = [S1, S2, S3, S4, S5, S6]
WIDTHS = {
    "@@W24@@": w("$24B", 84), "@@WCITY@@": w(" · PER CITY NOTICE", 50),
    "@@W5B@@": w("$5B", 84), "@@WKRGV@@": w(" · PER KRGV", 50),
    "@@WOVER@@": w("OVER ", 50), "@@W556@@": w("$556M", 84),
    "@@WPLAQUE@@": w("CAMERON COUNTY", 50),
}


def js_str(s):
    return json.dumps(s, ensure_ascii=False)


def main():
    assert len(COPY) == len(SCENES), "copy.json and the scene list disagree"
    for i, body in enumerate(SCENES, start=1):
        for k, v in WIDTHS.items():
            body = body.replace(k, str(v))
        row = COPY[i - 1]
        scene = "var KICK = %s, HOOK = %s;\n%s\n%s" % (js_str(row["kicker"]), js_str(row["headline"]), EXTRA, body)
        html = HEAD.format(title="Scene %d, velocity-2026-12-10-3" % i, lib=LIB, scene=scene)
        (OUT / ("scene-%02d.html" % i)).write_text(html)
    print("wrote", len(SCENES), "scenes", WIDTHS)


if __name__ == "__main__":
    main()
