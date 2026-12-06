import React from 'react';
import {usePlace} from '../../../modern/PlaceStage';
import {DEFAULT_ART, useArtV3} from '../../../look3/art';
import {voiceFor} from '../../../look3/fonts';
import {clamp01, hash01, mix, rgba} from '../../../look3/paint';

/**
 * empty-cab-1206 parts. Flat look v3: one fill and one shade toward palette.shade, lit from screen left,
 * ink line work, no gradients, glass, blur or glow, and NO FACE ON ANY MACHINE. The sand truck is drawn
 * side on: its sensor pods are plain boxes on the mirror posts, off centre, and the lidar drum is a plain
 * cylinder on the roof. It acts through its wheels, its brake lamp, the drum's spin and the sand on the tarp.
 * Colour jobs (board.art.palette_jobs): accent cobalt is the AI's picture and its call. accent2 is frac sand.
 */
export const usePaint = () => {
  const art = useArtV3() ?? DEFAULT_ART;
  const p = art.palette;
  const shd = (c: string, k = 0.42) => mix(c, p.shade, k);
  const voice = voiceFor(art.type);
  const caliche = mix(p.paper, p.ground, 0.18);
  const dune = mix(p.ground, p.paper, 0.18);
  const duneFar = mix(p.ground, p.sky, 0.42);
  const mesquite = mix(mix('#5e6b3e', p.shade, 0.2), p.ground, 0.1);
  const shinnery = mix(mix('#7b8146', p.shade, 0.15), p.ground, 0.2);
  const cab = mix('#d9d6cc', p.shade, 0.1);
  const trailer = mix('#8c8f93', p.shade, 0.15);
  const steel = mix('#9aa0a6', p.shade, 0.25);
  const yellow = mix('#d9a531', p.shade, 0.12);
  const sand = p.accent2;
  const room = mix(p.ink, p.shade, 0.35);
  const desk = mix(p.ink, p.shade, 0.55);
  const fr = mix('#3f5d82', p.shade, 0.1);
  const hivis = mix('#cfc23a', p.shade, 0.12);
  return {p, shd, voice, caliche, dune, duneFar, mesquite, shinnery, cab, trailer, steel, yellow, sand, room, desk, fr, hivis, art};
};
export type Paint = ReturnType<typeof usePaint>;

export const ease = (u: number) => {const q = clamp01(u); return q * q * (3 - 2 * q);};
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** overshoot then settle, 0 to 1 */
export const pop = (s: number, d = 0.35) => {
  if (s <= 0) return 0;
  const q = s / d;
  if (q < 1) return 1.12 * (1 - Math.pow(1 - q, 3));
  return 1 + 0.12 * Math.exp(-(q - 1) * 4) * Math.cos((q - 1) * 6);
};
/** a wind-up before a drive: pulls back, travels past, settles */
export const drive = (s: number, wind = 0.14, travel = 0.22) => {
  if (s <= 0) return 0;
  if (s < wind) return -0.12 * Math.sin((s / wind) * Math.PI * 0.5);
  const q = (s - wind) / travel;
  if (q < 1) return -0.12 + 1.2 * (1 - Math.pow(1 - q, 3));
  return 1 + 0.08 * Math.exp(-(q - 1) * 3) * Math.cos((q - 1) * 5);
};
/** a damped bounce after an impact at s = 0 */
export const jolt = (s: number) => (s <= 0 ? 0 : Math.exp(-s * 4.2) * Math.sin(s * 15 + 0.3));
/** a braking stop: position 0 to 1 that decelerates and rocks forward a hair at the end */
export const brakeTo = (s: number, d = 1.0) => {
  if (s <= 0) return 0;
  const q = clamp01(s / d);
  return 1 - Math.pow(1 - q, 2.4);
};

export const svg = (children: React.ReactNode) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>{children}</svg>
);

/** where the stage put the horizon, in frame pixels (mirrors RegionStageV3) */
export const useHorizon = (fallback = 900) => {
  const place = usePlace();
  if (!place || place.mode !== 'exterior') return fallback;
  const {plate, zoom} = place;
  const cy = plate.camera.cy;
  return Math.round(cy - (2208 - 1920) / 2 + zoom * (plate.horizon_y - cy));
};

export const Shadow: React.FC<{P: Paint; x: number; y: number; w: number; o?: number}> = ({P, x, y, w, o = 0.42}) => (
  <ellipse cx={x + w * 0.08} cy={y + 4} rx={w / 2} ry={w * 0.08} fill={rgba(P.p.ink, o * 0.5)} />
);

// ============================================================================================ the land
/** a mesquite: a low lopsided crown of small flat lobes on a crooked trunk. Never balanced. */
export const Mesquite: React.FC<{P: Paint; x: number; y: number; s?: number; seed?: number}> = ({P, x, y, s = 1, seed = 0}) => {
  const {p, shd, mesquite} = P;
  const lobes = Array.from({length: 6}, (_, i) => ({
    cx: -120 + i * 46 + hash01(seed * 7 + i) * 30, cy: -150 + Math.abs(i - 2) * 14 - hash01(seed + i * 5) * 40, r: 38 + hash01(seed * 3 + i) * 26,
  }));
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0 C-6 -40 -30 -70 -60 -110 M2 -30 C20 -60 40 -90 70 -120" stroke={mix(p.ink, P.dune, 0.35)} strokeWidth={12} strokeLinecap="round" fill="none" />
      {lobes.map((l, i) => <circle key={i} cx={l.cx} cy={l.cy} r={l.r} fill={mesquite} stroke={p.ink} strokeWidth={2.5} />)}
      {lobes.map((l, i) => <path key={`s${i}`} d={`M${l.cx + l.r * 0.2} ${l.cy + l.r * 0.95} A${l.r} ${l.r} 0 0 0 ${l.cx + l.r} ${l.cy + l.r * 0.1}`} fill={shd(mesquite, 0.45)} />)}
    </g>
  );
};

/** a shinnery oak clump: a low knee high mound */
export const Shinnery: React.FC<{P: Paint; x: number; y: number; s?: number; seed?: number}> = ({P, x, y, s = 1, seed = 0}) => {
  const {p, shd, shinnery} = P;
  const w = 90 + hash01(seed) * 60;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={`M${-w} 0 C${-w * 0.8} ${-50 - seed % 3 * 6} ${-w * 0.2} -64 ${w * 0.1} -58 C${w * 0.6} -52 ${w * 0.9} -30 ${w} 0 Z`} fill={shinnery} stroke={p.ink} strokeWidth={2.5} />
      <path d={`M${w * 0.15} -56 C${w * 0.6} -50 ${w * 0.9} -30 ${w} 0 L${w * 0.2} 0 Z`} fill={shd(shinnery, 0.4)} />
    </g>
  );
};

/** a pumpjack on the skyline: a walking beam that nods on the clock */
export const Pumpjack: React.FC<{P: Paint; x: number; y: number; s?: number; t: number}> = ({P, x, y, s = 1, t}) => {
  const {p, shd} = P;
  const a = Math.sin(t * 1.6) * 12;
  const c = mix(p.ink, p.shade, 0.35);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-90} y={-8} width={200} height={10} fill={c} />
      <path d="M-10 0 L10 -120 L30 0" fill="none" stroke={c} strokeWidth={8} strokeLinejoin="round" />
      <g transform={`translate(10 -122) rotate(${a})`}>
        <rect x={-110} y={-8} width={200} height={16} fill={c} />
        <path d="M-110 -26 C-130 -20 -132 20 -110 26 Z" fill={c} />
        <path d={`M-118 20 L-118 ${110 + a * 2}`} stroke={c} strokeWidth={3} />
      </g>
      <rect x={60} y={-46} width={44} height={44} fill={shd(c, 0.2)} />
    </g>
  );
};

/** pale sand hills standing in front of the stage horizon, with a caliche lease road running across them */
export const SandHills: React.FC<{P: Paint; H: number; pan?: number; road?: number; seed?: number; t?: number; jack?: boolean}> = ({P, H, pan = 0, road = 1180, seed = 0, t = 0, jack = true}) => {
  const {p, shd, dune, duneFar, caliche} = P;
  const far = Array.from({length: 9}, (_, i) => -200 + i * 190 - (pan * 0.2) % 190);
  return (
    <g>
      {/* far dunes rise just over the horizon and cover the distant land */}
      <path d={`M-40 ${H - 215} ${far.map((x, i) => `Q${x + 95} ${H - 290 - hash01(seed + i) * 50} ${x + 190} ${H - 215}`).join(' ')} L1200 ${H + 40} L1200 ${road} L-40 ${road} Z`} fill={duneFar} />
      {jack && <Pumpjack P={P} x={820 - (pan * 0.25) % 1400} y={H - 20} s={0.55} t={t} />}
      {/* near dunes */}
      <path d={`M-40 ${H + 120} C200 ${H + 20} 380 ${H + 40} 560 ${H + 110} C760 ${H + 30} 940 ${H + 50} 1200 ${H + 100} L1200 ${road} L-40 ${road} Z`} fill={dune} stroke={rgba(p.ink, 0.35)} strokeWidth={3} />
      <path d={`M560 ${H + 110} C760 ${H + 30} 940 ${H + 50} 1200 ${H + 100} L1200 ${H + 170} C900 ${H + 120} 760 ${H + 110} 560 ${H + 160} Z`} fill={shd(dune, 0.18)} />
      {Array.from({length: 7}, (_, i) => {
        const x = ((i * 233 + seed * 71 - pan * 0.6) % 1500 + 1500) % 1500 - 200;
        return i % 3 === 0 ? <Mesquite key={i} P={P} x={x} y={H + 150 + (i % 2) * 40} s={0.55 + hash01(i + seed) * 0.25} seed={i + seed} />
          : <Shinnery key={i} P={P} x={x} y={H + 170 + (i % 2) * 50} s={0.5} seed={i} />;
      })}
      {/* the caliche road: a white band across the frame */}
      <rect x={-40} y={road - 60} width={1200} height={260} fill={caliche} />
      <path d={`M-40 ${road - 60} L1200 ${road - 60}`} stroke={rgba(p.ink, 0.4)} strokeWidth={3} />
      {Array.from({length: 12}, (_, i) => {
        const x = ((i * 157 - pan) % 1500 + 1500) % 1500 - 200;
        return <path key={`r${i}`} d={`M${x} ${road + 40 + (i % 3) * 30} l${60 + (i % 4) * 20} 0`} stroke={rgba(p.ink, 0.12)} strokeWidth={4} strokeLinecap="round" />;
      })}
      <rect x={-40} y={road + 200} width={1200} height={800} fill={dune} />
      <path d={`M-40 ${road + 200} L1200 ${road + 200}`} stroke={rgba(p.ink, 0.3)} strokeWidth={3} />
    </g>
  );
};

// ============================================================================================ the truck
/**
 * The sand truck, side on, facing right. Origin at the front wheel's ground point. No face: the pods are
 * plain boxes on the mirror post, one high, one low and set back, and the lidar is a drum on the roof.
 * spin: lidar rotation phase. roll: wheel rotation degrees. brake: 0 to 1 lamp. seat: draw the empty seat.
 */
export const SandTruck: React.FC<{P: Paint; x: number; y: number; s?: number; spin?: number; roll?: number; brake?: number;
  load?: number; sift?: number; observer?: React.ReactNode; tick?: number; outline?: number}> = ({
  P, x, y, s = 1, spin = 0, roll = 0, brake = 0, load = 1, sift = 0, observer, tick = 0, outline = 0}) => {
  const {p, shd, cab, trailer, steel, sand} = P;
  const wheel = (wx: number, r = 46) => (
    <g transform={`translate(${wx} ${-r})`}>
      <circle r={r} fill={mix(p.ink, p.shade, 0.2)} stroke={p.ink} strokeWidth={4} />
      <circle r={r * 0.5} fill={steel} stroke={p.ink} strokeWidth={3} />
      <g transform={`rotate(${roll})`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.cos(a * Math.PI / 180) * r * 0.32} cy={Math.sin(a * Math.PI / 180) * r * 0.32} r={4} fill={p.ink} />)}</g>
    </g>
  );
  const drumW = 14 + Math.abs(Math.sin(spin)) * 10;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={-260} cy={4} rx={420} ry={22} fill={rgba(p.ink, 0.2)} />
      {/* the trailer: an end dump of sand under a tarp */}
      <g>
        <path d="M-660 -150 L-250 -150 L-235 -60 L-660 -60 Z" fill={trailer} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
        <path d="M-660 -150 L-250 -150 L-250 -120 L-660 -120 Z" fill={shd(trailer, 0.25)} />
        {Array.from({length: 6}, (_, i) => <path key={i} d={`M${-630 + i * 66} -146 L${-630 + i * 66} -64`} stroke={rgba(p.ink, 0.35)} strokeWidth={3} />)}
        {load > 0 && <path d={`M-655 -150 C-560 ${-150 - 46 * load} -360 ${-150 - 50 * load} -255 -150 Z`} fill={sand} stroke={p.ink} strokeWidth={4} />}
        {load > 0 && <path d={`M-655 -150 C-560 ${-150 - 30 * load} -360 ${-150 - 34 * load} -255 -150`} fill="none" stroke={rgba(p.ink, 0.25)} strokeWidth={3} />}
        {sift > 0 && Array.from({length: 10}, (_, i) => {
          const u = ((sift * 1.4 + i * 0.1) % 1);
          return <circle key={i} cx={-250 + hash01(i) * 30 + u * 40} cy={-150 + u * 150} r={3} fill={sand} opacity={1 - u} />;
        })}
        {wheel(-600)} {wheel(-500)}
        <rect x={-275} y={-80} width={20} height={26} fill={brake > 0.05 ? mix('#c23a2a', p.paper, 0.15 * (1 - brake)) : shd('#7a2a22', 0.3)} stroke={p.ink} strokeWidth={3} transform="translate(-385 0)" />
      </g>
      {/* the tractor: chassis, sleeper, cab, long hood */}
      <rect x={-260} y={-76} width={420} height={26} fill={mix(p.ink, p.shade, 0.3)} />
      <path d="M-235 -250 L-90 -250 L-90 -70 L-235 -70 Z" fill={shd(cab, 0.25)} stroke={p.ink} strokeWidth={5} />
      <path d="M-90 -290 L30 -290 L60 -200 L60 -70 L-90 -70 Z" fill={cab} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
      {/* the side window, with the empty seat back and headrest seen through it */}
      <path d="M-74 -272 L22 -272 L46 -204 L-74 -204 Z" fill={mix(p.sky, p.shade, 0.35)} stroke={p.ink} strokeWidth={4} />
      {observer ?? <g>
        <path d="M-60 -204 L-56 -250 C-55 -258 -24 -258 -22 -250 L-18 -204 Z" fill={mix(p.ink, p.shade, 0.45)} stroke={p.ink} strokeWidth={3} />
        <rect x={-52} y={-268} width={26} height={16} rx={6} fill={mix(p.ink, p.shade, 0.45)} stroke={p.ink} strokeWidth={3} />
      </g>}
      <path d="M60 -200 L250 -186 C270 -184 280 -170 280 -150 L280 -70 L60 -70 Z" fill={cab} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
      <path d="M60 -130 L280 -130 L280 -70 L60 -70 Z" fill={shd(cab, 0.22)} />
      {Array.from({length: 5}, (_, i) => <path key={i} d={`M${262 - i * 10} -180 L${262 - i * 10} -110`} stroke={rgba(p.ink, 0.4)} strokeWidth={2} />)}
      <rect x={-20} y={-60} width={70} height={30} fill={steel} stroke={p.ink} strokeWidth={3} />
      {/* exhaust stack */}
      <rect x={-100} y={-330} width={14} height={110} fill={steel} stroke={p.ink} strokeWidth={3} />
      {/* SENSOR PODS: plain boxes on the mirror post, one high, one low, and the lidar drum on the roof */}
      <path d="M48 -268 L92 -278 L92 -200" stroke={p.ink} strokeWidth={6} fill="none" />
      <rect x={84} y={-302} width={42} height={30} fill={mix('#e9e6dd', p.shade, 0.05)} stroke={p.ink} strokeWidth={4} />
      <rect x={112} y={-296} width={10} height={18} fill={p.accent} opacity={0.6 + 0.4 * tick} />
      <rect x={84} y={-212} width={30} height={22} fill={mix('#e9e6dd', p.shade, 0.05)} stroke={p.ink} strokeWidth={4} />
      <g transform="translate(-20 -290)">
        <rect x={-24} y={-14} width={48} height={14} fill={steel} stroke={p.ink} strokeWidth={3} />
        <rect x={-22} y={-46} width={44} height={32} rx={4} fill={mix(p.ink, p.shade, 0.3)} stroke={p.ink} strokeWidth={4} />
        <rect x={-drumW / 2} y={-36} width={drumW} height={8} fill={p.accent} />
      </g>
      {wheel(-200)} {wheel(-110)} {wheel(200, 48)}
      {outline > 0 && <path d="M-670 -160 L-240 -160 L-240 -300 L40 -300 L290 -190 L290 -60 L-670 -60 Z" fill="none" stroke={p.accent} strokeWidth={6} strokeDasharray="18 10" opacity={outline} />}
    </g>
  );
};

/** the excavator, side on, facing left. arm: 0 parked up, 1 swung down across the lane. origin at track centre */
export const Excavator: React.FC<{P: Paint; x: number; y: number; s?: number; arm?: number; flip?: boolean}> = ({P, x, y, s = 1, arm = 0, flip = false}) => {
  const {p, shd, yellow, steel} = P;
  const boom = lerp(-58, -18, arm), stick = lerp(70, 40, arm);
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <ellipse cx={0} cy={4} rx={230} ry={16} fill={rgba(p.ink, 0.2)} />
      <rect x={-200} y={-70} width={400} height={70} rx={35} fill={mix(p.ink, p.shade, 0.3)} stroke={p.ink} strokeWidth={5} />
      {Array.from({length: 7}, (_, i) => <circle key={i} cx={-160 + i * 53} cy={-35} r={16} fill={steel} stroke={p.ink} strokeWidth={3} />)}
      <rect x={-150} y={-120} width={300} height={50} fill={shd(yellow, 0.3)} stroke={p.ink} strokeWidth={4} />
      <path d="M-150 -260 L40 -260 L60 -120 L-150 -120 Z" fill={yellow} stroke={p.ink} strokeWidth={5} />
      <path d="M40 -260 L180 -260 L180 -120 L60 -120 Z" fill={shd(yellow, 0.35)} stroke={p.ink} strokeWidth={5} />
      <path d="M-130 -360 L-20 -360 L-10 -260 L-140 -260 Z" fill={yellow} stroke={p.ink} strokeWidth={5} />
      <path d="M-118 -346 L-34 -346 L-28 -272 L-124 -272 Z" fill={mix(p.sky, p.shade, 0.35)} stroke={p.ink} strokeWidth={3} />
      {/* boom and stick, joined at pins */}
      <g transform={`translate(-150 -220) rotate(${180 + boom})`}>
        <rect x={0} y={-22} width={300} height={44} rx={10} fill={yellow} stroke={p.ink} strokeWidth={5} />
        <circle cx={0} cy={0} r={12} fill={steel} stroke={p.ink} strokeWidth={3} />
        <g transform={`translate(300 0) rotate(${stick})`}>
          <rect x={0} y={-16} width={230} height={32} rx={8} fill={shd(yellow, 0.15)} stroke={p.ink} strokeWidth={5} />
          <circle cx={0} cy={0} r={11} fill={steel} stroke={p.ink} strokeWidth={3} />
          <g transform="translate(230 0) rotate(30)">
            <path d="M0 -10 L70 -40 L90 20 L20 40 Z" fill={mix(p.ink, p.shade, 0.35)} stroke={p.ink} strokeWidth={4} />
            {[0, 1, 2].map((i) => <path key={i} d={`M${72 + i * 6} ${-30 + i * 18} l18 -4`} stroke={p.ink} strokeWidth={4} />)}
          </g>
        </g>
      </g>
    </g>
  );
};

/** a black-tailed jackrabbit, side on, facing right: long ears, long legs, an animal, no mascot face */
export const Jackrabbit: React.FC<{P: Paint; x: number; y: number; s?: number; phase?: number; sleep?: boolean; look?: number}> = ({P, x, y, s = 1, phase = 0, sleep = false, look = 0}) => {
  const {p, shd} = P;
  const fur = mix('#a08a6a', p.shade, 0.15);
  const hop = sleep ? 0 : Math.abs(Math.sin(phase * Math.PI)) * 40;
  const stretch = sleep ? 0 : Math.sin(phase * Math.PI * 2) * 10;
  return (
    <g transform={`translate(${x} ${y - hop}) scale(${s})`}>
      {!sleep && <ellipse cx={0} cy={hop / s + 4} rx={50} ry={7} fill={rgba(p.ink, 0.15)} />}
      {sleep ? <g>
        <ellipse cx={0} cy={-26} rx={58} ry={28} fill={fur} stroke={p.ink} strokeWidth={3} />
        <path d="M30 -40 C60 -46 76 -30 70 -16 C60 -6 40 -10 30 -14 Z" fill={fur} stroke={p.ink} strokeWidth={3} />
        <path d="M44 -40 C10 -50 -30 -46 -50 -40" stroke={p.ink} strokeWidth={8} fill="none" strokeLinecap="round" />
        <path d="M56 -26 l8 0" stroke={p.ink} strokeWidth={2} />
      </g> : <g>
        <path d={`M-40 -10 C-70 ${10 + stretch} -80 4 -60 -6`} stroke={fur} strokeWidth={14} strokeLinecap="round" fill="none" />
        <ellipse cx={-4} cy={-36} rx={50 + stretch} ry={24} fill={fur} stroke={p.ink} strokeWidth={3} />
        <path d="M-50 -36 C-62 -36 -64 -24 -54 -22" fill={mix(p.paper, p.shade, 0.1)} stroke={p.ink} strokeWidth={2} />
        <path d={`M30 -20 L${56 + stretch} 0`} stroke={shd(fur, 0.3)} strokeWidth={10} strokeLinecap="round" />
        <g transform={`translate(42 -50) rotate(${look * -20})`}>
          <ellipse cx={8} cy={0} rx={22} ry={16} fill={fur} stroke={p.ink} strokeWidth={3} />
          <path d="M-2 -10 C-14 -60 -6 -84 4 -86 C10 -70 10 -40 6 -12 Z" fill={fur} stroke={p.ink} strokeWidth={3} />
          <path d="M8 -10 C10 -56 24 -78 32 -76 C34 -60 24 -36 16 -10 Z" fill={shd(fur, 0.2)} stroke={p.ink} strokeWidth={3} />
          <circle cx={16} cy={-3} r={3} fill={p.ink} />
        </g>
      </g>}
    </g>
  );
};

// ============================================================================================ the load-out
/** the end of the conveyor: a trestle, a belt and a chute; pour 0 to 1 */
export const Chute: React.FC<{P: Paint; x: number; y: number; s?: number; pour?: number; t?: number}> = ({P, x, y, s = 1, pour = 0, t = 0}) => {
  const {p, shd, steel, sand} = P;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[-300, -60].map((tx) => <path key={tx} d={`M${tx} 0 L${tx + 40} -560 M${tx + 80} 0 L${tx + 40} -560 M${tx + 10} -150 L${tx + 70} -300 M${tx + 70} -150 L${tx + 10} -300`} stroke={steel} strokeWidth={10} fill="none" />)}
      <path d="M-700 -640 L80 -560 L80 -520 L-700 -600 Z" fill={shd(steel, 0.2)} stroke={p.ink} strokeWidth={5} />
      {/* sand riding the belt, moving on the clock */}
      {Array.from({length: 14}, (_, i) => {
        const u = ((i / 14 + t * 0.25) % 1);
        return <ellipse key={i} cx={-700 + u * 760} cy={-648 + u * 76} rx={28} ry={10} fill={sand} stroke={rgba(p.ink, 0.5)} strokeWidth={2} />;
      })}
      <path d="M60 -580 L160 -560 L130 -440 L80 -440 Z" fill={steel} stroke={p.ink} strokeWidth={5} />
      {pour > 0 && <g>
        <path d={`M86 -440 L124 -440 L${140 + 20 * pour} ${-440 + 280 * pour} L${70 - 20 * pour} ${-440 + 280 * pour} Z`} fill={sand} opacity={0.92} />
        {Array.from({length: 12}, (_, i) => <circle key={i} cx={80 + hash01(i * 3) * 60} cy={-430 + ((t * 300 + i * 25) % (280 * pour))} r={4} fill={shd(sand, 0.3)} />)}
      </g>}
    </g>
  );
};

// ============================================================================================ Dallas
/** a flat monitor on a stand; children are drawn inside its screen box (0,0 to w,h) */
export const Monitor: React.FC<{P: Paint; x: number; y: number; w: number; h: number; children?: React.ReactNode}> = ({P, x, y, w, h, children}) => {
  const {p, desk} = P;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={w / 2 - 14} y={h} width={28} height={50} fill={desk} stroke={p.ink} strokeWidth={4} />
      <rect x={w / 2 - 70} y={h + 46} width={140} height={14} fill={desk} stroke={p.ink} strokeWidth={4} />
      <rect x={-12} y={-12} width={w + 24} height={h + 24} rx={8} fill={mix(p.ink, p.shade, 0.15)} stroke={p.ink} strokeWidth={5} />
      <svg x={0} y={0} width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <rect width={w} height={h} fill={mix(p.ink, p.shade, 0.55)} />
        {children}
      </svg>
    </g>
  );
};

/** the readiness board: a 10 by 10 grid whose cells fill with sand. filled is how many cells are full. */
export const ReadyBoard: React.FC<{P: Paint; x: number; y: number; cell?: number; filled: number; lastGlow?: number; label?: boolean}> = ({P, x, y, cell = 52, filled, lastGlow = 0, label = true}) => {
  const {p, shd, sand, voice} = P;
  const gap = 6;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-20} y={-20} width={cell * 10 + gap * 9 + 40} height={cell * 10 + gap * 9 + 40} fill={mix(p.paper, p.shade, 0.12)} stroke={p.ink} strokeWidth={6} />
      {Array.from({length: 100}, (_, i) => {
        const r = Math.floor(i / 10), c = i % 10;
        const f = clamp01(filled - i);
        const cx = c * (cell + gap), cy = r * (cell + gap);
        const last = i === 99;
        return (
          <g key={i}>
            <rect x={cx} y={cy} width={cell} height={cell} fill={last ? mix(p.paper, p.accent, 0.12 + 0.25 * lastGlow) : mix(p.paper, p.shade, 0.05)} stroke={last ? p.accent : rgba(p.ink, 0.55)} strokeWidth={last ? 5 : 2.5} />
            {f > 0 && !last && <rect x={cx + 3} y={cy + 3 + (cell - 6) * (1 - f)} width={cell - 6} height={(cell - 6) * f} fill={sand} />}
            {f > 0 && !last && <path d={`M${cx + 3} ${cy + 3 + (cell - 6) * (1 - f)} q${cell / 4} -6 ${cell / 2 - 3} 0 t${cell / 2 - 3} 0`} fill={shd(sand, 0.2)} />}
            {last && label && <text x={cx + cell / 2} y={cy + cell / 2 + 7} textAnchor="middle" fontFamily={voice.display} fontWeight={700} fontSize={cell * 0.32} fill={p.accent}>I-45</text>}
          </g>
        );
      })}
    </g>
  );
};

/** an Interstate shield, flat, in the film's own colours (not a brand mark, a road sign shape) */
export const Shield: React.FC<{P: Paint; x: number; y: number; s?: number; lit?: number}> = ({P, x, y, s = 1, lit = 0}) => {
  const {p, voice} = P;
  const blue = mix(p.accent, p.ink, 0.35 - 0.2 * lit);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-80 -80 C-40 -96 40 -96 80 -80 C90 -20 70 50 0 90 C-70 50 -90 -20 -80 -80 Z" fill={p.paper} stroke={p.ink} strokeWidth={6} />
      <path d="M-70 -50 L70 -50 C72 0 56 50 0 78 C-56 50 -72 0 -70 -50 Z" fill={blue} />
      <path d="M-76 -74 C-40 -88 40 -88 76 -74 L72 -52 L-72 -52 Z" fill={mix('#b8483a', p.shade, 0.15)} />
      <text x={0} y={30} textAnchor="middle" fontFamily={voice.display} fontWeight={700} fontSize={66} fill={p.paper}>45</text>
    </g>
  );
};

export {clamp01, hash01, mix, rgba};
