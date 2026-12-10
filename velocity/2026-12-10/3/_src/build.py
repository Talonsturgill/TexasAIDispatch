"""Writes scene-01.html ... scene-07.html and hero.html for velocity-2026-12-10-3 from lib.js and the
scene scripts below. Run from anywhere: python3 _src/build.py. PEAK times are seconds from the start
of each scene, estimated from _src/timing_est.json; after the real voice is aligned, set each PEAK to
its word's spoken time minus the scene's start and rebuild."""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
LIB = (HERE / "lib.js").read_text()
COPY = json.loads((OUT / "copy.json").read_text())["slides"]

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

# ------------------------------------------------------------------ shared sets
CHAMBER = r"""
/* The Starbase commission chamber at 7 p.m., a window onto the Boca Chica flat behind the dais. */
function chamber(svg, o) {
  o = o || {};
  var g = el("g", {}, svg);
  el("rect", {x: 0, y: 0, width: 1080, height: 1350, fill: P.night}, g);
  // outside, through the window: night sky, the salt flat, the Gulf, survey stakes, the tower
  var win = el("g", {}, g);
  el("rect", {x: 30, y: 226, width: 1020, height: 440, fill: P.night}, win);
  for (var i = 0; i < 26; i++) {
    var sx = 50 + hash(i + 3) * 980, sy = 330 + hash(i + 40) * 170;
    el("rect", {x: sx.toFixed(1), y: sy.toFixed(1), width: 3, height: 3, fill: P.wallShade}, win);
  }
  el("path", {d: "M30 548 L1050 548 L1050 666 L30 666 Z", fill: P.salt, stroke: P.ink, "stroke-width": LW}, win);
  el("path", {d: "M600 548 L1050 548 L1050 574 C930 570 760 566 600 562 Z", fill: P.teal, stroke: P.ink, "stroke-width": 2.4}, win);
  el("path", {d: "M30 600 C300 590 600 604 1050 596 L1050 666 L30 666 Z", fill: P.saltShade}, win);
  for (var k = 0; k < 7; k++) {   // survey stakes marking the site
    var x = 280 + k * 46, y = 586 + (k % 2) * 10;
    el("path", {d: "M" + x + " " + y + " L" + x + " " + (y - 34), stroke: P.ink, "stroke-width": 3}, win);
    el("path", {d: "M" + x + " " + (y - 34) + " l16 5 l-16 5 Z", fill: P.wall, stroke: P.ink, "stroke-width": 1.6}, win);
  }
  // the launch tower, lattice in ink
  var tw = el("g", {}, win);
  el("path", {d: "M840 548 L846 316 L884 316 L890 548 Z", fill: P.nightShade, stroke: P.ink, "stroke-width": LW}, tw);
  var d = "";
  for (var yy = 330; yy < 540; yy += 26) d += "M842 " + yy + " L888 " + (yy + 26) + " M888 " + yy + " L842 " + (yy + 26) + " ";
  el("path", {d: d, stroke: P.mud, "stroke-width": 2, fill: "none"}, tw);
  var towerLight = el("circle", {cx: 865, cy: 306, r: 9, fill: P.wall, stroke: P.ink, "stroke-width": 2}, tw);
  // windsock on its pole at the site edge
  el("path", {d: "M150 600 L150 330", stroke: P.ink, "stroke-width": 5}, win);
  var sock = el("path", {d: "", fill: P.wall, stroke: P.ink, "stroke-width": 2.6, "stroke-linejoin": "round"}, win);
  var stripes = el("path", {d: "", fill: P.saltShade, stroke: P.ink, "stroke-width": 1.6}, win);
  // window frame and mullions
  el("path", {d: "M30 226 h1020 v440 h-1020 Z M366 226 v440 M714 226 v440", fill: "none", stroke: P.wallShade, "stroke-width": 14}, g);
  el("path", {d: "M30 226 h1020 v440 h-1020 Z M366 226 v440 M714 226 v440", fill: "none", stroke: P.ink, "stroke-width": 2}, g);
  // the wall under the window and the sill
  el("rect", {x: 0, y: 666, width: 1080, height: 330, fill: P.wall}, g);
  el("rect", {x: 0, y: 666, width: 1080, height: 16, fill: P.wallShade, stroke: P.ink, "stroke-width": 2}, g);
  el("rect", {x: 0, y: 0, width: 30, height: 866, fill: P.wall}, g);
  el("rect", {x: 1050, y: 0, width: 30, height: 866, fill: P.wall}, g);
  el("rect", {x: 0, y: 0, width: 1080, height: 226, fill: P.night}, g);
  // chair backs
  [230, 540, 860].forEach(function (cx) {
    el("rect", {x: cx - 112, y: 742, width: 224, height: 260, rx: 22, fill: P.tealShade, stroke: P.ink, "stroke-width": LW}, g);
  });
  return {g: g, sock: sock, stripes: stripes, towerLight: towerLight};
}
function sockAt(set, t) {
  var x0 = 152, y0 = 338, n = 10, len = 150, top = [], bot = [];
  for (var i = 0; i <= n; i++) {
    var u = i / n, x = x0 + u * len, r = 20 - 9 * u;
    var y = y0 + 16 * u * u + 12 * u * Math.sin(2 * Math.PI * (t / 0.9 - u * 1.4));
    top.push([x, y - r]); bot.push([x, y + r]);
  }
  var d = "M" + top.map(function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" L") +
    " L" + bot.reverse().map(function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" L") + " Z";
  attr(set.sock, "d", d);
  bot.reverse();
  var s = "";
  [3, 7].forEach(function (i) {
    s += "M" + top[i][0].toFixed(1) + " " + top[i][1].toFixed(1) + " L" + top[i + 1][0].toFixed(1) + " " + top[i + 1][1].toFixed(1) +
      " L" + bot[i + 1][0].toFixed(1) + " " + bot[i + 1][1].toFixed(1) + " L" + bot[i][0].toFixed(1) + " " + bot[i][1].toFixed(1) + " Z ";
  });
  attr(set.stripes, "d", s);
  var on = 0.5 + 0.5 * Math.sin(2 * Math.PI * t / 1.6);
  attr(set.towerLight, "fill", on > 0.5 ? P.wall : P.nightShade);
}
/* The dais: a light wood top the hands rest on, a dark front, blank nameplates. */
function dais(svg) {
  var g = el("g", {}, svg);
  el("path", {d: "M0 990 L1080 990 L1080 1090 L0 1090 Z", fill: P.salt, stroke: P.ink, "stroke-width": LW}, g);
  return g;
}
function daisFront(svg) {
  var g = el("g", {}, svg);
  el("rect", {x: 0, y: 1090, width: 1080, height: 260, fill: P.mud, stroke: P.ink, "stroke-width": LW}, g);
  el("path", {d: "M0 1104 H1080 M180 1104 V1350 M540 1104 V1350 M900 1104 V1350", stroke: P.mudShade, "stroke-width": 6}, g);
  [230, 540, 860].forEach(function (cx) {
    el("rect", {x: cx - 90, y: 1128, width: 180, height: 52, fill: P.wall, stroke: P.ink, "stroke-width": 2.6}, g);
    el("rect", {x: cx - 62, y: 1148, width: 124, height: 10, fill: P.wallShade}, g);
  });
  return g;
}
var PEOPLE = {
  L: {skin: "#C68B67", skinShade: "#A8714F", hair: "#2B1E17", style: "bun", jacket: P.teal, jacketShade: P.tealShade, shirt: P.wall},
  C: {skin: "#E2B497", skinShade: "#C4967A", hair: "#6B5B4A", style: "short", glasses: true, jacket: P.night, jacketShade: P.nightShade,
      shirt: P.wall, tie: P.mudShade},
  R: {skin: "#8D5A3F", skinShade: "#734630", hair: "#1A1412", style: "bald", beard: true, jacket: P.mud, jacketShade: P.mudShade, shirt: P.salt}
};
/* Forward kinematics on a person's right arm: where the gavel head is, in scene pixels. */
function fkRight(p, aU, aF, aH, reach) {
  function rot(a, v) { var r = a * Math.PI / 180; return [v[0] * Math.cos(r) - v[1] * Math.sin(r), v[0] * Math.sin(r) + v[1] * Math.cos(r)]; }
  var e = rot(aU, [0, 96]), h = rot(aU + aF, [0, 98]), g = rot(aU + aF + aH, [0, reach]);
  var lx = 80 + e[0] + h[0] + g[0], ly = 14 + e[1] + h[1] + g[1];
  return [p.x + p.s * lx, p.y + p.s * ly];
}
/* The gavel arm from the strike (0) to straight up (1), kept clear of the next chair. */
function gavelArm(r) {
  return [45 - 215 * r, -100 + 90 * r - 40 * Math.sin(Math.PI * r), -45 + 65 * r];
}
function gavelIn(p) {
  var g = el("g", {}, p.R.hand);
  el("rect", {x: -5, y: 4, width: 10, height: 78, rx: 4, fill: P.mudShade, stroke: P.ink, "stroke-width": 2.4}, g);
  el("rect", {x: -28, y: 74, width: 56, height: 28, rx: 6, fill: P.mud, stroke: P.ink, "stroke-width": LW}, g);
  el("rect", {x: -20, y: 74, width: 6, height: 28, fill: P.mudShade}, g);
  return g;
}
"""

# ------------------------------------------------------------------ scene 1
S1 = r"""
var PEAK = {strike: 3.26, billion: 6.41};
var S = {};
function build() {
  var svg = document.getElementById("art");
  S.set = chamber(svg);
  dais(svg);
  // everything on the desk first, so every hand rests on top of the papers
  // the sound block where the strike lands, placed by the arm's own reach
  var hit = fkRight({x: 540, y: 880, s: 1.15}, 45, -100, -45, 88);
  S.block = el("g", {}, svg);
  el("ellipse", {cx: hit[0], cy: hit[1] + 30, rx: 50, ry: 9, fill: P.saltShade}, S.block);
  el("rect", {x: hit[0] - 40, y: hit[1] + 8, width: 80, height: 22, rx: 6, fill: P.mud, stroke: P.ink, "stroke-width": LW}, S.block);
  // the agreement in front of the chair: a thick stack, the top sheet takes the stamp
  S.doc = el("g", {}, svg);
  el("ellipse", {cx: 540, cy: 1062, rx: 120, ry: 12, fill: P.saltShade}, S.doc);
  el("path", {d: "M440 1012 L640 1012 L660 1058 L420 1058 Z", fill: P.wallShade, stroke: P.ink, "stroke-width": LW, "stroke-linejoin": "round"}, S.doc);
  el("path", {d: "M444 1004 L636 1004 L654 1048 L426 1048 Z", fill: P.wall, stroke: P.ink, "stroke-width": LW, "stroke-linejoin": "round"}, S.doc);
  for (var i = 0; i < 4; i++) el("path", {d: "M" + (458 - i * 2) + " " + (1014 + i * 8) + " H" + (560 + i * 2), stroke: P.wallShade, "stroke-width": 4}, S.doc);
  S.stamp = el("g", {opacity: 0}, S.doc);
  el("path", {d: "M560 1010 L640 1010 L650 1040 L566 1040 Z", fill: "none", stroke: P.orange, "stroke-width": 5}, S.stamp);
  el("path", {d: "M578 1018 L632 1018 M580 1030 L628 1030", stroke: P.orange, "stroke-width": 5}, S.stamp);
  // the left commissioner's copy, its pages turning
  S.copy = el("g", {}, svg);
  el("ellipse", {cx: 250, cy: 1060, rx: 104, ry: 10, fill: P.saltShade}, S.copy);
  el("path", {d: "M160 1010 L340 1010 L352 1052 L148 1052 Z", fill: P.wall, stroke: P.ink, "stroke-width": LW, "stroke-linejoin": "round"}, S.copy);
  el("path", {d: "M250 1010 L250 1052", stroke: P.ink, "stroke-width": 2}, S.copy);
  S.page = el("path", {d: "", fill: P.wall, stroke: P.ink, "stroke-width": 2.6, "stroke-linejoin": "round"}, S.copy);
  S.pageLine = el("path", {d: "", stroke: P.wallShade, "stroke-width": 4}, S.copy);
  S.L = person(svg, 230, 880, 1.15, Object.assign({cut: 96}, PEOPLE.L));
  S.C = person(svg, 540, 880, 1.15, Object.assign({cut: 96, badge: P.mudShade, badgeDrop: 30}, PEOPLE.C));
  S.R = person(svg, 860, 880, 1.15, Object.assign({cut: 96, badge: P.mudShade, badgeDrop: 30}, PEOPLE.R));
  gavelIn(S.C);
  // the right commissioner's microphone on his right, clear of his badge; his right hand holds its stem
  S.mic = el("g", {}, svg);
  el("rect", {x: 910, y: 1056, width: 48, height: 14, rx: 4, fill: P.nightShade, stroke: P.ink, "stroke-width": 2.4}, S.mic);
  el("path", {d: "M934 1058 C930 1010 918 976 904 950", stroke: P.ink, "stroke-width": 5, fill: "none"}, S.mic);
  el("rect", {x: 886, y: 914, width: 28, height: 34, rx: 12, fill: P.nightShade, stroke: P.ink, "stroke-width": 2.6, transform: "rotate(-20 900 931)"}, S.mic);
  S.micLight = el("rect", {x: 942, y: 1060, width: 10, height: 6, fill: P.wall}, S.mic);
  daisFront(svg);
  chip(svg, "$24B INITIAL PHASES", "CITY NOTICE", 150, 226);
  words(KICK, HOOK);
}
function pageAt(t) {
  var period = 1.25, u = Ease.io(seg(t % period, 0.1, 0.85));
  var x0 = 250, w = 92, lift = 46 * Math.sin(Math.PI * u), xr = x0 + w * Math.cos(Math.PI * u);
  var d = "M" + x0 + " 1012 L" + x0 + " 1050 L" + (xr + (xr > x0 ? 10 : -10)).toFixed(1) + " " + (1050 - lift).toFixed(1) +
          " L" + xr.toFixed(1) + " " + (1012 - lift).toFixed(1) + " Z";
  attr(S.page, "d", d);
  attr(S.pageLine, "d", "M" + (x0 + (xr - x0) * 0.2).toFixed(1) + " " + (1024 - lift * 0.5).toFixed(1) + " L" + (x0 + (xr - x0) * 0.8).toFixed(1) + " " + (1024 - lift).toFixed(1));
  return u;
}
function frame(t) {
  sockAt(S.set, t);
  var u = pageAt(t);
  // centre: the gavel rises from frame 0, swings down on "approved", bounces, rests, then lifts a little
  var up = Ease.out(seg(t, 0, PEAK.strike - 0.45));
  var down = Ease.inn(seg(t, PEAK.strike - 0.32, PEAK.strike));
  var bounce = Ease.bump(t, PEAK.strike, PEAK.strike + 0.28) * 0.12;
  var rest = Ease.io(seg(t, PEAK.strike + 2.6, PEAK.strike + 3.6)) * 0.25 * (0.6 + 0.4 * wave(t, 2.2));
  var raise = Math.max(0, Math.min(1, (0.82 + 0.18 * up) * (1 - down) + bounce + rest));
  var A = gavelArm(raise);
  pose(S.C, t, {seed: 1, rU: A[0], rF: A[1], rH: A[2], lU: 18, lF: -78, mouth: talk(t, PEAK.strike + 0.4, PEAK.strike + 2.2, 1),
    headR: -4 * Ease.bump(t, PEAK.strike - 0.6, PEAK.strike + 0.6), badgeR: 5 * wave(t, 1.9)});
  attr(S.stamp, "opacity", t >= PEAK.strike ? 1 : 0);
  // left: reads, the right hand riding the turning page from the right leaf to the left, always on the desk
  pose(S.L, t, {seed: 2, lU: 16, lF: -80, rU: -45 + 17 * u, rF: 100 - 2 * u - 6 * Math.sin(Math.PI * u), headR: 3, headY: 4,
    mouth: 0.1});
  // right: speaks into the microphone, his right hand on its stem, his left resting on the desk
  var g = wave(t, 1.7, 0.2);
  pose(S.R, t, {seed: 3, lU: -12, lF: -48 + 3 * wave(t, 2.6), rU: -45 - 2 * g, rF: 100 + 3 * g, rH: -10, headR: 6, headX: 4,
    mouth: talk(t, 0.0, PEAK.strike - 0.5, 3) + talk(t, PEAK.billion - 0.4, 12, 5) * 0.8, badgeR: 6 * wave(t, 2.3, 0.4)});
  attr(S.micLight, "fill", (t < PEAK.strike - 0.5 || t > PEAK.billion - 0.4) ? P.orange : P.wallShade);
}
rig(12, build, frame);
"""

# ------------------------------------------------------------------ scene 2: the mechanism
S2 = r"""
var PEAK = {supercomputer: 1.55, permit: 5.36};
var S = {};
function build() {
  var svg = document.getElementById("art");
  el("rect", {x: 0, y: 0, width: 1080, height: 1350, fill: P.night}, svg);
  // the flat at dusk with 35 turbine enclosures in a row, 7 by 5, lighting on "permit"
  el("path", {d: "M0 470 L1080 470 L1080 720 L0 720 Z", fill: P.salt, stroke: P.ink, "stroke-width": LW}, svg);
  el("path", {d: "M0 470 L1080 470 L1080 486 L0 490 Z", fill: P.teal}, svg);
  S.units = [];
  for (var r = 0; r < 5; r++) for (var c = 0; c < 7; c++) {
    var x = 64 + c * 140 + (r % 2) * 22, y = 512 + r * 42, w = 96;
    var g = el("g", {}, svg);
    el("rect", {x: x, y: y, width: w, height: 18, fill: P.saltShade, stroke: P.ink, "stroke-width": 2}, g);
    el("rect", {x: x + w - 18, y: y - 16, width: 10, height: 18, fill: P.mud, stroke: P.ink, "stroke-width": 1.6}, g);
    var lamp = el("rect", {x: x + 8, y: y + 5, width: w - 34, height: 7, fill: P.mudShade}, g);
    S.units.push(lamp);
  }
  // the cutaway, printed across the bottom: gas in, the turbine, the computer out
  el("rect", {x: 0, y: 720, width: 1080, height: 630, fill: P.wall}, svg);
  el("path", {d: "M0 1190 H1080", stroke: P.ink, "stroke-width": LW}, svg);
  el("rect", {x: 0, y: 1190, width: 1080, height: 160, fill: P.saltShade}, svg);
  // 1. gas pipe from the ground
  el("path", {d: "M40 1190 L40 940 C40 900 70 880 110 880 L300 880", fill: "none", stroke: P.ink, "stroke-width": 56, "stroke-linejoin": "round"}, svg);
  el("path", {d: "M40 1190 L40 940 C40 900 70 880 110 880 L300 880", fill: "none", stroke: P.wallShade, "stroke-width": 46, "stroke-linejoin": "round"}, svg);
  S.gas = [];
  var pts = [[40, 1150], [40, 1090], [40, 1030], [40, 970], [74, 902], [140, 880], [200, 880], [260, 880]];
  pts.forEach(function (p) { S.gas.push(el("circle", {cx: p[0], cy: p[1], r: 14, fill: P.teal, stroke: P.ink, "stroke-width": 2})); svg.appendChild(S.gas[S.gas.length - 1]); });
  // 2. the turbine housing, cut open to show the rotors
  el("rect", {x: 300, y: 800, width: 340, height: 240, rx: 14, fill: P.teal, stroke: P.ink, "stroke-width": LW}, svg);
  el("rect", {x: 326, y: 826, width: 288, height: 188, rx: 8, fill: P.tealShade, stroke: P.ink, "stroke-width": 2.6}, svg);
  S.puffs = [];
  for (var q = 0; q < 8; q++) S.puffs.push(el("circle", {cx: 580, cy: 730, r: 10, fill: P.wallShade, stroke: P.ink, "stroke-width": 2}, svg));
  el("path", {d: "M560 800 L560 740 L600 740 L600 800", fill: P.mud, stroke: P.ink, "stroke-width": LW}, svg);
  S.rotors = [];
  [[388, 920, 66], [470, 920, 58], [548, 920, 50]].forEach(function (q, i) {
    var g = el("g", {}, svg);
    el("circle", {cx: 0, cy: 0, r: q[2], fill: P.night, stroke: P.ink, "stroke-width": 2.6}, g);
    var d = "";
    for (var b = 0; b < 9; b++) {
      var a = b * 2 * Math.PI / 9, a2 = a + 0.3;
      d += "M0 0 L" + (Math.cos(a) * (q[2] - 4)).toFixed(1) + " " + (Math.sin(a) * (q[2] - 4)).toFixed(1) +
           " L" + (Math.cos(a2) * (q[2] - 4)).toFixed(1) + " " + (Math.sin(a2) * (q[2] - 4)).toFixed(1) + " Z ";
    }
    el("path", {d: d, fill: P.salt, stroke: P.ink, "stroke-width": 1.8}, g);
    el("circle", {cx: 0, cy: 0, r: 10, fill: P.mud, stroke: P.ink, "stroke-width": 2}, g);
    S.rotors.push({g: g, x: q[0], y: q[1], k: 1 + i * 0.25});
  });
  // 3. the power line to the computer hall, in the accent, pulsing segment by segment
  S.cable = [];
  for (var k = 0; k < 6; k++) {
    S.cable.push(el("rect", {x: 642 + k * 10, y: 904, width: 8, height: 32, fill: P.mudShade, stroke: P.ink, "stroke-width": 1.6}, svg));
  }
  // the computer hall: racks of machines, their lights working, fans on the roof
  el("rect", {x: 710, y: 760, width: 340, height: 430, fill: P.night, stroke: P.ink, "stroke-width": LW}, svg);
  S.leds = [];
  for (var rk = 0; rk < 4; rk++) {
    var rx = 728 + rk * 80;
    el("rect", {x: rx, y: 800, width: 66, height: 372, fill: P.nightShade, stroke: P.ink, "stroke-width": 2.4}, svg);
    for (var row = 0; row < 14; row++) for (var col = 0; col < 3; col++) {
      S.leds.push(el("rect", {x: rx + 8 + col * 18, y: 812 + row * 26, width: 14, height: 10, fill: P.tealShade}, svg));
    }
  }
  S.fans = [];
  [800, 960].forEach(function (fx) {
    el("rect", {x: fx - 52, y: 724, width: 104, height: 36, fill: P.wallShade, stroke: P.ink, "stroke-width": 2.4}, svg);
    var g = el("g", {}, svg);
    el("path", {d: "M-40 0 L40 0 M0 -12 L0 12", stroke: P.ink, "stroke-width": 7, "stroke-linecap": "round"}, g);
    S.fans.push({g: g, x: fx, y: 742});
  });
  // the reading on the housing: output in megawatts
  el("rect", {x: 318, y: 742, width: 220, height: 50, rx: 6, fill: P.ink, stroke: P.ink, "stroke-width": 2}, svg);
  el("path", {d: "M428 792 L428 800", stroke: P.ink, "stroke-width": 6}, svg);
  S.mw = txt(svg, 520, 782, "0 MW", {"font-family": "JetBrains Mono", "font-weight": 700, "font-size": 40, fill: P.orange, "text-anchor": "end"});
  chip(svg, "UP TO 35 GAS TURBINES", "NEWSWEEK", 150, 226);
  words(KICK, HOOK);
}
function frame(t) {
  // the machine is already turning at frame 0 and runs at full speed by "supercomputer"
  S.rotors.forEach(function (r) {
    var ang = 360 * r.k * (0.26 * t + 0.1 * Ease.out(seg(t, 0, PEAK.supercomputer)));   // eased up, then steady
    tr(r.g, r.x, r.y, ang % 360);
  });
  S.fans.forEach(function (f, i) { tr(f.g, f.x, f.y, 0, Math.cos(2 * Math.PI * (t * 1.6 + i * 0.3)), 1); });
  // gas moves in as pulses that swell and shrink along the pipe
  S.gas.forEach(function (c, i) {
    var p = 0.5 + 0.5 * Math.sin(2 * Math.PI * (t * 1.4 - i * 0.16));
    attr(c, "r", (7 + 12 * p).toFixed(2));
    attr(c, "fill", p > 0.55 ? P.teal : P.wallShade);
  });
  // power along the cable, segment after segment
  S.cable.forEach(function (c, i) {
    var p = (t * 3 - i * 0.18) % 1;
    attr(c, "fill", p < 0.45 ? P.orange : P.mudShade);
  });
  // the computer lights: dark before the power arrives, all working by "supercomputer"
  var lit = Ease.out(seg(t, 0.2, PEAK.supercomputer));
  S.leds.forEach(function (l, i) {
    var on = (i / S.leds.length) < lit && hash(i * 7 + Math.floor(t * 9)) > 0.38;
    attr(l, "fill", on ? P.wall : P.tealShade);
  });
  // 35 enclosures light in a wave on "permit"
  S.units.forEach(function (u, i) {
    var a = PEAK.permit - 0.9 + i * 0.026;
    attr(u, "fill", t >= a ? (hash(i + Math.floor(t * 4)) > 0.15 ? P.orange : P.orangeShade) : P.mudShade);
  });
  S.puffs.forEach(function (c, i) {
    var u = ((t / 2.4) + i / 8) % 1;
    attr(c, "cy", (728 - 400 * u).toFixed(1));
    attr(c, "cx", (580 + 60 * u + 14 * Math.sin(2 * Math.PI * (u * 2 + i * 0.2))).toFixed(1));
    attr(c, "r", (12 + 46 * u).toFixed(1));
    attr(c, "opacity", u > 0.85 ? 0 : 1);
  });
  var mw = Math.round(750 * Ease.io(seg(t, 0.1, PEAK.permit + 0.1)));
  S.mw.textContent = mw + " MW";
}
rig(12, build, frame);
"""

# ------------------------------------------------------------------ scene 3: Cameron County says no
S3 = r"""
var PEAK = {hearing: 2.61, vote: 5.01};
var S = {};
function flagAt(t) {
  var x0 = 64, y0 = 640, w = 200, h = 132, n = 12, top = [], bot = [];
  for (var i = 0; i <= n; i++) {
    var u = i / n, dy = 14 * u * Math.sin(2 * Math.PI * (t / 1.1 - u * 1.2));
    top.push([x0 + u * w, y0 + dy]); bot.push([x0 + u * w * 0.98, y0 + h + dy + 6 * u]);
  }
  function lerp(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
  function strip(k0, k1, u0, u1) {
    var pts = [];
    for (var i = Math.round(u0 * n); i <= Math.round(u1 * n); i++) pts.push(lerp(top[i], bot[i], k0));
    for (var j = Math.round(u1 * n); j >= Math.round(u0 * n); j--) pts.push(lerp(top[j], bot[j], k1));
    return "M" + pts.map(function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" L") + " Z";
  }
  attr(S.flagBlue, "d", strip(0, 1, 0, 4 / 12));
  attr(S.flagWhite, "d", strip(0, 0.5, 4 / 12, 1));
  attr(S.flagRed, "d", strip(0.5, 1, 4 / 12, 1));
  var c = lerp(top[2], bot[2], 0.5);
  tr(S.star, c[0], c[1], 0, 1);
}
function build() {
  var svg = document.getElementById("art");
  el("rect", {x: 0, y: 0, width: 1080, height: 1350, fill: P.night}, svg);
  // the county courtroom: paneled wall, the vote board, the long bench
  el("rect", {x: 0, y: 226, width: 1080, height: 720, fill: P.mud}, svg);
  for (var i = 0; i < 6; i++) el("rect", {x: 30 + i * 175, y: 250, width: 150, height: 660, fill: P.mudShade, stroke: P.ink, "stroke-width": 2}, svg);
  el("rect", {x: 380, y: 480, width: 320, height: 150, rx: 8, fill: P.ink, stroke: P.ink, "stroke-width": 2}, svg);
  S.yes = txt(svg, 470, 590, "YES 0", {"font-family": "JetBrains Mono", "font-weight": 700, "font-size": 46, fill: P.wall, "text-anchor": "middle"});
  S.no = txt(svg, 616, 590, "NO 0", {"font-family": "JetBrains Mono", "font-weight": 700, "font-size": 46, fill: P.orange, "text-anchor": "middle"});
  // the Texas flag on its pole, printed in the scene's own inks
  el("path", {d: "M60 1000 L60 610", stroke: P.ink, "stroke-width": 7}, svg);
  el("circle", {cx: 60, cy: 604, r: 8, fill: P.salt, stroke: P.ink, "stroke-width": 2}, svg);
  S.flagWhite = el("path", {fill: P.wall, stroke: P.ink, "stroke-width": 2.4, "stroke-linejoin": "round"}, svg);
  S.flagRed = el("path", {fill: P.orangeShade, stroke: P.ink, "stroke-width": 2.4, "stroke-linejoin": "round"}, svg);
  S.flagBlue = el("path", {fill: P.night, stroke: P.ink, "stroke-width": 2.4, "stroke-linejoin": "round"}, svg);
  S.star = el("path", {d: "M0 -16 L4.7 -5 L16 -5 L7 2 L10 14 L0 7 L-10 14 L-7 2 L-16 -5 L-4.7 -5 Z", fill: P.wall}, svg);
  // the wall clock, its second hand sweeping
  el("circle", {cx: 980, cy: 760, r: 62, fill: P.wall, stroke: P.ink, "stroke-width": LW}, svg);
  for (var k = 0; k < 12; k++) {
    var a = k * Math.PI / 6;
    el("path", {d: "M" + (980 + Math.cos(a) * 50).toFixed(1) + " " + (760 + Math.sin(a) * 50).toFixed(1) + " L" + (980 + Math.cos(a) * 58).toFixed(1) + " " + (760 + Math.sin(a) * 58).toFixed(1), stroke: P.ink, "stroke-width": 3}, svg);
  }
  el("path", {d: "M980 760 L980 718 M980 760 L1006 772", stroke: P.ink, "stroke-width": 5, "stroke-linecap": "round"}, svg);
  S.second = el("path", {d: "M0 10 L0 -54", stroke: P.orange, "stroke-width": 3, "stroke-linecap": "round"}, svg);
  // five commissioners behind the bench
  el("path", {d: "M0 990 L1080 990 L1080 1080 L0 1080 Z", fill: P.salt, stroke: P.ink, "stroke-width": LW}, svg);
  var looks = [
    {skin: "#D9A47F", skinShade: "#BC8864", hair: "#3A2C22", style: "side", jacket: P.night, jacketShade: P.nightShade, shirt: P.wall, tie: P.teal},
    {skin: "#B9805C", skinShade: "#9C6645", hair: "#1E1712", style: "long", jacket: P.teal, jacketShade: P.tealShade, shirt: P.wall},
    {skin: "#E6BC9C", skinShade: "#C99E80", hair: "#B9B2A6", style: "short", glasses: true, jacket: P.mudShade, jacketShade: P.ink, shirt: P.wall, tie: P.night},
    {skin: "#A06A49", skinShade: "#855437", hair: "#231A15", style: "curly", jacket: P.night, jacketShade: P.nightShade, shirt: P.salt},
    {skin: "#CF9A74", skinShade: "#B27F5B", hair: "#4A3A2C", style: "short", beard: true, jacket: P.teal, jacketShade: P.tealShade, shirt: P.wall, tie: P.mud}
  ];
  [205, 372, 540, 708, 875].forEach(function (x) {
    el("rect", {x: x - 74, y: 812, width: 148, height: 178, rx: 16, fill: P.nightShade, stroke: P.ink, "stroke-width": 2.4}, svg);
  });
  // the request folder in front of the centre seat, on the bench before the people so the judge's hands rest on it
  el("ellipse", {cx: 540, cy: 1066, rx: 120, ry: 10, fill: P.saltShade}, svg);
  S.folder = el("g", {}, svg);
  el("path", {d: "M440 1010 L640 1010 L656 1056 L424 1056 Z", fill: P.salt, stroke: P.ink, "stroke-width": LW, "stroke-linejoin": "round"}, S.folder);
  el("path", {d: "M450 1004 L630 1004 L644 1046 L436 1046 Z", fill: P.wall, stroke: P.ink, "stroke-width": 2.6, "stroke-linejoin": "round"}, S.folder);
  S.P = [];
  [205, 372, 540, 708, 875].forEach(function (x, i) {
    S.P.push(person(svg, x, 914, 0.8, Object.assign({cut: 96}, looks[i])));
  });
  // NO HEARING lands on "hearing", above the judge's hands
  S.stamp = el("g", {opacity: 0}, svg);
  el("rect", {x: 462, y: 1012, width: 160, height: 30, fill: "none", stroke: P.orange, "stroke-width": 4, transform: "rotate(-4 542 1027)"}, S.stamp);
  txt(S.stamp, 542, 1036, "NO HEARING", {"font-family": "Archivo", "font-weight": 800, "font-stretch": "70%", "font-size": 24, fill: P.orange, "text-anchor": "middle", transform: "rotate(-4 542 1027)"});
  el("rect", {x: 0, y: 1080, width: 1080, height: 270, fill: P.mudShade, stroke: P.ink, "stroke-width": LW}, svg);
  [205, 372, 540, 708, 875].forEach(function (x) {
    el("rect", {x: x - 70, y: 1114, width: 140, height: 44, fill: P.salt, stroke: P.ink, "stroke-width": 2.4}, svg);
    el("rect", {x: x - 48, y: 1131, width: 96, height: 9, fill: P.saltShade}, svg);
  });
  chip(svg, "3-2 AGAINST A HEARING", "NEWSWEEK", 150, 226);
  words(KICK, HOOK);
}
function frame(t) {
  flagAt(t);
  tr(S.second, 980, 760, (t * 36) % 360);
  // the stamp lands on "hearing": scale from 1.25 to 1 with a small overshoot
  var s = t < PEAK.hearing - 0.12 ? 0 : 1;
  var k = 1 + 0.25 * (1 - Ease.back(seg(t, PEAK.hearing - 0.12, PEAK.hearing + 0.1)));
  attr(S.stamp, "opacity", s);
  tr(S.stamp, 542 * (1 - k), 1027 * (1 - k), 0, k);
  // the board counts the vote on "vote": no to 3, yes to 2
  var c = seg(t, PEAK.vote - 0.3, PEAK.vote + 0.5);
  S.no.textContent = "NO " + Math.min(3, Math.floor(c * 3.999));
  S.yes.textContent = "YES " + Math.min(2, Math.floor(c * 2.999));
  // the judge in the centre pushes the folder back; the others turn toward the centre and talk
  var push = Ease.io(seg(t, PEAK.hearing - 0.5, PEAK.hearing + 0.2));
  tr(S.folder, 0, -10 * push, 0);
  S.P.forEach(function (p, i) {
    var toward = (i < 2 ? 5 : i > 2 ? -5 : 0) * Ease.io(seg(t, 0.3 + i * 0.15, 1.4 + i * 0.15));
    var talking = i === 2 ? talk(t, 0, PEAK.hearing - 0.2, 7) : (i === 1 || i === 3 ? talk(t, PEAK.vote - 1.2, PEAK.vote + 1.6, i) * 0.7 : 0.1);
    pose(p, t, {seed: i + 4, headR: toward + 2 * wave(t, 2.6, i * 0.3), mouth: talking,
      lU: i === 2 ? 18 : 8, lF: i === 2 ? -58 - 6 * push : -56 + 5 * wave(t, 1.9, i * 0.2),
      rU: i === 2 ? -18 : -8, rF: i === 2 ? 58 + 6 * push : 56 + 5 * wave(t, 2.1, i * 0.25)});
  });
}
rig(12, build, frame);
"""

# ------------------------------------------------------------------ scene 4: who decides
S4 = r"""
var PEAK = {work: 1.9, mayor: 3.61};
var S = {};
var K = 1.45, NY = 790;           // the camera moves in: bigger people, the window gone, the back wall behind them
function build() {
  var svg = document.getElementById("art");
  el("rect", {x: 0, y: 0, width: 1080, height: 1350, fill: P.night}, svg);
  // the chamber's back wall seen close: plaster, a wood rail, a framed print of the launch tower at night
  el("rect", {x: 0, y: 226, width: 1080, height: 900, fill: P.wall}, svg);
  el("rect", {x: 0, y: 500, width: 1080, height: 14, fill: P.wallShade, stroke: P.ink, "stroke-width": 2}, svg);
  el("rect", {x: 0, y: 514, width: 1080, height: 520, fill: P.wallShade}, svg);
  for (var v = 0; v < 7; v++) el("path", {d: "M" + (90 + v * 150) + " 514 V1034", stroke: P.wall, "stroke-width": 4}, svg);
  var fr = el("g", {}, svg);
  el("rect", {x: 400, y: 304, width: 280, height: 170, fill: P.salt, stroke: P.ink, "stroke-width": LW}, fr);
  el("rect", {x: 416, y: 320, width: 248, height: 138, fill: P.night, stroke: P.ink, "stroke-width": 2}, fr);
  el("path", {d: "M416 430 H664 V458 H416 Z", fill: P.saltShade}, fr);
  el("path", {d: "M584 430 L587 352 L603 352 L606 430 Z", fill: P.nightShade, stroke: P.ink, "stroke-width": 2}, fr);
  S.printLight = el("circle", {cx: 595, cy: 346, r: 4, fill: P.wall}, fr);
  // chair backs, tall and close
  [185, 540, 895].forEach(function (cx) {
    el("rect", {x: cx - 150, y: 640, width: 300, height: 420, rx: 30, fill: P.tealShade, stroke: P.ink, "stroke-width": LW}, svg);
  });
  // the desk top the hands rest on
  el("path", {d: "M0 1024 L1080 1024 L1080 1170 L0 1170 Z", fill: P.salt, stroke: P.ink, "stroke-width": LW}, svg);
  S.L = person(svg, 185, NY, K, Object.assign({cut: 162}, PEOPLE.L));
  S.C = person(svg, 540, NY, K, Object.assign({cut: 162}, PEOPLE.C));
  S.R = person(svg, 895, NY, K, Object.assign({cut: 162}, PEOPLE.R));
  // two of the three wear SpaceX work badges on orange lanyards; the card turns on its clip
  S.cards = [];
  [[S.C, 540], [S.R, 895]].forEach(function (q) {
    var x = q[1];
    el("path", {d: "M" + (x - 34) + " " + (NY - 20) + " L" + (x - 11) + " " + (NY + 60) + " M" + (x + 34) + " " + (NY - 20) + " L" + (x + 11) + " " + (NY + 60),
      stroke: P.orange, "stroke-width": 10, "stroke-linecap": "round"}, svg);
    var g = el("g", {}, svg);
    var front = el("g", {}, g);
    el("rect", {x: -36, y: 0, width: 72, height: 92, rx: 7, fill: P.wall, stroke: P.ink, "stroke-width": 2.6}, front);
    el("rect", {x: -26, y: 12, width: 30, height: 34, fill: P.wallShade, stroke: P.ink, "stroke-width": 2}, front);
    el("circle", {cx: -11, cy: 24, r: 8, fill: P.mud}, front);
    el("path", {d: "M-23 46 C-20 35 -2 35 1 46 Z", fill: P.mud}, front);
    el("rect", {x: 10, y: 15, width: 16, height: 6, fill: P.ink}, front);
    el("rect", {x: 10, y: 27, width: 12, height: 6, fill: P.ink}, front);
    el("rect", {x: -26, y: 56, width: 52, height: 12, fill: P.orange}, front);
    el("rect", {x: -26, y: 76, width: 34, height: 6, fill: P.ink}, front);
    var back = el("g", {}, g);
    el("rect", {x: -36, y: 0, width: 72, height: 92, rx: 7, fill: P.teal, stroke: P.ink, "stroke-width": 2.6}, back);
    el("path", {d: "M-22 24 H22 M-22 42 H22 M-22 60 H14", stroke: P.tealShade, "stroke-width": 6}, back);
    el("rect", {x: -7, y: -12, width: 14, height: 16, rx: 3, fill: P.wallShade, stroke: P.ink, "stroke-width": 2}, g);
    S.cards.push({g: g, front: front, back: back, x: x, y: NY + 58});
  });
  // the desk front, close enough that only the top of the panel shows
  el("rect", {x: 0, y: 1170, width: 1080, height: 180, fill: P.mud, stroke: P.ink, "stroke-width": LW}, svg);
  el("path", {d: "M0 1186 H1080", stroke: P.mudShade, "stroke-width": 6}, svg);
  chip(svg, "2 OF 3 WORK FOR SPACEX", "NEWSWEEK", 150, 226);
  words(KICK, HOOK);
}
function frame(t) {
  // the cards turn on their clips; on "work" both swing round to face us and hold, then sway on
  S.cards.forEach(function (c, i) {
    var turn = t < PEAK.work - 0.35 ? Math.cos(2 * Math.PI * (t / 1.3 + i * 0.27)) : 1;
    var settle = Ease.out(seg(t, PEAK.work - 0.35, PEAK.work));
    var sx = t < PEAK.work - 0.35 ? turn : (1 - settle) * Math.cos(2 * Math.PI * ((PEAK.work - 0.35) / 1.3 + i * 0.27)) + settle;
    if (t > PEAK.work + 0.8) sx = Math.cos(0.55 * Math.sin(2 * Math.PI * (t - PEAK.work - 0.8) / (1.7 + i * 0.3)));
    var sway = 5 * wave(t, 1.6 + i * 0.2, i * 0.3);
    tr(c.g, c.x, c.y, sway, 1.4 * Math.max(0.04, Math.abs(sx)), 1.4);
    c.front.setAttribute("visibility", sx >= 0 ? "visible" : "hidden");
    c.back.setAttribute("visibility", sx >= 0 ? "hidden" : "visible");
  });
  // the commissioner without a badge looks across at the other two on "work"
  var look = Ease.io(seg(t, PEAK.work - 0.3, PEAK.work + 0.25));
  pose(S.L, t, {seed: 2, headR: 8 * look, headX: 5 * look, lU: 6, lF: -52, rU: -6, rF: 52 + 4 * wave(t, 2.4), mouth: 0.1});
  // the mayor in the centre leans in and speaks on "mayor", the right hand opening off the desk
  var lean = Ease.io(seg(t, PEAK.mayor - 0.4, PEAK.mayor + 0.1));
  pose(S.C, t, {seed: 1, headY: 6 * lean, headR: -3 * lean, mouth: talk(t, PEAK.mayor - 0.1, PEAK.mayor + 2.2, 2),
    lU: 6, lF: -52, rU: -6 - 12 * lean, rF: 52 + 26 * lean * (0.85 + 0.15 * wave(t, 0.9)), rH: -14 * lean});
  pose(S.R, t, {seed: 3, headR: -4, lU: 6, lF: -52 + 4 * wave(t, 1.1), rU: -6, rF: 52 + 4 * wave(t, 1.3, 0.4),
    mouth: talk(t, 0, PEAK.work - 0.4, 4) * 0.6});
}
rig(12, build, frame);
"""

# ------------------------------------------------------------------ scene 5: what SpaceX promises
S5 = r"""
var PEAK = {jobs: 3.66, roads: 8.17};
var S = {};
function build() {
  var svg = document.getElementById("art");
  el("rect", {x: 0, y: 0, width: 1080, height: 1350, fill: P.night}, svg);
  for (var k = 0; k < 40; k++) el("circle", {cx: (hash(k * 3.1) * 1080).toFixed(1), cy: (300 + hash(k * 7.7) * 280).toFixed(1), r: 2, fill: P.wall}, svg);
  // the launch tower far off on the flat, its light blinking
  var tw = el("g", {}, svg);
  el("path", {d: "M930 600 L938 380 L978 380 L986 600 Z", fill: P.nightShade, stroke: P.ink, "stroke-width": 3}, tw);
  var lat = "";
  for (var q = 0; q < 9; q++) { var y0 = 380 + q * 24.4, y1 = y0 + 24.4; lat += "M" + (938 - q * 0.9) + " " + y0 + " L" + (986 - (8 - q) * 0.9) + " " + y1 + " M" + (978 + q * 0.9) + " " + y0 + " L" + (930 + (8 - q) * 0.9) + " " + y1 + " "; }
  el("path", {d: lat, stroke: P.wallShade, "stroke-width": 2, fill: "none"}, tw);
  S.tl = el("circle", {cx: 958, cy: 368, r: 9, fill: P.wall, stroke: P.ink, "stroke-width": 2}, tw);
  // the flat at last light: the new access road being cut across it
  el("path", {d: "M0 600 L1080 600 L1080 1350 L0 1350 Z", fill: P.salt, stroke: P.ink, "stroke-width": LW}, svg);
  el("path", {d: "M0 600 C200 596 400 602 1080 598 L1080 640 L0 640 Z", fill: P.teal}, svg);
  el("path", {d: "M0 1060 L560 820 L640 820 L300 1350 L0 1350 Z", fill: P.mudShade, stroke: P.ink, "stroke-width": LW, "stroke-linejoin": "round"}, svg);
  S.stripe = el("path", {d: "", stroke: P.wall, "stroke-width": 8, "stroke-dasharray": "40 34", fill: "none"}, svg);
  // the worker driving a survey stake for the road with a sledge
  el("ellipse", {cx: 330, cy: 1352, rx: 150, ry: 16, fill: P.saltShade}, svg);
  S.W = person(svg, 330, 900, 1.0, {skin: "#B07752", skinShade: "#935E3D", hair: "#211915", style: "short", jacket: P.orange,
    jacketShade: P.orangeShade, shirt: P.salt, cut: 230});
  el("path", {d: "M-42 -30 C-42 -86 42 -86 42 -30 L56 -22 L-56 -22 Z", fill: P.orange, stroke: P.ink, "stroke-width": LW}, S.W.head);
  el("path", {d: "M250 1130 L240 1350 L294 1350 L302 1130 Z M358 1130 L366 1350 L420 1350 L410 1130 Z", fill: P.night, stroke: P.ink, "stroke-width": LW}, svg);
  var sl = el("g", {}, S.W.R.hand);
  el("rect", {x: -5, y: 0, width: 10, height: 120, rx: 4, fill: P.mud, stroke: P.ink, "stroke-width": 2.4}, sl);
  el("rect", {x: -30, y: 112, width: 60, height: 34, rx: 5, fill: P.ink}, sl);
  var hit = fkArm(S.W, 1, -40, 20, -30, 146);
  S.sx = Math.round(hit[0]); S.sy = Math.round(hit[1]);
  S.stake = el("g", {}, svg);
  el("ellipse", {cx: S.sx, cy: S.sy + 112, rx: 34, ry: 7, fill: P.saltShade}, svg);
  el("rect", {x: S.sx - 8, y: S.sy, width: 16, height: 112, fill: P.salt, stroke: P.ink, "stroke-width": 2.4}, S.stake);
  S.flag = el("path", {d: "", fill: P.orange, stroke: P.ink, "stroke-width": 1.8}, S.stake);
  // 100 hard hats, one for each job, filling in by "jobs"
  S.hats = [];
  for (var r = 0; r < 10; r++) for (var c = 0; c < 10; c++) {
    var x = 690 + c * 36, y = 740 + r * 40;
    var g = el("g", {opacity: 0}, svg);
    el("path", {d: "M" + (x - 14) + " " + (y + 8) + " C" + (x - 14) + " " + (y - 12) + " " + (x + 14) + " " + (y - 12) + " " + (x + 14) + " " + (y + 8) + " L" + (x + 18) + " " + (y + 11) + " L" + (x - 18) + " " + (y + 11) + " Z",
      fill: P.orange, stroke: P.ink, "stroke-width": 1.8}, g);
    S.hats.push(g);
  }
  chip(svg, "$5B, 100 JOBS BY 2030", "KRGV", 150, 226);
  words(KICK, HOOK);
}
function frame(t) {
  attr(S.tl, "fill", (t % 1.2) < 0.5 ? P.wall : P.nightShade);
  S.hats.forEach(function (h, i) {
    var a = 0.15 + i * (PEAK.jobs - 0.3) / 100;
    var k = Ease.back(seg(t, a, a + 0.18));
    h.setAttribute("opacity", t >= a ? 1 : 0);
    h.setAttribute("transform", "translate(" + ((690 + (i % 10) * 36) * (1 - k)).toFixed(1) + " " + ((740 + Math.floor(i / 10) * 40) * (1 - k)).toFixed(1) + ") scale(" + k.toFixed(3) + ")");
  });
  // the sledge swings in a steady rhythm and lands its hardest blow on "roads"
  var period = 1.4, ph = ((t - PEAK.roads) % period + period) % period;
  var lift = ph < 0.95 ? Ease.io(ph / 0.95) : 1 - Ease.inn((ph - 0.95) / 0.45);
  pose(S.W, t, {seed: 6, rU: -40 - 110 * lift, rF: 20 - 40 * lift, rH: -30 + 10 * lift, lU: 8 + 6 * lift, lF: -10 - 8 * lift,
    headR: -6 + 4 * lift, mouth: 0.15 + 0.3 * Ease.bump(ph, 1.3, 1.4)});
  var sink = Math.min(1, Math.max(0, (t - 0.5) / (PEAK.roads + 0.2))) * 18;
  tr(S.stake, 0, sink + 4 * Ease.bump(ph, 1.32, 1.4), 0);
  var fx = S.sx + 8, fy = S.sy + 30, f = "M" + fx + " " + fy;
  for (var i = 0; i <= 6; i++) { var u = i / 6; f += " L" + (fx + 60 * u).toFixed(1) + " " + (fy + 6 * u * Math.sin(2 * Math.PI * (t / 0.7 - u))).toFixed(1); }
  for (var j = 6; j >= 0; j--) { var v = j / 6; f += " L" + (fx + 60 * v).toFixed(1) + " " + (fy + 26 + 6 * v * Math.sin(2 * Math.PI * (t / 0.7 - v)) - 4 * v).toFixed(1); }
  attr(S.flag, "d", f + " Z");
  // the centre stripe being painted down the new road
  var paint = Ease.io(seg(t, 0.2, PEAK.roads + 0.3));
  attr(S.stripe, "d", "M140 1350 L" + (140 + 448 * paint).toFixed(1) + " " + (1350 - 530 * paint).toFixed(1));
}
rig(12, build, frame);
"""

# ------------------------------------------------------------------ scene 6: what Starbase gets
S6 = r"""
var PEAK = {million: 2.61, property: 6.06, zero: 8.17, stay: 10.27};
var S = {};
function build() {
  var svg = document.getElementById("art");
  el("rect", {x: 0, y: 0, width: 1080, height: 1350, fill: P.night}, svg);
  // a kitchen in Starbase at night: window onto the tower, a table, the tax bill
  el("rect", {x: 0, y: 226, width: 1080, height: 700, fill: P.teal}, svg);
  // the window sits below the label chip so the chip never covers its frame
  var wg = el("g", {transform: "translate(0 70)"}, svg);
  el("rect", {x: 600, y: 270, width: 400, height: 340, fill: P.night, stroke: P.wall, "stroke-width": 12}, wg);
  el("path", {d: "M820 600 L826 380 L858 380 L864 600 Z", fill: P.nightShade, stroke: P.ink, "stroke-width": 2.6}, wg);
  S.tower = el("circle", {cx: 842, cy: 370, r: 8, fill: P.wall, stroke: P.ink, "stroke-width": 2}, wg);
  el("path", {d: "M600 520 L1000 520 L1000 604 L600 604 Z", fill: P.salt}, wg);
  el("path", {d: "M800 270 V610 M600 440 H1000", stroke: P.wall, "stroke-width": 10}, wg);
  // the resident at the table, mug in one hand
  el("path", {d: "M0 990 L1080 990 L1080 1350 L0 1350 Z", fill: P.mud, stroke: P.ink, "stroke-width": LW}, svg);
  el("path", {d: "M0 1010 H1080", stroke: P.mudShade, "stroke-width": 5}, svg);
  // the tax bill: three lines, city, county, school
  el("ellipse", {cx: 620, cy: 1268, rx: 230, ry: 14, fill: P.mudShade}, svg);
  el("path", {d: "M430 1040 L790 1040 L820 1262 L400 1262 Z", fill: P.wall, stroke: P.ink, "stroke-width": LW, "stroke-linejoin": "round"}, svg);
  el("rect", {x: 440, y: 1054, width: 150, height: 14, fill: P.wallShade}, svg);
  // the resident comes after the bill, so her hands rest on the paper instead of sliding under it
  S.Rz = person(svg, 760, 900, 1.12, {skin: "#D8A07A", skinShade: "#BB845F", hair: "#5A3B26", style: "long", jacket: P.wallShade,
    jacketShade: P.saltShade, shirt: P.salt, cut: 80});
  // the mug and its steam
  el("ellipse", {cx: 930, cy: 1062, rx: 48, ry: 9, fill: P.mudShade}, svg);
  el("path", {d: "M890 990 L970 990 L964 1058 L896 1058 Z", fill: P.wall, stroke: P.ink, "stroke-width": LW}, svg);
  el("path", {d: "M968 1006 C996 1006 996 1042 965 1042", fill: "none", stroke: P.ink, "stroke-width": 5}, svg);
  S.steam = [el("path", {fill: "none", stroke: P.wallShade, "stroke-width": 6, "stroke-linecap": "round"}, svg),
             el("path", {fill: "none", stroke: P.wallShade, "stroke-width": 6, "stroke-linecap": "round"}, svg)];
  S.rows = [];
  [["CITY", 1110], ["COUNTY", 1166], ["SCHOOL", 1222]].forEach(function (q, i) {
    txt(svg, 436 - i * 6, q[1], q[0], {"font-family": "JetBrains Mono", "font-weight": 700, "font-size": 30, fill: P.ink});
    var bar = el("rect", {x: 660 - i * 2, y: q[1] - 24, width: 120 + i * 6, height: 24, fill: P.night}, svg);
    S.rows.push(bar);
  });
  S.strike = el("path", {d: "", stroke: P.orange, "stroke-width": 9, "stroke-linecap": "round"}, svg);
  // 26 payment vouchers dropping onto a pile, one after another
  S.checks = [];
  for (var i = 0; i < 26; i++) {
    var g = el("g", {opacity: 0}, svg);
    el("rect", {x: -110, y: -26, width: 220, height: 52, fill: P.salt, stroke: P.ink, "stroke-width": 2.4}, g);
    el("rect", {x: -96, y: -14, width: 70, height: 10, fill: P.orange}, g);
    el("rect", {x: 20, y: 4, width: 70, height: 8, fill: P.saltShade}, g);
    S.checks.push(g);
  }
  chip(svg, "OVER $556M IN 26 PAYMENTS", "KRGV", 150, 226);
  words(KICK, HOOK);
}
function frame(t) {
  attr(S.tower, "fill", Math.sin(2 * Math.PI * t / 1.6) > 0 ? P.wall : P.nightShade);
  S.checks.forEach(function (c, i) {
    var a = 0.1 + i * (PEAK.million - 0.3) / 26, k = Ease.out(seg(t, a, a + 0.32));
    var x = 200 + (hash(i) - 0.5) * 30, y = 1230 - i * 8;
    c.setAttribute("opacity", t >= a ? 1 : 0);
    tr(c, x, y - 220 * (1 - k), (hash(i + 9) - 0.5) * 14 * (2 - k));
  });
  // the resident reads down the bill: city, then county and school
  var down = Ease.io(seg(t, PEAK.property - 0.6, PEAK.property)) + Ease.io(seg(t, PEAK.stay - 1.4, PEAK.stay - 0.6));
  pose(S.Rz, t, {seed: 8, headY: 8 + 4 * down, headR: -6 + 3 * wave(t, 3.1), lU: 20, lF: -76 + 8 * wave(t, 2.3), rU: -26, rF: 64 + 6 * wave(t, 1.8, 0.3),
    mouth: talk(t, PEAK.zero - 0.3, PEAK.zero + 0.5, 8) * 0.6});
  // the city line is struck through on "property"
  var s = Ease.io(seg(t, PEAK.property - 0.25, PEAK.property + 0.35));
  attr(S.strike, "d", "M428 1100 L" + (428 + 370 * s).toFixed(1) + " " + (1100 - 6 * s).toFixed(1));
  attr(S.rows[0], "fill", s > 0.99 ? P.wallShade : P.night);
  // county and school stay: their bars pulse once on "stay"
  var p = Ease.bump(t, PEAK.stay - 0.25, PEAK.stay + 0.45);
  [1, 2].forEach(function (i) { attr(S.rows[i], "height", (24 + 10 * p).toFixed(1)); attr(S.rows[i], "y", ([1166, 1222][i - 1] - 24 - 5 * p).toFixed(1)); });
  S.steam.forEach(function (st, i) {
    var d = "M" + (916 + i * 26) + " 984";
    for (var k = 1; k <= 6; k++) d += " L" + (916 + i * 26 + 10 * Math.sin(2 * Math.PI * (t / 1.3 + k * 0.17 + i * 0.4))).toFixed(1) + " " + (984 - k * 20).toFixed(1);
    attr(st, "d", d);
  });
}
rig(12, build, frame);
"""

# ------------------------------------------------------------------ scene 7: the question, outside on the street
S7 = r"""
var PEAK = {vote: 1.2};
var S = {};
var K = 1.55, NY = 846;
function build() {
  var svg = document.getElementById("art");
  el("rect", {x: 0, y: 0, width: 1080, height: 1350, fill: P.night}, svg);
  // a Starbase street at night: stars, the launch tower over the roofline, city hall's front, the sidewalk
  for (var i = 0; i < 34; i++) el("rect", {x: (20 + hash(i + 11) * 1040).toFixed(1), y: (250 + hash(i + 57) * 250).toFixed(1), width: 3, height: 3, fill: P.wallShade}, svg);
  var tw = el("g", {}, svg);
  el("path", {d: "M904 560 L910 330 L944 330 L950 560 Z", fill: P.nightShade, stroke: P.ink, "stroke-width": LW}, tw);
  var lat = "";
  for (var yy = 342; yy < 552; yy += 26) lat += "M907 " + yy + " L947 " + (yy + 26) + " M947 " + yy + " L907 " + (yy + 26) + " ";
  el("path", {d: lat, stroke: P.mud, "stroke-width": 2, fill: "none"}, tw);
  S.towerLight = el("circle", {cx: 927, cy: 320, r: 9, fill: P.wall, stroke: P.ink, "stroke-width": 2}, tw);
  // city hall: a long low front with lit office windows
  el("rect", {x: -10, y: 540, width: 1100, height: 370, fill: P.mud, stroke: P.ink, "stroke-width": LW}, svg);
  el("rect", {x: -10, y: 540, width: 1100, height: 22, fill: P.mudShade, stroke: P.ink, "stroke-width": 2}, svg);
  S.wins = [];
  [30, 236, 664, 870].forEach(function (x, k) {
    var w = el("rect", {x: x, y: 610, width: 170, height: 120, fill: P.salt, stroke: P.ink, "stroke-width": 2.6}, svg);
    el("path", {d: "M" + (x + 85) + " 610 V730 M" + x + " 670 H" + (x + 170), stroke: P.mudShade, "stroke-width": 6}, svg);
    S.wins.push(w);
  });
  // the sidewalk
  el("rect", {x: 0, y: 910, width: 1080, height: 440, fill: P.saltShade, stroke: P.ink, "stroke-width": LW}, svg);
  el("path", {d: "M0 960 H1080 M200 910 L120 1350 M880 910 L960 1350", stroke: P.salt, "stroke-width": 6}, svg);
  // the public notice board on its post between them, the posted agreement lifting in the wind
  el("rect", {x: 534, y: 820, width: 12, height: 530, fill: P.mudShade, stroke: P.ink, "stroke-width": 2.4}, svg);
  el("path", {d: "M432 606 L540 584 L648 606 Z", fill: P.mudShade, stroke: P.ink, "stroke-width": 2.6, "stroke-linejoin": "round"}, svg);
  el("rect", {x: 446, y: 606, width: 188, height: 226, fill: P.teal, stroke: P.ink, "stroke-width": LW}, svg);
  el("rect", {x: 466, y: 628, width: 148, height: 184, fill: P.wall, stroke: P.ink, "stroke-width": 2.4}, svg);
  for (var r = 0; r < 7; r++) el("path", {d: "M482 " + (656 + r * 18) + " H" + (598 - (r % 3) * 14), stroke: P.wallShade, "stroke-width": 6}, svg);
  el("rect", {x: 540, y: 776, width: 56, height: 24, fill: "none", stroke: P.orange, "stroke-width": 4, transform: "rotate(-6 568 788)"}, svg);
  S.flap = el("path", {d: "", fill: P.wallShade, stroke: P.ink, "stroke-width": 2}, svg);
  el("circle", {cx: 540, cy: 638, r: 6, fill: P.orange, stroke: P.ink, "stroke-width": 1.8}, svg);
  // two neighbours on the sidewalk: one wears a SpaceX work badge, one does not
  S.W = person(svg, 286, NY, K, {skin: "#C9946E", skinShade: "#AC7A55", hair: "#3B2A1E", style: "side", jacket: P.night,
    jacketShade: P.nightShade, shirt: P.wall, cut: 330, badge: P.orange});
  S.N = person(svg, 794, NY, K, {skin: "#9A6446", skinShade: "#7F4F34", hair: "#211814", style: "curly", jacket: P.teal,
    jacketShade: P.tealShade, shirt: P.salt, cut: 330});
  words(KICK, HOOK);
}
function frame(t) {
  attr(S.towerLight, "fill", Math.sin(2 * Math.PI * t / 1.6) > 0 ? P.wall : P.nightShade);
  // one office light in city hall goes out late in the shot
  attr(S.wins[3], "fill", t > 2.6 ? P.mudShade : P.salt);
  // the bottom corner of the posted agreement lifts and drops in the gusts
  var lift = 0.5 + 0.5 * Math.sin(2 * Math.PI * t / 0.9) * (0.6 + 0.4 * Math.sin(2 * Math.PI * t / 3.1));
  var cx = 614 - 30 * lift, cy = 812 - 34 * lift;
  attr(S.flap, "d", "M614 770 L" + cx.toFixed(1) + " " + cy.toFixed(1) + " L572 812 Z");
  // on "vote" they turn to each other; the worker opens a hand toward the notice
  var look = Ease.io(seg(t, PEAK.vote - 0.35, PEAK.vote + 0.2));
  var g = Ease.io(seg(t, PEAK.vote - 0.2, PEAK.vote + 0.45));
  pose(S.W, t, {seed: 9, headR: 7 * look, headX: 6 * look, mouth: talk(t, PEAK.vote - 0.1, PEAK.vote + 1.2, 9) * 0.7,
    lU: 6, lF: -6 + 3 * wave(t, 2.8), rU: -6 - 6 * g, rF: 6 - 46 * g, rH: -20 * g, badgeR: 7 * wave(t, 1.7)});
  pose(S.N, t, {seed: 10, headR: -7 * look, headX: -6 * look, mouth: 0.12,
    lU: 6 + 2 * wave(t, 3.2), lF: -6, rU: -6, rF: 6 + 3 * wave(t, 2.6, 0.4)});
}
rig(12, build, frame);
"""

# ------------------------------------------------------------------ hero: the badge on the agreement
HERO = r"""
function build() {
  var svg = document.getElementById("art");
  el("rect", {x: 0, y: 0, width: 1080, height: 1350, fill: P.night}, svg);
  // the window at the back: the dark flat, the survey stakes, the tower and its light
  el("rect", {x: 0, y: 0, width: 1080, height: 700, fill: P.night}, svg);
  for (var i = 0; i < 40; i++) el("rect", {x: (30 + hash(i + 5) * 1020).toFixed(1), y: (40 + hash(i + 70) * 420).toFixed(1), width: 3, height: 3, fill: P.wallShade}, svg);
  el("path", {d: "M0 520 L1080 520 L1080 700 L0 700 Z", fill: P.salt, stroke: P.ink, "stroke-width": LW}, svg);
  el("path", {d: "M560 520 L1080 520 L1080 552 C900 546 720 540 560 534 Z", fill: P.teal, stroke: P.ink, "stroke-width": 2.4}, svg);
  el("path", {d: "M0 590 C300 578 700 596 1080 584 L1080 700 L0 700 Z", fill: P.saltShade}, svg);
  for (var k = 0; k < 11; k++) {
    var x = 120 + k * 52, y = 600 + (k % 3) * 8;
    el("path", {d: "M" + x + " " + y + " L" + x + " " + (y - 44), stroke: P.ink, "stroke-width": 3.5}, svg);
    el("path", {d: "M" + x + " " + (y - 44) + " l20 6 l-20 6 Z", fill: P.wall, stroke: P.ink, "stroke-width": 1.8}, svg);
  }
  el("path", {d: "M860 520 L868 170 L920 170 L928 520 Z", fill: P.nightShade, stroke: P.ink, "stroke-width": LW}, svg);
  var d = "";
  for (var yy = 186; yy < 510; yy += 30) d += "M864 " + yy + " L924 " + (yy + 30) + " M924 " + yy + " L864 " + (yy + 30) + " ";
  el("path", {d: d, stroke: P.mud, "stroke-width": 2.4, fill: "none"}, svg);
  el("circle", {cx: 894, cy: 156, r: 12, fill: P.wall, stroke: P.ink, "stroke-width": 2.4}, svg);
  el("path", {d: "M0 0 h1080 v700 h-1080 Z M360 0 v700 M720 0 v700", fill: "none", stroke: P.wallShade, "stroke-width": 18}, svg);
  el("rect", {x: 0, y: 700, width: 1080, height: 40, fill: P.wall, stroke: P.ink, "stroke-width": 2}, svg);
  // the desk, seen from above at an angle
  el("path", {d: "M0 740 L1080 740 L1080 1350 L0 1350 Z", fill: P.salt, stroke: P.ink, "stroke-width": LW}, svg);
  el("path", {d: "M0 800 H1080 M0 960 H1080 M0 1150 H1080", stroke: P.saltShade, "stroke-width": 6}, svg);
  // the agreement: a thick stack, the top sheet stamped
  el("path", {d: "M250 1278 L880 1278 L900 1300 L230 1300 Z", fill: P.mudShade}, svg);
  el("path", {d: "M290 836 L830 836 L880 1278 L240 1278 Z", fill: P.wallShade, stroke: P.ink, "stroke-width": LW, "stroke-linejoin": "round"}, svg);
  el("path", {d: "M300 820 L820 820 L868 1262 L252 1262 Z", fill: P.wall, stroke: P.ink, "stroke-width": LW, "stroke-linejoin": "round"}, svg);
  for (var r = 0; r < 9; r++) el("path", {d: "M" + (330 - r * 4) + " " + (872 + r * 34) + " H" + (700 + r * 4), stroke: P.wallShade, "stroke-width": 10}, svg);
  el("g", {transform: "rotate(-8 700 1150)"}, svg).innerHTML =
    '<rect x="580" y="1100" width="250" height="96" fill="none" stroke="' + P.orange + '" stroke-width="8"/>' +
    '<rect x="598" y="1118" width="214" height="60" fill="none" stroke="' + P.orange + '" stroke-width="3"/>' +
    '<path d="M616 1138 H794 M616 1160 H760" stroke="' + P.orange + '" stroke-width="9"/>';
  // the badge on its lanyard, dropped across the agreement
  el("path", {d: "M120 760 C200 900 300 940 420 960 C520 976 560 1010 560 1040", fill: "none", stroke: P.orange, "stroke-width": 16, "stroke-linecap": "round"}, svg);
  el("path", {d: "M80 790 C170 930 300 990 430 1004 C520 1014 552 1030 560 1040", fill: "none", stroke: P.orange, "stroke-width": 16, "stroke-linecap": "round"}, svg);
  el("path", {d: "M120 760 C200 900 300 940 420 960 M80 790 C170 930 300 990 430 1004", fill: "none", stroke: P.ink, "stroke-width": 2.4}, svg);
  var b = el("g", {transform: "rotate(12 560 1130)"}, svg);
  el("rect", {x: 548, y: 1030, width: 24, height: 26, rx: 4, fill: P.wallShade, stroke: P.ink, "stroke-width": 2.4}, b);
  el("rect", {x: 478, y: 1052, width: 164, height: 220, rx: 12, fill: P.wall, stroke: P.ink, "stroke-width": LW}, b);
  el("rect", {x: 500, y: 1080, width: 70, height: 84, fill: P.wallShade, stroke: P.ink, "stroke-width": 2.6}, b);
  el("circle", {cx: 535, cy: 1110, r: 18, fill: P.mud}, b);
  el("path", {d: "M507 1164 C512 1136 558 1136 563 1164 Z", fill: P.mud}, b);
  el("rect", {x: 584, y: 1088, width: 40, height: 10, fill: P.ink}, b);
  el("rect", {x: 584, y: 1108, width: 30, height: 10, fill: P.ink}, b);
  el("rect", {x: 500, y: 1186, width: 120, height: 22, fill: P.orange}, b);
  el("rect", {x: 500, y: 1222, width: 80, height: 10, fill: P.ink}, b);
  // the gavel resting on its block, its shadow on the desk
  el("ellipse", {cx: 880, cy: 1012, rx: 120, ry: 18, fill: P.saltShade}, svg);
  el("rect", {x: 790, y: 960, width: 170, height: 46, rx: 10, fill: P.mud, stroke: P.ink, "stroke-width": LW}, svg);
  el("path", {d: "M900 950 L1060 1110", stroke: P.ink, "stroke-width": 22, "stroke-linecap": "round"}, svg);
  el("path", {d: "M900 950 L1060 1110", stroke: P.mudShade, "stroke-width": 15, "stroke-linecap": "round"}, svg);
  el("g", {transform: "rotate(45 880 930)"}, svg).innerHTML =
    '<rect x="810" y="900" width="140" height="62" rx="12" fill="' + P.mud + '" stroke="' + P.ink + '" stroke-width="3.2"/>' +
    '<rect x="832" y="900" width="14" height="62" fill="' + P.mudShade + '"/><rect x="914" y="900" width="14" height="62" fill="' + P.mudShade + '"/>';
}
rig(4, build, function () {});
"""

SCENES = [S1, S2, S3, S4, S5, S6, S7]


def js_str(s):
    return json.dumps(s, ensure_ascii=False)


def main():
    for i, body in enumerate(SCENES, start=1):
        row = COPY[i - 1]
        scene = "var KICK = %s, HOOK = %s;\n%s\n%s" % (js_str(row["kicker"]), js_str(row["headline"]), CHAMBER, body)
        html = HEAD.format(title="Scene %d, velocity-2026-12-10-3" % i, lib=LIB, scene=scene)
        (OUT / ("scene-%02d.html" % i)).write_text(html)
    hero = "%s\n%s" % (CHAMBER, HERO)
    (OUT / "hero.html").write_text(HEAD.format(title="Hero, velocity-2026-12-10-3", lib=LIB, scene=hero))
    print("wrote", len(SCENES), "scenes and hero.html")


if __name__ == "__main__":
    main()
