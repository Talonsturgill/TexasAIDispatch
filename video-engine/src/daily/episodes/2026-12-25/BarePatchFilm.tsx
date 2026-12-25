import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {FilmRenderProps} from '../../../modern/types';
import {actionWindows, type DirectedScene} from '../../../lib/direction';
import {HAIR_V3, SKIN_V3, personFromSpec, type FigureV3Props} from '../../../look3/FigureV3';
import {Txt, clamp01, ease, hash01, jolt, lerp, mix, pop, rgba, drive, usePaint} from '../2026-12-07/parts';
import {makeAct, type Pt} from './acting';

/**
 * bare-patch-1225 (filed December 25th, 2026): "Where not to spray". Hermes Vision maps a ranch from drone
 * photos, marks each unwanted plant and sends spray only there. Every shot is a coded drawing in look v3 on
 * paper under a white noon sky. The lead is THE MARKED MAP: orange rings snap shut on single weeds and one
 * patch gets none. It has no face. Orange is the mark, the route and the spray and nothing else. Blue is held
 * back for the bluebonnets of the last spring picture. Grey is the blanket spray. Throughline: the patch that
 * is left alone. People are role ids for this story. Only Grant Wilkinson is named.
 * BANDS: label chips top left (y 250 to 400), captions from y 1250 down. The action sits between.
 */

const MOM = personFromSpec('mother-wilkinson', {
  skin: SKIN_V3[1], hair: 'short', hairColor: HAIR_V3[6], hat: 'none',
  top: 'coveralls', shirt: '#e6e0cc', pants: '#e6e0cc', trim: '#8a7a66',
  face: {head: 'round', jaw: 'soft', age: 'wrinkles', glasses: 'none', facialHair: 'none', brows: 'straight', hairline: 'low'},
  body: {build: 'broad', posture: 'upright', height: 0.93, shoulders: 'average'},
});
const GRANT = personFromSpec('founder-wilkinson', {
  skin: SKIN_V3[1], hair: 'short', hairColor: '#7a4a2e', hat: 'none',
  top: 'snap', shirt: '#efe9d8', pants: '#59606c', trim: '#c9c0a8',
  face: {head: 'square', jaw: 'strong', age: 'none', glasses: 'none', facialHair: 'beard', brows: 'thick', hairline: 'low'},
  body: {build: 'broad', posture: 'upright', height: 1.04, shoulders: 'wide'},
});
const LE = personFromSpec('pilot-le', {
  skin: SKIN_V3[2], hair: 'short', hairColor: HAIR_V3[0], hat: 'cap', hatColor: '#6b6f4a',
  top: 'tee', shirt: '#8fa3b8', pants: '#4a4b50', trim: '#e8e4da',
  face: {head: 'long', jaw: 'soft', age: 'none', glasses: 'none', facialHair: 'none', brows: 'thin', hairline: 'low'},
  body: {build: 'slim', posture: 'upright', height: 0.99, shoulders: 'narrow'},
});
const SAL = personFromSpec('rancher-salazar', {
  skin: SKIN_V3[4], hair: 'long', hairColor: HAIR_V3[0], hat: 'none',
  top: 'snap', shirt: '#a0583a', pants: '#3f4a5e', trim: '#e8e4da',
  face: {head: 'oval', jaw: 'strong', age: 'none', glasses: 'round', facialHair: 'none', brows: 'straight', hairline: 'low'},
  body: {build: 'average', posture: 'upright', height: 1.06, shoulders: 'average'},
});
const BOONE = personFromSpec('applicator-boone', {
  skin: SKIN_V3[6], hair: 'buzz', hairColor: HAIR_V3[6], hat: 'none',
  top: 'coveralls', shirt: '#6b6f4a', pants: '#6b6f4a', trim: '#2b2118',
  face: {head: 'round', jaw: 'soft', age: 'wrinkles', glasses: 'none', facialHair: 'mustache', brows: 'thick', hairline: 'low'},
  body: {build: 'heavy', posture: 'upright', height: 1.0, shoulders: 'wide'},
});
const DRIVER = personFromSpec('operator-generic', {skin: SKIN_V3[3], hair: 'short', hat: 'cap', hatColor: '#4a4b50', top: 'tee', shirt: '#b59f74'});

const svg = (children: React.ReactNode) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);
const D = Math.PI / 180;
/** the ranch map, in its own 880 by 880 space */
const WEEDS: Pt[] = [[90, 110], [250, 70], [430, 150], [700, 90], [810, 230], [130, 330], [330, 300], [760, 430], [100, 560], [260, 640],
  [420, 780], [640, 800], [800, 660], [180, 810], [560, 250]];
const PX = 520, PY = 520;
/** the outline both left-alone patches share: the map's bare patch and her bluebonnets */
const BLOB = 'M-150 10 C-162 -62 -84 -112 -4 -100 C70 -96 150 -72 156 -2 C160 62 92 106 12 100 C-62 98 -142 82 -150 10 Z';

export const BarePatchFilm: React.FC<FilmRenderProps> = ({board, shot, time_s, shot_s}) => {
  const frame = useCurrentFrame();
  const P = usePaint();
  const p = P.p;
  const t = time_s;
  const act = makeAct(frame, p);
  const W = actionWindows(board.scenes as DirectedScene[]);
  const since = (id: string) => (W[id] ? time_s - W[id].start : -1e9);
  const up = (s: number, d = 0.5) => ease(clamp01(s / d));
  const spoken = ((board as unknown as {words?: {word: string; start: number}[]}).words ?? []);
  const said = (word: string, fallback: number) => {
    const hit = spoken.find((q) => q.start >= shot.start_s - 0.25 && q.start <= shot.start_s + shot.duration_s + 0.25
      && q.word.toLowerCase().replace(/[^a-z0-9']/g, '').startsWith(word));
    return hit ? time_s - hit.start : shot_s - fallback * shot.duration_s;
  };
  const u = clamp01(shot_s / Math.max(0.5, shot.duration_s));

  // ---- colours, all leaning on the board palette
  const soil = mix(p.ground, p.shade, 0.42), grassLt = mix(p.ground, p.paper, 0.45), grassDk = mix(p.ground, p.ink, 0.22);
  const oak = mix('#66714a', p.shade, 0.35), oakDk = mix(oak, p.ink, 0.35), weedC = mix('#7f8a5a', p.shade, 0.2);
  const mauve = mix('#a2688a', p.shade, 0.3), steel = mix('#a9b0b4', p.shade, 0.25), steelDk = mix(steel, p.ink, 0.4);
  const tankC = mix('#ddd6bd', p.shade, 0.12), gloveC = mix('#d3bd72', p.shade, 0.18), wood = mix('#b08c5a', p.shade, 0.25);
  const rust = mix('#a0583a', p.shade, 0.32), spring = mix(p.ground, '#8ea55c', 0.62), mapBase = mix(p.ground, p.paper, 0.6);

  // ---- the land
  const sky = (H: number, sun: Pt | null = [830, 520], r = 92) => (
    <g>
      <rect x={-500} y={-400} width={2080} height={H + 420} fill={p.sky} />
      {sun && <g><circle cx={sun[0]} cy={sun[1]} r={r * 2.1} fill={p.paper} opacity={0.55} /><circle cx={sun[0]} cy={sun[1]} r={r * 1.45} fill={p.paper} opacity={0.7} />
        <circle cx={sun[0]} cy={sun[1]} r={r} fill="#fffdf4" /></g>}
    </g>
  );
  const oaks = (H: number, seed = 0, n = 7, k = 1) => (
    <g>
      <path d={`M-500 ${H + 4} L-500 ${H - 26} Q-120 ${H - 70 - hash01(seed) * 30} 260 ${H - 34} Q560 ${H - 8} 800 ${H - 44} Q1100 ${H - 84 - hash01(seed + 1) * 20} 1580 ${H - 30} L1580 ${H + 4} Z`} fill={mix(p.ground, oak, 0.35)} />
      {Array.from({length: n}).map((_, i) => {
        const r1 = hash01(i * 3.1 + seed), r2 = hash01(i * 7.7 + seed), r3 = hash01(i + seed * 1.3);
        const x = -80 + ((i + r1) / n) * 1240, w = (64 + r2 * 96) * k, h = w * (0.78 + r3 * 0.3), tilt = (r1 - 0.5) * 0.7, by = H - 6 - r3 * 22;
        if (i % 4 === 3) {
          return (<g key={i}><path d={`M${x - w * 0.5} ${by + 6} L${x - w * 0.42} ${by - h * 0.3} L${x - w * 0.1} ${by - h * 0.42} L${x + w * 0.36} ${by - h * 0.26} L${x + w * 0.52} ${by + 6} Z`} fill={mix(p.paper, p.shade, 0.3)} stroke={mix(p.shade, p.ink, 0.3)} strokeWidth={3 * k} strokeLinejoin="round" />
            <path d={`M${x - w * 0.3} ${by - h * 0.12} l${w * 0.5} ${h * 0.04}`} stroke={mix(p.shade, p.ink, 0.2)} strokeWidth={3 * k} /></g>);
        }
        if (i % 5 === 2) {
          return (<path key={i} d={`M${x - w * 0.22} ${by} L${x - w * 0.06} ${by - h * 1.5} L${x + w * 0.02} ${by - h * 1.9} L${x + w * 0.1} ${by - h * 1.4} L${x + w * 0.24} ${by} Z`} fill={oakDk} />);
        }
        return (
          <g key={i}>
            <path d={`M${x - w * 0.12} ${by} Q${x - w * (0.2 + tilt * 0.3)} ${by - h * 0.3} ${x - w * 0.42} ${by - h * 0.5} M${x + w * 0.06} ${by} Q${x + w * (0.1 + tilt * 0.4)} ${by - h * 0.3} ${x + w * 0.36} ${by - h * 0.5} M${x} ${by} L${x + w * tilt * 0.3} ${by - h * 0.5}`} stroke={oakDk} strokeWidth={9 * k} fill="none" strokeLinecap="round" />
            <ellipse cx={x - w * (0.5 - tilt * 0.3)} cy={by - h * 0.5} rx={w * 0.62} ry={h * 0.36} fill={oak} />
            <ellipse cx={x + w * (0.42 + tilt * 0.4)} cy={by - h * (0.56 + r2 * 0.14)} rx={w * (0.5 + r3 * 0.2)} ry={h * 0.4} fill={oak} />
            <ellipse cx={x + w * tilt * 0.5} cy={by - h * (0.82 + r1 * 0.12)} rx={w * 0.6} ry={h * 0.4} fill={oak} />
            <ellipse cx={x + w * (0.9 + tilt * 0.3)} cy={by - h * 0.34} rx={w * 0.4} ry={h * 0.24} fill={oak} />
            <path d={`M${x - w * 0.7} ${by - h * 0.4} Q${x - w * 0.1} ${by - h * 0.26} ${x + w * 0.8} ${by - h * 0.36}`} stroke={oakDk} strokeWidth={5 * k} fill="none" strokeLinecap="round" />
          </g>
        );
      })}
    </g>
  );
  const ground = (H: number, col = p.ground, seed = 0) => {
    const tufts = [];
    for (let r = 0; r < 11; r++) {
      const d = r / 10, y = H + 26 + Math.pow(d, 1.6) * (1880 - H), s = lerp(0.3, 1.5, d), n = Math.ceil(9 / s) + 3;
      for (let i = 0; i < n; i++) {
        const x = ((i + hash01(r * 17.3 + i * 5.1 + seed)) / n) * 1280 - 100, k = hash01(r * 3.3 + i * 9.7 + seed);
        tufts.push(<path key={`${r}-${i}`} d={`M${x} ${y} l${-9 * s} ${-26 * s} M${x + 4 * s} ${y} l${3 * s} ${-34 * s} M${x + 9 * s} ${y} l${13 * s} ${-24 * s}`}
          stroke={k > 0.5 ? mix(col, p.paper, 0.4) : mix(col, p.ink, 0.22)} strokeWidth={3.2 * s} strokeLinecap="round" />);
      }
    }
    return <g><rect x={-500} y={H} width={2080} height={3200 - H} fill={col} /><path d={`M-500 ${H} L1580 ${H}`} stroke={mix(col, p.ink, 0.3)} strokeWidth={5} />{tufts}</g>;
  };
  /** dark grass standing in front of the lens along the bottom edge, so the low third is never bare ground */
  const fore = (seed = 0, col = p.ground, n = 7) => (
    <g>
      {Array.from({length: n}).map((_, i) => {
        const x = ((i + hash01(i * 3.3 + seed)) / n) * 1200 - 60, h = 250 + hash01(i * 7.1 + seed) * 300, c = mix(col, p.ink, 0.42 + hash01(i + seed) * 0.16);
        return <path key={i} d={`M${x - 70} 1960 Q${x - 60 + Math.sin(t * 1.3 + i) * 8} ${1960 - h * 0.6} ${x - 96} ${1960 - h * 0.86} Q${x - 36} ${1960 - h * 0.5} ${x - 18} 1960 Q${x - 6 + Math.sin(t * 1.1 + i) * 8} ${1960 - h * 0.7} ${x + 6} ${1960 - h} Q${x + 22} ${1960 - h * 0.5} ${x + 30} 1960 Q${x + 60} ${1960 - h * 0.55} ${x + 104 + Math.sin(t * 1.5 + i) * 8} ${1960 - h * 0.8} Q${x + 80} ${1960 - h * 0.3} ${x + 84} 1960 Z`} fill={c} />;
      })}
    </g>
  );
  /** move a whole staged picture up the frame, clear of the caption bar */
  const lift = (k: number, dx: number, dy: number, children: React.ReactNode) => <g transform={`translate(${dx} ${dy}) scale(${k})`}>{children}</g>;
  /** a thistle rooted at x,y. wilt 0 stands, 1 lies buckled and grey */
  const thistle = (x: number, y: number, s: number, wilt = 0, key: React.Key = 0, lean = 0) => {
    const a = (lean + wilt * 78) * D, h = 150 * s, bx = x + Math.sin(a) * h * 0.55, by = y - h * 0.62, tx = x + Math.sin(a) * h, ty = y - Math.cos(a) * h * (1 - wilt * 0.25);
    const c = mix(weedC, p.shade, wilt * 0.8), hd = mix(mauve, p.shade, wilt * 0.8);
    const leaf = (f: number, side: 1 | -1) => {
      const lx = lerp(x, bx, f), ly = lerp(y, by, f), w = 46 * s * side, dr = wilt * 20 * s;
      return <path d={`M${lx} ${ly} l${w * 0.3} ${-12 * s + dr} l${w * 0.1} ${9 * s} l${w * 0.3} ${-13 * s + dr} l${w * 0.05} ${11 * s} l${w * 0.3} ${-4 * s + dr} l${-w * 0.35} ${14 * s} l${-w * 0.1} ${-7 * s} l${-w * 0.3} ${11 * s} Z`}
        fill={c} stroke={p.ink} strokeWidth={2.4 * s} strokeLinejoin="round" />;
    };
    return (
      <g key={key}>
        <path d={`M${x} ${y} Q${bx} ${by} ${tx} ${ty}`} stroke={p.ink} strokeWidth={10 * s} fill="none" strokeLinecap="round" />
        <path d={`M${x} ${y} Q${bx} ${by} ${tx} ${ty}`} stroke={c} strokeWidth={5 * s} fill="none" strokeLinecap="round" />
        {leaf(0.2, 1)}{leaf(0.45, -1)}{leaf(0.75, 1)}
        <g transform={`translate(${tx} ${ty}) rotate(${a / D})`}>
          <path d={Array.from({length: 9}).map((_, i) => `M0 0 L${Math.sin((i - 4) * 0.36) * 34 * s} ${-Math.cos((i - 4) * 0.36) * 36 * s}`).join(' ')} stroke={hd} strokeWidth={5 * s} strokeLinecap="round" />
          <ellipse cx={0} cy={2 * s} rx={17 * s} ry={19 * s} fill={c} stroke={p.ink} strokeWidth={3 * s} />
          <path d={`M${-12 * s} ${-2 * s} l${24 * s} 0 M${-13 * s} ${7 * s} l${26 * s} 0`} stroke={p.ink} strokeWidth={1.6 * s} />
        </g>
      </g>
    );
  };
  /** thistles scattered over the ground to the horizon */
  const scatter = (H: number, n: number, seed = 0, skip: (x: number, y: number) => boolean = () => false, bottom = 1260) => {
    const list: {x: number; y: number; s: number; i: number}[] = [];
    for (let i = 0; i < n; i++) {
      const d = Math.pow(hash01(i * 12.9 + seed), 0.8), x = hash01(i * 78.2 + seed + 4) * 1240 - 80, y = H + 16 + Math.pow(d, 1.5) * (bottom - H), s = lerp(0.16, 1.0, Math.pow(d, 1.3));
      if (!skip(x, y)) list.push({x, y, s, i});
    }
    return list.sort((a, b) => a.y - b.y);
  };
  /** one bluebonnet plant: a pale dotted outline in summer, a blue stalk in bloom (0 to 1) */
  const bonnet = (x: number, y: number, s: number, bloom = 0, key: React.Key = 0, sway = 0) => {
    const ghost = bloom <= 0, b = ghost ? 1 : clamp01(bloom), h = 118 * s * (ghost ? 1 : pop(b * 0.6, 0.42)), green = ghost ? rgba(p.paper, 0.92) : mix('#6f8f52', p.shade, 0.15);
    const blue = ghost ? '#fffdf4' : p.accent2, dash = ghost ? `${4 * s} ${4 * s}` : undefined;
    return (
      <g key={key}>
        {[-70, -35, 0, 35, 70].map((a, i) => (
          <ellipse key={i} cx={x + Math.sin(a * D) * 26 * s} cy={y - Math.cos(a * D) * 16 * s - 4 * s} rx={7 * s} ry={20 * s} transform={`rotate(${a} ${x + Math.sin(a * D) * 26 * s} ${y - Math.cos(a * D) * 16 * s - 4 * s})`}
            fill={green} stroke={p.ink} strokeWidth={2.2 * s} strokeDasharray={dash} />
        ))}
        {b > 0 && (
          <g transform={`rotate(${sway} ${x} ${y})`}>
            <path d={`M${x} ${y - 8 * s} L${x} ${y - h}`} stroke={p.ink} strokeWidth={7 * s} strokeLinecap="round" strokeDasharray={dash} /><path d={`M${x} ${y - 8 * s} L${x} ${y - h}`} stroke={ghost ? p.paper : green} strokeWidth={3.4 * s} strokeLinecap="round" />
            {Array.from({length: 7}).map((_, i) => {
              const f = i / 6, fy = y - h * (0.36 + f * 0.66), w = lerp(15, 6, f) * s, on = clamp01(b * 9 - i - 1.2);
              return on > 0 && (
                <g key={i} transform={`translate(${x} ${fy}) scale(${pop(on, 0.6)})`}>
                  <ellipse cx={-w * 0.7} cy={0} rx={w} ry={8.5 * s} fill={i === 6 ? p.paper : blue} stroke={p.ink} strokeWidth={2 * s} strokeDasharray={dash} />
                  <ellipse cx={w * 0.7} cy={-3 * s} rx={w} ry={8.5 * s} fill={i >= 5 ? p.paper : blue} stroke={p.ink} strokeWidth={2 * s} strokeDasharray={dash} />
                  {i < 5 && !ghost && <circle cx={0} cy={-1 * s} r={2.6 * s} fill={p.paper} />}
                </g>
              );
            })}
          </g>
        )}
      </g>
    );
  };
  /** her patch on the ground: bare soil, a dotted edge, plants. sx,sy squash the shared outline into the ground plane */
  const SPOTS: Pt[] = [[-96, -8], [-40, -46], [26, -52], [88, -22], [-64, 34], [2, 6], [58, 40], [-8, 62], [112, 26], [-116, 30]];
  const patch = (x: number, y: number, sx: number, sy: number, bloomAt: (i: number) => number = () => 0, ps = 1, edge = true) => (
    <g>
      <path d={BLOB} transform={`translate(${x} ${y}) scale(${sx} ${sy})`} fill={soil} stroke={p.ink} strokeWidth={edge ? 3 / sx : 0} strokeDasharray={`${8 / sx} ${8 / sx}`} />
      {[...SPOTS].map((q, i) => ({q, i})).sort((a, b) => a.q[1] - b.q[1]).map(({q, i}) => bonnet(x + q[0] * sx, y + q[1] * sy + 10 * ps, ps * (0.86 + hash01(i * 3.7) * 0.3), bloomAt(i), i, Math.sin(t * 2.2 + i) * 2.5))}
    </g>
  );

  // ---- her gear
  const fist = ([x, y]: Pt, sc: number, rot = 0, col = gloveC) => (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${sc})`}>
      <rect x={-13} y={-13} width={25} height={26} rx={8} fill={col} stroke={p.ink} strokeWidth={2.6} />
      <path d="M-4 -6 L10 -6 M-4 0 L10 0 M-4 6 L10 6" stroke={p.ink} strokeWidth={1.5} strokeLinecap="round" />
      <rect x={-24} y={-11} width={12} height={22} rx={3} fill={mix(col, p.shade, 0.3)} stroke={p.ink} strokeWidth={2.4} />
    </g>
  );
  type Actor = ReturnType<typeof act>;
  /** the backpack tank, drawn behind her. pump 0 to 1 works the lever */
  const tank = (a: Actor, pump = 0) => (
    <g transform={`translate(${a.sh[0]} ${a.sh[1]}) rotate(${a.lean}) scale(${a.sc})`}>
      <path d={`M${-a.dir * 82} 96 L${-a.dir * 138} ${52 + pump * 70}`} stroke={p.ink} strokeWidth={11} strokeLinecap="round" /><path d={`M${-a.dir * 82} 96 L${-a.dir * 138} ${52 + pump * 70}`} stroke={steel} strokeWidth={5} strokeLinecap="round" />
      <rect x={-86 - a.dir * 14} y={-52} width={172} height={236} rx={30} fill={tankC} stroke={p.ink} strokeWidth={5} />
      <rect x={-22 - a.dir * 14} y={-72} width={44} height={24} rx={6} fill={steelDk} stroke={p.ink} strokeWidth={4} />
      <path d={`M${-70 - a.dir * 14} 40 l140 0 M${-70 - a.dir * 14} 110 l140 0`} stroke={mix(tankC, p.shade, 0.5)} strokeWidth={5} />
    </g>
  );
  const straps = (a: Actor) => (
    <g transform={`translate(${a.sh[0]} ${a.sh[1]}) rotate(${a.lean}) scale(${a.sc})`} fill="none" stroke={p.ink} strokeWidth={13} strokeLinecap="round">
      <path d="M-36 -18 Q-44 60 -30 148" /><path d="M36 -18 Q44 60 30 148" />
      <path d="M-36 -18 Q-44 60 -30 148 M36 -18 Q44 60 30 148" stroke={steelDk} strokeWidth={7} />
    </g>
  );
  /** the full-face respirator on her head. off 0 worn, 1 lifted clear above the brow. flash sweeps a glint over the lens */
  const mask = (a: Actor, off = 0, flash = -1, clear = 0) => {
    const r = a.hh / 44;
    return (
      <g transform={`translate(${a.head[0]} ${a.head[1]}) rotate(${a.lean - off * 18 * a.dir}) scale(${a.sc * r}) translate(${a.dir * 4} ${-off * 96})`}>
        <path d="M-40 -8 Q-58 -4 -46 6 M40 -8 Q58 -4 46 6" stroke={p.ink} strokeWidth={7} fill="none" strokeLinecap="round" />
        <clipPath id={`bp-lens-${shot.view}`}><rect x={-37} y={-26} width={74} height={36} rx={14} /></clipPath>
        <rect x={-37} y={-26} width={74} height={36} rx={14} fill={rgba('#fffdf4', lerp(0.97, 0.28, clear))} stroke={p.ink} strokeWidth={4} />
        <g clipPath={`url(#bp-lens-${shot.view})`}>
          <path d="M-30 6 L-14 -24 M-18 8 L-6 -14" stroke={clear > 0.5 ? '#fffdf4' : mix(p.sky, p.shade, 0.35)} strokeWidth={4} opacity={0.8} strokeLinecap="round" />
          {flash >= 0 && flash <= 1 && <path d={`M${lerp(-70, 60, flash)} 14 l26 -46 l22 0 l-26 46 Z`} fill="#fffdf4" opacity={0.95} />}
        </g>
        <path d="M-27 10 Q-30 44 0 47 Q30 44 27 10 Q0 3 -27 10 Z" fill={mix(p.shade, p.ink, 0.25)} stroke={p.ink} strokeWidth={4} strokeLinejoin="round" />
        <circle cx={-32} cy={31} r={15} fill={mix(p.shade, p.paper, 0.35)} stroke={p.ink} strokeWidth={4} /><circle cx={32} cy={31} r={15} fill={mix(p.shade, p.paper, 0.35)} stroke={p.ink} strokeWidth={4} />
        <path d="M-38 31 l12 0 M-32 25 l0 12 M26 31 l12 0 M32 25 l0 12 M-8 28 l16 0 M-8 35 l16 0" stroke={p.ink} strokeWidth={2.4} />
      </g>
    );
  };
  /** the wand in a fist at a, its tip at b. A hose trails back to c */
  const wand = (a: Pt, b: Pt, c?: Pt, w = 1) => (
    <g fill="none" strokeLinecap="round">
      {c && <g><path d={`M${a[0]} ${a[1]} Q${(a[0] + c[0]) / 2} ${Math.max(a[1], c[1]) + 120 * w} ${c[0]} ${c[1]}`} stroke={p.ink} strokeWidth={12 * w} /><path d={`M${a[0]} ${a[1]} Q${(a[0] + c[0]) / 2} ${Math.max(a[1], c[1]) + 120 * w} ${c[0]} ${c[1]}`} stroke={steelDk} strokeWidth={6 * w} /></g>}
      <path d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke={p.ink} strokeWidth={13 * w} /><path d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke={steel} strokeWidth={6.5 * w} />
      <circle cx={b[0]} cy={b[1]} r={9 * w} fill={steelDk} stroke={p.ink} strokeWidth={3.5 * w} />
    </g>
  );
  /** spray from a to b: an orange cone and droplets. k 0 to 1 opens it. grey for blanket spray */
  const cone = (a: Pt, b: Pt, k: number, spread = 0.3, col = p.accent, key: React.Key = 0) => {
    if (k <= 0) return null;
    const dx = (b[0] - a[0]) * clamp01(k), dy = (b[1] - a[1]) * clamp01(k), nx = -dy * spread, ny = dx * spread;
    return (
      <g key={key}>
        <path d={`M${a[0]} ${a[1]} L${a[0] + dx + nx} ${a[1] + dy + ny} Q${a[0] + dx * 1.08} ${a[1] + dy * 1.08} ${a[0] + dx - nx} ${a[1] + dy - ny} Z`} fill={col} opacity={0.82} />
        {Array.from({length: 9}).map((_, i) => {
          const f = (t * 2.6 + i / 9) % 1, o = (hash01(i * 5.3) - 0.5) * 1.7;
          return <circle key={i} cx={a[0] + dx * f + nx * o * f} cy={a[1] + dy * f + ny * o * f} r={4 + hash01(i) * 5} fill={p.paper} opacity={0.75} />;
        })}
      </g>
    );
  };
  const shadow = (x: number, y: number, w: number) => <ellipse cx={x} cy={y} rx={w} ry={w * 0.13} fill={rgba(p.ink, 0.24)} />;
  const tab = (text: string, x: number, y: number, size = 52, on = 1) => on > 0 && (
    <g transform={`translate(${x} ${y}) scale(${pop(on)})`}>
      <rect x={-(text.length * size * 0.27 + 22)} y={-size * 0.8} width={text.length * size * 0.54 + 44} height={size * 1.16} fill={p.paper} stroke={p.ink} strokeWidth={5} />
      <Txt P={P} x={0} y={size * 0.12} size={size} spacing={2}>{text}</Txt>
    </g>
  );
  /** mother, whole: tank behind, body, straps, mask, gloves. Returns the pieces in paint order */
  const mom = (id: string, o: Parameters<typeof act>[2], g: {pump?: number; off?: number; flash?: number; tank?: boolean; clear?: number} = {}) => {
    const a = act(id, MOM, o);
    return {a, el: <g>{g.tank !== false && tank(a, g.pump ?? 0)}{a.legs}{a.body}{straps(a)}{a.far}{fist(a.f, a.sc * 1.1)}{mask(a, g.off ?? 0, g.flash ?? -1, g.clear ?? 0)}</g>,
      near: <g>{a.near}{fist(a.n, a.sc * 1.1)}</g>};
  };

  // ---- the map
  const rosette = (x: number, y: number, r: number, rot = 0, col = weedC, key: React.Key = 0, sw = 2.4) => (
    <g key={key} transform={`translate(${x} ${y}) rotate(${rot})`}>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <path key={a} transform={`rotate(${a})`} d={`M0 0 C${r * 0.16} ${-r * 0.3} ${r * 0.42} ${-r * 0.34} ${r * 0.5} ${-r * 0.12} C${r * 0.68} ${-r * 0.36} ${r * 0.9} ${-r * 0.2} ${r} 0 C${r * 0.9} ${r * 0.2} ${r * 0.68} ${r * 0.36} ${r * 0.5} ${r * 0.12} C${r * 0.42} ${r * 0.34} ${r * 0.16} ${r * 0.3} 0 0 Z`}
          fill={col} stroke={p.ink} strokeWidth={sw} strokeLinejoin="round" />
      ))}
      <circle r={r * 0.14} fill={mix(col, p.ink, 0.4)} />
    </g>
  );
  const clump = (x: number, y: number, r: number, key: React.Key = 0, col = mix(grassLt, '#93a05e', 0.5)) => (
    <g key={key}>
      {Array.from({length: 13}).map((_, i) => {
        const a = (i / 13) * 360 + hash01(i * 3 + x) * 20, l = r * (0.7 + hash01(i * 7 + y) * 0.4);
        return <path key={i} d={`M${x} ${y} Q${x + Math.cos(a * D) * l * 0.5 + 6} ${y + Math.sin(a * D) * l * 0.5 - 6} ${x + Math.cos(a * D) * l} ${y + Math.sin(a * D) * l}`} stroke={p.ink} strokeWidth={r * 0.13} fill="none" strokeLinecap="round" />;
      })}
      {Array.from({length: 13}).map((_, i) => {
        const a = (i / 13) * 360 + hash01(i * 3 + x) * 20, l = r * (0.7 + hash01(i * 7 + y) * 0.4);
        return <path key={i} d={`M${x} ${y} Q${x + Math.cos(a * D) * l * 0.5 + 6} ${y + Math.sin(a * D) * l * 0.5 - 6} ${x + Math.cos(a * D) * l} ${y + Math.sin(a * D) * l}`} stroke={col} strokeWidth={r * 0.07} fill="none" strokeLinecap="round" />;
      })}
    </g>
  );
  const weed3 = (x: number, y: number, s: number, wilt = 0, key: React.Key = 0) => (
    <g key={key} transform={`translate(${x} ${y})`}>
      <g transform="scale(1 0.42)">{rosette(0, 0, 74 * s, 12, mix(weedC, p.shade, wilt * 0.8), 0, 3.4)}</g>
      {[-1, 0, 1].map((i) => <path key={i} transform={`rotate(${i * 30 + wilt * 60 * (i || 1)}) scale(${s})`} d="M0 0 C-14 -20 -20 -44 -8 -52 C-18 -70 -8 -92 0 -100 C8 -92 18 -70 8 -52 C20 -44 14 -20 0 0 Z" fill={mix(weedC, p.shade, wilt * 0.8)} stroke={p.ink} strokeWidth={2.6} strokeLinejoin="round" />)}
    </g>
  );
  /** the whole ranch map. ring(i) 0 to 1 snaps a ring on weed i, solid(i) fills it, outline draws the bare patch's edge */
  const mapArt = (o: {ring?: (i: number) => number; solid?: (i: number) => number; outline?: number; pulse?: number; route?: number; split?: number} = {}) => (
    <g>
      <rect x={0} y={0} width={880} height={880} fill={mapBase} />
      {Array.from({length: 60}).map((_, i) => <path key={i} d={`M${hash01(i * 3.1) * 860 + 10} ${hash01(i * 9.2) * 860 + 10} l${10 + hash01(i) * 18} ${-4 + hash01(i * 2) * 8}`} stroke={mix(mapBase, p.shade, 0.3)} strokeWidth={3} strokeLinecap="round" />)}
      <path d="M-10 690 C180 650 240 470 420 420 C600 370 700 300 890 330" fill="none" stroke={mix(mapBase, p.paper, 0.6)} strokeWidth={22} />
      <path d="M-10 690 C180 650 240 470 420 420 C600 370 700 300 890 330" fill="none" stroke={mix(mapBase, p.shade, 0.45)} strokeWidth={3} strokeDasharray="14 10" />
      <path d="M40 30 L850 54 L836 850 L52 838 Z" fill="none" stroke={p.ink} strokeWidth={3} strokeDasharray="3 13" strokeLinecap="round" />
      <path d="M610 560 C590 520 640 480 700 500 C760 505 770 570 720 590 C680 612 630 600 610 560 Z" fill={mix(p.shade, p.paper, 0.45)} stroke={mix(p.shade, p.ink, 0.2)} strokeWidth={3} />
      {[[330, 520, 34], [372, 548, 24], [150, 190, 30], [690, 220, 26], [300, 860, 28], [540, 700, 22]].map(([x, y, r], i) => (
        <g key={i}><ellipse cx={x + 7} cy={y + 8} rx={r} ry={r * 0.9} fill={rgba(p.ink, 0.2)} /><path d={`M${x - r} ${y} Q${x - r * 0.8} ${y - r} ${x} ${y - r * 0.9} Q${x + r} ${y - r * 0.8} ${x + r} ${y + r * 0.1} Q${x + r * 0.6} ${y + r} ${x - r * 0.2} ${y + r * 0.85} Q${x - r} ${y + r * 0.7} ${x - r} ${y} Z`} fill={oak} stroke={oakDk} strokeWidth={3} /></g>
      ))}
      {/* the patch of native grass the rings leave alone */}
      <g transform={`translate(${PX} ${PY})`}>
        <path d={BLOB} transform="scale(0.62)" fill={mix(mapBase, '#a9b070', 0.55)} />
        {SPOTS.map((q, i) => <path key={i} d={`M${q[0] * 0.58} ${q[1] * 0.58} l-7 -13 M${q[0] * 0.58 + 3} ${q[1] * 0.58} l1 -17 M${q[0] * 0.58 + 6} ${q[1] * 0.58} l8 -12`} stroke={mix('#8a9457', p.ink, 0.25)} strokeWidth={3} strokeLinecap="round" />)}
        {(o.outline ?? 0) > 0 && <path d={BLOB} transform="scale(0.7)" fill="none" stroke={p.ink} strokeWidth={5} strokeDasharray="12 9" strokeLinecap="round" pathLength={100} opacity={clamp01((o.outline ?? 0) * 3)} />}
      </g>
      {WEEDS.map((q, i) => rosette(q[0], q[1], 17, hash01(i * 4.4) * 60, mix(weedC, p.ink, 0.25), i, 2))}
      {[1, 2, 3].map((i) => <path key={i} d={`M${i * 220} 0 L${i * 220} 880 M0 ${i * 220} L880 ${i * 220}`} stroke={rgba(p.paper, 0.75)} strokeWidth={2.5} />)}
      {(o.route ?? 0) > 0 && [0, 1].map((n) => {
        const sp = o.split ?? 0, d = `M90 110 L250 70 L430 150 L560 250 L700 90 L810 230 L760 430 L${720 - sp * 0} 470 C${700 + sp * 30} ${520 - sp * 150} ${360 - sp * 30} ${520 - sp * 150} 330 300 L130 330 L100 560 L260 640 C${330} ${640 + sp * 70} ${600} ${660 + sp * 70} 800 660 L640 800 L420 780 L180 810`;
        return <path key={n} d={d} fill="none" stroke={n ? p.accent : p.paper} strokeWidth={n ? 9 : 17} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - clamp01(o.route ?? 0)} />;
      })}
      {WEEDS.map((q, i) => {
        const k = o.ring ? o.ring(i) : 0, sd = o.solid ? o.solid(i) : 0;
        if (k <= 0) return null;
        const beat = 1 + (o.pulse ?? 0) * 0.14 * Math.sin(t * 7 + i * 1.3);
        return (
          <g key={`r${i}`} transform={`translate(${q[0]} ${q[1]}) scale(${(2.1 - 1.1 * pop(k, 0.9)) * beat})`}>
            <circle r={31} fill={sd > 0 ? rgba(p.accent, 0.3 * clamp01(sd * 3)) : 'none'} stroke={p.paper} strokeWidth={13} opacity={clamp01(k * 3)} />
            <circle r={31} fill="none" stroke={p.accent} strokeWidth={sd > 0 ? 11 : 7.5} opacity={clamp01(k * 3)} strokeDasharray={sd > 0 ? undefined : '15 6'} />
            {sd > 0 && <path d="M-13 1 L-4 11 L15 -11" fill="none" stroke={p.ink} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - clamp01(sd * 3)} />}
          </g>
        );
      })}
    </g>
  );
  const paperBg = <g><rect x={-500} y={-400} width={2080} height={2800} fill={mix(p.paper, p.ground, 0.16)} />
    {Array.from({length: 26}).map((_, i) => <path key={i} d={`M-200 ${80 + i * 74} L1280 ${80 + i * 74}`} stroke={rgba(p.shade, 0.1)} strokeWidth={3} />)}</g>;
  /** a quad survey drone seen from the side (top false) or from above */
  const drone = (x: number, y: number, s: number, top = false, tilt = 0) => (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}>
      {top ? (
        <g>
          <path d="M-70 -70 L70 70 M70 -70 L-70 70" stroke={p.ink} strokeWidth={17} strokeLinecap="round" /><path d="M-70 -70 L70 70 M70 -70 L-70 70" stroke={steel} strokeWidth={8} strokeLinecap="round" />
          {[[-70, -70], [70, -70], [-70, 70], [70, 70]].map(([a, b], i) => <g key={i}><circle cx={a} cy={b} r={46} fill={rgba(p.paper, 0.5)} stroke={p.ink} strokeWidth={3} />
            <path d={`M${a - 44 * Math.cos(t * 40 + i)} ${b - 44 * Math.sin(t * 40 + i)} L${a + 44 * Math.cos(t * 40 + i)} ${b + 44 * Math.sin(t * 40 + i)}`} stroke={p.ink} strokeWidth={5} /></g>)}
          <rect x={-36} y={-46} width={72} height={92} rx={22} fill={tankC} stroke={p.ink} strokeWidth={5} /><rect x={-14} y={-30} width={28} height={22} rx={5} fill={steelDk} />
        </g>
      ) : (
        <g>
          <path d="M-120 -8 L120 -8" stroke={p.ink} strokeWidth={16} strokeLinecap="round" /><path d="M-120 -8 L120 -8" stroke={steel} strokeWidth={8} strokeLinecap="round" />
          {[-120, -44, 44, 120].map((a, i) => <g key={i}><rect x={a - 7} y={-34} width={14} height={28} fill={steelDk} stroke={p.ink} strokeWidth={3} />
            <ellipse cx={a} cy={-38} rx={54 * (0.55 + 0.45 * Math.abs(Math.sin(t * 38 + i * 1.7)))} ry={6} fill={rgba(p.paper, 0.75)} stroke={p.ink} strokeWidth={3} /></g>)}
          <path d="M-50 -22 Q0 -44 50 -22 L44 26 Q0 38 -44 26 Z" fill={tankC} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
          <path d="M-58 26 L-72 58 M58 26 L72 58 M-86 58 L-56 58 M56 58 L86 58" stroke={p.ink} strokeWidth={7} strokeLinecap="round" />
          <rect x={-17} y={28} width={34} height={28} rx={6} fill={steelDk} stroke={p.ink} strokeWidth={4} /><circle cx={0} cy={44} r={8} fill={p.paper} stroke={p.ink} strokeWidth={3} />
        </g>
      )}
    </g>
  );
  /** a clear tank with a liquid level (0 to 1), tick marks and no numerals */
  const vat = (x: number, y: number, w: number, h: number, level: number, slosh = 0) => (
    <g>
      <rect x={x + 10} y={y + h - 6} width={w} height={22} fill={rgba(p.ink, 0.22)} />
      <rect x={x} y={y} width={w} height={h} rx={26} fill={rgba('#fffdf4', 0.6)} stroke={p.ink} strokeWidth={6} />
      <clipPath id={`bp-vat-${Math.round(x)}`}><rect x={x + 6} y={y + 6} width={w - 12} height={h - 12} rx={21} /></clipPath>
      <g clipPath={`url(#bp-vat-${Math.round(x)})`}>
        <path d={`M${x} ${y + h * (1 - level) + slosh * 10} Q${x + w / 2} ${y + h * (1 - level) - slosh * 16} ${x + w} ${y + h * (1 - level) + slosh * 8} L${x + w} ${y + h} L${x} ${y + h} Z`} fill={mix(p.accent, p.paper, 0.12)} />
        <path d={`M${x} ${y + h * (1 - level) + slosh * 10} Q${x + w / 2} ${y + h * (1 - level) - slosh * 16} ${x + w} ${y + h * (1 - level) + slosh * 8}`} stroke={p.paper} strokeWidth={6} fill="none" />
        <rect x={x + 22} y={y + 20} width={18} height={h - 40} rx={9} fill={rgba('#fffdf4', 0.5)} />
      </g>
      {[0.25, 0.5, 0.75].map((f) => <path key={f} d={`M${x + w - (f === 0.5 ? 70 : 44)} ${y + h * (1 - f)} L${x + w - 8} ${y + h * (1 - f)}`} stroke={p.ink} strokeWidth={f === 0.5 ? 6 : 4} />)}
      <rect x={x + w / 2 - 40} y={y - 30} width={80} height={34} rx={8} fill={steelDk} stroke={p.ink} strokeWidth={5} />
    </g>
  );
  /** a tractor coming at the lens with a boom wider than the frame. open 0 to 1 drops the grey curtains */
  const tractor = (x: number, y: number, s: number, open: number) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {Array.from({length: 11}).map((_, i) => {
        const nx = -640 + i * 128, k = clamp01(open * 1.6 - Math.abs(i - 5) * 0.08);
        return k > 0 && <path key={i} d={`M${nx} -150 L${nx - 86} ${-150 + 330 * k} L${nx + 86} ${-150 + 330 * k} Z`} fill={p.shade} opacity={0.78} />;
      })}
      <path d="M-700 -170 L700 -170" stroke={p.ink} strokeWidth={22} /><path d="M-700 -170 L700 -170" stroke={steel} strokeWidth={11} />
      <path d="M-420 -170 L-150 -260 M420 -170 L150 -260" stroke={p.ink} strokeWidth={9} />
      {Array.from({length: 11}).map((_, i) => <rect key={i} x={-650 + i * 128} y={-166} width={20} height={26} fill={steelDk} stroke={p.ink} strokeWidth={3} />)}
      <rect x={-250} y={-230} width={96} height={250} rx={30} fill={mix(p.ink, p.shade, 0.25)} stroke={p.ink} strokeWidth={6} />
      <rect x={154} y={-230} width={96} height={250} rx={30} fill={mix(p.ink, p.shade, 0.25)} stroke={p.ink} strokeWidth={6} />
      {[-244, 160].map((a) => [0, 1, 2, 3, 4].map((i) => <path key={`${a}${i}`} d={`M${a} ${-190 + i * 46} l84 ${16}`} stroke={p.shade} strokeWidth={7} />))}
      <rect x={-112} y={-236} width={224} height={196} rx={18} fill={rust} stroke={p.ink} strokeWidth={6} />
      <rect x={-78} y={-200} width={156} height={104} rx={8} fill={mix(rust, p.ink, 0.45)} stroke={p.ink} strokeWidth={4} />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M-70 ${-184 + i * 24} l140 0`} stroke={rust} strokeWidth={6} />)}
      <rect x={-134} y={-60} width={50} height={84} rx={16} fill={mix(p.ink, p.shade, 0.25)} stroke={p.ink} strokeWidth={5} /><rect x={84} y={-60} width={50} height={84} rx={16} fill={mix(p.ink, p.shade, 0.25)} stroke={p.ink} strokeWidth={5} />
      <path d="M-150 -236 L-128 -430 L128 -430 L150 -236" fill={rgba('#fffdf4', 0.35)} stroke={p.ink} strokeWidth={9} strokeLinejoin="round" />
      <rect x={-150} y={-452} width={300} height={30} rx={8} fill={rust} stroke={p.ink} strokeWidth={6} />
      <rect x={70} y={-330} width={16} height={100} fill={steelDk} stroke={p.ink} strokeWidth={3} />
    </g>
  );

  switch (shot.view) {
    // ================================================================= s1-a: the wand comes down on a thistle and her boot goes around the patch
    case 'wand': {
      const s = shot_s, hit = drive(s - 0.34, 0.16, 0.2), step = ease(clamp01((s - 0.1) / 0.9)), rec = jolt(s - 0.72);
      const H = 700, tip: Pt = [lerp(722, 792, hit), lerp(900, 1048, hit) + rec * 8];
      const nearHand: Pt = [lerp(590, 640, hit), lerp(800, 900, hit)];
      const swing: Pt = [lerp(336, 590, step), 1238 - Math.sin(step * Math.PI) * 150];
      const m = mom('wand', {hip: [380 + step * 46, 968 + Math.sin(step * Math.PI) * -12 + hit * 10], sc: 1.42, turn: 0.05, lean: lerp(30, 39, clamp01(hit)), emotion: 'determined',
        near: nearHand, far: [lerp(560, 600, hit), lerp(870, 950, hit)], nearBend: 1, farBend: 1, feet: [[452, 1212], swing], knees: [1, 1]}, {pump: 0.2});
      const buck = clamp01((s - 0.78) / 0.7);
      return svg(
        <g transform={`translate(540 960) scale(${1.04 + 0.05 * u}) translate(${-540 - 20 * u} -960)`}>
          {sky(H, [900, 640], 58)}{oaks(H, 3, 6)}{ground(H, p.ground, 2)}
          {scatter(H, 16, 11, (x, y) => y > 1000 || (x > 250 && x < 620 && y > 880)).map((q) => thistle(q.x, q.y, q.s, 0, q.i, (hash01(q.i) - 0.5) * 14))}
          {thistle(838, 1226, 1.25, buck * 0.8, 'hero', -6)}
          {shadow(450, 1240, 200)}
          {m.el}
          {wand(m.a.n, tip, m.a.back, 1.1)}
          {m.near}
          {cone(tip, [836, 1100], clamp01((s - 0.56) / 0.22) * (s < 1.5 ? 1 : 0.9), 0.32)}
          {patch(140, 1318, 0.8, 0.34, () => 0, 0.92)}
          {step > 0.96 && [0, 1, 2].map((i) => <circle key={i} cx={610 + i * 26} cy={1240 - (s - 1.0) * 40 * (i + 1)} r={12 + i * 5} fill={grassLt} opacity={clamp01(1 - (s - 1.0) * 1.6)} />)}
          {fore(2)}
        </g>,
      );
    }
    // ================================================================= s1-b: the view rises. She pumps the tank and the weeds run to the horizon
    case 'pasture': {
      const s = since('s1-heat'), rise = ease(clamp01(shot_s / 1.5)), H = lerp(760, 610, rise);
      const strap = ease(clamp01(said('woman', 0.66) / 0.23));
      const pump = 0.5 + 0.5 * Math.sin(shot_s * 7.5), drop = clamp01((s + 0.1) / 0.3) * (1 - clamp01((s - 0.4) / 0.35));
      const gy = 1216, sc = 1.15, hy = gy - sc * 255;
      const hd: Pt = [392 + 20, hy - 224 * sc];
      const m = mom('pasture', {hip: [392, hy + drop * 16], sc, turn: 0.05, lean: 3 + drop * 10, emotion: 'determined',
        near: [470, gy - 400 + drop * 20], far: [lerp(262, hd[0] - 70, strap), lerp(gy - 470 + pump * 76, hd[1] + 10, strap)], nearBend: 1, farBend: -1, feet: [[430, gy], [346, gy + 6]], knees: [1, 1]}, {pump: strap > 0 ? 0.2 : pump});
      return svg(
        <g>
          {sky(H, [800, lerp(540, 430, rise)], lerp(100, 128, rise))}{oaks(H, 5, 8, 0.7)}{ground(H, p.ground, 5)}
          {/* heat coming off the ground, in the picture from the first frame */}
          {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M-40 ${H + 6 + i * 30} q70 ${-14 + Math.sin(t * 5 + i * 1.7) * 12} 140 0 t140 0 t140 0 t140 0 t140 0 t140 0 t140 0 t140 0`} stroke={p.paper} strokeWidth={6 - i * 0.5} fill="none" opacity={0.85 - i * 0.1} />)}
          {scatter(H + 150, 64, 31, (x, y) => Math.abs(x - 392) < 150 && y > gy - 110 && y < gy + 30).map((q) => thistle(q.x, q.y, q.s, 0, q.i, (hash01(q.i) - 0.5) * 16 + Math.sin(t * 2 + q.i) * 2))}
          {shadow(392, gy + 8, 140)}
          {m.el}{wand(m.a.n, [600, gy - 250], m.a.back)}{m.near}
          {/* sweat thrown off the mask */}
          {[0, 1, 2, 3].map((i) => {const f = (shot_s * 1.5 + i * 0.25) % 1, sd = i % 2 ? 1 : -1; return <path key={i} d={`M${hd[0] + sd * (60 + f * 70)} ${hd[1] - 30 + f * f * 90} q${sd * 6} 12 0 18 q${-sd * 8} -4 0 -18 Z`} fill={p.paper} stroke={p.ink} strokeWidth={3} opacity={1 - f} />;})}
          {fore(5)}
        </g>,
      );
    }
    // ================================================================= s1-c: she hauls the respirator strap tight
    case 'mask': {
      const s = said('respirator', 0.07), tug = drive(s - 0.05, 0.14, 0.2), set = jolt(s - 0.36);
      const hx = 540, hy = 1640;
      const a0 = act('mask', MOM, {hip: [hx, hy + set * 10], sc: 3.3, turn: 0.04, front: true, lean: set * 1.5, emotion: 'determined',
        near: [hx - 236 - tug * 74, 870 + tug * 34], far: [hx + 236 + tug * 74, 870 + tug * 34], nearBend: -1, farBend: 1});
      const hd = a0.head;
      return svg(
        <g transform={`translate(540 900) scale(${1 + 0.06 * u + Math.max(0, set) * 0.02}) translate(-540 -900)`}>
          {sky(1140, [860, 430], 110)}{oaks(1140, 9, 4, 1.5)}{ground(1140, p.ground, 9)}
          {tank(a0, 0)}{a0.body}{straps(a0)}
          <path d={`M${hd[0] - 150} ${hd[1] - 16} L${a0.n[0]} ${a0.n[1]} M${hd[0] + 150} ${hd[1] - 16} L${a0.f[0]} ${a0.f[1]}`} stroke={p.ink} strokeWidth={22} strokeLinecap="round" />
          <path d={`M${hd[0] - 150} ${hd[1] - 16} L${a0.n[0]} ${a0.n[1]} M${hd[0] + 150} ${hd[1] - 16} L${a0.f[0]} ${a0.f[1]}`} stroke={steelDk} strokeWidth={11} strokeLinecap="round" />
          {mask(a0, 0, (s - 0.3) / 0.42)}
          {a0.far}{a0.near}{fist(a0.f, 3.5, 180)}{fist(a0.n, 3.5, 0)}
          {s > 0.3 && s < 0.62 && [0, 1, 2, 3].map((i) => <path key={i} d={`M${hd[0] + (i < 2 ? -1 : 1) * 270} ${hd[1] - 150 + (i % 2) * 230} l${(i < 2 ? -1 : 1) * 54} ${(i % 2 ? 1 : -1) * 34}`} stroke={p.ink} strokeWidth={9} strokeLinecap="round" />)}
        </g>,
      );
    }
    // ================================================================= s1-d: the glove squeezes and one thistle takes it
    case 'hand': {
      const s = said('treat', 0.08), sq = clamp01(s / 0.14), sp = clamp01((s - 0.1) / 0.2), buck = ease(clamp01((s - 0.4) / 0.6)), nod = jolt(s - 0.95);
      const H = 600, hand: Pt = [560 - sq * 10, 892 + sq * 6], tip: Pt = [770, 930];
      const m = mom('hand', {hip: [150, 1400], sc: 2.6, turn: 0.05, lean: 17 + nod * 3, emotion: 'determined', near: hand, far: [400, 990], nearBend: 1, farBend: 1}, {pump: 0.3});
      return svg(
        <g transform={`translate(700 900) scale(${1.02 + 0.07 * u}) translate(-700 -900)`}>
          {sky(H, [930, 440], 90)}{oaks(H, 13, 6, 0.9)}{ground(H, p.ground, 13)}
          {scatter(H, 12, 41, (x, y) => y > 860).map((q) => thistle(q.x, q.y, q.s, 0, q.i))}
          {thistle(924, 1190, 2.05, buck * 0.92, 'hero', -4 + Math.sin(t * 9) * sp * (1 - buck) * 3)}
          {m.el}
          {wand(hand, tip, [230, 1130], 1.7)}
          <path d={`M${hand[0] + 34} ${hand[1] + 30} q${22 - sq * 16} 34 ${-8} 52`} stroke={p.ink} strokeWidth={10} fill="none" strokeLinecap="round" />
          {m.near}
          {cone(tip, [910, 896 + buck * 110], sp, 0.3)}
          {sp > 0 && buck < 1 && [0, 1, 2, 3, 4].map((i) => <circle key={i} cx={910 + (hash01(i) - 0.5) * 150} cy={890 + buck * 100 + (hash01(i * 3) - 0.5) * 90} r={9 + i * 2} fill={p.accent} opacity={0.5 * (1 - buck)} />)}
          {fore(13)}
        </g>,
      );
    }
    // ================================================================= s2-a: she kneels and cups a glove over the patch
    case 'guard': {
      const s = since('s2-guard'), down = ease(clamp01((shot_s - 0.05) / 0.5)), cup = ease(clamp01((s + 0.3) / 0.35)), sp = clamp01((s + 0.02) / 0.2);
      const H = 600, G = 1040, hipY = lerp(G - 320, G - 180, down);
      const tip: Pt = [856, 944];
      const m = mom('guard', {hip: [610, hipY], sc: 1.5, turn: -0.04, front: true, lean: lerp(0, -8, down), emotion: 'worried',
        far: [lerp(520, 432, cup), lerp(820, 946, cup)], near: [744, lerp(800, 884, down)], nearBend: 1, farBend: -1, farOpen: true,
        feet: [[610 + 208, G], [610 - 124, G]], knees: [-1, -1], kneeling: true}, {pump: 0.1, clear: clamp01((s + 0.08) / 0.3)});
      return svg(
        <g transform={`translate(420 900) scale(${1.03 + 0.06 * u}) translate(-420 -900)`}>
          {sky(H, [900, 430], 84)}{oaks(H, 17, 6)}{ground(H, p.ground, 17)}
          {scatter(H, 14, 53, (x, y) => y > 860).map((q) => thistle(q.x, q.y, q.s, 0, q.i))}
          {thistle(950, G + 6, 1.3, clamp01((s - 0.2) / 0.8) * 0.85, 'hero', 5)}
          {shadow(610, G + 10, 250)}
          {m.el}
          {wand(m.a.n, tip, m.a.back, 1.1)}{fist(m.a.n, 1.65, 20)}
          {cone(tip, [940, 890], sp, 0.3)}
          {m.near}
          {/* the glove spread behind and beside the flowers */}
          <g transform={`translate(${m.a.f[0]} ${m.a.f[1]}) rotate(${lerp(-50, -78, cup)}) scale(1.45)`}>
            <path d="M-34 -8 Q-36 -30 -8 -30 L22 -30 Q44 -28 46 -8 L48 12 Q30 20 -30 14 Z" fill={gloveC} stroke={p.ink} strokeWidth={2.6} strokeLinejoin="round" />
            <path d="M-12 -28 L-12 6 M6 -29 L6 8 M24 -28 L26 8" stroke={p.ink} strokeWidth={1.5} />
          </g>
          {patch(290, G - 14, 1.0, 0.36, () => 0, 1.05)}
          {cup > 0.9 && [0, 1, 2].map((i) => <path key={i} d={`M${150 + i * 60} ${790 - i * 8} q14 -22 34 -26`} stroke={p.ink} strokeWidth={6} fill="none" strokeLinecap="round" opacity={clamp01(1 - (s - 0.1) * 1.6)} />)}
          {fore(17)}
        </g>,
      );
    }
    // ================================================================= s2-b: a tractor boom crosses some other field and every nozzle opens
    case 'boom': {
      const s = since('s2-boom'), open = clamp01((s + 0.05) / 0.3), H = 560, k = lerp(0.6, 0.92, ease(u));
      const ty = lerp(830, 1010, ease(u));
      return svg(
        <g>
          {sky(H, [240, 440], 80)}
          <path d={`M-200 ${H} L1280 ${H}`} stroke={oakDk} strokeWidth={16} />
          {ground(H, p.ground, 23)}
          {scatter(H, 30, 67, () => false, ty - 30).map((q) => (q.i % 3 === 0 ? clump(q.x, q.y - 10 * q.s, 34 * q.s, q.i) : thistle(q.x, q.y, q.s * 0.8, 0, q.i)))}
          <path d={`M${540 - 700 * k * 0.28} ${H + 6} L${540 + 700 * k * 0.28} ${H + 6} L${540 + 700 * k} ${ty - 20} L${540 - 700 * k} ${ty - 20} Z`} fill={p.shade} opacity={0.5 * open} />
          {tractor(540, ty, k, open)}
          <g transform={`translate(540 ${ty - 250 * k}) scale(${k * 0.62})`}>{(() => {
            const d = act('driver', DRIVER, {hip: [0, 0], sc: 1, turn: 0.03, front: true, emotion: 'neutral', near: [-46, -70], far: [46, -70], nearBend: -1, farBend: 1});
            return <g>{d.body}{d.far}{d.near}<circle cx={0} cy={-72} r={50} fill="none" stroke={p.ink} strokeWidth={13} /></g>;
          })()}</g>
          {open > 0 && Array.from({length: 7}).map((_, i) => <ellipse key={i} cx={90 + i * 150} cy={ty + 190 * k * open} rx={70 + 30 * Math.sin(t * 5 + i)} ry={26} fill={mix(p.shade, p.paper, 0.3)} opacity={0.8 * open} />)}
          {patch(250, 1330, 1.0, 0.36, () => 0, 1.0)}
          {fore(23, p.ground, 5)}
        </g>,
      );
    }
    // ================================================================= s2-c: from overhead the grey goes edge to edge over everything
    case 'field': {
      const s = said('douses', 0.08), y = s < 0 ? -80 : s < 0.3 ? -60 + 3700 * s : 1050 + (s - 0.3) * 760;
      const items = Array.from({length: 46}).map((_, i) => ({x: hash01(i * 3.7 + 1) * 1040 + 20, y: 220 + hash01(i * 9.1 + 2) * 1500, i})).filter((q) => Math.hypot(q.x - 600, q.y - 760) > 230);
      return svg(
        <g>
          <rect x={-500} y={-400} width={2080} height={2800} fill={p.ground} />
          {Array.from({length: 120}).map((_, i) => <path key={i} d={`M${hash01(i * 2.3) * 1080} ${hash01(i * 5.9) * 1900} l${8 + hash01(i) * 14} ${-5 + hash01(i * 4) * 10}`} stroke={i % 2 ? grassLt : grassDk} strokeWidth={5} strokeLinecap="round" />)}
          {items.map((q) => (q.i % 3 === 0 ? clump(q.x, q.y, 40, q.i) : rosette(q.x, q.y, 34, hash01(q.i) * 60, q.i % 3 === 1 ? weedC : mix(weedC, mauve, 0.4), q.i)))}
          <g transform="translate(600 760)">
            <path d={BLOB} transform="scale(1.3 1.15)" fill={soil} stroke={p.ink} strokeWidth={3} strokeDasharray="9 9" />
            {SPOTS.map((q, i) => <g key={i} transform={`translate(${q[0] * 1.25} ${q[1] * 1.1})`}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={0} cy={-17} rx={8} ry={17} transform={`rotate(${a})`} fill="#fffdf4" stroke={p.ink} strokeWidth={2.4} strokeDasharray="4 4" />)}<circle r={7} fill={p.paper} stroke={p.ink} strokeWidth={2} /></g>)}
          </g>
          {/* the blanket: one flat grey over weeds, grass and the patch alike */}
          <rect x={-200} y={-60} width={1480} height={Math.max(0, y + 60)} fill={p.shade} opacity={0.88} style={{mixBlendMode: 'multiply'}} />
          <rect x={-200} y={-60} width={1480} height={Math.max(0, y + 60)} fill={p.shade} opacity={0.5} />
          {Array.from({length: 10}).map((_, i) => <path key={i} d={`M${40 + i * 110} ${y} l${-30} ${46} l60 0 Z`} fill={p.shade} opacity={0.9} />)}
          <g transform={`translate(540 ${y - 40})`}>
            <rect x={-620} y={24} width={1240} height={20} fill={steel} stroke={p.ink} strokeWidth={5} />
            <rect x={-150} y={-190} width={70} height={170} rx={20} fill={mix(p.ink, p.shade, 0.25)} stroke={p.ink} strokeWidth={5} /><rect x={80} y={-190} width={70} height={170} rx={20} fill={mix(p.ink, p.shade, 0.25)} stroke={p.ink} strokeWidth={5} />
            <rect x={-74} y={-250} width={148} height={280} rx={22} fill={rust} stroke={p.ink} strokeWidth={6} />
            <rect x={-60} y={-130} width={120} height={110} rx={12} fill={mix(rust, p.paper, 0.35)} stroke={p.ink} strokeWidth={5} />
            <circle cx={0} cy={-78} r={30} fill={mix('#4a4b50', p.shade, 0.3)} stroke={p.ink} strokeWidth={5} /><path d="M-24 -62 Q0 -34 24 -62" fill={mix('#4a4b50', p.ink, 0.3)} stroke={p.ink} strokeWidth={4} />
          </g>
        </g>,
      );
    }
    // ================================================================= s3-a: her son at the fence, the rig on his shoulder
    case 'son': {
      const s = since('s3-son'), wince = clamp01((shot_s - 0.1) / 0.25) * (1 - clamp01((shot_s - 0.9) / 0.4)), low = ease(clamp01((shot_s - 0.5) / 0.7));
      const H = 660, stoop = 26 + Math.sin(t * 3) * 3;
      const g = act('son', GRANT, {hip: [420, 930 + wince * 12], sc: 1.62, turn: 0.05, lean: 3 + wince * 5, emotion: wince > 0.3 ? 'worried' : 'determined',
        near: [lerp(300, 318, low), lerp(760, 1010, low)], far: [612, 792 + jolt(shot_s - 0.2) * 8], nearBend: -1, farBend: 1, feet: [[470, 1380], [370, 1390]], knees: [1, 1]});
      const m = mom('son-mom', {hip: [846, 912], sc: 0.82, turn: 0.05, lean: stoop, emotion: 'determined', near: [930, 960], far: [900, 990], feet: [[872, 1132], [816, 1136]], knees: [1, 1]}, {pump: 0.4});
      const fence = (y0: number) => (
        <g>
          {[40, 372, 716, 1040].map((x, i) => <g key={i} transform={`rotate(${[-2, 1.5, -1, 3][i]} ${x} 1300)`}><rect x={x - 17} y={y0 - 40} width={34} height={640} fill={wood} stroke={p.ink} strokeWidth={5} /><path d={`M${x - 6} ${y0} l0 500`} stroke={mix(wood, p.ink, 0.3)} strokeWidth={3} /></g>)}
          {[0, 112, 224].map((dy, i) => <g key={i}><path d={`M-40 ${y0 + dy + 6} Q540 ${y0 + dy + 22 + i * 4} 1120 ${y0 + dy}`} stroke={p.ink} strokeWidth={6} fill="none" />
            {[190, 540, 880].map((x) => <path key={x} d={`M${x - 8} ${y0 + dy + 8} l16 14 M${x + 8} ${y0 + dy + 8} l-16 14`} stroke={p.ink} strokeWidth={3.5} />)}</g>)}
        </g>
      );
      return svg(
        <g transform={`translate(420 760) scale(${1.02 + 0.06 * u}) translate(-420 -760)`}>
          {sky(H, [900, 440], 84)}{oaks(H, 21, 7)}{ground(H, p.ground, 21)}
          {scatter(H, 26, 71, (x, y) => (x < 640 && y > 900) || (Math.abs(x - 850) < 90 && y > 1040)).map((q) => thistle(q.x, q.y, q.s, 0, q.i))}
          {shadow(850, 1140, 100)}{m.el}{wand(m.a.n, [1010, 1100], m.a.back, 0.7)}{m.near}{cone([1010, 1100], [1044, 1140], 1, 0.4)}
          {/* the tank he carries, slung on the far shoulder */}
          <g transform={`translate(${g.sh[0] - 74} ${g.sh[1] + 20}) rotate(${-8 + wince * 5})`}><rect x={-70} y={-40} width={130} height={230} rx={26} fill={tankC} stroke={p.ink} strokeWidth={5} /><rect x={-24} y={-60} width={40} height={24} rx={6} fill={steelDk} stroke={p.ink} strokeWidth={4} /></g>
          {g.legs}{g.body}
          <path d={`M${g.sh[0] - 44} ${g.sh[1] - 22} Q${g.sh[0] - 30} ${g.sh[1] + 90} ${g.sh[0] - 62} ${g.sh[1] + 200}`} stroke={p.ink} strokeWidth={17} fill="none" strokeLinecap="round" />
          <path d={`M${g.sh[0] - 44} ${g.sh[1] - 22} Q${g.sh[0] - 30} ${g.sh[1] + 90} ${g.sh[0] - 62} ${g.sh[1] + 200}`} stroke={steelDk} strokeWidth={9} fill="none" strokeLinecap="round" />
          {wand(g.n, [lerp(180, 268, low), lerp(560, 1230, low)], [g.sh[0] - 90, g.sh[1] + 180], 1.2)}{g.near}
          {fence(786)}
          {g.far}
          <g transform={`translate(${g.f[0]} ${g.f[1]}) scale(1.7)`}><rect x={-12} y={-14} width={24} height={27} rx={8} fill={GRANT.skin} stroke={p.ink} strokeWidth={2.6} /><path d="M-12 -5 L12 -5 M-12 2 L12 2 M-12 8 L12 8" stroke={p.ink} strokeWidth={1.4} /></g>
          {fore(21)}
          {s > 0 && wince > 0.2 && [0, 1, 2].map((i) => <path key={i} d={`M${g.head[0] + 96 + i * 16} ${g.head[1] - 70 + i * 34} l34 ${-14 + i * 12}`} stroke={p.ink} strokeWidth={7} strokeLinecap="round" />)}
        </g>,
      );
    }
    // ================================================================= s3-b: he sprays in her stoop, then stands and looks at what is left
    case 'work': {
      const s = said('doing', 0.08), rise = ease(clamp01((shot_s - 0.7) / 0.45)), H = 600, bob = Math.sin(shot_s * 9) * 5 * (1 - rise);
      const m = mom('work-mom', {hip: [250, 900 + bob], sc: 1.18, turn: 0.05, lean: 30, emotion: 'determined', near: [400, 1000 - bob], far: [360, 1030], feet: [[290, 1212], [206, 1218]], knees: [1, 1]}, {pump: 0.5 + 0.5 * Math.sin(t * 8)});
      const lean = lerp(31, -5, rise);
      const g = act('work', GRANT, {hip: [600, 862 - bob * (1 - rise)], sc: 1.3, turn: 0.05, lean, emotion: rise > 0.5 ? 'surprised' : 'determined',
        near: [lerp(770, 690, rise), lerp(1000, 960, rise)], far: [lerp(720, 660, rise), lerp(1030, 640, rise)], nearBend: 1, farBend: -1, farOpen: true, feet: [[650, 1218], [556, 1224]], knees: [1, 1]});
      const tip: Pt = [lerp(900, 800, rise), lerp(1150, 1190, rise)];
      return svg(
        <g transform={`translate(700 800) scale(${1.0 + 0.05 * u}) translate(-700 -800)`}>
          {lift(0.86, 76, -6, <g>
            {sky(H, [900, 400], 90)}{oaks(H, 27, 8, 0.6)}{ground(H, p.ground, 27)}
            {/* the fence he was standing at, behind them both now */}
            <g>{Array.from({length: 9}).map((_, i) => <rect key={i} x={-60 + i * 170} y={H - 6} width={9} height={74} fill={wood} stroke={p.ink} strokeWidth={3} />)}
              <path d={`M-200 ${H + 14} L1300 ${H + 10} M-200 ${H + 38} L1300 ${H + 36}`} stroke={p.ink} strokeWidth={3} /></g>
            {scatter(H + 70, 70, 83, (x, y) => x < 760 && y > 1010).map((q) => thistle(q.x, q.y, q.s, 0, q.i, (hash01(q.i) - 0.5) * 14))}
            {shadow(250, 1226, 150)}{shadow(600, 1230, 170)}
            {m.el}{wand(m.a.n, [470, 1160], m.a.back)}{m.near}{cone([470, 1160], [500, 1210], 1, 0.4)}
            <g transform={`translate(${g.sh[0]} ${g.sh[1]}) rotate(${lean}) scale(1.3)`}><rect x={-98} y={-50} width={150} height={230} rx={28} fill={tankC} stroke={p.ink} strokeWidth={5} /></g>
            {g.legs}{g.body}{g.far}
            {wand(g.n, tip, g.back)}{g.near}
            {cone(tip, [tip[0] + 30, tip[1] + 56], 1 - rise, 0.4)}
            {thistle(940, 1232, 1.1, clamp01((s + 0.2) / 0.7) * 0.85, 'h')}
            {rise > 0.5 && [0, 1, 2].map((i) => <path key={i} d={`M${g.head[0] + 84} ${g.head[1] - 60 + i * 40} l${44} ${-16 + i * 16}`} stroke={p.ink} strokeWidth={7} strokeLinecap="round" opacity={clamp01(1.6 - (shot_s - 1.0) * 2)} />)}
          </g>)}
          {fore(27)}
        </g>,
      );
    }
    // ================================================================= s3-c: he sets the rig down and holds a photo of the field against the field
    case 'photo': {
      const set = clamp01(shot_s / 0.22), lift = ease(clamp01((shot_s - 0.18) / 0.5)), H = 700;
      const cx = lerp(560, 700, lift), cy = lerp(1120, 742, lift), pw = 400, ph = 300, rot = lerp(-16, -3, lift) + jolt(shot_s - 0.68) * 2;
      const list = scatter(H, 44, 97, (x, y) => (x < 520 && y > 900));
      const g = act('photo', GRANT, {hip: [330, 1210], sc: 1.86, turn: 0.05, lean: 2 - lift * 4, emotion: lift > 0.8 ? 'happy' : 'thinking',
        near: [cx - 150, cy + 130], far: [cx - 60, cy + 152], nearBend: 1, farBend: 1, feet: [[376, 1756], [300, 1762]], knees: [1, 1]});
      return svg(
        <g transform={`translate(700 760) scale(${1.0 + 0.07 * u}) translate(-700 -760)`}>
          {sky(H, [200, 430], 86)}{oaks(H, 33, 7)}{ground(H, p.ground, 33)}
          {list.map((q) => thistle(q.x, q.y, q.s, 0, q.i))}
          <g transform={`translate(132 ${lerp(1150, 1240, set) - Math.abs(jolt(shot_s - 0.22)) * 18})`}><rect x={-80} y={-250} width={160} height={250} rx={28} fill={tankC} stroke={p.ink} strokeWidth={5} /><rect x={-24} y={-272} width={44} height={24} rx={6} fill={steelDk} stroke={p.ink} strokeWidth={4} />
            <path d="M-50 -210 Q-70 -110 -46 -30 M50 -210 Q70 -110 46 -30" stroke={steelDk} strokeWidth={10} fill="none" /></g>
          {shadow(336, 1764, 190)}{g.legs}{g.body}
          {/* the photo: the same weeds, flat and dark, sitting on the real ones */}
          <g transform={`rotate(${rot} ${cx} ${cy})`}>
            <rect x={cx - pw / 2 + 10} y={cy - ph / 2 + 12} width={pw} height={ph} fill={rgba(p.ink, 0.25)} />
            <rect x={cx - pw / 2} y={cy - ph / 2} width={pw} height={ph} fill={p.paper} stroke={p.ink} strokeWidth={5} />
            <clipPath id="bp-photo"><rect x={cx - pw / 2 + 20} y={cy - ph / 2 + 20} width={pw - 40} height={ph - 40} /></clipPath>
            <g clipPath="url(#bp-photo)">
              <rect x={cx - pw / 2} y={cy - ph / 2} width={pw} height={ph} fill={mapBase} />
              <rect x={cx - pw / 2} y={cy - ph / 2} width={pw} height={Math.max(0, H - (cy - ph / 2))} fill={mix(p.sky, p.paper, 0.5)} />
              <rect x={cx - pw / 2} y={cy - 10} width={pw} height={ph} fill={p.ground} />
              {[-130, -52, 30, 118].map((dx, i) => thistle(cx + dx, cy + ph / 2 - 26 - (i % 2) * 14, 0.62 + (i % 3) * 0.08, 0, `ph${i}`, (i - 1.5) * 5))}
            </g>
            <rect x={cx - pw / 2 + 20} y={cy - ph / 2 + 20} width={pw - 40} height={ph - 40} fill="none" stroke={p.ink} strokeWidth={3} />
          </g>
          {g.far}{g.near}
        </g>,
      );
    }
    // ================================================================= s4-a: on another ranch the pilot thumbs the sticks and the survey drone lifts
    case 'launch': {
      const s = since('s4-launch'), go = ease(clamp01((shot_s - 0.2) / 1.0)), H = 780, dy = lerp(1000, 540, go), dx = 760 + Math.sin(shot_s * 2.2) * 14;
      const c: Pt = [452, 842 - go * 16];
      const le = act('launch', LE, {hip: [300, 986], sc: 1.5, turn: 0.05, lean: -2 - go * 7, emotion: go > 0.5 ? 'happy' : 'thinking',
        near: [c[0] - 46, c[1] + 26], far: [c[0] + 40, c[1] + 22], nearBend: 1, farBend: 1, feet: [[350, 1396], [258, 1402]], knees: [1, 1]});
      return svg(
        <g transform={`translate(600 900) scale(${1.0 + 0.05 * u}) translate(-600 -900)`}>
          {sky(H, [170, 500], 80)}
          {/* a different ranch: mesquite scrub, a windmill, a pipe gate */}
          {oaks(H, 91, 7, 0.55)}
          <g transform={`translate(940 ${H})`}><path d="M-22 0 L-5 -250 L5 -250 L26 0 M-16 -80 L18 -80 M-11 -160 L13 -160" stroke={p.ink} strokeWidth={5} fill="none" />
            <g transform={`rotate(${t * 60} 0 -256)`}>{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d="M0 -256 L-10 -310 L12 -308 Z" transform={`rotate(${a} 0 -256)`} fill={steel} stroke={p.ink} strokeWidth={2.5} />)}</g>
            <path d="M0 -256 L62 -236 L70 -262 Z" fill={rust} stroke={p.ink} strokeWidth={3} /></g>
          {ground(H, mix(p.ground, '#b99a66', 0.4), 37)}
          <g fill="none" stroke={p.ink} strokeWidth={8}><path d="M560 860 L560 1010 M1010 860 L1010 1010 M560 880 L1010 880 M560 940 L1010 940 M560 1000 L1010 1000 M560 880 L1010 1000" stroke={steelDk} /></g>
          {scatter(H, 9, 103, (x, y) => y > 1000 || x < 520).map((q) => rosette(q.x, q.y - 12 * q.s, 30 * q.s, hash01(q.i) * 50, weedC, q.i))}
          {/* the open case the drone left */}
          <g transform="translate(760 1210)"><path d="M-150 0 L150 0 L132 -70 L-132 -70 Z" fill={mix(p.ink, p.shade, 0.3)} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" /><path d="M-132 -70 L-150 -190 L150 -190 L132 -70" fill={mix(p.ink, p.shade, 0.5)} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
            <path d="M-100 -60 L100 -60 L90 -30 L-90 -30 Z" fill={mix(p.shade, p.paper, 0.3)} /></g>
          {go > 0 && go < 1 && [0, 1, 2].map((i) => <ellipse key={i} cx={760} cy={1150} rx={110 + go * 240 + i * 50} ry={18 + go * 26 + i * 8} fill="none" stroke={grassLt} strokeWidth={7 - i * 2} opacity={1 - go} />)}
          <ellipse cx={dx} cy={1160} rx={130 - go * 60} ry={16 - go * 6} fill={rgba(p.ink, 0.25 - go * 0.12)} />
          {drone(dx, dy, 1.5, false, Math.sin(shot_s * 5) * 3 - go * 3)}
          {shadow(300, 1402, 170)}
          {le.legs}{le.body}
          <g transform={`translate(${c[0]} ${c[1]}) rotate(${-8 + go * 4})`}>
            <path d="M-56 -22 L-74 -108" stroke={p.ink} strokeWidth={7} strokeLinecap="round" />
            <rect x={-92} y={-34} width={184} height={92} rx={22} fill={mix(p.ink, p.shade, 0.35)} stroke={p.ink} strokeWidth={5} />
            <rect x={-34} y={-24} width={68} height={42} rx={5} fill={mix(p.sky, p.paper, 0.4)} stroke={p.ink} strokeWidth={3} />
            <circle cx={-60 + Math.sin(shot_s * 9) * 5} cy={4 - go * 12} r={13} fill={steel} stroke={p.ink} strokeWidth={4} /><circle cx={60 + Math.cos(shot_s * 7) * 5} cy={6} r={13} fill={steel} stroke={p.ink} strokeWidth={4} />
          </g>
          {le.far}{le.near}
          {s > -0.2 && s < 0.5 && [0, 1].map((i) => <path key={i} d={`M${c[0] - 110 + i * 220} ${c[1] - 60} l${i ? 30 : -30} -28`} stroke={p.ink} strokeWidth={7} strokeLinecap="round" />)}
        </g>,
      );
    }
    // ================================================================= s4-b: photo tiles slap down edge to edge under the drone's shadow
    case 'tiles': {
      const order = Array.from({length: 16}).map((_, n) => {const r = Math.floor(n / 4), c = r % 2 ? 3 - (n % 4) : n % 4; return {r, c, n};});
      const at = (n: number) => 0.03 + n * 0.05;
      const pos = (n: number): Pt => {const q = order[Math.max(0, Math.min(15, n))]; return [100 + q.c * 220 + 110, 420 + q.r * 220 + 110];};
      const ff = clamp01((shot_s - 0.03) / (0.05 * 15)), f = ff * 15, i0 = Math.floor(f), a = pos(i0), b = pos(i0 + 1), away = ease(clamp01((shot_s - 0.82) / 0.4));
      const dp: Pt = [lerp(a[0], b[0], f - i0) + away * 700, lerp(a[1], b[1], f - i0) - away * 500];
      const ai = said('ai', 0.62), cin = ease(clamp01((ai + 0.02) / 0.4));
      return svg(
        <g transform={`translate(540 760) scale(${1.0 + 0.04 * u}) translate(-540 -760)`}>
          {paperBg}
          {lift(0.78, 119, 90, <g>
            {order.map((q) => {
              const k = shot_s - at(q.n);
              if (k <= 0) return null;
              const land = pop(k, 0.16), x = 100 + q.c * 220, y = 420 + q.r * 220;
              return (
                <g key={q.n} transform={`translate(${x + 110} ${y + 110}) rotate(${(1 - clamp01(k / 0.16)) * (q.n % 2 ? 9 : -9)}) scale(${2 - land}) translate(${-x - 110} ${-y - 110})`}>
                  <rect x={x + 8} y={y + 10} width={220} height={220} fill={rgba(p.ink, 0.22)} />
                  <clipPath id={`bp-tile-${q.n}`}><rect x={x} y={y} width={220} height={220} /></clipPath>
                  <g clipPath={`url(#bp-tile-${q.n})`}><g transform="translate(100 420)">{mapArt()}</g></g>
                  <rect x={x} y={y} width={220} height={220} fill={k < 0.14 ? rgba('#fffdf4', 0.7 * (1 - k / 0.14)) : 'none'} stroke={p.paper} strokeWidth={5} />
                </g>
              );
            })}
            <g transform={`translate(${dp[0] + 60} ${dp[1] + 70})`} opacity={0.3 * (1 - away)}><path d="M-60 -60 L60 60 M60 -60 L-60 60" stroke={p.ink} strokeWidth={20} strokeLinecap="round" />{[[-60, -60], [60, -60], [-60, 60], [60, 60]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={40} fill={p.ink} />)}</g>
            {drone(dp[0], dp[1], 1.15 + away * 0.5, true, 0)}
            {/* on "AI" the leaf shape the software carries slides onto the finished map */}
            {cin > 0 && (
              <g transform={`translate(${lerp(1400, 360, cin)} ${lerp(600, 1060, cin)}) rotate(${lerp(30, -10, cin)})`}>
                <rect x={-120} y={-120} width={240} height={240} rx={16} fill={rgba('#fffdf4', 0.6)} stroke={p.ink} strokeWidth={7} />
                <path d="M-100 0 L-120 0 M100 0 L120 0 M0 -100 L0 -120 M0 100 L0 120" stroke={p.ink} strokeWidth={6} />
                {rosette(0, 0, 64, 0, mix(weedC, p.paper, 0.3), 'tplb', 4)}<circle cx={0} cy={0} r={88} fill="none" stroke={p.ink} strokeWidth={6} strokeDasharray="20 12" />
              </g>
            )}
          </g>)}
        </g>,
      );
    }
    // ================================================================= s4-c: one leaf shape slides over the photo. Matching plants light, another kind does not
    case 'match': {
      const s = shot_s, no = said('specific', 0.36), yes = said('weed', 0.57);
      const weeds: Pt[] = [[300, 560], [800, 610], [210, 930], [850, 960], [570, 440]], grass: Pt[] = [[540, 800], [1010, 770]];
      const start: Pt = [760, 1040], e1 = ease(clamp01((s + 0.1) / 0.6)), e2 = ease(clamp01((yes + 0.32) / 0.3));
      const shake = no > 0 && yes < -0.3 ? Math.sin(no * 30) * 16 * Math.exp(-no * 5) : 0;
      const cx = lerp(lerp(start[0], grass[0][0], e1), weeds[0][0], e2) + shake, cy = lerp(lerp(start[1], grass[0][1], e1), weeds[0][1], e2);
      const lit = (i: number) => yes - i * 0.13;
      return svg(
        <g transform={`translate(540 760) scale(${1.0 + 0.05 * u}) translate(-540 -760)`}>
          <rect x={-500} y={-400} width={2080} height={2800} fill={mapBase} />
          {Array.from({length: 90}).map((_, i) => <path key={i} d={`M${hash01(i * 2.3) * 1080} ${hash01(i * 5.9) * 1900} l${12 + hash01(i) * 20} ${-6 + hash01(i * 4) * 12}`} stroke={mix(mapBase, p.shade, 0.3)} strokeWidth={5} strokeLinecap="round" />)}
          <path d="M-20 1340 C300 1280 520 1360 1100 1260" stroke={mix(mapBase, p.paper, 0.6)} strokeWidth={46} fill="none" />
          {[1, 2].map((i) => <path key={i} d={`M${i * 400 - 60} -60 L${i * 400 - 60} 1980 M-200 ${i * 520 - 160} L1280 ${i * 520 - 160}`} stroke={rgba(p.paper, 0.8)} strokeWidth={4} />)}
          {grass.map((q, i) => <g key={`g${i}`}>{clump(q[0], q[1], 92, i)}
            {i === 0 && no > 0 && <g opacity={clamp01(1.4 - Math.max(0, yes + 0.3) * 4)}><path d={`M${q[0] - 46} ${q[1] - 46} l92 92 M${q[0] + 46} ${q[1] - 46} l-92 92`} stroke={p.ink} strokeWidth={13} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - clamp01(no * 6)} /></g>}</g>)}
          {weeds.map((q, i) => {
            const k = lit(i), on = k > 0;
            return (
              <g key={i}>
                {on && <circle cx={q[0]} cy={q[1]} r={104 * pop(k, 0.3)} fill={p.paper} opacity={0.9} />}
                {rosette(q[0], q[1], 82, i * 23, on ? weedC : mix(weedC, mapBase, 0.35), i, on ? 4 : 2.6)}
                {on && <g transform={`translate(${q[0]} ${q[1]}) scale(${pop(k, 0.3)})`} fill="none" stroke={p.accent} strokeWidth={9} strokeLinecap="round"><path d="M-104 -70 L-104 -104 L-70 -104 M70 -104 L104 -104 L104 -70 M104 70 L104 104 L70 104 M-70 104 L-104 104 L-104 70" /></g>}
              </g>
            );
          })}
          <g transform={`translate(${cx} ${cy}) rotate(${-14 + e2 * 8}) scale(${1 + (yes > 0 ? Math.max(0, jolt(yes)) * 0.08 : 0)})`}>
            <rect x={-150} y={-150} width={300} height={300} rx={18} fill={rgba('#fffdf4', 0.95)} stroke={p.ink} strokeWidth={6} />
            <path d="M-128 0 L-150 0 M128 0 L150 0 M0 -128 L0 -150 M0 128 L0 150" stroke={p.ink} strokeWidth={6} />
            {rosette(0, 0, 82, 0, mix(weedC, p.paper, 0.3), 'tpl', 4)}
            <circle cx={0} cy={0} r={112} fill="none" stroke={p.ink} strokeWidth={6} strokeDasharray="20 12" />
          </g>
        </g>,
      );
    }
    // ================================================================= s4-d: rings snap shut plant by plant and one patch gets none
    case 'rings': {
      const s = since('s4-rings');
      const z = 1.0 + 0.07 * ease(u);
      return svg(
        <g transform={`translate(540 760) scale(${z}) translate(-540 -760)`}>
          {paperBg}
          {lift(0.76, 130, 50, <g>
            <rect x={110} y={432} width={880} height={880} fill={rgba(p.ink, 0.22)} />
            <g transform="translate(100 420)">{mapArt({ring: (i) => clamp01((s - 0.02 - i * 0.1) / 0.3)})}</g>
            <rect x={100} y={420} width={880} height={880} fill="none" stroke={p.ink} strokeWidth={5} />
          </g>)}
        </g>,
      );
    }
    // ================================================================= s4-e: a rancher looks over the map's top edge and taps the rings solid
    case 'review': {
      const s = since('s4-review'), push = clamp01((shot_s - 0.1) / 0.18) * (1 - clamp01((shot_s - 0.46) / 0.16));
      const MX = 420, MY = 420, K = 0.7;
      const targets = [8, 5, 6, 0, 1];
      const tapAt = (n: number) => n * 0.22;
      const f = clamp01(s / (0.22 * 4)) * 4, i0 = Math.max(0, Math.min(4, Math.floor(f))), i1 = Math.min(4, i0 + 1), e = ease(clamp01((f - i0) / 0.6));
      const mp = (i: number): Pt => [MX + WEEDS[targets[i]][0] * K, MY + WEEDS[targets[i]][1] * K];
      const A = mp(i0), B = mp(i1), dip = Math.abs(Math.sin(clamp01((f - i0) / 0.6) * Math.PI)) * 40;
      const finger: Pt = s < 0 ? [lerp(430, A[0] - 40, clamp01((s + 0.3) / 0.3)), lerp(980, A[1], clamp01((s + 0.3) / 0.3))] : [lerp(A[0], B[0], e) - dip, lerp(A[1], B[1], e)];
      const r0 = act('review-pre', SAL, {hip: [286, 1100], sc: 1.7, turn: 0.05, lean: 3, emotion: 'thinking', near: [0, 0], far: [0, 0]});
      const r = act('review', SAL, {hip: [286, 1100], sc: 1.7, turn: 0.05, lean: 3, emotion: s > 0.7 ? 'happy' : 'neutral', armK: 1.3,
        near: [finger[0] - 40, finger[1] + 10], far: [lerp(196, 214, push), lerp(1010, 990, push)], nearBend: 1, farBend: -1, feet: [[326, 1604], [258, 1610]], knees: [1, 1]});
      return svg(
        <g transform={`translate(540 800) scale(${1.0 + 0.05 * u}) translate(-540 -800)`}>
          <rect x={-500} y={-400} width={2080} height={2800} fill={mix(p.sky, p.shade, 0.16)} />
          <rect x={-200} y={1330} width={1480} height={700} fill={wood} /><path d="M-200 1330 L1280 1330" stroke={p.ink} strokeWidth={6} />
          {/* the map, pinned up */}
          <rect x={MX - 26} y={MY - 26} width={880 * K + 52} height={880 * K + 52} fill={mix(wood, p.paper, 0.25)} stroke={p.ink} strokeWidth={6} />
          <g transform={`translate(${MX} ${MY}) scale(${K})`}>{mapArt({ring: () => 1, solid: (i) => (targets.includes(i) ? clamp01((s - tapAt(targets.indexOf(i)) - 0.1) / 0.2) : 0)})}
            <rect x={0} y={0} width={880} height={880} fill="none" stroke={p.ink} strokeWidth={6} /></g>
          {[[MX + 10, MY + 10], [MX + 606, MY + 10]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={11} fill={steelDk} stroke={p.ink} strokeWidth={4} />)}
          {shadow(290, 1612, 170)}{r.legs}{r.body}
          <path d={`M${r.head[0] - 62} ${r.head[1] + 26} q-34 70 -16 150`} stroke={p.ink} strokeWidth={28} fill="none" strokeLinecap="round" /><path d={`M${r.head[0] - 62} ${r.head[1] + 26} q-34 70 -16 150`} stroke={HAIR_V3[0]} strokeWidth={19} fill="none" strokeLinecap="round" strokeDasharray="22 6" />
          {r.far}{r.near}
          <g transform={`translate(${finger[0]} ${finger[1]})`}><path d="M-52 -12 L-6 -8 Q4 0 -6 8 L-50 14 Z" fill={SAL.skin} stroke={p.ink} strokeWidth={4.5} strokeLinejoin="round" /></g>
          {s > 0 && dip < 10 && <g stroke={p.ink} strokeWidth={6} strokeLinecap="round"><path d={`M${finger[0] + 12} ${finger[1] - 44} l14 -22 M${finger[0] + 12} ${finger[1] + 44} l14 22`} /></g>}
        </g>,
      );
    }
    // ================================================================= s4-f: at wheel height the orange line runs weed to weed and bends around the bare patch
    case 'route': {
      const s = since('s4-route'), H = 560, k = ease(clamp01(shot_s / 1.22)), roll = 0.35 + 0.65 * ease(clamp01(shot_s / 1.2));
      const stops: Pt[] = [[150, 1230], [470, 1130], [880, 1046], [960, 900], [330, 866], [250, 772], [640, 716], [760, 640]];
      const d = `M${stops[0][0]} ${stops[0][1]} L${stops[1][0]} ${stops[1][1]} C620 1110 760 1100 ${stops[2][0]} ${stops[2][1]} L${stops[3][0]} ${stops[3][1]} C760 840 520 800 ${stops[4][0]} ${stops[4][1]} L${stops[5][0]} ${stops[5][1]} L${stops[6][0]} ${stops[6][1]} L${stops[7][0]} ${stops[7][1]}`;
      const sz = (y: number) => lerp(0.3, 1.25, clamp01((y - H) / 680));
      const tx = lerp(-330, 60, roll);
      return svg(
        <g transform={`translate(540 860) scale(${1.02 + 0.05 * u}) translate(-540 -860)`}>
          {lift(0.82, 97, 40, <g>
            {sky(H, [820, 400], 82)}
            {oaks(H, 47, 8, 0.5)}
            {ground(H, mix(p.ground, '#b99a66', 0.4), 47)}
            <path d={BLOB} transform="translate(590 948) scale(1.45 0.42)" fill={mix(p.ground, '#a9b070', 0.5)} />
            {SPOTS.map((q, i) => clump(590 + q[0] * 1.4, 940 + q[1] * 0.4, 50, i))}
            <path d={d} fill="none" stroke={p.paper} strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - k} />
            <path d={d} fill="none" stroke={p.accent} strokeWidth={17} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - k} />
            {stops.slice(1).map((q, i) => {
              const on = clamp01((k - (i + 1) / 8) * 9);
              return <g key={i}>{on > 0 && <ellipse cx={q[0]} cy={q[1]} rx={96 * sz(q[1]) * (2 - pop(on, 0.8))} ry={34 * sz(q[1]) * (2 - pop(on, 0.8))} fill={rgba(p.paper, 0.5)} stroke={p.accent} strokeWidth={11 * sz(q[1])} />}
                {weed3(q[0], q[1], sz(q[1]) * 1.15, 0, i)}</g>;
            })}
            {/* the rig rolling in, already spraying the first weed it reached */}
            <g transform={`translate(${tx} 1150)`}>
              <ellipse cx={30} cy={300} rx={330} ry={34} fill={rgba(p.ink, 0.28)} />
              {cone([330, -160], [330, 90], roll > 0.5 ? 1 : 0, 0.2)}
              <path d="M100 -270 L330 -270 L330 -170" stroke={p.ink} strokeWidth={26} fill="none" /><path d="M100 -270 L330 -270 L330 -170" stroke={steel} strokeWidth={14} fill="none" />
              <rect x={-520} y={-330} width={640} height={120} rx={20} fill={rust} stroke={p.ink} strokeWidth={7} />
              <g transform={`rotate(${roll * 260})`}>
                <circle r={292} fill={mix(p.ink, p.shade, 0.22)} stroke={p.ink} strokeWidth={8} />
                {Array.from({length: 18}).map((_, i) => <path key={i} transform={`rotate(${i * 20})`} d="M-24 -292 L-10 -246 L24 -246 L10 -292 Z" fill={p.ink} />)}
                <circle r={150} fill={steel} stroke={p.ink} strokeWidth={7} /><circle r={44} fill={steelDk} stroke={p.ink} strokeWidth={6} />
                {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.cos(a * D) * 96} cy={Math.sin(a * D) * 96} r={15} fill={steelDk} stroke={p.ink} strokeWidth={4} />)}
              </g>
            </g>
          </g>)}
          {s > 0 && s < 0.4 && null}
          {fore(47, mix(p.ground, '#b99a66', 0.4), 5)}
        </g>,
      );
    }
    // ================================================================= s4-g: his hand pulls the lever. Nozzles open on a weed, shut over grass, open again
    case 'nozzles': {
      const v = 520, x1 = 560 + (-0.05 - shot_s) * v, xg = 560 + (0.47 - shot_s) * v, x2 = 560 + (1.05 - shot_s) * v, G = 1216;
      const NZ = [440, 560, 680], ons = NZ.map((x) => clamp01((66 - Math.min(Math.abs(x1 - x), Math.abs(x2 - x))) / 18) * clamp01((Math.abs(xg - x) - 215) / 30)), on = Math.max(...ons);
      const lever = lerp(-30, 26, on);
      const hand: Pt = [372 + Math.sin(lever * D) * 150, 742 - Math.cos(lever * D) * 150];
      const b = act('nozzles', BOONE, {hip: [150, 868], sc: 1.5, turn: 0.05, lean: 5 + on * 3, emotion: 'determined', near: hand, far: [300, 890], nearBend: 1, farBend: 1, feet: [[330, 1010], [250, 1016]], knees: [1, 1]});
      const H = 560, nit = mix(p.ink, p.shade, 0.3);
      return svg(
        <g>
          {lift(0.8, 216, 60, <g>
            {sky(H, [860, 420], 80)}
            <g transform={`translate(${-shot_s * 60} 0)`}>{oaks(H, 83, 9, 0.5)}</g>
            <g transform={`translate(${-((shot_s * v) % 128) - 200} 0) scale(1.3 1)`}>{ground(H, mix(p.ground, '#b99a66', 0.4), 51)}</g>
            {weed3(x1, G, 1.5, clamp01((560 - x1) / 300) * 0.8, 'a')}
            <path d={BLOB} transform={`translate(${xg} ${G - 6}) scale(1.0 0.3)`} fill={mix(p.ground, '#a9b070', 0.5)} />
            {SPOTS.slice(0, 7).map((q, i) => clump(xg + q[0] * 1.0, G - 40 + q[1] * 0.3, 58, i))}
            {weed3(x2, G, 1.5, clamp01((560 - x2) / 300) * 0.8, 'b')}
            {NZ.map((x, i) => cone([x, 930], [x, G - 20], ons[i], 0.2, p.accent, i))}
            <rect x={-360} y={1010} width={720} height={70} rx={14} fill={rust} stroke={p.ink} strokeWidth={6} />
            <path d="M300 1040 L360 860 L760 860" stroke={p.ink} strokeWidth={30} fill="none" strokeLinejoin="round" /><path d="M300 1040 L360 860 L760 860" stroke={steel} strokeWidth={18} fill="none" strokeLinejoin="round" />
            {NZ.map((x, i) => <g key={x}><rect x={x - 16} y={866} width={32} height={46} fill={steelDk} stroke={p.ink} strokeWidth={5} /><path d={`M${x - 22} 912 L${x + 22} 912 L${x + 12} 934 L${x - 12} 934 Z`} fill={ons[i] > 0.5 ? p.accent : steel} stroke={p.ink} strokeWidth={4} /></g>)}
            <circle cx={-10} cy={1160} r={150} fill={mix(p.ink, p.shade, 0.22)} stroke={p.ink} strokeWidth={7} /><circle cx={-10} cy={1160} r={66} fill={steel} stroke={p.ink} strokeWidth={6} />
            {b.legs}{b.body}{b.far}
            <path d={`M372 742 L${hand[0]} ${hand[1]}`} stroke={p.ink} strokeWidth={20} strokeLinecap="round" /><path d={`M372 742 L${hand[0]} ${hand[1]}`} stroke={steel} strokeWidth={10} strokeLinecap="round" />
            <path d="M372 742 L372 866" stroke={p.ink} strokeWidth={14} /><circle cx={372} cy={742} r={16} fill={steelDk} stroke={p.ink} strokeWidth={5} />
            {b.near}{fist(b.n, 1.8, lever - 90, nit)}
            {/* shut: a dry gap shown over the grass */}
            {NZ.map((x, i) => ons[i] < 0.5 && <path key={x} d={`M${x - 16} 956 l32 0`} stroke={p.ink} strokeWidth={7} strokeLinecap="round" />)}
          </g>)}
          {fore(51, mix(p.ground, '#b99a66', 0.4), 5)}
        </g>,
      );
    }
    // ================================================================= s5-a: he unclips the printed case study and runs a gloved finger down it
    case 'study': {
      const take = ease(clamp01((shot_s - 0.1) / 0.5)), run = ease(clamp01((shot_s - 0.7) / 1.3)), H = 640, land = shot_s - 2.03;
      const cx = lerp(820, 700, take), cy = lerp(700, 820, take), rot = lerp(8, -4, take), pw = 450, ph = 540;
      const finger: Pt = [cx - 84, cy - 130 + run * 250];
      const nit = mix(p.ink, p.shade, 0.3);
      const b = act('study', BOONE, {hip: [340, 1010], sc: 1.72, turn: 0.05, lean: 2 + run * 3, emotion: land > 0 ? 'surprised' : 'thinking',
        near: take < 0.98 ? [cx - 180, cy + 40] : [finger[0] - 60, finger[1] + 8], far: [cx - pw / 2 + 4, cy + ph / 2 - 60], nearBend: 1, farBend: 1, feet: [[400, 1480], [290, 1486]], knees: [1, 1]});
      return svg(
        <g transform={`translate(640 800) scale(${1.0 + 0.06 * u}) translate(-640 -800)`}>
          {lift(0.92, 43, -40, <g>
            {sky(H, [170, 430], 82)}
            {oaks(H, 54, 8, 0.5)}
            {ground(H, mix(p.ground, '#b99a66', 0.4), 57)}
            <rect x={640} y={1040} width={620} height={60} fill={rust} stroke={p.ink} strokeWidth={6} /><circle cx={980} cy={1200} r={120} fill={mix(p.ink, p.shade, 0.22)} stroke={p.ink} strokeWidth={7} /><circle cx={980} cy={1200} r={50} fill={steel} stroke={p.ink} strokeWidth={5} />
            <rect x={720} y={640} width={420} height={400} rx={30} fill={tankC} stroke={p.ink} strokeWidth={6} /><path d="M740 760 l380 0 M740 900 l380 0" stroke={mix(tankC, p.shade, 0.5)} strokeWidth={6} />
            <rect x={886} y={610} width={80} height={36} rx={8} fill={steelDk} stroke={p.ink} strokeWidth={5} />
            {b.legs}{b.body}{b.far}
            <g transform={`rotate(${rot} ${cx} ${cy})`}>
              <rect x={cx - pw / 2 + 10} y={cy - ph / 2 + 12} width={pw} height={ph} fill={rgba(p.ink, 0.25)} />
              <rect x={cx - pw / 2} y={cy - ph / 2} width={pw} height={ph} fill={p.paper} stroke={p.ink} strokeWidth={5} />
              <Txt P={P} x={cx} y={cy - ph / 2 + 62} size={47} spacing={1}>INNOVATION WORKS</Txt>
              <Txt P={P} x={cx} y={cy - ph / 2 + 116} size={50} spacing={2}>CASE STUDY</Txt>
              <path d={`M${cx - pw / 2 + 28} ${cy - ph / 2 + 136} l${pw - 56} 0`} stroke={p.ink} strokeWidth={5} />
              {Array.from({length: 3}).map((_, i) => <path key={i} d={`M${cx - 60} ${cy - 96 + i * 36} l${150 + hash01(i * 3) * 60} 0`} stroke={finger[1] - 20 > cy - 96 + i * 36 ? p.ink : mix(p.shade, p.paper, 0.4)} strokeWidth={9} strokeLinecap="round" />)}
              {/* the page's one figure, lettered */}
              <g transform={`translate(${cx} ${cy + 140}) scale(${1 + Math.max(0, jolt(land)) * 0.12})`}>
                <rect x={-176} y={-84} width={352} height={176} fill={land > 0 ? rgba(p.accent, 0.12) : 'none'} stroke={land > 0 ? p.ink : 'none'} strokeWidth={4} />
                <Txt P={P} x={24} y={-34} size={46} spacing={1}>50 PERCENT</Txt>
                <path d="M-110 44 l220 0 M-110 70 l150 0" stroke={mix(p.shade, p.paper, 0.4)} strokeWidth={9} strokeLinecap="round" />
              </g>
            </g>
            {b.near}{fist(b.f, 1.9, 0, nit)}
            {take >= 0.98 ? <g transform={`translate(${finger[0]} ${finger[1]})`}><path d="M-56 -4 L-6 -11 Q6 0 -6 11 L-56 16 Z" fill={nit} stroke={p.ink} strokeWidth={4.5} strokeLinejoin="round" /></g> : fist(b.n, 1.9, 0, nit)}
          </g>)}
          {fore(57, mix(p.ground, '#b99a66', 0.4), 5)}
        </g>,
      );
    }
    // ================================================================= s5-b: two equal tanks. One hose fills the first to the brim and stops the second at half
    case 'tanks': {
      const cut = said('cut', 0.13), fill = clamp01(0.16 + 0.34 * clamp01((shot_s + 0.3) / (0.3 + (shot_s - cut)))), done = cut >= 0;
      const lv = done ? 0.5 : Math.min(0.5, fill), pull = ease(clamp01((cut - 0.15) / 0.4)), H = 560, one = said('one', 0.55), hang = ease(clamp01((one + 0.3) / 0.3));
      const Y0 = 470, hx = 620 + pull * 170, hy = 400 - pull * 40, nit = mix(p.ink, p.shade, 0.3);
      const tagAt: Pt = [lerp(900, 800, hang), lerp(800, 640, hang)];
      const bo = act('tanks', BOONE, {hip: [975, 1000], sc: 1.5, turn: -0.05, lean: -3 - (1 - pull) * 6, emotion: done ? 'surprised' : 'neutral',
        near: one > -0.3 ? [tagAt[0] + 34, tagAt[1] + 20] : [hx + 96, hy + 10], far: [806, Y0 + 500], nearBend: -1, farBend: -1, feet: [[925, 1410], [1025, 1414]], knees: [-1, -1]});
      const slosh = done ? Math.exp(-cut * 3) * Math.sin(cut * 14) : Math.sin(t * 16) * 0.5;
      const Y = 470, HH = 530;
      return svg(
        <g transform={`translate(480 760) scale(${1.02 + 0.04 * u}) translate(-480 -760)`}>
          {sky(H, [940, 470], 60)}
          {oaks(H, 61, 8, 0.5)}
          {ground(H, mix(p.ground, '#b99a66', 0.4), 61)}
          <rect x={60} y={Y + HH} width={740} height={50} fill={rust} stroke={p.ink} strokeWidth={6} />
          {/* the tank the study never describes: an outline, nothing in it */}
          <rect x={110} y={Y} width={300} height={HH} rx={26} fill={rgba('#fffdf4', 0.18)} stroke={p.ink} strokeWidth={6} strokeDasharray="22 16" />
          {vat(470, Y, 300, HH, lv, slosh)}
          {!done && <g><path d={`M${hx} ${hy + 20} L${hx} ${Y + HH * (1 - lv)}`} stroke={p.accent} strokeWidth={22} strokeLinecap="round" />
            {[0, 1, 2].map((i) => <circle key={i} cx={hx + (hash01(i + Math.floor(t * 12)) - 0.5) * 80} cy={Y + HH * (1 - lv) - 14 - i * 12} r={8} fill={p.paper} />)}</g>}
          {done && cut < 0.5 && [0, 1, 2].map((i) => <path key={i} d={`M${hx - 40 + i * 40} ${hy + 60} l${-14 + i * 14} 30`} stroke={p.ink} strokeWidth={6} strokeLinecap="round" opacity={1 - cut * 2} />)}
          {/* half, held: the level line and the empty room above it */}
          {done && <g opacity={clamp01(cut * 4)}><path d={`M440 ${Y + HH / 2} L800 ${Y + HH / 2}`} stroke={p.ink} strokeWidth={7} strokeDasharray="18 10" /></g>}
          {bo.legs}{bo.body}
          <path d={`M${hx} ${hy} Q${hx + 200} ${hy - 150} 1140 ${hy + 300}`} stroke={p.ink} strokeWidth={30} fill="none" strokeLinecap="round" /><path d={`M${hx} ${hy} Q${hx + 200} ${hy - 150} 1140 ${hy + 300}`} stroke={steelDk} strokeWidth={18} fill="none" strokeLinecap="round" />
          <path d={`M${hx} ${hy - 6} L${hx} ${hy + 30}`} stroke={p.ink} strokeWidth={36} /><path d={`M${hx} ${hy - 4} L${hx} ${hy + 26}`} stroke={steel} strokeWidth={24} />
          {one > -0.3 && <g transform={`translate(${tagAt[0]} ${tagAt[1]}) rotate(${8 + (1 - hang) * 20 + Math.sin(t * 3) * 3 * hang})`}><path d="M0 0 L8 50" stroke={p.ink} strokeWidth={3} /><path d="M-30 80 L8 50 L46 80 L46 190 L-30 190 Z" fill={p.paper} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" /></g>}
          {bo.far}{bo.near}{fist(bo.n, 1.7, 150, nit)}{fist(bo.f, 1.7, 150, nit)}
          {fore(61, mix(p.ground, '#b99a66', 0.4), 5)}
        </g>,
      );
    }
    // ================================================================= s6-a: one paper ranch on a wide bare table
    case 'table': {
      const st = said('still', 0.06), s = said('one', 0.68), shove = ease(clamp01((st + 0.02) / 0.3)), set = clamp01((s + 0.3) / 0.3), sweep = ease(clamp01((s - 0.2) / 0.45));
      const px = 400, py = 900, sheetX = 800 + shove * 700;
      const near: Pt = set < 1 ? [lerp(560, px + 60, set), lerp(700, py - 50, set)] : [lerp(px + 60, 520, clamp01((s - 0.05) / 0.3)), lerp(py - 50, 760, clamp01((s - 0.05) / 0.3))];
      const far: Pt = s > 0.2 ? [lerp(700, 1000, sweep), lerp(900, 960, Math.sin(sweep * Math.PI * 0.5))] : [lerp(900, 1010, shove) - clamp01((st - 0.4) / 0.3) * 120, lerp(800, 840, shove)];
      const r = act('table', SAL, {hip: [770, 800], sc: 1.5, turn: -0.03, front: true, lean: -1 - sweep * 3, emotion: sweep > 0.4 ? 'thinking' : 'neutral', near: far, far: near, nearBend: 1, farBend: -1, nearOpen: true, farOpen: set >= 1, armK: 1.15});
      return svg(
        <g transform={`translate(540 800) scale(${1.0 + 0.05 * u}) translate(-540 -800)`}>
          <rect x={-500} y={-400} width={2080} height={2800} fill={mix(p.sky, p.shade, 0.16)} />
          <path d="M-200 520 L1280 520" stroke={mix(p.sky, p.shade, 0.4)} strokeWidth={8} />
          <rect x={90} y={420} width={300} height={200} fill={p.sky} stroke={p.ink} strokeWidth={8} /><path d="M240 420 L240 620 M90 540 L390 540" stroke={p.ink} strokeWidth={6} /><path d="M96 540 L384 540 L384 614 L96 614 Z" fill={p.ground} />
          {r.body}
          <path d={`M${r.head[0] + 60} ${r.head[1] + 26} q30 60 12 130`} stroke={p.ink} strokeWidth={26} fill="none" strokeLinecap="round" /><path d={`M${r.head[0] + 60} ${r.head[1] + 26} q30 60 12 130`} stroke={HAIR_V3[0]} strokeWidth={18} fill="none" strokeLinecap="round" strokeDasharray="20 6" />
          <path d="M-160 1960 L40 680 L1040 680 L1240 1960 Z" fill={wood} stroke={p.ink} strokeWidth={7} />
          {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${40 + i * 250} 680 L${-160 + i * 350} 1960`} stroke={mix(wood, p.ink, 0.25)} strokeWidth={4} />)}
          {/* the case study sheet, shoved off the table on "Still" */}
          <g transform={`translate(${sheetX} 830) rotate(${8 + shove * 30})`}><rect x={-110} y={-70} width={220} height={150} fill={p.paper} stroke={p.ink} strokeWidth={5} /><path d="M-80 -36 l150 0 M-80 -6 l120 0 M-80 24 l140 0" stroke={p.ink} strokeWidth={7} strokeLinecap="round" /></g>
          {st > 0 && st < 0.4 && [0, 1, 2].map((i) => <path key={i} d={`M${700 + i * 50} ${760 + i * 40} l-70 0`} stroke={p.ink} strokeWidth={6} strokeLinecap="round" opacity={1 - st * 2.5} />)}
          <g transform={`translate(${set < 1 ? near[0] - 60 : px} ${set < 1 ? near[1] + 50 : py + Math.abs(jolt(s)) * -10}) rotate(-7) scale(1.2)`}>
            <path d="M-96 38 L104 46 L112 60 L-88 52 Z" fill={rgba(p.ink, 0.3)} />
            <path d="M-110 -40 L90 -52 L104 44 L-96 38 Z" fill={mapBase} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
            <path d="M-80 -20 L60 -30 M-60 20 L80 14" stroke={mix(mapBase, p.shade, 0.45)} strokeWidth={4} strokeDasharray="10 8" />
            {[[-60, -14], [10, -24], [50, 10], [-20, 16]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={11} fill="none" stroke={p.accent} strokeWidth={5} />)}
          </g>
          {s > 0 && s < 0.4 && [0, 1, 2, 3].map((i) => <path key={i} d={`M${px - 150 + i * 96} ${py + 80} l${-20 + i * 14} 26`} stroke={p.ink} strokeWidth={6} strokeLinecap="round" opacity={1 - s * 2.5} />)}
          {[0, 1, 2].map((i) => sweep > (i + 0.6) / 3.4 && <rect key={i} x={600 + i * 150} y={860 + i * 30} width={130} height={86} fill="none" stroke={p.ink} strokeWidth={4.5} strokeDasharray="13 11" transform={`rotate(${-5 + i * 4} ${665 + i * 150} ${900 + i * 30})`} opacity={0.75} />)}
          {r.near}{r.far}
        </g>,
      );
    }
    // ================================================================= s6-b: she flips the half tank's tag and the box for the baseline is blank
    case 'tag': {
      const s = said('compared', 0.54), flip = clamp01((shot_s - 0.45) / 0.4), ang = flip * 180, back = ang > 90, sx = Math.abs(Math.cos(ang * D));
      const look = ease(clamp01((s + 0.15) / 0.3)), H = 600;
      const tx = 590, ty = 500, tw = 340, th = 460, sw = Math.sin(t * 2.2) * 2 * (1 - flip);
      const r = act('tag', SAL, {hip: [890, 1140], sc: 1.7, turn: -0.05, lean: -4 - look * 5, emotion: back ? (look > 0.5 ? 'surprised' : 'thinking') : 'neutral',
        near: [tx + (tw / 2) * sx + 46, ty + 300], far: [968, 1120], nearBend: -1, farBend: 1, feet: [[866, 1650], [930, 1656]], knees: [-1, -1]});
      return svg(
        <g transform={`translate(560 760) scale(${1.0 + 0.06 * u}) translate(-560 -760)`}>
          {sky(H, [960, 420], 60)}
          {oaks(H, 68, 8, 0.5)}
          {ground(H, mix(p.ground, '#b99a66', 0.4), 67)}
          {vat(-60, 440, 430, 760, 0.5, Math.sin(t * 2) * 0.15)}
          <path d={`M156 420 Q${tx - 160} 400 ${tx} ${ty + 30}`} stroke={p.ink} strokeWidth={5} fill="none" />
          {shadow(900, 1656, 170)}{r.legs}{r.body}{r.far}
          <g transform={`translate(${tx} ${ty}) rotate(${sw}) scale(${Math.max(0.04, sx)} 1)`}>
            <rect x={-tw / 2 + 12} y={14} width={tw} height={th} rx={10} fill={rgba(p.ink, 0.25)} />
            <path d={`M${-tw / 2} 60 L-60 0 L60 0 L${tw / 2} 60 L${tw / 2} ${th} L${-tw / 2} ${th} Z`} fill={p.paper} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
            <circle cx={0} cy={36} r={13} fill={p.sky} stroke={p.ink} strokeWidth={5} />
            {back ? (
              <g>
                <rect x={-120} y={100} width={240} height={310} rx={16} fill={rgba(p.shade, 0.1)} stroke={p.ink} strokeWidth={7} strokeDasharray="24 16" />
                {look > 0 && <Txt P={P} x={0} y={316} size={190} fill={p.ink} opacity={clamp01(look * 2)}>?</Txt>}
              </g>
            ) : (
              <g>
                <rect x={-110} y={100} width={220} height={310} rx={20} fill={rgba('#fffdf4', 0.7)} stroke={p.ink} strokeWidth={7} /><path d="M-106 255 L106 255 L106 392 Q106 406 92 406 L-92 406 Q-106 406 -106 392 Z" fill={p.accent} />
                <path d="M60 180 l46 0 M60 255 l46 0 M60 330 l46 0" stroke={p.ink} strokeWidth={5} />
              </g>
            )}
          </g>
          {r.near}
          {back && s > 0 && s < 0.6 && [0, 1, 2].map((i) => <path key={i} d={`M${tx - 220 - i * 10} ${ty + 180 + i * 60} l-44 ${-14 + i * 14}`} stroke={p.ink} strokeWidth={7} strokeLinecap="round" />)}
          {fore(67, mix(p.ground, '#b99a66', 0.4), 5)}
        </g>,
      );
    }
    // ================================================================= s7-a: push in past the pulsing rings to the patch with no ring
    case 'bare': {
      const s = since('s7-bare'), z = lerp(1.0, 4.2, ease(clamp01(shot_s / (shot.duration_s - 0.15)))), not = said('not', 0.82);
      const cx = lerp(440, PX, ease(clamp01(shot_s / 1.2))), cy = lerp(440, PY, ease(clamp01(shot_s / 1.2)));
      return svg(
        <g>
          {paperBg}
          <g transform={`translate(540 ${lerp(760, 780, u)}) scale(${z * 0.78}) translate(${-cx} ${-cy})`}>
            <rect x={10} y={12} width={880} height={880} fill={rgba(p.ink, 0.22)} />
            {mapArt({ring: () => 1, solid: () => 1, pulse: 1, outline: clamp01((s + 0.3) / 0.4), route: clamp01(0.55 + shot_s / 1.6), split: 1})}
            <rect x={0} y={0} width={880} height={880} fill="none" stroke={p.ink} strokeWidth={5} />
          </g>
        </g>,
      );
    }
    // ================================================================= s7-b: on the same outline her own patch bursts into blue, stalk by stalk
    case 'bloom': {
      const K = 4.2 * 0.78 * 0.7;
      return svg(
        <g transform={`translate(540 780) scale(${1.0 + 0.05 * u}) translate(-540 -780)`}>
          <rect x={-500} y={-400} width={2080} height={2800} fill={spring} />
          {Array.from({length: 150}).map((_, i) => {const x = hash01(i * 2.3) * 1180 - 50, y = hash01(i * 5.9) * 1900, k = 0.7 + hash01(i) * 0.6;
            return <path key={i} d={`M${x} ${y} l${-8 * k} ${-26 * k} M${x + 5} ${y} l${2 * k} ${-34 * k} M${x + 10} ${y} l${12 * k} ${-24 * k}`} stroke={i % 2 ? mix(spring, p.paper, 0.4) : mix(spring, p.ink, 0.25)} strokeWidth={4} strokeLinecap="round" />;})}
          <g transform="rotate(-24 880 1300)"><path d="M660 1380 L1100 1380" stroke={p.ink} strokeWidth={22} strokeLinecap="round" /><path d="M660 1380 L1100 1380" stroke={steel} strokeWidth={12} strokeLinecap="round" /><rect x={1060} y={1358} width={90} height={44} rx={12} fill={steelDk} stroke={p.ink} strokeWidth={5} /><circle cx={660} cy={1380} r={15} fill={steelDk} stroke={p.ink} strokeWidth={5} /></g>
          {patch(540, 790, K, K * 0.92, (i) => 0.001 + clamp01((shot_s + 0.03 - i * 0.085) / 0.5), 2.0)}
        </g>,
      );
    }
    // ================================================================= s7-c: she lifts the respirator off and the question hangs beside her
    case 'lift': {
      const off = ease(clamp01((shot_s + 0.3) / 1.0)), rest = ease(clamp01((shot_s - 1.0) / 0.5)), H = 640, G = 1246;
      const hip: Pt = [800, G - 230];
      const pre = act('lift-pre', MOM, {hip, sc: 1.78, turn: -0.04, front: true, lean: -2, emotion: 'happy', near: [0, 0], far: [0, 0]});
      const hd = pre.head, my = hd[1] - off * 96 * 1.7;
      const near: Pt = rest > 0 ? [lerp(hd[0] + 84, 990, rest) + Math.sin(rest * Math.PI) * 110, lerp(my + 30, 1010, rest)] : [hd[0] + 84, my + 30];
      const far: Pt = rest > 0 ? [lerp(hd[0] - 84, 690, rest) - Math.sin(rest * Math.PI) * 60, lerp(my + 30, 1010, rest)] : [hd[0] - 84, my + 30];
      const a = act('lift', MOM, {hip, sc: 1.78, turn: -0.04, front: true, lean: -2 + rest * -3, emotion: off > 0.6 ? 'happy' : 'neutral', near, far, nearBend: 1, farBend: -1,
        feet: [[hip[0] + 215, G], [hip[0] - 150, G]], knees: [-1, -1], kneeling: true});
      const lines = ['WHAT ON YOUR LAND', 'SHOULD NEVER', 'BE SPRAYED?'];
      const sw = Math.sin(t * 1.6) * 0.8;
      return svg(
        <g transform={`translate(620 860) scale(${1.02 + 0.04 * u}) translate(-620 -860)`}>
          {sky(H, [990, 470], 56)}{oaks(H, 77, 6)}{ground(H, spring, 77)}
          {Array.from({length: 26}).map((_, i) => {const d = hash01(i * 7.7), y = H + 20 + d * 260, x = hash01(i * 3.1) * 1180 - 50; return <g key={i}><path d={`M${x} ${y} l0 ${-22 - d * 30}`} stroke={mix(spring, p.ink, 0.3)} strokeWidth={3 + d * 3} /><ellipse cx={x} cy={y - 26 - d * 34} rx={4 + d * 6} ry={8 + d * 12} fill={p.accent2} /></g>;})}
          {shadow(800, G + 6, 280)}
          {tank(a, 0)}{a.legs}{a.body}{straps(a)}
          {off > 0.5 && <g opacity={0.5 * clamp01((off - 0.5) * 3)}><ellipse cx={a.head[0] - 34} cy={a.head[1] + 22} rx={15} ry={10} fill="#d9785c" /><ellipse cx={a.head[0] + 30} cy={a.head[1] + 22} rx={15} ry={10} fill="#d9785c" /></g>}
          {rest <= 0 ? mask(a, off, -1, 1) : (
            <g transform={`translate(${near[0] - 30 * (1 - rest)} ${near[1] + 10}) rotate(${rest * 12}) scale(${1.78 * 0.95})`}>
              <rect x={-37} y={-26} width={74} height={36} rx={14} fill={rgba('#fffdf4', 0.6)} stroke={p.ink} strokeWidth={4} />
              <path d="M-27 10 Q-30 44 0 47 Q30 44 27 10 Q0 3 -27 10 Z" fill={mix(p.shade, p.ink, 0.25)} stroke={p.ink} strokeWidth={4} /><circle cx={-32} cy={31} r={15} fill={mix(p.shade, p.paper, 0.35)} stroke={p.ink} strokeWidth={4} /><circle cx={32} cy={31} r={15} fill={mix(p.shade, p.paper, 0.35)} stroke={p.ink} strokeWidth={4} />
            </g>
          )}
          {a.far}{a.near}{fist(a.f, 1.95, 200)}{fist(a.n, 1.95, -20)}
          {/* her wand, still lying where she left it */}
          <g transform="rotate(-8 470 1030)"><path d="M400 1040 L640 1040" stroke={p.ink} strokeWidth={16} strokeLinecap="round" /><path d="M400 1040 L640 1040" stroke={steel} strokeWidth={8} strokeLinecap="round" /></g>
          {patch(270, 1000, 1.2, 0.36, () => 1, 1.05)}
          {/* the question, on a tag, still and whole from the first frame to the last */}
          <g transform={`translate(392 400) rotate(${-2 + sw}) scale(0.9)`}>
            <path d="M0 -400 L0 30" stroke={p.ink} strokeWidth={5} />
            <rect x={-256} y={34} width={528} height={330} fill={rgba(p.ink, 0.22)} />
            <path d="M-264 80 L-60 20 L60 20 L264 80 L264 350 L-264 350 Z" fill={p.paper} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
            <circle cx={0} cy={56} r={13} fill={p.sky} stroke={p.ink} strokeWidth={5} />
            {lines.map((l, i) => <Txt key={l} P={P} x={0} y={150 + i * 76} size={i === 0 ? 56 : 68} spacing={1}>{l}</Txt>)}
          </g>
          {fore(77, spring, 5)}
        </g>,
      );
    }
    default:
      return svg(<g>{paperBg}</g>);
  }
};

export default BarePatchFilm;
