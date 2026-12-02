import React from 'react';
import {usePlace} from '../modern/PlaceStage';
import type {ArtV3, Light} from './art';
import {useArtV3} from './art';
import {hash01, mix} from './paint';

/**
 * THE TEN REGIONS, LOOK V3 (December 2nd, 2026).
 *
 * The v2 regions (look/regions.tsx) paint every exterior in the same saturated blue sky with a glowing
 * sun, puffy clouds and gradient water, in fixed colours. Behind a v3 film that sky is the candy look
 * the owner asked to leave, and it makes every day's outdoors look alike. This is the same ten places
 * drawn the v3 way:
 *
 *  - FLAT. Every form is one fill. The sky is three flat bands, the ground two or three, so the frame
 *    reads like a printed editorial illustration. No gradient, blur, glow or bokeh.
 *  - THE FILM'S OWN COLOUR. Sky, haze, far hills and ground are mixed from `board.art.palette`, and each
 *    region keeps its own true earth (dark Blackland soil, red Rolling Plains dirt, Trans-Pecos mesas)
 *    by mixing its measured hint into the palette's ground. So two films in the same region still look
 *    different, and a region still looks like itself.
 *  - THE FILM'S LIGHT. `art.light` places the sun (high at noon, low at golden and dawn, half set at
 *    dusk), hides it when overcast, and turns night into a dark sky with a moon.
 *  - INK. Near forms carry a thin line in palette ink. Far forms carry none and sit closer to the sky.
 *
 * What stands in each region is what its v2 drawing and its baked plate show (elevators, turbines, a
 * bayou, pines, mesas), never a landmark of one town. `pan` slides three layers for parallax.
 */
export type RegionV3Id = 'blackland' | 'cross_timbers' | 'gulf' | 'high_plains' | 'hill_country' | 'piney_woods' |
  'post_oak' | 'rolling_plains' | 'south_texas' | 'trans_pecos';

/** each region's own earth and plant colour, measured off the v2 drawing, before the palette moves it */
const EARTH: Record<RegionV3Id, {ground: string; plant: string; relief: number}> = {
  blackland: {ground: '#4a3d30', plant: '#5f8a43', relief: 0.1},
  cross_timbers: {ground: '#b39a5a', plant: '#5a7d3c', relief: 0.35},
  gulf: {ground: '#6c8656', plant: '#7a9a58', relief: 0.04},
  high_plains: {ground: '#cdb27a', plant: '#6f9348', relief: 0.03},
  hill_country: {ground: '#b8ab7c', plant: '#4f7a3e', relief: 1},
  piney_woods: {ground: '#6c7f45', plant: '#3f6634', relief: 0.25},
  post_oak: {ground: '#c69a4c', plant: '#647f35', relief: 0.3},
  rolling_plains: {ground: '#a65b40', plant: '#7a8a4a', relief: 0.45},
  south_texas: {ground: '#d0b685', plant: '#7c8a4c', relief: 0.35},
  trans_pecos: {ground: '#a8624a', plant: '#8a8a52', relief: 0.2},
};

type Colors = {
  skyTop: string; skyMid: string; skyLow: string; sun: string; far: string; mid: string; near: string;
  nearDark: string; plant: string; plantDark: string; line: string; paper: string; accent2: string; night: boolean;
};

const colorsFor = (r: RegionV3Id, art: ArtV3): Colors => {
  const p = art.palette;
  const e = EARTH[r];
  const night = art.light === 'night';
  const dusk = art.light === 'dusk';
  const warm = art.light === 'golden' || art.light === 'dawn' || art.light === 'lamplit';
  const grey = art.light === 'overcast' || art.light === 'fluorescent';
  let skyTop = mix(p.sky, p.shade, 0.18);
  let skyLow = mix(p.sky, p.paper, 0.55);
  if (warm) skyLow = mix(skyLow, p.accent, 0.18);
  if (grey) { skyTop = mix(p.sky, '#9aa1a6', 0.35); skyLow = mix(p.paper, '#b9bdbf', 0.35); }
  if (dusk) { skyTop = mix(p.shade, p.ink, 0.35); skyLow = mix(p.accent, p.paper, 0.55); }
  if (night) { skyTop = mix(p.ink, p.shade, 0.25); skyLow = mix(p.shade, p.ink, 0.35); }
  const skyMid = mix(skyTop, skyLow, 0.5);
  const near = mix(e.ground, p.ground, 0.45);
  const dim = night ? 0.55 : dusk ? 0.3 : 0;
  const plant = mix(mix(e.plant, p.ground, 0.25), p.shade, 0.1);
  return {
    skyTop, skyMid, skyLow,
    sun: night ? mix(p.paper, '#ffffff', 0.3) : mix(p.paper, warm || dusk ? p.accent : '#fff8e6', warm || dusk ? 0.35 : 0.4),
    far: mix(mix(p.shade, skyLow, 0.5), p.ink, dim * 0.4),
    mid: mix(mix(near, p.shade, 0.3), skyLow, 0.25 - dim * 0.2),
    near: mix(near, p.ink, dim),
    nearDark: mix(near, p.shade, 0.35 + dim * 0.3),
    plant: mix(plant, p.ink, dim),
    plantDark: mix(plant, p.ink, 0.3 + dim * 0.3),
    line: p.ink,
    paper: p.paper,
    accent2: p.accent2,
    night,
  };
};

const sunFor = (light: Light, H: number): {x: number; y: number; r: number; show: boolean; half: boolean} => {
  switch (light) {
    case 'noon': return {x: 790, y: H - 760, r: 46, show: true, half: false};
    case 'golden': return {x: 820, y: H - 210, r: 70, show: true, half: false};
    case 'dawn': return {x: 250, y: H - 120, r: 74, show: true, half: false};
    case 'dusk': return {x: 300, y: H - 10, r: 86, show: true, half: true};
    case 'night': return {x: 800, y: H - 620, r: 40, show: true, half: false};
    case 'lamplit': return {x: 760, y: H - 90, r: 64, show: true, half: true};
    default: return {x: 0, y: 0, r: 0, show: false, half: false};
  }
};

/** a ridge as one flat polygon from a seeded noise, `amp` px tall at most */
const ridge = (H: number, amp: number, seed: number, pan: number, step = 90): string => {
  const pts: string[] = [];
  const off = pan % step;
  for (let x = -step * 2; x <= 1080 + step * 2; x += step) {
    const k = Math.floor((x + pan) / step);
    const h = amp * (0.35 + 0.65 * hash01(k * 7.13 + seed));
    pts.push(`${(x - off).toFixed(1)},${(H - h).toFixed(1)}`);
  }
  return `M-200,${H + 2} L${pts.join(' L')} L1280,${H + 2} Z`;
};

/** seeded positions across a band, sliding with pan at `speed` and wrapping, far first */
const scatter = (n: number, seed: number, y0: number, y1: number, pan: number, speed: number) =>
  Array.from({length: n}).map((_, i) => {
    const t = hash01(seed * 31 + i * 3.7);
    const y = y0 + (y1 - y0) * t;
    const x = ((hash01(seed * 17 + i * 5.1) * 1400 - pan * speed) % 1400 + 1400) % 1400 - 160;
    return {i, x, y, t, k: hash01(seed + i * 11.3)};
  }).sort((a, b) => a.y - b.y);

/** a round tree crown on a trunk: live oak, post oak, mesquite. Flat lit and shade halves. */
const Crown: React.FC<{x: number; y: number; s: number; c: Colors; far?: boolean; seed: number; spread?: number}> = ({
  x, y, s, c, far = false, seed, spread = 1,
}) => {
  const w = 120 * s * spread, h = 90 * s;
  const fill = far ? mix(c.plant, c.far, 0.55) : c.plant;
  const dark = far ? mix(c.plantDark, c.far, 0.55) : c.plantDark;
  const lobes = [-0.55, -0.15, 0.25, 0.6].map((u, i) => ({cx: x + u * w * 0.8, cy: y - h * (0.85 + 0.25 * hash01(seed + i)),
    r: h * (0.38 + 0.18 * hash01(seed * 3 + i))}));
  return (
    <g>
      <path d={`M${x - 6 * s} ${y} L${x - 4 * s} ${y - h * 0.7} L${x + 4 * s} ${y - h * 0.7} L${x + 6 * s} ${y} Z`}
        fill={far ? c.far : mix(c.nearDark, c.line, 0.45)} />
      {lobes.map((l, i) => <circle key={i} cx={l.cx} cy={l.cy} r={l.r} fill={dark} />)}
      {lobes.map((l, i) => <circle key={`l${i}`} cx={l.cx - l.r * 0.22} cy={l.cy - l.r * 0.2} r={l.r * 0.78} fill={fill} />)}
      {!far && lobes.map((l, i) => <circle key={`o${i}`} cx={l.cx} cy={l.cy} r={l.r} fill="none" stroke={c.line}
        strokeWidth={2} opacity={0.35} />)}
      {!far && <ellipse cx={x} cy={y + 3} rx={w * 0.55} ry={8 * s} fill={c.line} opacity={0.14} />}
    </g>
  );
};

const Pine: React.FC<{x: number; y: number; s: number; c: Colors; far?: boolean}> = ({x, y, s, c, far = false}) => {
  const h = 420 * s, w = 110 * s;
  const fill = far ? mix(c.plantDark, c.far, 0.5) : c.plantDark;
  const lit = far ? mix(c.plant, c.far, 0.5) : c.plant;
  return (
    <g>
      <rect x={x - 5 * s} y={y - h * 0.35} width={10 * s} height={h * 0.35} fill={far ? c.far : mix(c.nearDark, c.line, 0.5)} />
      {[0, 1, 2].map((k) => {
        const top = y - h + k * h * 0.22, base = y - h * 0.3 + k * h * 0.06, ww = w * (0.6 + k * 0.25);
        return <g key={k}>
          <path d={`M${x} ${top} L${x + ww} ${base} L${x - ww} ${base} Z`} fill={fill} />
          <path d={`M${x} ${top} L${x} ${base} L${x - ww} ${base} Z`} fill={lit} />
          {!far && <path d={`M${x} ${top} L${x + ww} ${base} L${x - ww} ${base} Z`} fill="none" stroke={c.line} strokeWidth={2}
            strokeLinejoin="round" opacity={0.35} />}
        </g>;
      })}
    </g>
  );
};

const Turbine: React.FC<{x: number; y: number; s: number; frame: number; c: Colors; seed: number}> = ({x, y, s, frame, c, seed}) => {
  const h = 300 * s, a = frame * 2.2 + seed * 40;
  const col = mix(c.paper, c.far, 0.45);
  return (
    <g stroke={col} strokeLinecap="round" fill="none">
      <path d={`M${x} ${y} L${x} ${y - h}`} strokeWidth={6 * s + 1} />
      {[0, 120, 240].map((d) => {
        const r = ((a + d) * Math.PI) / 180;
        return <path key={d} d={`M${x} ${y - h} l${Math.cos(r) * h * 0.5} ${Math.sin(r) * h * 0.5}`} strokeWidth={5 * s + 1} />;
      })}
    </g>
  );
};

const Elevator: React.FC<{x: number; y: number; s: number; c: Colors}> = ({x, y, s, c}) => {
  const col = mix(c.paper, c.far, 0.35), dark = mix(col, c.far, 0.5);
  return (
    <g>
      {[-1, 0, 1].map((i) => <rect key={i} x={x + i * 62 * s - 28 * s} y={y - 230 * s} width={56 * s} height={230 * s}
        fill={i === 1 ? dark : col} />)}
      <rect x={x - 22 * s} y={y - 300 * s} width={44 * s} height={70 * s} fill={col} />
      <path d={`M${x - 22 * s} ${y - 300 * s} L${x} ${y - 320 * s} L${x + 22 * s} ${y - 300 * s} Z`} fill={dark} />
    </g>
  );
};

const Fence: React.FC<{y: number; pan: number; c: Colors; s: number}> = ({y, pan, c, s}) => {
  const step = 150 * s, off = pan % step;
  const posts = Array.from({length: Math.ceil(1400 / step)}).map((_, i) => -100 + i * step - off);
  const col = mix(c.nearDark, c.line, 0.4);
  return (
    <g>
      <path d={`M-60 ${y - 46 * s} L1140 ${y - 46 * s} M-60 ${y - 26 * s} L1140 ${y - 26 * s}`} stroke={col} strokeWidth={2.5} />
      {posts.map((x, i) => <rect key={i} x={x} y={y - 64 * s} width={9 * s} height={64 * s} fill={col} />)}
    </g>
  );
};

const Road: React.FC<{H: number; color: string; c: Colors; curve?: number; pan?: number}> = ({H, color, c, curve = 0, pan = 0}) => {
  const bend = Math.sin(pan / 300) * 30 * curve;
  return (
    <g>
      <path d={`M${528 + bend} ${H + 2} L${552 + bend} ${H + 2} L${900 + curve * 160} 1960 L${180 - curve * 160} 1960 Z`} fill={color} />
      <path d={`M${528 + bend} ${H + 2} L${180 - curve * 160} 1960 M${552 + bend} ${H + 2} L${900 + curve * 160} 1960`}
        stroke={c.line} strokeWidth={2} opacity={0.25} />
    </g>
  );
};

/** grass ticks on the near ground: three strokes each, ink at low opacity */
const Ticks: React.FC<{H: number; pan: number; c: Colors; color: string; n?: number; seed?: number; y0?: number}> = ({
  H, pan, c, color, n = 28, seed = 3, y0,
}) => (
  <g stroke={color} strokeWidth={3} strokeLinecap="round" fill="none">
    {scatter(n, seed, y0 ?? H + 80, 1940, pan, 1).map((p) => {
      const s = 0.5 + ((p.y - H) / (1960 - H)) * 1.5;
      return <path key={p.i} d={`M${p.x - 8 * s} ${p.y} l-4 ${-14 * s} M${p.x} ${p.y} l0 ${-20 * s} M${p.x + 8 * s} ${p.y} l5 ${-14 * s}`}
        opacity={0.75} />;
    })}
  </g>
);

export const RegionBackdropV3: React.FC<{region: string; frame: number; pan?: number; horizon?: number; art: ArtV3}> = ({
  region, frame, pan = 0, horizon = 1000, art,
}) => {
  const r = (Object.keys(EARTH).includes(region) ? region : 'south_texas') as RegionV3Id;
  const c = colorsFor(r, art);
  const H = horizon;
  const e = EARTH[r];
  const sun = sunFor(art.light, H);
  const grey = art.light === 'overcast' || art.light === 'fluorescent';

  // SKY: three flat bands and the light's one disc
  const sky = (
    <g>
      <rect x={0} y={0} width={1080} height={H + 4} fill={c.skyTop} />
      <rect x={0} y={H * 0.42} width={1080} height={H * 0.58 + 4} fill={c.skyMid} />
      <rect x={0} y={H * 0.74} width={1080} height={H * 0.26 + 4} fill={c.skyLow} />
      {sun.show && (
        <g>
          <circle cx={sun.x} cy={sun.y} r={sun.r * 1.7} fill={mix(c.skyLow, c.sun, 0.35)} opacity={c.night ? 0 : 0.55} />
          <circle cx={sun.x} cy={sun.y} r={sun.r} fill={c.sun} />
          {c.night && <circle cx={sun.x + sun.r * 0.4} cy={sun.y - sun.r * 0.2} r={sun.r * 0.85} fill={c.skyTop} />}
        </g>
      )}
      {c.night && scatter(26, 91, 60, H * 0.6, pan * 0.02, 0.02).map((p) =>
        <circle key={p.i} cx={p.x} cy={p.y} r={1.5 + p.k * 2} fill={c.paper} opacity={0.5 + 0.3 * p.k} />)}
      {/* clouds: long flat strokes, a printmaker's sky, drifting slower than the land */}
      {!c.night && scatter(grey ? 7 : 4, 83 + r.length, 140, H * 0.62, pan * 0.15 + frame * 0.25, 1).map((p) => {
        const w = 160 + p.k * 260, h = 18 + p.t * 16;
        return <g key={p.i} opacity={grey ? 0.55 : 0.7}>
          <rect x={p.x} y={p.y} width={w} height={h} rx={h / 2} fill={mix(c.paper, c.skyMid, 0.25)} />
          <rect x={p.x + w * 0.25} y={p.y - h * 0.7} width={w * 0.45} height={h} rx={h / 2} fill={mix(c.paper, c.skyMid, 0.25)} />
        </g>;
      })}
    </g>
  );

  // LAND: a far ridge, a mid band and the near ground, each one flat colour
  const land = (
    <g>
      <path d={ridge(H, 40 + 220 * e.relief, 11 + r.length, pan * 0.08)} fill={c.far} />
      {e.relief > 0.2 && <path d={ridge(H, 20 + 120 * e.relief, 29 + r.length, pan * 0.18, 130)} fill={mix(c.far, c.mid, 0.5)} />}
      <rect x={0} y={H} width={1080} height={1960 - H} fill={c.near} />
      <rect x={0} y={H} width={1080} height={Math.max(30, (1960 - H) * 0.12)} fill={c.mid} />
      <rect x={0} y={H + Math.max(30, (1960 - H) * 0.12)} width={1080} height={(1960 - H) * 0.18} fill={mix(c.mid, c.near, 0.5)} />
      <path d={`M0 ${H} L1080 ${H}`} stroke={c.line} strokeWidth={2} opacity={0.18} />
    </g>
  );

  const depth = (y: number) => Math.max(0, Math.min(1, (y - H) / 700));

  const features = (() => {
    switch (r) {
      case 'blackland': {
        const rows = Array.from({length: 22}).map((_, i) => {
          const t = i / 21, x = -900 + t * 2880 - ((pan * 0.6) % 131);
          return <path key={i} d={`M${540 + (x - 540) * 0.02} ${H + 6} L${x} 1980`} stroke={c.plant} strokeWidth={9} strokeLinecap="round" />;
        });
        return <g>
          <g>{rows}</g>
          <Elevator x={220 - pan * 0.08} y={H + 2} s={0.5} c={c} />
          <Crown x={420 - pan * 0.15} y={H + 8} s={0.32} c={c} far seed={4} />
          <Crown x={680 - pan * 0.15} y={H + 10} s={0.36} c={c} far seed={9} />
        </g>;
      }
      case 'cross_timbers':
        return <g>
          {scatter(13, 21, H - 4, H + 10, pan, 0.25).map((p) => <Crown key={p.i} x={p.x} y={p.y} s={0.4} c={c} far seed={p.i + 2} />)}
          {scatter(4, 25, H + 70, H + 180, pan, 0.45).map((p) => <Crown key={`m${p.i}`} x={p.x} y={p.y} s={0.5 + p.t * 0.25}
            c={c} far={depth(p.y) < 0.2} seed={p.i + 30} />)}
          <Fence y={H + 210} pan={pan * 0.6} c={c} s={0.7} />
          <Ticks H={H} pan={pan} c={c} color={mix(c.near, c.paper, 0.25)} y0={H + 130} />
        </g>;
      case 'gulf': {
        const water = mix(mix(c.skyLow, c.accent2, 0.35), c.near, 0.15);
        return <g>
          <path d={`M-40 ${H - 4} L1120 ${H - 4}`} stroke={mix(c.paper, c.far, 0.4)} strokeWidth={6} />
          {[120, 300, 480, 760, 940].map((x, i) => <Turbine key={i} x={x - pan * 0.05} y={H - 2} s={0.28} frame={frame} c={c} seed={i} />)}
          <path d={`M300 ${H + 6} C520 ${H + 200} 980 ${H + 300} 900 ${H + 560} S280 1700 360 1980 L1140 1980 L1140 ${H + 6} Z`}
            fill={water} transform={`translate(${-pan * 0.3} 0)`} />
          {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${640 + i * 60 - pan * 0.3} ${H + 300 + i * 180} q40 -8 80 0`}
            stroke={c.paper} strokeWidth={4} strokeLinecap="round" opacity={0.45} fill="none" />)}
          <Ticks H={H} pan={pan} c={c} color={c.plant} n={34} seed={7} />
        </g>;
      }
      case 'high_plains':
        return <g>
          <path d={`M-40 ${H + 6} L1120 ${H + 6} L1120 ${H + 140} L620 ${H + 30} Z`} fill={c.plant} />
          <Road H={H} color={mix(c.paper, c.near, 0.3)} c={c} pan={pan} />
          {[60, 180, 330, 700, 860, 1010].map((x, i) => <Turbine key={i} x={x - pan * 0.04} y={H + 2} s={0.3} frame={frame} c={c} seed={i} />)}
          <Elevator x={470 - pan * 0.04} y={H + 2} s={0.34} c={c} />
          <Ticks H={H} pan={pan} c={c} color={mix(c.near, c.line, 0.15)} seed={11} />
        </g>;
      case 'hill_country':
        return <g>
          {scatter(12, 31, H + 30, H + 280, pan, 0.5).map((p) => <Crown key={p.i} x={p.x} y={p.y} s={0.36 + p.t * 0.22} c={c}
            far={depth(p.y) < 0.15} seed={p.i} spread={p.k > 0.5 ? 1.25 : 0.8} />)}
          <Fence y={H + 310} pan={pan * 0.8} c={c} s={0.8} />
          {scatter(10, 37, H + 330, 1940, pan, 1).map((p) => <ellipse key={`r${p.i}`} cx={p.x} cy={p.y} rx={14 + p.t * 30}
            ry={8 + p.t * 16} fill={mix(c.paper, c.near, 0.25)} stroke={c.line} strokeWidth={2} strokeOpacity={0.35} />)}
          <Ticks H={H} pan={pan} c={c} color={mix(c.plant, c.near, 0.3)} seed={13} y0={H + 300} />
        </g>;
      case 'piney_woods': {
        const left = scatter(6, 41, H + 40, H + 600, pan, 0.6).map((p) => ({...p, x: -40 + p.k * 220}));
        const right = scatter(6, 43, H + 40, H + 600, pan, 0.6).map((p) => ({...p, x: 860 + p.k * 220}));
        return <g>
          {scatter(16, 47, H - 6, H + 16, pan, 0.2).map((p) => <Pine key={`f${p.i}`} x={p.x} y={p.y} s={0.38} c={c} far />)}
          <Road H={H} color={mix('#9a5c4a', c.near, 0.35)} c={c} pan={pan} />
          {[...left, ...right].sort((a, b) => a.y - b.y).map((p, j) =>
            <Pine key={j} x={p.x} y={p.y} s={0.55 + ((p.y - H) / 600) * 1.1} c={c} />)}
        </g>;
      }
      case 'post_oak':
        return <g>
          {scatter(8, 51, H - 4, H + 220, pan, 0.4).map((p) => <Crown key={p.i} x={p.x} y={p.y} s={0.3 + p.t * 0.35} c={c}
            far={depth(p.y) < 0.15} seed={p.i + 5} />)}
          <Ticks H={H} pan={pan} c={c} color={mix(c.near, c.paper, 0.3)} n={40} seed={17} y0={H + 60} />
        </g>;
      case 'rolling_plains':
        return <g>
          <path d={`M640 ${H - 2} L700 ${H - 70} Q760 ${H - 82} 900 ${H - 76} L960 ${H - 2} Z`} fill={mix(c.near, c.far, 0.45)}
            transform={`translate(${-pan * 0.1} 0)`} />
          <g transform={`translate(${760 - pan * 0.35} ${H + 120}) scale(0.55)`} fill={mix(c.nearDark, c.line, 0.4)}>
            <rect x={-10} y={-160} width={20} height={160} />
            <g transform={`rotate(${Math.sin(frame / 18) * 12} 0 -160)`}><rect x={-130} y={-172} width={260} height={24} rx={4} />
              <path d="M130 -172 q40 0 40 30 l-40 0 Z" /></g>
            <rect x={-60} y={-6} width={120} height={10} />
          </g>
          {scatter(8, 57, H + 20, H + 260, pan, 0.5).map((p) => <Crown key={p.i} x={p.x} y={p.y} s={0.22 + p.t * 0.22} c={c}
            far={depth(p.y) < 0.15} seed={p.i + 9} spread={1.4} />)}
          <Fence y={H + 170} pan={pan * 0.5} c={c} s={0.5} />
          <Ticks H={H} pan={pan} c={c} color={mix(c.near, c.paper, 0.25)} seed={19} y0={H + 170} />
        </g>;
      case 'trans_pecos': {
        const mesa = mix(mix('#c0603e', c.far, 0.35), c.near, 0.2);
        return <g>
          <path transform={`translate(${-pan * 0.12} 0)`} d={`M-80 ${H + 4} L-60 ${H - 150} L140 ${H - 170} L200 ${H - 120} L420 ${H - 130}
            L470 ${H - 60} L640 ${H - 70} L700 ${H - 190} L960 ${H - 200} L1010 ${H - 140} L1160 ${H - 150} L1160 ${H + 4} Z`} fill={mesa} />
          {[0, 1].map((i) => <path key={i} transform={`translate(${-pan * 0.12} 0)`} d={`M-80 ${H - 110 + i * 46} L1160 ${H - 120 + i * 46}`}
            stroke={mix(mesa, c.line, 0.25)} strokeWidth={5} />)}
          {scatter(6, 61, H + 60, H + 500, pan, 0.8).map((p) => {
            const s = 0.35 + p.t * 0.7;
            return <g key={p.i} stroke={c.plantDark} strokeWidth={5 * s + 1} strokeLinecap="round">
              {[-40, -20, 0, 20, 40].map((a) => <path key={a} d={`M${p.x} ${p.y} l${Math.sin(a * Math.PI / 180) * 70 * s} ${-Math.cos(a * Math.PI / 180) * 70 * s}`} />)}
            </g>;
          })}
          {scatter(14, 63, H + 80, 1940, pan, 1).map((p) => <ellipse key={`r${p.i}`} cx={p.x} cy={p.y} rx={10 + p.t * 26}
            ry={6 + p.t * 12} fill={mix(c.near, c.paper, 0.25)} stroke={c.line} strokeWidth={2} strokeOpacity={0.35} />)}
        </g>;
      }
      case 'south_texas':
      default:
        return <g>
          <Road H={H} color={mix(c.paper, c.near, 0.25)} c={c} curve={0.6} pan={pan} />
          {scatter(11, 71, H + 10, H + 240, pan, 0.4).map((p) => <Crown key={p.i} x={p.x} y={p.y} s={0.22 + p.t * 0.3} c={c}
            far={depth(p.y) < 0.15} seed={p.i + 2} spread={1.4} />)}
          {scatter(6, 73, H + 160, H + 460, pan, 0.8).map((p) => {
            const s = 0.45 + p.t * 0.5;
            return <g key={`p${p.i}`} fill={c.plant} stroke={c.line} strokeWidth={2} strokeOpacity={0.4}>
              <ellipse cx={p.x} cy={p.y - 40 * s} rx={24 * s} ry={38 * s} />
              <ellipse cx={p.x - 28 * s} cy={p.y - 78 * s} rx={20 * s} ry={30 * s} transform={`rotate(-20 ${p.x - 28 * s} ${p.y - 78 * s})`} />
              <ellipse cx={p.x + 26 * s} cy={p.y - 88 * s} rx={18 * s} ry={28 * s} transform={`rotate(18 ${p.x + 26 * s} ${p.y - 88 * s})`} />
            </g>;
          })}
          <Ticks H={H} pan={pan} c={c} color={mix(c.near, c.line, 0.15)} seed={23} y0={H + 160} />
        </g>;
    }
  })();

  return <g>{sky}{land}{features}</g>;
};

/**
 * The v3 region behind an exterior shot, in place of RegionStageV2. Same contract: it sits inside
 * PlaceStage as the episode's first sibling, the horizon is the plate's own mapped into the frame at
 * the shot's zoom, so PlaceSubject still stands drawings on this ground. Interiors, overheads and wall
 * views keep what PlaceStage drew.
 */
export const RegionStageV3: React.FC<{frame: number; shot_s: number; scene_s: number}> = ({frame, scene_s}) => {
  const place = usePlace();
  const art = useArtV3();
  if (!place || place.mode !== 'exterior' || !art) return null;
  const {plate, zoom} = place;
  const cy = plate.camera.cy, OY = (2208 - 1920) / 2;
  const horizon = Math.round(cy - OY + zoom * (plate.horizon_y - cy));
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}} data-region-v3={plate.region}>
      <RegionBackdropV3 region={plate.region} frame={frame} horizon={horizon} pan={scene_s * 14} art={art} />
    </svg>
  );
};

