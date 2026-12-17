import React from 'react';

/**
 * HANDS THAT HOLD A THING, FROM THE HOLDER'S OWN EYES (December 17th, 2026).
 *
 * A point of view shot of someone holding a tablet or a phone shows their forearms rising from under the
 * lens to the device, a sleeve on each, and two hands gripping it: thumbs over the bezel, fingertips
 * curled round its side edges, the heel of each palm under its bottom corners. Episodes drew this by hand
 * every night, and the hand-drawn version kept coming out as flat orange tubes ending in mitten blobs,
 * hung on the frame's edge with no body behind them: "floating arms" at s1-o and s10-b on December 17th
 * and "operator arms float in from frame edge" before it.
 *
 * This is the one way the engine draws it. The device's box on the frame is the only input: the arms'
 * roots are a pair of shoulders under the lens (always below the frame's bottom edge, so every arm joins
 * a body the camera is), the elbows sit off frame at the body's sides, and each forearm runs from there to
 * a wrist under one of the device's bottom corners. Every arm is a sleeve with a cuff, then a forearm that
 * narrows to the wrist, then a hand with a palm, a jointed thumb with its nail and four fingertips, all
 * shaded for volume. scripts/engine_lint.py refuses an episode that draws its own arms or hands, and
 * video-engine/tests/drawn_defects.mjs measures this drawing.
 */

export type Grip = {left: number; right: number; top: number; bottom: number};
type Pt = [number, number];

export const FRAME_W = 1080, FRAME_H = 1920;

export type PovArm = {
  side: -1 | 1;
  /** the shoulder under the lens: below the frame, where the body is */
  shoulder: Pt;
  elbow: Pt;
  wrist: Pt;
  /** the forearm's width at the elbow and at the wrist, px */
  wElbow: number; wWrist: number;
  /** where the sleeve ends and the cuff sits, as a share of elbow to wrist */
  cuffAt: number;
  palm: Pt[];
  thumb: {base: Pt; knuckle: Pt; tip: Pt; width: number};
  fingertips: Pt[];
};

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const along = (a: Pt, b: Pt, k: number): Pt => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

/**
 * The two arms for a device whose box on the frame is `g`. `tap` (0..1) lifts the right thumb onto the
 * glass. The geometry is what the drawing draws, so a test can measure it.
 */
export const povArms = (g: Grip, tap = 0): PovArm[] => {
  const devW = Math.max(120, g.right - g.left);
  const k = Math.min(1.25, Math.max(0.45, devW / 900));        // hands scale with the device
  const cx = (g.left + g.right) / 2;
  return ([-1, 1] as const).map((side) => {
    const corner: Pt = [side < 0 ? g.left : g.right, g.bottom];
    // the elbows are tucked in by the body, under the lens: each forearm rises out of the frame's bottom
    // on a slant up and out to its hand, never a post standing at the frame's edge
    const shoulder: Pt = [cx + side * 260 * Math.max(0.8, k), FRAME_H + 620];
    const elbow: Pt = [cx + side * Math.max(devW * 0.24, 150 * k), Math.max(FRAME_H + 140, g.bottom + 640 * k)];
    // the wrist sits under the corner, a little in from it: the heel of the hand takes the corner
    const wrist: Pt = [corner[0] - side * 64 * k, g.bottom + 104 * k];
    const inward = -side;
    const X = (dx: number) => corner[0] + inward * dx * k;
    const Y = (dy: number) => g.bottom + dy * k;
    // what the lens sees of a hand gripping a device: the palm and fingers are behind it, so the hand on
    // this side of it is the heel under the bottom edge, the hand's outer edge up the device's side, and
    // the mound at the thumb's root on the bezel. Outer edge first, round to the wrist's inner side.
    const palm: Pt[] = [
      [wrist[0] - inward * 54 * k, wrist[1] + 10 * k], [X(-30), Y(40)], [X(-28), Y(-96)], [X(-12), Y(-178)],
      [X(26), Y(-168)], [X(48), Y(-112)], [X(96), Y(-60)], [X(150), Y(-6)], [X(140), Y(48)],
      [wrist[0] + inward * 56 * k, wrist[1] + 14 * k],
    ];
    // the thumb lies over the bezel from that mound, up and in, in two joints; a tap lifts the right one
    const base: Pt = [X(70), Y(-74)];
    const reach = side > 0 ? tap : 0;
    const knuckle: Pt = [base[0] + inward * 54 * k, base[1] - 50 * k];
    const tip: Pt = [knuckle[0] + inward * (50 + 18 * reach) * k, knuckle[1] - (44 + 26 * reach) * k];
    // four fingertips curl round the device's outer edge, stepping up it
    const fingertips: Pt[] = [0, 1, 2, 3].map((i) => [corner[0] + inward * 10 * k, g.bottom - (70 + i * 44) * k]);
    return {side, shoulder, elbow, wrist, wElbow: 176 * k, wWrist: 104 * k, cuffAt: 0.5, palm,
      thumb: {base, knuckle, tip, width: 58 * k}, fingertips};
  });
};

/** A tapered limb as a closed outline from a (width wa) to b (width wb), with rounded ends. */
const limb = (a: Pt, b: Pt, wa: number, wb: number) => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / L, ny = dx / L;
  const p1: Pt = [a[0] + (nx * wa) / 2, a[1] + (ny * wa) / 2], p2: Pt = [b[0] + (nx * wb) / 2, b[1] + (ny * wb) / 2];
  const p3: Pt = [b[0] - (nx * wb) / 2, b[1] - (ny * wb) / 2], p4: Pt = [a[0] - (nx * wa) / 2, a[1] - (ny * wa) / 2];
  // a forearm swells over the muscle a third of the way from the elbow
  const sw = (wa - wb) * 0.18;
  const m1: Pt = [lerp(p1[0], p2[0], 0.33) + nx * sw, lerp(p1[1], p2[1], 0.33) + ny * sw];
  const m2: Pt = [lerp(p4[0], p3[0], 0.33) - nx * sw, lerp(p4[1], p3[1], 0.33) - ny * sw];
  const f = (p: Pt) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  return `M${f(p1)} Q${f(m1)} ${f(p2)} Q${f(b)} ${f(p3)} Q${f(m2)} ${f(p4)} Q${f(a)} ${f(p1)} Z`;
};

/** A closed curve through the points, rounded at each one (midpoint quadratic smoothing). */
const smooth = (pts: Pt[]) => {
  const n = pts.length;
  const mid = (i: number): Pt => along(pts[i % n], pts[(i + 1) % n], 0.5);
  const f = (p: Pt) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  let d = `M${f(mid(0))}`;
  for (let i = 1; i <= n; i++) d += ` Q${f(pts[i % n])} ${f(mid(i))}`;
  return `${d} Z`;
};

const mixHex = (a: string, b: string, k: number) => {
  const pa = a.replace('#', ''), pb = b.replace('#', '');
  const ch = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16);
  const c = [0, 2, 4].map((i) => Math.round(ch(pa, i) * (1 - k) + ch(pb, i) * k));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

/**
 * The drawing. Draw the device first and this over it: the thumbs lie on the bezel and the fingertips
 * curl over its side edges. Colours: `skin`, `sleeve` (the garment), `ink` (line work, the film's ink).
 */
export const PovHands: React.FC<{grip: Grip; skin?: string; sleeve?: string; ink?: string; tap?: number; id?: string}> =
  ({grip, skin = '#8a5a3c', sleeve = '#5b6f86', ink = '#1b2330', tap = 0, id = 'pov'}) => {
    const arms = povArms(grip, tap);
    const skinLt = mixHex(skin, '#ffffff', 0.18), skinDk = mixHex(skin, ink, 0.35);
    const slLt = mixHex(sleeve, '#ffffff', 0.16), slDk = mixHex(sleeve, ink, 0.42);
    const cuff = mixHex(sleeve, ink, 0.25);
    const line = mixHex(ink, skin, 0.15);
    return (
      <g data-pov-hands="1">
        <defs>
          {arms.map((a) => (
            <React.Fragment key={a.side}>
              <linearGradient id={`${id}-sl${a.side}`} gradientUnits="userSpaceOnUse"
                x1={a.elbow[0] - a.side * 90} y1={a.elbow[1]} x2={a.elbow[0] + a.side * 90} y2={a.elbow[1]}>
                <stop offset="0" stopColor={a.side < 0 ? slLt : slDk} /><stop offset="0.55" stopColor={sleeve} />
                <stop offset="1" stopColor={a.side < 0 ? slDk : slLt} />
              </linearGradient>
              <linearGradient id={`${id}-sk${a.side}`} gradientUnits="userSpaceOnUse"
                x1={a.wrist[0] - 60} y1={a.wrist[1]} x2={a.wrist[0] + 60} y2={a.wrist[1]}>
                <stop offset="0" stopColor={a.side < 0 ? skinLt : skinDk} /><stop offset="0.5" stopColor={skin} />
                <stop offset="1" stopColor={a.side < 0 ? skinDk : skinLt} />
              </linearGradient>
            </React.Fragment>
          ))}
        </defs>
        {arms.map((a) => {
          const cuffP = along(a.elbow, a.wrist, a.cuffAt);
          const wCuff = lerp(a.wElbow, a.wWrist, a.cuffAt);
          const tw = a.thumb.width;
          return (
            <g key={a.side} data-arm={a.side}>
              {/* the forearm from the elbow (off frame, at the body's side) to the wrist */}
              <path data-part="forearm" d={limb(a.elbow, a.wrist, a.wElbow * 0.86, a.wWrist)} fill={`url(#${id}-sk${a.side})`}
                stroke={line} strokeWidth={4} />
              {/* the tendon line toward the wrist */}
              <path d={`M${along(cuffP, a.wrist, 0.2).join(' ')} L${along(cuffP, a.wrist, 0.9).join(' ')}`} stroke={skinDk}
                strokeWidth={3} opacity={0.45} fill="none" />
              {/* the sleeve over it, then its cuff */}
              <path data-part="sleeve" d={limb([a.elbow[0], a.elbow[1] + 120], cuffP, a.wElbow + 18, wCuff + 14)}
                fill={`url(#${id}-sl${a.side})`} stroke={ink} strokeWidth={5} />
              <path data-part="cuff" d={limb(along(a.elbow, a.wrist, a.cuffAt - 0.05), cuffP, wCuff + 18, wCuff + 14)}
                fill={cuff} stroke={ink} strokeWidth={5} />
              {/* four fingertips curled round the device's outer edge, behind the hand's edge */}
              {a.fingertips.map((f, i) => (
                <g key={i} data-part="finger">
                  <path d={`M${f[0] - a.side * 30} ${f[1]} L${f[0] + a.side * 6} ${f[1]}`} stroke={line} strokeWidth={42}
                    strokeLinecap="round" fill="none" />
                  <path d={`M${f[0] - a.side * 30} ${f[1]} L${f[0] + a.side * 6} ${f[1]}`} stroke={skin} strokeWidth={34}
                    strokeLinecap="round" fill="none" />
                </g>
              ))}
              {/* the palm, its heel under the device's corner */}
              <path data-part="palm" d={smooth(a.palm)}
                fill={`url(#${id}-sk${a.side})`} stroke={line} strokeWidth={4} strokeLinejoin="round" />
              {/* the thumb over the bezel: two joints, rounded, a crease and a nail */}
              <g data-part="thumb">
                <path d={`M${a.thumb.base.join(' ')} L${a.thumb.knuckle.join(' ')} L${a.thumb.tip.join(' ')}`} stroke={line}
                  strokeWidth={tw + 8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <path d={`M${a.thumb.base.join(' ')} L${a.thumb.knuckle.join(' ')}`} stroke={skin} strokeWidth={tw}
                  strokeLinecap="round" fill="none" />
                <path d={`M${a.thumb.knuckle.join(' ')} L${a.thumb.tip.join(' ')}`} stroke={skinLt} strokeWidth={tw * 0.88}
                  strokeLinecap="round" fill="none" />
                <ellipse cx={lerp(a.thumb.knuckle[0], a.thumb.tip[0], 0.78)} cy={lerp(a.thumb.knuckle[1], a.thumb.tip[1], 0.78)}
                  rx={tw * 0.24} ry={tw * 0.3} fill={mixHex(skin, '#f3d9c8', 0.5)} stroke={skinDk} strokeWidth={2}
                  transform={`rotate(${(Math.atan2(a.thumb.tip[1] - a.thumb.knuckle[1], a.thumb.tip[0] - a.thumb.knuckle[0]) * 180) / Math.PI + 90} ${lerp(a.thumb.knuckle[0], a.thumb.tip[0], 0.78)} ${lerp(a.thumb.knuckle[1], a.thumb.tip[1], 0.78)})`} />
                <path d={`M${a.thumb.knuckle[0] - tw * 0.28} ${a.thumb.knuckle[1] + 4} q ${tw * 0.28} -8 ${tw * 0.56} 0`} stroke={skinDk}
                  strokeWidth={3} fill="none" />
              </g>
            </g>
          );
        })}
      </g>
    );
  };
