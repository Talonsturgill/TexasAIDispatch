import React from 'react';
import {clamp01, lerp, mix, rgba, type Paint} from '../2026-12-07/parts';

/**
 * porch-legs-1216 parts: the four legged box, drawn flat in look v3. A boxy blue cargo body on four
 * jointed legs, each ending in a wheel (claims c7, c8). No face, no eyes, no lights that read as eyes: it
 * acts through its legs (a crouch, a leg that folds and lifts its wheel, a pause at a step) and through the
 * kraft package riding on its back. Colour jobs: accent blue is the robot, accent2 kraft is the package.
 */

export type Pt = [number, number];

/** two bone IK: the knee between a hip and a foot, bent toward `side` (+1 or -1). */
export const knee = (h: Pt, f: Pt, a: number, b: number, side: number): Pt => {
  const dx = f[0] - h[0];
  const dy = f[1] - h[1];
  const d = Math.max(1, Math.min(a + b - 1, Math.hypot(dx, dy)));
  const ang = Math.atan2(dy, dx);
  const cosA = (a * a + d * d - b * b) / (2 * a * d);
  const off = Math.acos(Math.max(-1, Math.min(1, cosA))) * side;
  return [h[0] + a * Math.cos(ang + off), h[1] + a * Math.sin(ang + off)];
};

const Leg: React.FC<{P: Paint; hip: Pt; foot: Pt; side: number; far?: boolean; spin: number; wheelR: number; len: number}> =
  ({P, hip, foot, side, far, spin, wheelR, len}) => {
    const {p} = P;
    const k = knee(hip, foot, len, len, side);
    const leg = far ? mix(P.robotDark, p.shade, 0.45) : P.robotDark;
    const blue = far ? mix(p.accent, p.shade, 0.5) : p.accent;
    return (
      <g>
        <path d={`M${hip[0]} ${hip[1]} L${k[0]} ${k[1]} L${foot[0]} ${foot[1]}`} fill="none" stroke={p.ink} strokeWidth={30}
          strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M${hip[0]} ${hip[1]} L${k[0]} ${k[1]} L${foot[0]} ${foot[1]}`} fill="none" stroke={leg} strokeWidth={20}
          strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={k[0]} cy={k[1]} r={15} fill={blue} stroke={p.ink} strokeWidth={4} />
        <circle cx={hip[0]} cy={hip[1]} r={14} fill={blue} stroke={p.ink} strokeWidth={4} />
        <g transform={`translate(${foot[0]} ${foot[1]}) rotate(${spin})`}>
          <circle r={wheelR} fill={far ? mix(p.ink, p.shade, 0.4) : p.ink} />
          <circle r={wheelR * 0.55} fill={far ? mix(P.robotDark, p.shade, 0.4) : mix(p.shade, p.paper, 0.15)} stroke={p.ink} strokeWidth={3} />
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M0 0 L${wheelR * 0.5 * Math.cos((i * 2 * Math.PI) / 3)} ${wheelR * 0.5 * Math.sin((i * 2 * Math.PI) / 3)}`}
              stroke={p.ink} strokeWidth={4} />
          ))}
        </g>
      </g>
    );
  };

/** The kraft package with its tape seam and a shipping label. */
export const Package: React.FC<{P: Paint; w: number; h: number; tilt?: number; x?: number; y?: number}> =
  ({P, w, h, tilt = 0, x = 0, y = 0}) => {
    const {p} = P;
    const kraft = p.accent2;
    return (
      <g transform={`translate(${x} ${y}) rotate(${tilt} ${-w / 2} 0)`}>
        <rect x={-w / 2} y={-h} width={w} height={h} fill={kraft} stroke={p.ink} strokeWidth={5} />
        <rect x={w * 0.18} y={-h} width={w * 0.32} height={h} fill={mix(kraft, p.shade, 0.35)} />
        <rect x={-w / 2} y={-h} width={w} height={h} fill="none" stroke={p.ink} strokeWidth={5} />
        <rect x={-w * 0.08} y={-h} width={w * 0.16} height={h} fill={mix(kraft, p.paper, 0.35)} opacity={0.8} />
        <rect x={-w * 0.42} y={-h * 0.72} width={w * 0.28} height={h * 0.34} fill={p.paper} stroke={p.ink} strokeWidth={3} />
        <path d={`M${-w * 0.38} ${-h * 0.62} h${w * 0.2} M${-w * 0.38} ${-h * 0.5} h${w * 0.14}`} stroke={p.ink} strokeWidth={3} />
      </g>
    );
  };

/**
 * The robot in side profile. (x, y) is the ground under the body's middle. `feet` lifts each leg's wheel
 * off the ground (front near, rear near, front far, rear far), in units; `reach` moves a foot forward.
 * `crouch` lowers the body; `spin` turns the wheels (degrees); `box` carries the package (tilt in degrees).
 */
export const RobotSide: React.FC<{P: Paint; x: number; y: number; s?: number; dir?: 1 | -1; feet?: number[];
  reach?: number[]; crouch?: number; spin?: number; box?: number | null; bodyLift?: number}> =
  ({P, x, y, s = 1, dir = 1, feet = [0, 0, 0, 0], reach = [0, 0, 0, 0], crouch = 0, spin = 0, box = 0, bodyLift = 0}) => {
    const {p} = P;
    const by = -250 + crouch * 60 - bodyLift;
    const len = 90;
    const wheelR = 34;
    const legs: {hip: Pt; foot: Pt; side: number; far: boolean}[] = [
      {hip: [-95, by + 58], foot: [-120 + reach[3], -wheelR - feet[3]], side: 1, far: true},
      {hip: [125, by + 58], foot: [150 + reach[2], -wheelR - feet[2]], side: -1, far: true},
    ];
    const near: {hip: Pt; foot: Pt; side: number; far: boolean}[] = [
      {hip: [-115, by + 62], foot: [-140 + reach[1], -wheelR - feet[1]], side: 1, far: false},
      {hip: [105, by + 62], foot: [130 + reach[0], -wheelR - feet[0]], side: -1, far: false},
    ];
    const body = mix(p.accent, p.paper, 0.06);
    const bodySh = mix(p.accent, p.shade, 0.45);
    return (
      <g transform={`translate(${x} ${y}) scale(${s * dir} ${s})`}>
        <ellipse cx={10} cy={2} rx={210} ry={16} fill={rgba(p.ink, 0.28)} />
        {legs.map((l, i) => <Leg key={`f${i}`} P={P} hip={l.hip} foot={l.foot} side={l.side} far spin={spin} wheelR={wheelR} len={len} />)}
        <g>
          <rect x={-165} y={by - 120} width={330} height={150} rx={22} fill={body} stroke={p.ink} strokeWidth={6} />
          <path d={`M-165 ${by - 10} L165 ${by - 10} L165 ${by + 8} Q165 ${by + 30} 143 ${by + 30} L-143 ${by + 30} Q-165 ${by + 30} -165 ${by + 8} Z`}
            fill={bodySh} />
          <rect x={-165} y={by - 120} width={330} height={150} rx={22} fill="none" stroke={p.ink} strokeWidth={6} />
          <path d={`M-140 ${by - 96} L140 ${by - 96}`} stroke={rgba(p.paper, 0.55)} strokeWidth={6} strokeLinecap="round" />
          <path d={`M-30 ${by - 120} L-30 ${by + 28}`} stroke={rgba(p.ink, 0.5)} strokeWidth={4} />
          <rect x={60} y={by - 70} width={70} height={34} rx={6} fill={mix(p.ink, p.shade, 0.3)} stroke={p.ink} strokeWidth={3} />
        </g>
        {near.map((l, i) => <Leg key={`n${i}`} P={P} hip={l.hip} foot={l.foot} side={l.side} far={false} spin={spin} wheelR={wheelR} len={len} />)}
        {box !== null && <Package P={P} w={190} h={120} tilt={box} x={-10} y={by - 120} />}
      </g>
    );
  };

/**
 * The robot head on, climbing toward the doorbell camera. (x, y) is the ground under its front wheels.
 * lift[0], lift[1] raise the front left and right wheels; `rise` lifts the body; `crouch` lowers it.
 */
export const RobotFront: React.FC<{P: Paint; x: number; y: number; s?: number; lift?: [number, number];
  rearLift?: number; crouch?: number; box?: number | null; rise?: number}> =
  ({P, x, y, s = 1, lift = [0, 0], rearLift = 0, crouch = 0, box = 0, rise = 0}) => {
    const {p} = P;
    const by = -200 + crouch * 50 - rise;
    const wheel = (cx: number, cy: number, far: boolean) => (
      <g>
        <rect x={cx - 19} y={cy - 40} width={38} height={80} rx={16} fill={far ? mix(p.ink, p.shade, 0.4) : p.ink} />
        <rect x={cx - 8} y={cy - 26} width={16} height={52} rx={6} fill={mix(p.shade, p.paper, far ? 0.0 : 0.15)} />
      </g>
    );
    const leg = (hip: Pt, foot: Pt, side: number, far: boolean) => {
      const k = knee(hip, foot, 92, 92, side);
      const c = far ? mix(P.robotDark, p.shade, 0.45) : P.robotDark;
      return (
        <g>
          <path d={`M${hip[0]} ${hip[1]} L${k[0]} ${k[1]} L${foot[0]} ${foot[1]}`} fill="none" stroke={p.ink} strokeWidth={32}
            strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M${hip[0]} ${hip[1]} L${k[0]} ${k[1]} L${foot[0]} ${foot[1]}`} fill="none" stroke={c} strokeWidth={22}
            strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={k[0]} cy={k[1]} r={16} fill={far ? mix(p.accent, p.shade, 0.5) : p.accent} stroke={p.ink} strokeWidth={4} />
          {wheel(foot[0], foot[1], far)}
        </g>
      );
    };
    const fl: Pt = [-150, -40 - lift[0] * 110];
    const fr: Pt = [150, -40 - lift[1] * 110];
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <ellipse cx={0} cy={0} rx={220} ry={26} fill={rgba(p.ink, 0.3)} />
        {leg([-90, by + 110], [-105, -120 - rearLift * 60], 1, true)}
        {leg([90, by + 110], [105, -120 - rearLift * 60], -1, true)}
        <rect x={-150} y={by - 40} width={300} height={180} rx={24} fill={mix(p.accent, p.paper, 0.06)} stroke={p.ink} strokeWidth={6} />
        <rect x={60} y={by - 40} width={90} height={180} rx={24} fill={mix(p.accent, p.shade, 0.45)} />
        <rect x={-150} y={by - 40} width={300} height={180} rx={24} fill="none" stroke={p.ink} strokeWidth={6} />
        <path d={`M-120 ${by - 16} L60 ${by - 16}`} stroke={rgba(p.paper, 0.55)} strokeWidth={6} strokeLinecap="round" />
        <rect x={-60} y={by + 40} width={120} height={40} rx={8} fill={mix(p.ink, p.shade, 0.3)} stroke={p.ink} strokeWidth={3} />
        {leg([-120, by + 120], fl, -1, false)}
        {leg([120, by + 120], fr, 1, false)}
        {box !== null && <Package P={P} w={200} h={130} tilt={box} x={0} y={by - 40} />}
      </g>
    );
  };

/** A stepping gait along the ground: each leg in turn lifts on an arc while the body travels. */
export const gait = (dist: number, stride = 140): number[] => {
  const ph = dist / stride;
  return [0, 2, 1, 3].map((o) => {
    const u = ((ph + o / 4) % 1 + 1) % 1;
    return u < 0.3 ? Math.sin((u / 0.3) * Math.PI) * 26 : 0;
  });
};

export const wheelSpin = (dist: number, r = 34) => (dist / (2 * Math.PI * r)) * 360;

/** The driver's arm, sleeve to hand, reaching in from the right edge to (hx, hy). */
export const Arm: React.FC<{P: Paint; from: Pt; hand: Pt; grip?: number}> = ({P, from, hand, grip = 0}) => {
  const {p} = P;
  const sleeve = mix('#3c4a63', p.shade, 0.25);
  const skin = '#a8714c';
  const ea = knee(from, hand, 210, 190, 1);
  const eb = knee(from, hand, 210, 190, -1);
  const el = ea[1] >= eb[1] ? ea : eb;
  return (
    <g>
      <path d={`M${from[0]} ${from[1]} L${el[0]} ${el[1]} L${hand[0]} ${hand[1]}`} fill="none" stroke={p.ink} strokeWidth={70}
        strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M${from[0]} ${from[1]} L${el[0]} ${el[1]} L${lerp(el[0], hand[0], 0.82)} ${lerp(el[1], hand[1], 0.82)}`} fill="none"
        stroke={sleeve} strokeWidth={58} strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx={hand[0]} cy={hand[1]} rx={36} ry={28 - grip * 4} fill={skin} stroke={p.ink} strokeWidth={5} />
      <path d={`M${hand[0] - 26} ${hand[1] - 10} q 10 -${14 - grip * 6} 22 0 M${hand[0] - 4} ${hand[1] - 16} q 10 -${14 - grip * 6} 22 0`}
        fill="none" stroke={rgba(p.ink, 0.55)} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
};

/** progress of a window [t0, t0 + d] */
export const win = (t: number, t0: number, d: number) => clamp01((t - t0) / Math.max(0.01, d));

/**
 * The delivery driver seen from behind and a little to the side, working the shelf: a cap, the back of
 * the head with one ear, a navy uniform shirt and a high-visibility vest. The shoulder sits at `shoulder`,
 * so an Arm drawn from the same point joins the body (no floating limbs). `breathe` is a small idle.
 */
export const Driver: React.FC<{P: Paint; shoulder: Pt; s?: number; breathe?: number; turn?: number}> =
  ({P, shoulder, s = 1, breathe = 0, turn = 0}) => {
    const {p} = P;
    const shirt = mix('#3c4a63', p.shade, 0.25);
    const vest = mix('#d9d24a', p.shade, 0.35);
    const skin = '#a8714c';
    const hair = mix('#2b2118', p.ink, 0.2);
    const [x, y] = shoulder;
    return (
      <g transform={`translate(${x} ${y + breathe * 3}) scale(${s})`}>
        <ellipse cx={90} cy={560} rx={190} ry={22} fill={rgba(p.ink, 0.25)} />
        {/* torso: shoulder at (0,0), the back turned to the camera */}
        <path d="M-30 -10 C 40 -50, 170 -50, 230 -10 L 250 520 L -20 520 Z" fill={shirt} stroke={p.ink} strokeWidth={6} />
        <path d="M10 10 C 60 -15, 150 -15, 200 10 L 215 380 L 0 380 Z" fill={vest} stroke={p.ink} strokeWidth={5} />
        <path d="M5 230 L 212 230 M2 300 L 214 300" stroke={rgba(p.paper, 0.75)} strokeWidth={14} />
        <path d="M100 0 L 105 380" stroke={rgba(p.ink, 0.35)} strokeWidth={4} />
        {/* neck and head, turned a touch toward the work */}
        <g transform={`translate(${100 - 10 * turn} -60) rotate(${-8 * turn})`}>
          <rect x={-34} y={-10} width={68} height={60} rx={20} fill={skin} stroke={p.ink} strokeWidth={5} />
          <ellipse cx={0} cy={-80} rx={78} ry={88} fill={hair} stroke={p.ink} strokeWidth={6} />
          <ellipse cx={-76} cy={-70} rx={16} ry={26} fill={skin} stroke={p.ink} strokeWidth={4} />
          <path d="M-82 -120 C -70 -190, 70 -190, 84 -120 L 86 -104 L -84 -104 Z" fill={mix('#2f4a6b', p.shade, 0.2)} stroke={p.ink} strokeWidth={6} />
          <path d="M-84 -106 C -130 -104, -150 -96, -150 -86 L -80 -92 Z" fill={mix('#2f4a6b', p.shade, 0.35)} stroke={p.ink} strokeWidth={5} />
        </g>
      </g>
    );
  };
