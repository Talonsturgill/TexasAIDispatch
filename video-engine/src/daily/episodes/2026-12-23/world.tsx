import React from 'react';
import {clamp01, ease, hash01, lerp, mix, rgba, type Paint} from '../2026-12-07/parts';

/**
 * cold-stun-1223, the world: the Laguna Madre behind Padre Island under a norther, drawn flat in look v3.
 * Colour jobs. accent (cobalt) is the AI's forecast and nothing else. accent2 (seagrass green) is life: seagrass
 * under the surface, a swimming turtle's shell. LAGOON (a shallow bay teal) is water above 50. shade (blue-grey) is the real cold. ground is sand, waders
 * and the dip net's handle. One fill and one shade per form, lit from screen left, ink line work, no gradients.
 * The turtle is drawn as an animal: a plain dark eye and no expression.
 */

/** Laguna Madre water over sand on a mild day: a shallow teal, never the seagrass lime */
const LAGOON = '#3f9384';

export const usePal = (P: Paint) => {
  const p = P.p;
  return {
    p,
    warm: mix(LAGOON, p.paper, 0.4),
    warmLt: mix(LAGOON, p.paper, 0.64),
    warmDk: mix(LAGOON, p.ink, 0.2),
    cold: mix(p.shade, p.sky, 0.36),
    coldLt: mix(p.sky, p.paper, 0.25),
    coldDk: mix(p.shade, p.ink, 0.12),
    sand: mix(p.ground, p.paper, 0.42),
    sandLt: mix(p.ground, p.paper, 0.62),
    sandDk: mix(p.ground, p.shade, 0.25),
    grass: mix(p.accent2, p.ink, 0.42),
    grassLt: mix(p.accent2, p.ink, 0.18),
    sky: p.sky,
    skyLt: mix(p.sky, p.paper, 0.55),
    cloud: mix(p.sky, p.shade, 0.5),
    cloudDk: mix(p.shade, p.ink, 0.18),
    shell: mix(p.accent2, p.ink, 0.12),
    shellDk: mix(p.accent2, p.ink, 0.45),
    shellGrey: mix(p.shade, p.sky, 0.25),
    shellGreyDk: mix(p.shade, p.ink, 0.3),
    flesh: mix(mix(p.accent2, p.ground, 0.55), p.paper, 0.3),
    fleshGrey: mix(p.shade, p.paper, 0.45),
    belly: mix(p.paper, p.ground, 0.22),
    hull: mix(p.paper, p.shade, 0.14),
    hullDk: mix(p.paper, p.shade, 0.5),
    wood: mix(p.ground, p.ink, 0.12),
    woodLt: mix(p.ground, p.paper, 0.2),
    steel: mix(p.shade, p.paper, 0.35),
    wall: mix(p.paper, p.shade, 0.2),
    wallDk: mix(p.paper, p.shade, 0.4),
    desk: mix(p.ground, p.shade, 0.35),
    page: p.paper,
    rule: mix(p.paper, p.shade, 0.3),
  };
};
export type Pal = ReturnType<typeof usePal>;

/** water colour for a coldness 0 (seagrass green) to 1 (blue-grey) */
export const waterOf = (C: Pal, k: number) => mix(C.warm, C.cold, clamp01(k));

// ============================================================================================ above the water
/**
 * The lagoon seen from just above it: a pearl overcast sky, a norther's cloud shelf that advances with `front`
 * (0 off screen, 1 overhead), a low spoil island, one channel marker, and water from the horizon down.
 */
export const Above: React.FC<{C: Pal; t: number; H: number; cold?: number; front?: number; clear?: number; marker?: number | null;
  island?: number | null; birds?: [number, number, number][]; seed?: number}> =
  ({C, t, H, cold = 0, front = 0, clear = 0, marker = 760, island = 250, birds = [], seed = 0}) => {
  const p = C.p;
  const water = waterOf(C, cold);
  const skyHere = mix(C.sky, C.skyLt, clear);
  const shelfX = lerp(1240, -200, ease(front)) - 300 * clamp01((front - 0.85) / 0.15);
  // chop: short curved crests in rows, small and tight at the horizon, wide near the lens
  const chop = [];
  for (let r = 0; r < 15; r++) {
    const d = r / 14, y = H + 22 + Math.pow(d, 1.7) * (1900 - H - 30), w = lerp(26, 210, d), n = Math.ceil(1500 / (w * 2.1));
    for (let i = 0; i < n; i++) {
      const k = hash01(r * 31.7 + i * 7.3 + seed);
      if (k < 0.3) continue;
      const x = ((i * w * 2.1 + k * w + t * (10 + 46 * d) * (1 + cold * 0.7)) % (n * w * 2.1)) - 210;
      const yy = y + (k - 0.5) * lerp(8, 60, d) + Math.sin(t * 1.8 + i * 1.9 + r) * lerp(0.6, 5, d), h = w * (0.12 + cold * 0.05);
      chop.push(<path key={`${r}-${i}`} d={`M${x} ${yy} q${w * 0.24} ${-h * 1.5} ${w * 0.5} ${-h} q${w * 0.26} ${h * 0.2} ${w * 0.5} ${h}`} fill="none"
        stroke={k > 0.62 ? mix(water, p.paper, 0.62) : mix(water, p.ink, 0.24)} strokeWidth={lerp(2, 6.5, d)} strokeLinecap="round" />);
      if (k > 0.8) chop.push(<path key={`g${r}-${i}`} d={`M${x + w * 0.62} ${yy + h * 1.7} l${w * 0.28} 0`} stroke={p.paper} strokeWidth={lerp(2, 6, d)}
        strokeLinecap="round" opacity={0.45 + 0.5 * Math.abs(Math.sin(t * 2.4 + i * 2.1 + r))} />);
    }
  }
  /** flat patches of sky lying on the water, wider toward the lens */
  const sheen = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const d = i / 6, y = H + 34 + d * d * 760, w = lerp(200, 520, d), x = ((hash01(i * 5.7 + seed) * 1200 + t * 9) % 1300) - 160, h = lerp(5, 26, d);
    return <path key={i} d={`M${x} ${y} q${w * 0.3} ${-h} ${w * 0.62} ${-h * 0.3} q${w * 0.3} ${h * 0.2} ${w * 0.38} ${h * 0.5} q${-w * 0.4} ${h} ${-w} ${-h * 0.2} Z`}
      fill={mix(water, skyHere, 0.55)} opacity={0.75} />;
  });
  const wind = 8 + cold * 14 + front * 16;
  return (
    <g>
      <rect x={-180} y={-20} width={1440} height={H + 40} fill={skyHere} />
      {/* high flat cloud streets */}
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${-80 + i * 380 + ((t * 9) % 380)} ${H - 330 + i * 70} q160 -34 330 0 q-150 22 -330 0 Z`}
          fill={mix(C.skyLt, p.paper, 0.4)} opacity={0.75 - clear * 0.3} />
      ))}
      {/* the norther's cloud bank: a flat base, a scalloped leading edge, rain hanging under it */}
      {front > 0.01 && (
        <g>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <path key={i} d={`M${shelfX + 150 + i * 150} ${H - 190} l-40 ${110 + (i % 2) * 34}`} stroke={C.cloudDk} strokeWidth={5}
              strokeLinecap="round" opacity={0.55} />
          ))}
          <path d={`M${shelfX + 40} ${H - 190} L1400 ${H - 190} L1400 -40 L${shelfX + 250} -40 Q${shelfX + 150} ${H - 560} ${shelfX + 120} ${H - 420} Q${shelfX + 10} ${H - 400} ${shelfX + 30} ${H - 300} Q${shelfX - 50} ${H - 250} ${shelfX + 40} ${H - 190} Z`}
            fill={C.cloud} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
          <path d={`M${shelfX + 40} ${H - 190} L1400 ${H - 190} L1400 ${H - 212} L${shelfX + 150} ${H - 212} Q${shelfX + 40} ${H - 210} ${shelfX + 40} ${H - 190} Z`} fill={C.cloudDk} opacity={0.4} />
        </g>
      )}
      {birds.map(([bx, by, bs], i) => <Pelican key={i} C={C} x={((bx + t * 22) % 1500) - 200} y={by + Math.sin(t * 1.3 + i) * 6} s={bs} flap={Math.sin(t * 5 + i * 1.4)} />)}
      <Dunes C={C} y={H} seed={seed} wind={wind + Math.sin(t * 2.2) * 4} />
      <rect x={-180} y={H} width={1440} height={1940 - H} fill={water} />
      {/* the far water lies flat and takes the sky */}
      <path d={`M-180 ${H} L1260 ${H} L1260 ${H + 58} Q900 ${H + 74} 540 ${H + 60} Q160 ${H + 48} -180 ${H + 66} Z`} fill={mix(water, skyHere, 0.62)} />
      <path d={`M-180 ${H + 60} Q160 ${H + 46} 540 ${H + 58} Q900 ${H + 72} 1260 ${H + 56} L1260 ${H + 150} Q800 ${H + 172} 420 ${H + 146} Q100 ${H + 130} -180 ${H + 156} Z`}
        fill={mix(water, skyHere, 0.3)} />
      <path d={`M-180 ${H + 2} L1260 ${H + 2}`} stroke={mix(water, p.ink, 0.35)} strokeWidth={4} />
      {sheen}
      {island !== null && (
        <g transform={`translate(${island} ${H + 46})`}>
          <path d="M-190 6 Q-120 -26 -10 -30 Q120 -32 200 6 Z" fill={C.sandLt} stroke={p.ink} strokeWidth={4} strokeLinejoin="round" />
          <path d="M40 -28 Q130 -26 200 6 L60 6 Z" fill={C.sandDk} />
          {[-120, -84, -40, 6, 50, 96].map((gx, i) => <SeaOat key={i} C={C} x={gx} y={-20 - (i % 2) * 5} h={40 + (i % 3) * 12} lean={wind * 1.5 + Math.sin(t * 2.2 + i) * 5} />)}
          <path d="M-206 10 q100 12 200 6 q120 -4 214 -4" fill="none" stroke={p.paper} strokeWidth={5} strokeLinecap="round" opacity={0.8} />
        </g>
      )}
      {marker !== null && (
        <g transform={`translate(${marker} ${H + 30})`}>
          <rect x={-5} y={-150} width={10} height={170} fill={C.wood} stroke={p.ink} strokeWidth={3} />
          <path d="M-34 -150 L0 -214 L34 -150 Z" fill={C.sandLt} stroke={p.ink} strokeWidth={4} strokeLinejoin="round" />
          <path d="M0 -214 L34 -150 L6 -150 Z" fill={C.sandDk} opacity={0.6} />
          <ellipse cx={0} cy={22} rx={30} ry={5} fill="none" stroke={mix(water, p.paper, 0.6)} strokeWidth={3} />
        </g>
      )}
      {chop}
    </g>
  );
};

/** one stem of sea oats: a bent stalk and a drooping seed head, leaning with the wind */
const SeaOat: React.FC<{C: Pal; x: number; y: number; h: number; lean: number}> = ({C, x, y, h, lean}) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M0 4 Q${lean * 0.2} ${-h * 0.6} ${lean} ${-h}`} fill="none" stroke={mix(C.grassLt, C.sandDk, 0.45)} strokeWidth={4} strokeLinecap="round" />
    <path d={`M${lean} ${-h} q10 -7 17 2 q3 9 -3 14 q-9 -5 -14 -16 Z`} fill={C.sand} stroke={C.p.ink} strokeWidth={2} />
    <path d={`M0 4 q${-9 + lean * 0.3} ${-h * 0.3} ${-12 + lean * 0.4} ${-h * 0.42}`} fill="none" stroke={C.grassLt} strokeWidth={3.4} strokeLinecap="round" />
  </g>
);

/** Padre Island from the bay side: a low broken line of pale dunes with sea oats, a hand high at the horizon */
export const Dunes: React.FC<{C: Pal; y: number; seed?: number; wind?: number; s?: number}> = ({C, y, seed = 0, wind = 10, s = 1}) => {
  const top = (x: number) => y - (16 + 13 * Math.sin(x * 0.011 + seed) + 8 * Math.sin(x * 0.027 + seed * 2.3) + 4 * Math.sin(x * 0.06)) * s;
  let d = `M-180 ${y}`;
  for (let x = -180; x <= 1260; x += 30) d += ` L${x} ${top(x).toFixed(1)}`;
  const oats = [];
  for (let i = 0; i < 26; i++) {
    const x = -20 + i * 44 + hash01(i * 2.3 + seed) * 30;
    if (hash01(i * 9.1 + seed) > 0.42) oats.push(<SeaOat key={i} C={C} x={x} y={top(x) + 2} h={(18 + hash01(i * 4.7) * 16) * s} lean={wind * 0.5} />);
  }
  return (
    <g>
      {oats}
      <path d={`${d} L1260 ${y} Z`} fill={C.sandLt} stroke={C.p.ink} strokeWidth={3} strokeLinejoin="round" />
      <path d={`M-180 ${y - 5 * s} Q200 ${y - 12 * s} 520 ${y - 5 * s} Q820 ${y - 12 * s} 1260 ${y - 5 * s} L1260 ${y} L-180 ${y} Z`} fill={C.sandDk} opacity={0.55} />
    </g>
  );
};

/** a brown pelican gliding low, bill tucked, seen from the side and flying screen right */
export const Pelican: React.FC<{C: Pal; x: number; y: number; s?: number; flap?: number}> = ({C, x, y, s = 1, flap = 0}) => {
  const p = C.p, body = mix(p.ground, p.shade, 0.5), dk = mix(body, p.ink, 0.35), w = -46 * flap;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={`M-4 -6 Q-40 ${w - 10} -92 ${w + 8} Q-50 ${w * 0.4 + 14} 16 6 Z`} fill={dk} stroke={p.ink} strokeWidth={3.5} strokeLinejoin="round" />
      <path d="M-52 2 L-34 -8 Q4 -20 34 -6 Q40 2 30 8 Q-6 18 -40 8 Z" fill={body} stroke={p.ink} strokeWidth={3.5} strokeLinejoin="round" />
      <path d="M26 -4 Q30 -26 46 -24 Q58 -22 56 -12 L94 4 Q70 10 50 -2 Q44 2 36 6 Z" fill={C.belly} stroke={p.ink} strokeWidth={3.5} strokeLinejoin="round" />
      <path d="M56 -12 L94 4 Q70 10 50 -2 Z" fill={C.sand} stroke={p.ink} strokeWidth={3} strokeLinejoin="round" />
      <circle cx={48} cy={-16} r={2.8} fill={p.ink} />
      <path d={`M14 -8 Q-20 ${w * 1.1 - 18} -66 ${w * 1.2 - 20} Q-34 ${w * 0.5 + 6} -14 4 Z`} fill={mix(body, p.paper, 0.18)} stroke={p.ink} strokeWidth={3.5} strokeLinejoin="round" />
    </g>
  );
};

// ============================================================================================ the bottom
/** lagoon bottom from `y` to the foot of the frame: rippled sand, lightning whelks, scallops, worm casts, roots */
export const Floor: React.FC<{C: Pal; y: number; t?: number; cold?: (x: number) => number; grass?: number; seed?: number}> =
  ({C, y, t = 0, cold = () => 0, grass = 1, seed = 0}) => {
    const p = C.p;
    const top = (x: number) => y + 14 * Math.sin(x * 0.006 + seed) + 7 * Math.sin(x * 0.019 + seed * 1.7);
    let d = 'M-180 1940';
    for (let x = -180; x <= 1260; x += 40) d += ` L${x} ${top(x).toFixed(1)}`;
    const deep = 1920 - y;
    const blade = (i: number, x: number, by: number, h: number, w: number) => {
      const k = cold(x), sway = Math.sin(t * 1.5 + i * 0.7) * 18 + 10 + k * 12;
      return <path key={i} d={`M${x} ${by} q${sway * 0.2} ${-h * 0.5} ${sway} ${-h} q${-sway * 0.25} ${h * 0.55} ${-sway + w} ${h} Z`}
        fill={mix(i % 3 === 0 ? C.warmDk : i % 2 ? C.grass : C.grassLt, C.cold, k * 0.55)} />;
    };
    const back = [], near = [];
    for (let i = 0; i < 40 * grass; i++) {
      const x = -30 + (i * 1130) / (40 * grass) + hash01(i * 1.7 + seed) * 20;
      back.push(blade(i, x, top(x) + 8, 70 + hash01(i * 2.9 + seed) * 130, 13));
    }
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      const x = [-10, 250, 520, 800, 1010][i] + hash01(i * 3 + seed) * 70 + j * 17, by = y + deep * (0.52 + hash01(i * 7.7 + seed) * 0.4);
      near.push(blade(i * 5 + j, x, by, deep * (0.3 + hash01(i * 3.1 + j + seed) * 0.28), 17));
    }
    return (
      <g>
        {back}
        <path d={`${d} L1260 1940 Z`} fill={C.sand} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
        <path d={`M-180 ${y + deep * 0.46} Q160 ${y + deep * 0.38} 520 ${y + deep * 0.48} Q860 ${y + deep * 0.58} 1260 ${y + deep * 0.42} L1260 1940 L-180 1940 Z`} fill={mix(C.sand, C.sandDk, 0.55)} />
        {/* wave ripples pressed into the sand */}
        {Array.from({length: 16}).map((_, i) => {
          const x = -60 + hash01(i * 3.3 + seed) * 1060, yy = y + 46 + (i / 16) * (deep - 60), w = 70 + hash01(i * 5.1) * 120;
          return <path key={i} d={`M${x} ${yy} q${w * 0.25} ${-13} ${w * 0.5} -2 q${w * 0.25} 11 ${w * 0.5} -3`} fill="none"
            stroke={i % 2 ? mix(C.sandDk, p.ink, 0.12) : mix(C.sandLt, p.paper, 0.4)} strokeWidth={5} strokeLinecap="round" />;
        })}
        <Whelk C={C} x={180 + hash01(seed + 1) * 160} y={y + deep * 0.66} s={Math.min(1.5, deep / 300)} rot={-24} />
        <Scallop C={C} x={640 + hash01(seed + 2) * 120} y={y + deep * 0.38} s={Math.min(1.2, deep / 340)} rot={14} />
        <Scallop C={C} x={890 - hash01(seed + 3) * 90} y={y + deep * 0.8} s={Math.min(1.5, deep / 290)} rot={-32} />
        <path d={`M${430 + seed * 20} ${y + deep * 0.86} q14 -26 34 -6 q18 -20 28 4 q20 -4 18 12 Z`} fill={C.sandLt} stroke={p.ink} strokeWidth={3.5} strokeLinejoin="round" />
        {near}
      </g>
    );
  };

/** a lightning whelk, which opens on the left */
const Whelk: React.FC<{C: Pal; x: number; y: number; s?: number; rot?: number}> = ({C, x, y, s = 1, rot = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <ellipse cx={4} cy={26} rx={74} ry={9} fill={rgba(C.p.ink, 0.2)} />
    <path d="M-70 8 Q-34 -34 6 -34 L18 -46 L28 -34 L42 -40 L46 -24 L62 -20 L56 0 Q48 26 10 26 Q-30 26 -70 8 Z" fill={C.belly} stroke={C.p.ink} strokeWidth={4} strokeLinejoin="round" />
    <path d="M-62 9 Q-24 -8 10 0 Q22 14 4 22 Q-28 24 -62 9 Z" fill={mix(C.sandDk, C.belly, 0.3)} />
    <path d="M10 -30 Q20 -10 14 8 M30 -30 Q38 -12 30 10 M46 -22 Q50 -8 44 6" fill="none" stroke={C.wood} strokeWidth={3.5} strokeLinecap="round" />
  </g>
);

const Scallop: React.FC<{C: Pal; x: number; y: number; s?: number; rot?: number}> = ({C, x, y, s = 1, rot = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <ellipse cx={2} cy={30} rx={46} ry={7} fill={rgba(C.p.ink, 0.2)} />
    <path d="M-10 28 L-18 24 Q-52 -4 -38 -20 Q-28 -32 -16 -30 Q-4 -42 10 -33 Q28 -34 34 -20 Q50 -6 18 24 L12 29 Z" fill={C.sandLt} stroke={C.p.ink} strokeWidth={4} strokeLinejoin="round" />
    <path d="M-4 24 L-28 -16 M-1 24 L-10 -28 M3 24 L12 -27 M7 23 L30 -14" stroke={C.wood} strokeWidth={3} strokeLinecap="round" />
  </g>
);

/** water seen through from its surface at `y` to a bottom at `floor`, laid over whatever stands in it */
export const Shallows: React.FC<{C: Pal; y: number; floor: number; t: number; cold?: number; o?: number}> = ({C, y, floor, t, cold = 0, o = 0.6}) => {
  const p = C.p, water = waterOf(C, cold);
  let d = `M-180 ${floor + 40} L-180 ${y}`, e = `M-180 ${y}`;
  for (let x = -180; x < 1260; x += 80) {
    const q = ` Q${x + 40} ${(y + 11 * Math.sin(t * 2.2 + x * 0.02)).toFixed(1)} ${x + 80} ${y}`;
    d += q; e += q;
  }
  return (
    <g>
      <path d={`${d} L1260 ${floor + 40} Z`} fill={water} opacity={o} />
      <path d={`M-180 ${y + 6} L1260 ${y + 6} L1260 ${y + 34} Q700 ${y + 50} 300 ${y + 32} Q60 ${y + 24} -180 ${y + 40} Z`} fill={mix(water, C.sky, 0.6)} opacity={0.75} />
      {[90, 360, 700, 940].map((x, i) => <path key={i} d={`M${x} ${y + 40} l90 0 l${-50 + Math.sin(t * 0.8 + i) * 16} ${floor - y - 50} l-110 0 Z`}
        fill={mix(water, p.paper, 0.4)} opacity={0.24 * (1 - cold * 0.6)} />)}
      {Array.from({length: 9}).map((_, i) => {
        const x = ((hash01(i * 3.7) * 1200 + t * 22) % 1200) - 60, yy = y + 74 + hash01(i * 8.3) * (floor - y - 160), w = 50 + hash01(i) * 60;
        return <path key={i} d={`M${x} ${yy} q${w * 0.3} -9 ${w * 0.55} 0 q${w * 0.2} 7 ${w * 0.45} -1`} fill="none" stroke={mix(water, p.paper, 0.55)} strokeWidth={4}
          strokeLinecap="round" opacity={0.7} />;
      })}
      <path d={e} fill="none" stroke={p.paper} strokeWidth={8} strokeLinecap="round" />
      <path d={`M-180 ${y + 11} L1260 ${y + 11}`} stroke={mix(water, p.ink, 0.28)} strokeWidth={4} />
    </g>
  );
};

// ============================================================================================ the forecaster's desk
/** the desk from its back edge at `y` to the foot of the frame, with the things he uses on it */
export const Desk: React.FC<{C: Pal; y: number; v?: number; children?: React.ReactNode}> = ({C, y, v = 0, children}) => {
  const p = C.p, top = mix(C.desk, C.sand, 0.45), pg = (x: number, yy: number, w: number, h: number, rot: number, k: number) => (
    <g key={k} transform={`translate(${x} ${yy}) rotate(${rot})`}>
      <rect x={8} y={10} width={w} height={h} fill={rgba(p.ink, 0.2)} />
      <rect width={w} height={h} fill={C.page} stroke={p.ink} strokeWidth={4} />
      {Array.from({length: Math.floor(h / 40)}).map((_, i) => <path key={i} d={`M22 ${34 + i * 40} L${w - 24 - hash01(i + k) * w * 0.3} ${34 + i * 40}`} stroke={C.rule} strokeWidth={6} strokeLinecap="round" />)}
      <path d={`M24 ${h * 0.62} q${w * 0.2} -40 ${w * 0.36} -6 q${w * 0.2} 44 ${w * 0.4} -8`} fill="none" stroke={mix(p.ink, p.shade, 0.4)} strokeWidth={6} strokeLinecap="round" />
    </g>
  );
  const f = v % 2 ? -1 : 1, X = (x: number) => (f === 1 ? x : 1080 - x);
  return (
    <g>
      <path d={`M-180 ${y} L1260 ${y} L1260 1940 L-180 1940 Z`} fill={top} stroke={p.ink} strokeWidth={5} />
      <path d={`M-180 ${y + 4} L1260 ${y + 4} L1260 ${y + 26} L-180 ${y + 26} Z`} fill={mix(top, p.paper, 0.35)} />
      {[0.2, 0.42, 0.68, 0.9].map((d, i) => <path key={i} d={`M-180 ${y + d * (1920 - y)} q500 ${i % 2 ? 16 : -14} 1440 4`} fill="none" stroke={mix(top, p.ink, 0.16)} strokeWidth={4} />)}
      {pg(X(520) - 150, y + 90, 320, 420, -7 * f, 1)}
      {pg(X(560) - 170, y + 160, 330, 440, 5 * f, 2)}
      {/* a coffee cup, chipped at the lip, and the ring it left */}
      <ellipse cx={X(900)} cy={y + 330} rx={70} ry={26} fill="none" stroke={mix(top, p.ink, 0.35)} strokeWidth={5} opacity={0.6} />
      <g transform={`translate(${X(880)} ${y + 120}) scale(${f} 1)`}>
        <ellipse cx={6} cy={112} rx={80} ry={18} fill={rgba(p.ink, 0.25)} />
        <path d="M56 20 q58 -4 52 40 q-6 34 -60 30" fill="none" stroke={p.ink} strokeWidth={22} />
        <path d="M56 20 q58 -4 52 40 q-6 34 -60 30" fill="none" stroke={C.hull} strokeWidth={12} />
        <path d="M-66 0 L-56 102 Q0 124 56 102 L66 0 Z" fill={C.hull} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
        <path d="M20 4 L18 114 Q42 110 56 102 L66 0 Z" fill={C.hullDk} />
        <path d="M-66 0 Q0 26 66 0 Q30 -20 -20 -17 L-30 -10 L-40 -13 Q-62 -8 -66 0 Z" fill={mix(p.ink, p.ground, 0.4)} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
        <path d="M-62 44 L57 44" stroke={C.shell} strokeWidth={14} />
      </g>
      {/* a jar of pencils */}
      <g transform={`translate(${X(150)} ${y + 40})`}>
        <ellipse cx={8} cy={170} rx={78} ry={16} fill={rgba(p.ink, 0.25)} />
        {[[-30, -74, -12], [-6, -96, -2], [22, -60, 9], [38, -84, 16]].map(([x, h, r], i) => <g key={i} transform={`translate(${x} 40) rotate(${r})`}>
          <rect x={-7} y={h} width={14} height={-h + 30} fill={i % 2 ? C.wood : C.sand} stroke={p.ink} strokeWidth={4} /><path d={`M-7 ${h} L0 ${h - 22} L7 ${h} Z`} fill={C.belly} stroke={p.ink} strokeWidth={4} strokeLinejoin="round" /></g>)}
        <path d="M-60 20 L-54 160 Q0 178 54 160 L60 20 Z" fill={C.steel} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
        <path d="M20 24 L18 170 Q40 166 54 160 L60 20 Z" fill={mix(C.steel, p.shade, 0.4)} />
        <path d="M-60 20 Q0 40 60 20" fill="none" stroke={p.ink} strokeWidth={5} />
        <path d="M-40 96 q10 12 22 6" fill="none" stroke={p.ink} strokeWidth={3} opacity={0.5} />
      </g>
      {/* the shell he keeps as a paperweight, and a pencil laid down */}
      <Whelk C={C} x={X(560)} y={y + 420} s={1.15} rot={12 * f} />
      <g transform={`translate(${X(240)} ${y + 420}) rotate(${-22 * f})`}>
        <rect x={-120} y={-9} width={210} height={18} fill={C.sand} stroke={p.ink} strokeWidth={4} />
        <path d="M90 -9 L124 0 L90 9 Z" fill={C.belly} stroke={p.ink} strokeWidth={4} strokeLinejoin="round" />
        <rect x={-138} y={-9} width={20} height={18} fill={mix(p.ground, p.ink, 0.3)} stroke={p.ink} strokeWidth={4} />
      </g>
      {children}
    </g>
  );
};

// ============================================================================================ under the water
/**
 * Under the surface of a lagoon about four feet deep: the surface a pale band at `top`, seagrass on a sand
 * bottom at `floor`. `cold` 0 to 1 drops a blue-grey layer from the surface down to that share of the depth.
 */
export const Under: React.FC<{C: Pal; t: number; top?: number; floor?: number; cold?: number; base?: number; seed?: number}> =
  ({C, t, top = 300, floor = 1500, cold = 0, base = 0, seed = 0}) => {
    const p = C.p;
    const water = waterOf(C, base);
    const edge = top + (floor - top) * clamp01(cold) * 1.12;
    const wav = (y: number, amp: number, ph: number) => {
      let d = `M-180 ${y}`;
      for (let x = -110; x <= 1210; x += 110) d += ` Q${x + 55} ${y + amp * Math.sin(ph + x * 0.011)} ${x + 110} ${y}`;
      return d;
    };
    const motes = [];
    for (let i = 0; i < 16; i++) {
      const x = (hash01(i * 4.1) * 1080 + t * 12 * (0.4 + hash01(i))) % 1080;
      const y = top + 60 + hash01(i * 9.7) * (floor - top - 120) + Math.sin(t + i) * 8;
      motes.push(<circle key={i} cx={x} cy={y} r={3 + hash01(i * 5) * 3} fill={mix(water, p.paper, 0.5)} opacity={0.7} />);
    }
    return (
      <g>
        <rect x={-180} y={-20} width={1440} height={1960} fill={water} />
        {/* light slabs falling from the surface, flat */}
        {[150, 470, 820].map((x, i) => (
          <path key={i} d={`M${x} ${top} L${x + 120} ${top} L${x + 30 + Math.sin(t * 0.6 + i) * 20} ${floor} L${x - 130 + Math.sin(t * 0.6 + i) * 20} ${floor} Z`}
            fill={mix(water, p.paper, 0.22)} opacity={0.5 * (1 - cold)} />
        ))}
        {cold > 0.005 && (
          <g>
            <path d={`${wav(edge, 26, t * 1.3)} L1320 -20 L-180 -20 Z`} fill={C.cold} />
            <path d={wav(edge, 26, t * 1.3)} fill="none" stroke={C.coldLt} strokeWidth={10} />
            <path d={wav(edge - 24, 22, t * 1.3 + 0.5)} fill="none" stroke={C.coldDk} strokeWidth={7} opacity={0.6} />
            <path d={`${wav(edge * 0.62 + top * 0.38, 18, t * 0.9 + 2)} L1320 -20 L-180 -20 Z`} fill={mix(C.cold, C.coldDk, 0.3)} opacity={0.55} />
          </g>
        )}
        {motes}
        {/* the surface seen from below */}
        <rect x={-180} y={-20} width={1440} height={top + 20} fill={mix(cold > 0.02 ? C.coldLt : C.warmLt, p.paper, 0.35)} />
        <path d={`${wav(top, 16, t * 2)} L1260 ${top - 40} L-180 ${top - 40} Z`} fill={mix(cold > 0.02 ? C.coldLt : C.warmLt, p.paper, 0.35)} />
        <path d={wav(top, 16, t * 2)} fill="none" stroke={p.paper} strokeWidth={7} />
        <Floor C={C} y={floor} t={t} cold={() => (edge > floor - 60 ? 0.8 : 0)} seed={seed} />
      </g>
    );
  };

// ============================================================================================ the turtle
/**
 * A juvenile green sea turtle from above, heading up the frame at rot 0. `stroke` -1 to 1 sweeps the front
 * flippers, `grey` 0 to 1 takes the colour out of it, `limp` 0 to 1 lets the flippers hang back.
 */
export const TurtleTop: React.FC<{C: Pal; x: number; y: number; s?: number; rot?: number; stroke?: number; strokeR?: number;
  grey?: number; limp?: number; flat?: number; aims?: [number, number]}> = ({C, x, y, s = 1, rot = 0, stroke = 0, strokeR, grey = 0, limp = 0, flat = 1, aims}) => {
  const p = C.p;
  const shell = mix(C.shell, C.shellGrey, grey);
  const shellDk = mix(C.shellDk, C.shellGreyDk, grey);
  const flesh = mix(C.flesh, C.fleshGrey, grey);
  const fleshDk = mix(flesh, p.shade, 0.35);
  const aL = aims ? aims[0] : lerp(-18 + stroke * 46, 62, limp);
  const aR = aims ? aims[1] : lerp(-18 + (strokeR ?? stroke) * 46, 58, limp);
  const flip = (dir: 1 | -1, a: number) => (
    <g transform={`translate(${dir * 62} -58) scale(${dir} 1) rotate(${a})`}>
      <path d="M-6 -10 Q70 -58 168 -22 Q196 -8 178 8 Q110 2 60 22 Q20 34 -8 18 Z" fill={flesh} />
      {/* the trailing edge in shade, inside the outline, which is stroked over it */}
      <path d="M178 8 Q110 2 60 22 Q20 34 -8 18 Q30 18 62 6 Q112 -10 184 -6 Q184 2 178 8 Z" fill={fleshDk} />
      <path d="M-6 -10 Q70 -58 168 -22 Q196 -8 178 8 Q110 2 60 22 Q20 34 -8 18 Z" fill="none" stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
      {[40, 78, 116].map((fx, i) => <circle key={i} cx={fx} cy={-14 + i * 0.5} r={6.5} fill={fleshDk} opacity={0.55} />)}
    </g>
  );
  const rear = (dir: 1 | -1) => (
    <g transform={`translate(${dir * 52} 86) scale(${dir} 1) rotate(${lerp(34, 60, limp) + stroke * 6})`}>
      <path d="M0 -12 Q46 -22 78 4 Q60 26 20 22 Q0 14 0 -12 Z" fill={flesh} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s} ${s * flat})`}>
      {rear(1)}{rear(-1)}
      {flip(1, aR)}{flip(-1, aL)}
      {/* the head */}
      <path d="M-30 -96 Q-36 -150 0 -164 Q36 -150 30 -96 Z" fill={flesh} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
      <path d="M4 -160 Q34 -148 30 -96 L10 -96 Z" fill={fleshDk} opacity={0.6} />
      <path d="M-10 -138 L0 -150 L10 -138 M-12 -122 L12 -122" stroke={fleshDk} strokeWidth={4} fill="none" />
      <circle cx={-22} cy={-128} r={5.5} fill={p.ink} />
      <circle cx={22} cy={-128} r={5.5} fill={p.ink} />
      {/* the carapace */}
      <path d="M0 -112 Q88 -100 96 -10 Q98 76 0 128 Q-98 76 -96 -10 Q-88 -100 0 -112 Z" fill={shell} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
      <path d="M0 -112 Q88 -100 96 -10 Q98 76 0 128 Q52 60 48 -6 Q46 -80 0 -112 Z" fill={shellDk} opacity={0.5} />
      <path d="M0 -84 L34 -62 L36 -22 L0 -2 L-36 -22 L-34 -62 Z M0 -2 L36 22 L30 62 L0 84 L-30 62 L-36 22 Z M36 -22 L90 -20 M-36 -22 L-90 -20 M36 22 L88 34 M-36 22 L-88 34 M34 -62 L70 -84 M-34 -62 L-70 -84 M30 62 L56 88 M-30 62 L-56 88 M0 84 L0 124"
        fill="none" stroke={shellDk} strokeWidth={4.5} strokeLinejoin="round" />
      <path d="M-70 -58 Q-58 -88 -22 -98" fill="none" stroke={mix(shell, p.paper, 0.5)} strokeWidth={6} strokeLinecap="round" opacity={0.8 * (1 - grey)} />
    </g>
  );
};

/** The same turtle from the side, facing screen right. `stroke` -1 to 1, `limp` 0 to 1 hangs everything. */
export const TurtleSide: React.FC<{C: Pal; x: number; y: number; s?: number; rot?: number; stroke?: number; grey?: number; limp?: number;
  face?: 1 | -1}> = ({C, x, y, s = 1, rot = 0, stroke = 0, grey = 0, limp = 0, face = 1}) => {
  const p = C.p;
  const shell = mix(C.shell, C.shellGrey, grey);
  const shellDk = mix(C.shellDk, C.shellGreyDk, grey);
  const flesh = mix(C.flesh, C.fleshGrey, grey);
  const fleshDk = mix(flesh, p.shade, 0.35);
  const belly = mix(C.belly, C.fleshGrey, grey * 0.4);
  const a = lerp(20 + stroke * 52, 82, limp);
  const headDrop = limp * 16;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s * face} ${s})`}>
      {/* far front flipper */}
      <g transform={`translate(70 22) rotate(${a * 0.8 + 14})`}>
        <path d="M-8 -8 Q20 60 6 150 Q-6 176 -22 160 Q-22 90 -40 40 Q-40 4 -8 -8 Z" fill={fleshDk} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
      </g>
      {/* rear flipper */}
      <g transform={`translate(-112 20) rotate(${lerp(-52, -20, limp) - stroke * 8})`}>
        <path d="M0 -10 Q-56 -8 -88 22 Q-64 44 -22 34 Q4 24 0 -10 Z" fill={flesh} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
      </g>
      {/* neck and head */}
      <g transform={`translate(0 ${headDrop}) rotate(${limp * 12} 110 0)`}>
        <path d="M100 -22 Q150 -34 176 -28 L176 22 Q140 30 100 26 Z" fill={flesh} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
        <path d="M160 -34 Q214 -44 236 -14 Q244 4 226 16 Q196 30 162 22 Z" fill={flesh} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
        <path d="M168 14 Q200 20 228 12 Q200 28 164 22 Z" fill={fleshDk} />
        <path d="M214 8 L238 2" stroke={p.ink} strokeWidth={3.5} strokeLinecap="round" />
        <circle cx={206} cy={-14} r={6.5} fill={p.ink} />
        <path d="M176 -30 L186 -16 L174 -4 M192 -34 L200 -26" stroke={fleshDk} strokeWidth={3.5} fill="none" />
      </g>
      {/* plastron and carapace */}
      <path d="M-128 14 L128 8 Q70 56 -30 54 Q-100 50 -128 14 Z" fill={belly} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
      <path d="M-136 16 Q-128 -66 -10 -86 Q100 -84 134 10 Q0 26 -136 16 Z" fill={shell} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
      <path d="M-10 -86 Q100 -84 134 10 Q60 18 20 18 Q60 -30 -10 -86 Z" fill={shellDk} opacity={0.45} />
      <path d="M-96 -40 L-70 8 M-44 -76 L-24 12 M22 -84 L28 14 M82 -62 L74 14 M-120 -8 L120 -14" fill="none" stroke={shellDk} strokeWidth={4.5} />
      <path d="M-112 -20 Q-90 -62 -40 -74" fill="none" stroke={mix(shell, p.paper, 0.5)} strokeWidth={6} strokeLinecap="round" opacity={0.8 * (1 - grey)} />
      {/* near front flipper */}
      <g transform={`translate(84 26) rotate(${a})`}>
        <path d="M-10 -10 Q26 60 12 164 Q0 192 -18 176 Q-18 100 -44 44 Q-46 4 -10 -10 Z" fill={flesh} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
        <path d="M-10 -10 Q26 60 12 164 Q4 100 -14 40 Z" fill={fleshDk} opacity={0.5} />
        {[36, 76, 116].map((fy, i) => <circle key={i} cx={-10 + i * 2} cy={fy} r={7} fill={fleshDk} opacity={0.5} />)}
      </g>
    </g>
  );
};

// ============================================================================================ the skiff and the net
/** A flat-bottomed work skiff in profile, bow to screen right, its waterline at y. Length about 760 at s 1. */
export const Skiff: React.FC<{C: Pal; x: number; y: number; s?: number; rack?: boolean; rackX?: number; rackH?: number; bob?: number; children?: React.ReactNode}> =
  ({C, x, y, s = 1, rack = true, rackX = -306, rackH = 270, bob = 0, children}) => {
    const p = C.p;
    return (
      <g transform={`translate(${x} ${y + bob}) scale(${s})`}>
        {children}
        <path d="M-380 -92 L330 -92 Q372 -92 400 -112 L380 -18 Q372 14 330 16 L-340 16 Q-372 14 -380 -18 Z" fill={C.hull} stroke={p.ink}
          strokeWidth={6} strokeLinejoin="round" />
        <path d="M-378 -30 L384 -30 L380 -18 Q372 14 330 16 L-340 16 Q-372 14 -380 -18 Z" fill={C.hullDk} />
        <path d="M-380 -92 L330 -92 Q372 -92 400 -112 L396 -92 Q372 -72 330 -72 L-380 -72 Z" fill={C.wood} stroke={p.ink} strokeWidth={4}
          strokeLinejoin="round" />
        {[-250, -100, 60, 210].map((rx, i) => <path key={i} d={`M${rx} -70 L${rx} -32`} stroke={C.hullDk} strokeWidth={4} />)}
        {/* a rust drip and a dent: maintained but worn */}
        <path d="M150 -70 q4 22 -2 40" stroke={mix(C.wood, p.accent2, 0.1)} strokeWidth={4} fill="none" opacity={0.6} />
        <path d="M-300 -52 q20 8 44 0" stroke={p.ink} strokeWidth={3} fill="none" opacity={0.5} />
        {/* outboard, tilted */}
        <g transform="translate(-392 -80) rotate(-14)">
          <rect x={-40} y={-74} width={52} height={76} rx={8} fill={C.steel} stroke={p.ink} strokeWidth={5} />
          <rect x={-22} y={0} width={16} height={92} fill={C.steel} stroke={p.ink} strokeWidth={4} />
        </g>
        {rack && (
          <g>
            <rect x={rackX} y={-90 - rackH} width={16} height={rackH} fill={C.wood} stroke={p.ink} strokeWidth={4} />
            <path d={`M${rackX + 16} ${-70 - rackH} L${rackX + 78} ${-70 - rackH} L${rackX + 78} ${-52 - rackH}`} fill="none" stroke={p.ink} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
      </g>
    );
  };

/**
 * The dip net: a wooden handle, a steel hoop and a mesh bag. Drawn hanging from (x, y) at the handle's top,
 * hoop down, at `rot`. `load` 0 to 1 sags the bag, `wet` > 0 drips at time t.
 */
export const DipNet: React.FC<{C: Pal; x: number; y: number; s?: number; rot?: number; load?: number; wet?: number; t?: number;
  len?: number; bend?: number; children?: React.ReactNode}> = ({C, x, y, s = 1, rot = 0, load = 0, wet = 0, t = 0, len = 330, bend = 0, children}) => {
  const p = C.p;
  const bag = 110 + load * 70;
  const mesh = [];
  for (let i = -3; i <= 3; i++) {
    mesh.push(<path key={`a${i}`} d={`M${i * 22} ${len + 12} Q${i * 26} ${len + bag * 0.6} ${i * 8} ${len + bag}`} fill="none" stroke={p.ink} strokeWidth={2.4}
      opacity={0.6} />);
  }
  for (let j = 1; j <= 4; j++) {
    const yy = len + 10 + (bag * j) / 5;
    const w = 78 * (1 - (j / 5) * (j / 5) * 0.8);
    mesh.push(<path key={`b${j}`} d={`M${-w} ${yy} Q0 ${yy + 16} ${w} ${yy}`} fill="none" stroke={p.ink} strokeWidth={2.4} opacity={0.6} />);
  }
  const drops = [];
  if (wet > 0) {
    for (let i = 0; i < 5; i++) {
      const ph = (t * 0.9 + i * 0.37) % 1;
      drops.push(<path key={i} d="M0 -10 Q8 4 0 10 Q-8 4 0 -10 Z" transform={`translate(${(i - 2) * 24} ${len + bag + 8 + ph * ph * 260})`}
        fill={mix(C.warm, p.paper, 0.4)} stroke={p.ink} strokeWidth={2.5} opacity={wet * (1 - ph * 0.6)} />);
    }
  }
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <path d={`M0 0 Q${bend * 60} ${len * 0.5} 0 ${len}`} fill="none" stroke={p.ink} strokeWidth={20} strokeLinecap="round" />
      <path d={`M0 0 Q${bend * 60} ${len * 0.5} 0 ${len}`} fill="none" stroke={C.wood} strokeWidth={12} strokeLinecap="round" />
      <path d={`M-4 6 Q${bend * 60 - 4} ${len * 0.5} -4 ${len - 6}`} fill="none" stroke={C.woodLt} strokeWidth={3.5} strokeLinecap="round" />
      <path d={`M-84 ${len + 6} Q-76 ${len + bag * 0.8} 0 ${len + bag + 6} Q76 ${len + bag * 0.8} 84 ${len + 6} Z`} fill={rgba(p.paper, 0.4)} stroke={p.ink}
        strokeWidth={3.5} />
      {children}
      {mesh}
      <ellipse cx={0} cy={len + 6} rx={86} ry={20} fill="none" stroke={p.ink} strokeWidth={11} />
      <ellipse cx={0} cy={len + 6} rx={86} ry={20} fill="none" stroke={C.steel} strokeWidth={5} />
      {drops}
    </g>
  );
};

// ============================================================================================ the chart
/** forecast temperature at u (0 now, 1 five days ahead), with `sag` 0 to 1 pulling the far end under 50 */
export const forecastAt = (u: number, sag = 0) => {
  const base = 61 - 3 * u + 1.6 * Math.sin(u * 9);
  const drop = Math.pow(clamp01((u - 0.5) / 0.5), 1.6);
  return base - drop * (7.2 + sag * 5.6);
};
/** the measured past, v from 0 (oldest) to 1 (now) */
export const pastAt = (v: number) => 61 + 2.2 * Math.sin(v * 7) + 1.2 * Math.sin(v * 19 + 1) - 4 * Math.exp(-Math.pow((v - 0.35) / 0.07, 2));

export const pathOf = (pts: [number, number][]) => pts.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' ');

/** A cobalt line cased in paper on both sides, so it reads on water, on paper and on sky. */
export const Cased: React.FC<{C: Pal; d: string; w?: number; dash?: string; opacity?: number}> = ({C, d, w = 14, dash, opacity = 1}) => (
  <g opacity={opacity}>
    <path d={d} fill="none" stroke={C.p.paper} strokeWidth={w + 14} strokeLinecap="round" strokeLinejoin="round" />
    <path d={d} fill="none" stroke={C.p.accent} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash} />
  </g>
);

/** ledger paper: a sheet with a head rule and feint lines */
export const Ledger: React.FC<{C: Pal; x: number; y: number; w: number; h: number; rows?: number; cols?: number; rot?: number}> =
  ({C, x, y, w, h, rows = 8, cols = 0, rot = 0}) => {
    const p = C.p;
    const lines = [];
    for (let i = 1; i < rows; i++) lines.push(<path key={`r${i}`} d={`M${x + 10} ${y + (h * i) / rows} L${x + w - 10} ${y + (h * i) / rows}`} stroke={C.rule} strokeWidth={3} />);
    for (let i = 1; i < cols; i++) lines.push(<path key={`c${i}`} d={`M${x + (w * i) / cols} ${y + 10} L${x + (w * i) / cols} ${y + h - 10}`} stroke={C.rule} strokeWidth={3} />);
    return (
      <g transform={`rotate(${rot} ${x + w / 2} ${y + h / 2})`}>
        <rect x={x + 14} y={y + 16} width={w} height={h} fill={rgba(p.ink, 0.22)} />
        <rect x={x} y={y} width={w} height={h} fill={C.page} stroke={p.ink} strokeWidth={5} />
        {lines}
        <path d={`M${x + 56} ${y + 6} L${x + 56} ${y + h - 6}`} stroke={mix(p.ground, p.paper, 0.4)} strokeWidth={3} />
      </g>
    );
  };
