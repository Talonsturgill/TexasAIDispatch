/* Shared drawing kit for velocity-2026-12-10-3 (Starbase). Flat printed look: flat fills, one
 * shade per colour, ink line work, no gradients, glow or blur. Deterministic: no Math.random,
 * no clock. Everything is SVG so lettering is set by the computer. */
var NS = null;  // the inline <svg id="art"> is in the SVG namespace; read it from there
var P = {
  ink: "#16181D",
  night: "#1E2B3B", nightShade: "#17212E",
  wall: "#E9E4D3", wallShade: "#CFC8B2",
  salt: "#D6C6A0", saltShade: "#BBA97F",
  mud: "#8A7859", mudShade: "#6E5F46",
  teal: "#3D6B69", tealShade: "#2F5654",
  orange: "#E4622B", orangeShade: "#B94C20"
};
var LW = 3.2; // ink line weight

function el(tag, attrs, parent) {
  if (!NS) NS = document.getElementById("art").namespaceURI;
  var n = document.createElementNS(NS, tag);
  if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
}
function txt(parent, x, y, s, attrs) {
  var t = el("text", Object.assign({x: x, y: y}, attrs || {}), parent);
  t.textContent = s;
  return t;
}
function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
function seg(t, a, b) { return clamp01((t - a) / (b - a)); }
var Ease = {
  out: function (x) { x = clamp01(x); return 1 - Math.pow(1 - x, 3); },
  inn: function (x) { x = clamp01(x); return x * x * x; },
  io: function (x) { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
  back: function (x) { x = clamp01(x); var c = 1.70158, c3 = c + 1; return 1 + c3 * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); },
  // a sine bump that rises and falls smoothly: 0 at a, 1 at the middle, 0 at b
  bump: function (t, a, b) { var x = clamp01((t - a) / (b - a)); return Math.sin(Math.PI * x); }
};
function wave(t, period, phase) { return Math.sin(2 * Math.PI * (t / period + (phase || 0))); }
function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function attr(n, k, v) { n.setAttribute(k, v); }
function tr(n, x, y, r, sx, sy) {
  var s = "translate(" + x.toFixed(2) + " " + y.toFixed(2) + ")";
  if (r) s += " rotate(" + r.toFixed(2) + ")";
  if (sx !== undefined) s += " scale(" + sx.toFixed(4) + " " + (sy === undefined ? sx : sy).toFixed(4) + ")";
  n.setAttribute("transform", s);
}

/* Blink: eyelids close for 0.14 s at the listed times, each person on their own beat. */
function blinkAt(t, offs) {
  var period = 3.6 + offs * 0.7, ph = (t + offs * 1.3) % period;
  return ph < 0.14 ? 1 - Ease.bump(ph, 0, 0.14) : 1;
}
/* A talking mouth: opens on syllables while speaking between a and b. */
function talk(t, a, b, seed) {
  if (t < a || t > b) return 0.15;
  var s = Math.abs(Math.sin((t - a) * 11.3 + seed)) * 0.65 + Math.abs(Math.sin((t - a) * 6.1 + seed * 2)) * 0.35;
  return 0.2 + 0.8 * s;
}

/* A person from the chest up, facing us. Local origin is the base of the neck. Scale 1 means a
 * head about 88 px tall. Returns the parts the scene moves. o = {skin, skinShade, hair, style,
 * jacket, jacketShade, shirt, tie, glasses, badge, beard} */
function person(parent, x, y, s, o) {
  var g = el("g", {}, parent); tr(g, x, y, 0, s);
  var body = el("g", {}, g);
  // torso
  var cut = o.cut || 230, wc = (92 + 12 * cut / 230).toFixed(1);
  el("path", {d: "M-92 18 C-88 -4 -60 -14 -30 -16 L30 -16 C60 -14 88 -4 92 18 L" + wc + " " + cut + " L-" + wc + " " + cut + " Z",
    fill: o.jacket, stroke: P.ink, "stroke-width": LW, "stroke-linejoin": "round"}, body);
  el("path", {d: "M-26 -16 L0 44 L26 -16 Z", fill: o.shirt, stroke: P.ink, "stroke-width": LW, "stroke-linejoin": "round"}, body);
  if (o.tie) el("path", {d: "M-7 -8 L7 -8 L10 40 L0 56 L-10 40 Z", fill: o.tie, stroke: P.ink, "stroke-width": 2.4}, body);
  el("path", {d: "M-30 -16 L-6 40 L-40 22 Z M30 -16 L6 40 L40 22 Z", fill: o.jacketShade, stroke: P.ink, "stroke-width": 2.4, "stroke-linejoin": "round"}, body);
  // neck
  el("path", {d: "M-15 -46 L15 -46 L17 -12 C8 -4 -8 -4 -17 -12 Z", fill: o.skinShade, stroke: P.ink, "stroke-width": LW}, body);
  // badge on a lanyard
  var badge = null;
  if (o.badge) {
    var bd = o.badgeDrop === undefined ? 88 : o.badgeDrop;
    badge = el("g", {}, body); tr(badge, 0, -12, 0);
    el("path", {d: "M-22 0 L-6 " + (bd + 4) + " M22 0 L6 " + (bd + 4), stroke: o.badge, "stroke-width": 7, fill: "none", "stroke-linecap": "round"}, badge);
    var bg = el("g", {transform: "translate(0 " + (bd - 88) + ")"}, badge);
    el("rect", {x: -26, y: 88, width: 52, height: 70, rx: 5, fill: P.wall, stroke: P.ink, "stroke-width": LW}, bg);
    el("rect", {x: -18, y: 98, width: 22, height: 26, fill: P.wallShade, stroke: P.ink, "stroke-width": 2}, bg);
    el("rect", {x: 8, y: 101, width: 12, height: 4, fill: P.ink}, bg);
    el("rect", {x: 8, y: 110, width: 10, height: 4, fill: P.ink}, bg);
    el("rect", {x: -18, y: 132, width: 36, height: 8, fill: o.badge}, bg);
    el("rect", {x: -18, y: 145, width: 26, height: 4, fill: P.ink}, bg);
  }
  // head
  var head = el("g", {}, g); tr(head, 0, -92, 0);
  el("ellipse", {cx: -38, cy: 4, rx: 9, ry: 13, fill: o.skinShade, stroke: P.ink, "stroke-width": 2.6}, head);
  el("ellipse", {cx: 38, cy: 4, rx: 9, ry: 13, fill: o.skinShade, stroke: P.ink, "stroke-width": 2.6}, head);
  el("path", {d: "M-37 -10 C-37 -46 -20 -56 0 -56 C20 -56 37 -46 37 -10 L35 16 C32 38 16 50 0 50 C-16 50 -32 38 -35 16 Z",
    fill: o.skin, stroke: P.ink, "stroke-width": LW, "stroke-linejoin": "round"}, head);
  if (o.beard) el("path", {d: "M-35 10 C-30 44 -14 54 0 54 C14 54 30 44 35 10 C26 24 16 30 0 30 C-16 30 -26 24 -35 10 Z",
    fill: o.hair, stroke: P.ink, "stroke-width": 2.4}, head);
  hairFor(head, o);
  // brows, nose
  el("path", {d: "M-22 -16 L-7 -18 M7 -18 L22 -16", stroke: P.ink, "stroke-width": 3.4, "stroke-linecap": "round"}, head);
  el("path", {d: "M0 -4 L-4 12 L3 13", stroke: P.ink, "stroke-width": 2.4, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round"}, head);
  var eyeL = el("ellipse", {cx: -14, cy: -5, rx: 4.2, ry: 5.2, fill: P.ink}, head);
  var eyeR = el("ellipse", {cx: 14, cy: -5, rx: 4.2, ry: 5.2, fill: P.ink}, head);
  if (o.glasses) el("path", {d: "M-27 -12 h22 v15 h-22 Z M5 -12 h22 v15 h-22 Z M-5 -7 h10", stroke: P.ink, "stroke-width": 2.6, fill: "none"}, head);
  var mouth = el("ellipse", {cx: 0, cy: 26, rx: 10, ry: 2, fill: "#5A2A27", stroke: P.ink, "stroke-width": 2}, head);
  // arms: shoulder groups at +-84, 16; each has an upper arm and a forearm with a hand
  function arm(side) {
    var sh = el("g", {}, g); tr(sh, side * 80, 14, 0);
    el("path", {d: "M-19 0 C-21 40 -20 70 -16 100 L16 100 C20 70 21 40 19 0 C12 -10 -12 -10 -19 0 Z",
      fill: o.jacket, stroke: P.ink, "stroke-width": LW, "stroke-linejoin": "round"}, sh);
    var el2 = el("g", {}, sh); tr(el2, 0, 96, 0);
    el("path", {d: "M-16 0 L-14 86 L14 86 L16 0 Z", fill: o.jacket, stroke: P.ink, "stroke-width": LW, "stroke-linejoin": "round"}, el2);
    el("rect", {x: -13, y: 80, width: 26, height: 10, fill: o.shirt, stroke: P.ink, "stroke-width": 2}, el2);
    var hand = el("g", {}, el2); tr(hand, 0, 98, 0);
    el("path", {d: "M-14 -8 C-16 8 -12 22 0 24 C12 22 16 8 14 -8 Z", fill: o.skin, stroke: P.ink, "stroke-width": 2.6, "stroke-linejoin": "round"}, hand);
    el("path", {d: "M-6 18 L-6 6 M2 20 L2 7", stroke: P.ink, "stroke-width": 1.8}, hand);
    return {sh: sh, el: el2, hand: hand, side: side};
  }
  var L = arm(-1), R = arm(1);
  return {g: g, x: x, y: y, s: s, body: body, head: head, eyeL: eyeL, eyeR: eyeR, mouth: mouth, L: L, R: R, badge: badge};
}
function hairFor(head, o) {
  var st = {fill: o.hair, stroke: P.ink, "stroke-width": 2.6, "stroke-linejoin": "round"};
  if (o.style === "short") el("path", Object.assign({d: "M-38 -8 C-42 -50 -18 -64 2 -62 C26 -62 42 -48 38 -8 C34 -26 24 -36 6 -38 C-10 -34 -26 -30 -38 -8 Z"}, st), head);
  else if (o.style === "bun") {
    el("circle", Object.assign({cx: 0, cy: -66, r: 18}, st), head);
    el("path", Object.assign({d: "M-38 0 C-44 -50 -20 -62 0 -62 C22 -62 44 -50 38 0 C36 -24 28 -40 0 -42 C-28 -40 -36 -24 -38 0 Z"}, st), head);
  } else if (o.style === "long") el("path", Object.assign({d: "M-40 40 C-50 -10 -40 -62 0 -62 C40 -62 50 -10 40 40 L30 40 C34 0 30 -30 4 -40 C-16 -30 -32 -18 -32 6 L-30 40 Z"}, st), head);
  else if (o.style === "bald") el("path", Object.assign({d: "M-38 -4 C-40 -16 -36 -24 -33 -26 L-32 4 Z M38 -4 C40 -16 36 -24 33 -26 L32 4 Z"}, st), head);
  else if (o.style === "curly") {
    var d = "";
    for (var i = 0; i < 9; i++) { var a = Math.PI * (1.05 + i * 0.112); d += "M" + (Math.cos(a) * 34).toFixed(1) + " " + (Math.sin(a) * 40 - 14).toFixed(1) + " m-14 0 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0 "; }
    el("path", Object.assign({d: d}, st), head);
  } else if (o.style === "side") el("path", Object.assign({d: "M-38 -2 C-42 -52 -14 -64 8 -62 C30 -60 42 -44 38 -6 C30 -30 10 -40 -14 -44 C-22 -30 -30 -18 -38 -2 Z"}, st), head);
}
/* Pose a person at time t. arm angles in degrees (positive swings the forearm toward the body). */
function pose(p, t, o) {
  var breath = 1 + 0.008 * wave(t, 3.1, o.seed || 0);
  tr(p.body, 0, 0, 0, 1, breath);
  var b = blinkAt(t, o.seed || 0);
  attr(p.eyeL, "ry", (5.2 * b + 0.6).toFixed(2));
  attr(p.eyeR, "ry", (5.2 * b + 0.6).toFixed(2));
  attr(p.mouth, "ry", (1.6 + 7 * (o.mouth || 0)).toFixed(2));
  tr(p.head, (o.headX || 0), -92 + (o.headY || 0) - 92 * (breath - 1), o.headR || 0);
  tr(p.L.sh, -80, 14, o.lU || 0); tr(p.L.el, 0, 96, o.lF || 0); tr(p.L.hand, 0, 98, o.lH || 0);
  tr(p.R.sh, 80, 14, o.rU || 0); tr(p.R.el, 0, 96, o.rF || 0); tr(p.R.hand, 0, 98, o.rH || 0);
  if (p.badge) tr(p.badge, 0, -12, o.badgeR || 0);
}

/* Forward kinematics: where a point `reach` px along the hand's axis lands, in scene pixels. */
function fkArm(p, side, aU, aF, aH, reach) {
  function rot(a, v) { var r = a * Math.PI / 180; return [v[0] * Math.cos(r) - v[1] * Math.sin(r), v[0] * Math.sin(r) + v[1] * Math.cos(r)]; }
  var e = rot(aU, [0, 96]), h = rot(aU + aF, [0, 98]), g = rot(aU + aF + aH, [0, reach]);
  return [p.x + p.s * (side * 80 + e[0] + h[0] + g[0]), p.y + p.s * (14 + e[1] + h[1] + g[1])];
}

/* The label chip "CLAIM · PER SOURCE", kept on the plate. Shrinks its own type to fit 720 px. */
function chip(svg, claim, source, x, y) {
  var g = el("g", {class: "lbl"}, svg);
  var bg = el("rect", {x: x, y: y, height: 64, width: 100, fill: P.nightShade, stroke: P.wall, "stroke-width": 2.5}, g);
  var t = el("text", {x: x + 18, y: y + 46, fill: P.wall, "font-family": "Archivo", "font-weight": 800,
    "font-stretch": "64%", "font-size": 44, "letter-spacing": "0.5"}, g);
  var a = el("tspan", {}, t); a.textContent = claim;
  var b = el("tspan", {fill: P.salt}, t); b.textContent = " · PER " + source;
  var size = 44;
  while (t.getComputedTextLength() > 684 && size > 36) { size -= 1; attr(t, "font-size", size); }
  attr(bg, "width", (t.getComputedTextLength() + 36).toFixed(1));
  return g;
}

/* The words for the still. The Reel hides .kick and .hook and sets them itself. */
function words(kicker, headline) {
  var k = document.createElement("div"); k.className = "kick"; k.textContent = kicker; document.body.appendChild(k);
  var h = document.createElement("div"); h.className = "hook"; h.textContent = headline; document.body.appendChild(h);
}

/* The house harness: build once, draw frame 0, then hand window.txMotion to the renderer. */
function rig(seconds, build, frame) {
  window.renderReady = (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () {
    build();
    frame(0);
  });
  window.txMotion = {
    seconds: seconds,
    frame: async function (t, opts) {
      if (opts && opts.words === false) {
        var hide = document.querySelectorAll(".kick, .hook");
        for (var i = 0; i < hide.length; i++) hide[i].style.visibility = "hidden";
      }
      frame(t);
    }
  };
}
