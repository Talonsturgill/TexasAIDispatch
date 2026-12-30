import county from '../../../modern/texasCounties.json';
import React from 'react';
import {clamp01, hash01, lerp, mix, rgba} from '../2026-12-07/parts';

/** cell-mix-1230 kit: cells, the brass balance, the microscope, slides, phones, big hands, the tan dog, two rooms. Flat v3, drawn from p. */
export type Pal = {ink: string; shade: string; paper: string; sky: string; ground: string; accent: string; accent2: string};
export type Cell = {x: number; y: number; r: number; big?: boolean; ring?: 'thin' | 'red' | null; seed?: number; rot?: number};
export const CREAM = '#f6ecd4', COAT = '#d99a5b', EAR = '#8a5a35', GLOVE = '#6f9fea', STEEL = '#bcd3df';

const GEO = county as unknown as {outline: string; counties: Record<string, {d: string}>};
const LINES = Object.values(GEO.counties).map((c) => c.d).join('');
export const makeKit = (p: Pal, t: number) => {
  const st = (w = 7) => ({stroke: p.ink, strokeWidth: w, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const});
  const sh = (c: string, k = 0.3) => mix(c, p.shade, k);
  const shadow = (x: number, y: number, w: number, o = 0.28) => <ellipse cx={x + w * 0.1} cy={y} rx={w} ry={w * 0.13} fill={rgba(p.ink, o)} />;
  const blob = (r: number, seed: number, wob = 0.09) => {
    const n = 9, q = Array.from({length: n}).map((_, i) => {const a = (i / n) * Math.PI * 2, k = r * (1 + (hash01(seed * 3.7 + i * 1.3) - 0.5) * 2 * wob); return [Math.cos(a) * k, Math.sin(a) * k];});
    const m = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const s = m(q[n - 1], q[0]);
    return `M${s[0].toFixed(1)} ${s[1].toFixed(1)} ` + q.map((v, i) => {const e = m(v, q[(i + 1) % n]); return `Q${v[0].toFixed(1)} ${v[1].toFixed(1)} ${e[0].toFixed(1)} ${e[1].toFixed(1)}`;}).join(' ') + 'Z';
  };
  /** one cell. Body colour is what it IS (small blue, larger red). The ring is what the AI CALLED it */
  const cell = (c: Cell, key: React.Key = 0, ringK = 1) => {
    const {x, y, r, big = false, ring = null, seed = 1, rot = 0} = c, col = big ? mix(p.accent, p.paper, 0.24) : mix(p.shade, p.sky, 0.28), nuc = big ? mix(p.accent, p.ink, 0.42) : mix(p.shade, p.ink, 0.5);
    const lw = Math.max(2.4, Math.min(9, r * 0.09)), R = r * 1.2, L = 2 * Math.PI * R, rw = ring === 'red' ? Math.max(5, r * 0.2) : Math.max(3.5, r * 0.11);
    return (
      <g key={key} transform={`translate(${x} ${y}) rotate(${rot})`}>
        <path d={blob(r, seed)} fill={col} stroke={p.ink} strokeWidth={lw} />
        {r > 14 && <path d={blob(r * (big ? 0.6 : 0.66), seed + 5, 0.07)} transform={`translate(${r * 0.08} ${r * 0.06})`} fill={nuc} />}
        {big && r > 24 && <g fill={mix(p.accent, p.paper, 0.55)}><circle cx={-r * 0.14} cy={-r * 0.12} r={r * 0.09} /><circle cx={r * 0.24} cy={r * 0.16} r={r * 0.075} /></g>}
        {r > 20 && <path d={`M${-r * 0.74} ${-r * 0.12} Q${-r * 0.66} ${-r * 0.6} ${-r * 0.2} ${-r * 0.76}`} stroke={mix(col, '#ffffff', 0.6)} strokeWidth={r * 0.09} fill="none" strokeLinecap="round" />}
        {ring && ringK > 0 && <g fill="none" transform="rotate(-100)" strokeLinecap="round"><circle r={R} stroke={p.ink} strokeWidth={rw + Math.max(5, r * 0.09)} strokeDasharray={`${L * clamp01(ringK)} ${L}`} /><circle r={R} stroke={ring === 'red' ? p.accent : '#ffffff'} strokeWidth={rw} strokeDasharray={`${L * clamp01(ringK)} ${L}`} /></g>}
      </g>
    );
  };
  /** a heap sitting on y = 0, rows narrowing upward */
  const heap = (n: number, r: number, w: number, big: boolean, seed: number, ring = true): Cell[] => {
    const out: Cell[] = []; let row = 0;
    while (out.length < n && row < 40) {
      const ww = w * Math.sqrt(Math.max(0, 1 - Math.pow((row * r * 1.18) / (w * 0.62), 2))), cap = Math.floor(ww / (r * 1.6));
      if (cap < 2) break;
      for (let i = 0; i < cap && out.length < n; i++) {const h = hash01(seed + out.length * 2.3); out.push({x: (i - (cap - 1) / 2) * r * 1.66 + (h - 0.5) * r * 0.5, y: -r * 0.4 - row * r * 1.18 + (hash01(seed + out.length) - 0.5) * r * 0.35, r: r * (0.9 + h * 0.2), big, ring: ring ? (big ? 'red' : 'thin') : null, seed: seed + out.length, rot: h * 300});}
      row++;
    }
    return out;
  };
  const brass = p.accent2, brassD = mix(p.accent2, p.shade, 0.38), brassL = mix(p.accent2, '#ffffff', 0.55);
  /** one shallow brass bowl, rim centre at 0,0, half width w. The enamel band names its side */
  const pan = (x: number, y: number, w: number, cells: React.ReactNode, side: 'blue' | 'red', o: {tip?: number; dent?: boolean} = {}) => {
    const d = w * 0.46, lw = Math.max(5, w * 0.045), band = side === 'red' ? p.accent : p.shade;
    return (
      <g transform={`translate(${x} ${y}) rotate(${o.tip ?? 0})`}>
        <ellipse rx={w} ry={w * 0.16} fill={brassD} {...st(lw)} />
        {cells}
        <path d={`M${-w} 0 Q${-w * 0.86} ${d} ${-w * 0.2} ${d} L${w * 0.2} ${d} ${o.dent ? `Q${w * 0.5} ${d * 0.98} ${w * 0.58} ${d * 0.74} Q${w * 0.72} ${d * 0.76} ${w * 0.8} ${d * 0.5}` : `Q${w * 0.8} ${d} ${w * 0.93} ${d * 0.34}`} L${w} 0 Q0 ${w * 0.32} ${-w} 0 Z`} fill={brass} {...st(lw)} />
        <path d={`M${-w * 0.95} ${d * 0.2} Q0 ${d * 0.94} ${w * 0.95} ${d * 0.2} L${w * 0.9} ${d * 0.46} Q0 ${d * 1.16} ${-w * 0.9} ${d * 0.46} Z`} fill={band} stroke={p.ink} strokeWidth={lw * 0.6} />
        <path d={`M${-w * 0.9} ${w * 0.07} Q${-w * 0.5} ${w * 0.17} ${-w * 0.1} ${w * 0.19}`} stroke={brassL} strokeWidth={w * 0.05} fill="none" strokeLinecap="round" />
      </g>
    );
  };
  const D = Math.PI / 180;
  /** the balance. base centre at x, y. tilt > 0 sinks the red pan at right. Returns where the rims are too */
  const balance = (x: number, y: number, s: number, tilt: number, left: (w: number) => React.ReactNode, right: (w: number) => React.ReactNode, o: {tipL?: number; tipR?: number; sway?: number; chain?: number} = {}) => {
    const B = 300, ch = o.chain ?? 200, w = 150, a = tilt * D, sw = o.sway ?? 0, piv = [6, -480];
    const L = [piv[0] - Math.cos(a) * B, piv[1] - Math.sin(a) * B], R = [piv[0] + Math.cos(a) * B, piv[1] + Math.sin(a) * B];
    const lp = [L[0] + sw, L[1] + ch], rp = [R[0] - sw, R[1] + ch];
    const chains = (e: number[], q: number[]) => <g><path d={`M${e[0]} ${e[1]} L${q[0] - w} ${q[1]} M${e[0]} ${e[1]} L${q[0] + w} ${q[1]}`} stroke={p.ink} strokeWidth={10} strokeLinecap="round" /><path d={`M${e[0]} ${e[1]} L${q[0] - w} ${q[1]} M${e[0]} ${e[1]} L${q[0] + w} ${q[1]}`} stroke={brass} strokeWidth={4} strokeDasharray="9 6" /></g>;
    const el = (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {shadow(0, 0, 200)}
        <path d="M-150 0 L-140 -34 Q-60 -54 -30 -84 L34 -84 Q64 -54 144 -34 L152 0 Z" fill={brassD} {...st(9)} /><path d="M-128 -28 Q-50 -48 -22 -76" stroke={brassL} strokeWidth={8} fill="none" strokeLinecap="round" />
        <path d={`M-17 -80 L-8 ${piv[1] + 8} L22 ${piv[1] + 8} L20 -80 Z`} fill={brass} {...st(9)} /><path d={`M10 -84 L14 ${piv[1] + 14}`} stroke={brassD} strokeWidth={10} /><rect x={-26} y={-250} width={58} height={26} rx={10} fill={brass} {...st(7)} />
        <g transform={`translate(${piv[0]} ${piv[1]}) rotate(${tilt})`}><path d={`M${-B - 12} -9 Q${-B * 0.5} -34 0 -40 Q${B * 0.5} -34 ${B + 12} -9 L${B + 12} 9 Q0 4 ${-B - 12} 9 Z`} fill={brass} {...st(9)} /><path d={`M${-B * 0.86} -12 Q${-B * 0.4} -28 -30 -31`} stroke={brassL} strokeWidth={7} fill="none" strokeLinecap="round" /><path d="M-10 -38 L0 -92 L10 -38 Z" fill={brass} {...st(7)} /></g>
        <circle cx={piv[0]} cy={piv[1]} r={26} fill={brassL} {...st(9)} />
        {chains(L, lp)}{chains(R, rp)}
        {pan(lp[0], lp[1], w, left(w), 'blue', {tip: o.tipL})}{pan(rp[0], rp[1], w, right(w), 'red', {dent: true, tip: o.tipR})}
        {[L, R].map((q, i) => <circle key={i} cx={q[0]} cy={q[1]} r={13} fill={brassL} {...st(7)} />)}
      </g>
    );
    return {el, L: [x + lp[0] * s, y + lp[1] * s] as [number, number], R: [x + rp[0] * s, y + rp[1] * s] as [number, number], w: w * s};
  };
  const load = (n: number, big: boolean, seed: number, r = big ? 42 : 22) => (w: number) => <g>{heap(n, r, w * 1.75, big, seed).map((c, i) => cell(c, i))}</g>;

  /** a lab microscope, side on, eyepiece up and to the left at flip 1. Base centre x, y. eye() gives the eyepiece tip */
  const scope = (x: number, y: number, s: number, flip: 1 | -1 = 1, knob = 0) => {
    const c = CREAM, d = sh(CREAM, 0.34);
    return {eye: [x - 176 * s * flip, y - 520 * s] as [number, number], knob: [x + 92 * s * flip, y - 170 * s] as [number, number], el: (
      <g transform={`translate(${x} ${y}) scale(${s * flip} ${s})`}>
        {shadow(0, 0, 200)}
        <path d="M-170 0 L-160 -46 L150 -58 Q176 -56 178 0 Z" fill={d} {...st(10)} />
        <path d="M60 -50 Q190 -160 150 -330 Q130 -420 40 -440 L20 -372 Q84 -350 86 -280 Q90 -170 20 -96 Z" fill={c} {...st(10)} /><path d="M150 -330 Q190 -160 74 -56 L104 -56 Q200 -160 158 -330 Z" fill={d} />
        <rect x={-150} y={-190} width={220} height={26} rx={6} fill={mix(p.ink, p.shade, 0.4)} {...st(8)} /><rect x={-120} y={-203} width={150} height={12} fill={mix(p.sky, '#ffffff', 0.7)} {...st(5)} /><rect x={-70} y={-140} width={60} height={60} rx={8} fill={d} {...st(7)} />
        <path d="M-64 -350 L-14 -350 L-22 -230 L-54 -230 Z" fill={STEEL} {...st(8)} /><path d="M-90 -400 L20 -420 L24 -350 L-84 -338 Z" fill={c} {...st(9)} />
        <path d="M6 -420 L-130 -520" stroke={p.ink} strokeWidth={84} /><path d="M6 -420 L-124 -515" stroke={c} strokeWidth={65} /><path d="M-112 -506 L-170 -548" stroke={p.ink} strokeWidth={74} /><path d="M-118 -511 L-163 -543" stroke={mix(p.ink, p.shade, 0.45)} strokeWidth={56} />
        <g transform={`translate(92 -170) rotate(${knob})`}><circle r={40} fill={STEEL} {...st(9)} /><path d="M-24 0 L24 0 M0 -24 L0 24" stroke={p.ink} strokeWidth={7} strokeLinecap="round" /></g>
      </g>
    )};
  };
  /** a glass slide seen flat. smear is a stained fan, tape an end strip */
  const slide = (x: number, y: number, w: number, h: number, rot: number, o: {tape?: number; smear?: number; seed?: number; tick?: number; key?: React.Key} = {}) => {
    const {tape = 1, smear = 1, seed = 1, tick = 0} = o;
    return (
      <g key={o.key} transform={`translate(${x} ${y}) rotate(${rot})`}>
        <rect x={-w / 2 + 9} y={-h / 2 + 12} width={w} height={h} rx={5} fill={rgba(p.ink, 0.25)} /><rect x={-w / 2} y={-h / 2} width={w} height={h} rx={5} fill={mix(p.sky, '#ffffff', 0.78)} {...st(7)} />
        {smear > 0 && <g><path d={`M${-w * 0.24} ${h * 0.3} Q${-w * 0.4} ${-h * 0.02} ${-w * 0.16} ${-h * 0.12} Q${w * 0.1} ${-h * 0.2} ${w * 0.3} ${h * 0.02} Q${w * 0.34} ${h * 0.3} ${w * 0.05} ${h * 0.36} Z`} fill={mix(p.shade, p.paper, 0.55)} opacity={smear} />{Array.from({length: 12}).map((_, i) => <circle key={i} cx={(hash01(seed + i) - 0.5) * w * 0.46} cy={h * 0.1 + (hash01(seed * 2 + i * 1.7) - 0.5) * h * 0.34} r={Math.min(w, h) * (0.03 + hash01(i + seed) * 0.02)} fill={i % 3 ? p.shade : mix(p.accent, p.paper, 0.2)} />)}</g>}
        <path d={`M${-w * 0.4} ${h * 0.44} L${-w * 0.4} ${-h * 0.1}`} stroke="#ffffff" strokeWidth={7} strokeLinecap="round" opacity={0.8} />
        {tape > 0 && <g transform={`translate(0 ${-h * 0.35}) rotate(${(hash01(seed) - 0.5) * 9}) scale(${lerp(1.25, 1, clamp01(tape))})`}><path d={`M${-w * 0.64} ${-h * 0.1} L${w * 0.62} ${-h * 0.11} L${w * 0.58} ${-h * 0.03} L${w * 0.64} ${h * 0.09} L${-w * 0.61} ${h * 0.1} L${-w * 0.58} ${h * 0.02} Z`} fill={p.paper} {...st(6)} />
          {tick > 0 && <path d={`M${-w * 0.22} 0 L${-w * 0.05} ${h * 0.055} L${w * 0.26} ${-h * 0.06}`} stroke={p.ink} strokeWidth={Math.max(8, w * 0.07)} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${w * clamp01(tick)} ${w * 2}`} />}</g>}
      </g>
    );
  };
  const phone = (x: number, y: number, w: number, h: number, rot: number, id: string, screen: React.ReactNode, bz = 20) => (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-w / 2 + 10} y={-h / 2 + 14} width={w} height={h} rx={w * 0.09} fill={rgba(p.ink, 0.3)} /><rect x={-w / 2} y={-h / 2} width={w} height={h} rx={w * 0.09} fill={mix(p.ink, p.shade, 0.12)} {...st(6)} />
      <clipPath id={`cm-ph-${id}`}><rect x={-w / 2 + bz} y={-h / 2 + bz} width={w - 2 * bz} height={h - 2 * bz} rx={w * 0.05} /></clipPath>
      <g clipPath={`url(#cm-ph-${id})`}><g transform={`translate(${-w / 2 + bz} ${-h / 2 + bz})`}>{screen}</g></g>
      <rect x={-w / 2 + bz} y={-h / 2 + bz} width={w - 2 * bz} height={h - 2 * bz} rx={w * 0.05} fill="none" {...st(5)} />
    </g>
  );
  /** the lit circle: a field of cells. z zooms about 0,0 of the field */
  const field = (x: number, y: number, r: number, id: string, cells: Cell[], o: {z?: number; bg?: string; ringK?: (i: number) => number; edge?: number} = {}) => (
    <g><clipPath id={`cm-fd-${id}`}><circle cx={x} cy={y} r={r} /></clipPath><circle cx={x} cy={y} r={r} fill={o.bg ?? '#fff6df'} />
      <g clipPath={`url(#cm-fd-${id})`}><g transform={`translate(${x} ${y}) scale(${o.z ?? 1})`}>{cells.map((c, i) => cell(c, i, o.ringK ? o.ringK(i) : 1))}</g></g>
      <circle cx={x} cy={y} r={r} fill="none" stroke={p.ink} strokeWidth={o.edge ?? 12} /></g>
  );
  /** cells scattered without overlap, sunflower laid. every k-th is big when bigs > 0 */
  const scatter = (n: number, gap: number, seed: number, bigs: (i: number) => boolean, r = 20, R = 38, ring = false): Cell[] => Array.from({length: n}).map((_, i) => {
    const a = i * 2.39996 + seed, d = gap * Math.sqrt(i + 0.6), big = bigs(i), h = hash01(i * 1.7 + seed);
    return {x: Math.cos(a) * d + (h - 0.5) * gap * 0.3, y: Math.sin(a) * d + (hash01(i * 2.9 + seed) - 0.5) * gap * 0.3, r: (big ? R : r) * (0.88 + h * 0.24), big, ring: ring ? (big ? 'red' as const : 'thin' as const) : null, seed: i + seed * 10, rot: h * 300};
  });
  /** a paper flag on a stick pointing at what the AI called it */
  const flag = (x: number, y: number, text: string, k: number, font: string, o: {red?: boolean; size?: number; rot?: number} = {}) => {
    const size = o.size ?? 62, w = text.length * size * 0.68 + 60;
    return k > 0 && <g transform={`translate(${x} ${y}) rotate(${o.rot ?? -4}) scale(${k})`}><rect x={-w / 2 + 8} y={-size * 0.86 + 10} width={w} height={size * 1.6} fill={rgba(p.ink, 0.3)} /><rect x={-w / 2} y={-size * 0.86} width={w} height={size * 1.6} fill={o.red ? p.accent : p.paper} {...st(8)} /><text x={0} y={size * 0.28} textAnchor="middle" fontFamily={font} fontWeight={800} fontSize={size} fill={o.red ? '#ffffff' : p.ink} letterSpacing={3}>{text}</text></g>;
  };
  /** big hand in close-up. The wrist is at x, y and the fingers run along rot */
  const hand = (x: number, y: number, rot: number, s: number, skin: string, sleeve: string, pose: 'point' | 'grip' | 'flat' | 'pinch', flip: 1 | -1 = 1, cuff?: string) => {
    const S = st(7), sk2 = mix(skin, p.shade, 0.3);
    const fin = (d: string, w = 30, c = skin) => <g><path d={d} fill="none" stroke={p.ink} strokeWidth={w + 13} strokeLinecap="round" strokeLinejoin="round" /><path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" /></g>;
    return (
      <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s} ${s * flip})`}>
        <path d="M-1100 -72 L-60 -58 L-60 58 L-1100 80 Z" fill={sleeve} {...S} /><path d="M-1100 40 L-64 28 L-64 56 L-1100 78 Z" fill={sh(sleeve, 0.35)} /><rect x={-94} y={-64} width={46} height={128} rx={10} fill={cuff ?? sh(sleeve, 0.2)} {...S} />
        <path d="M-52 -42 L0 -46 Q14 0 0 46 L-52 42 Z" fill={skin} {...S} />
        {pose === 'point' && <g>{fin('M70 34 L104 40 L92 60')}{fin('M72 8 L116 14 L104 38')}<path d="M-8 -48 Q40 -66 84 -44 Q100 0 84 46 Q40 62 -8 46 Z" fill={skin} {...S} />{fin('M78 -26 L176 -34')}{fin('M20 40 Q60 66 92 24', 28)}</g>}
        {pose === 'pinch' && <g>{fin('M62 40 Q110 52 142 34', 27, sk2)}{fin('M68 20 Q124 30 158 14', 29)}<path d="M-8 -48 Q40 -66 82 -44 Q98 0 80 48 Q40 60 -8 46 Z" fill={skin} {...S} />{fin('M74 -24 Q130 -34 182 -6', 30)}{fin('M34 -40 Q86 -78 120 -40 L176 14', 28)}<path d="M40 -8 q14 20 4 38" stroke={sk2} strokeWidth={6} fill="none" strokeLinecap="round" /></g>}
        {pose === 'grip' && <g>{fin('M60 34 Q120 48 128 8', 28)}{fin('M64 14 Q132 24 138 -12', 30)}{fin('M66 -10 Q136 -4 140 -36', 30)}<path d="M-8 -48 Q40 -66 80 -46 Q96 0 78 46 Q40 62 -8 46 Z" fill={skin} {...S} />{fin('M66 -34 Q128 -40 130 -66', 30)}{fin('M14 -42 Q40 -92 88 -92', 30)}<path d="M30 -20 q20 10 14 34" stroke={sk2} strokeWidth={6} fill="none" strokeLinecap="round" /></g>}
        {pose === 'flat' && <g>{fin('M70 36 L142 44', 28)}{fin('M74 14 L166 16')}{fin('M74 -10 L172 -14')}{fin('M70 -32 L154 -44', 29)}<path d="M-8 -48 Q40 -62 82 -48 Q92 0 82 50 Q40 60 -8 46 Z" fill={skin} {...S} /><path d="M66 -34 l22 -4 M70 -11 l24 -1 M70 14 l24 1 M66 36 l22 3" stroke={skin} strokeWidth={24} />{fin('M10 -40 Q36 -84 84 -86', 28)}<path d="M24 -24 q22 18 10 48" stroke={sk2} strokeWidth={6} fill="none" strokeLinecap="round" /></g>}
      </g>
    );
  };

  // ------------------------------------------------------------------ the dog: tan, white chin, far ear folds the wrong way
  /** head in side view facing right, origin at the back of the skull, about 260 wide at s 1 */
  const dogHead = (x: number, y: number, s: number, rot: number, flip: 1 | -1 = 1, o: {closed?: boolean; lump?: number; ear?: number; brow?: number} = {}) => {
    const {closed = false, lump = 0, ear = 0, brow = 0} = o, w = 8;
    return (
      <g transform={`translate(${x} ${y}) scale(${s * flip} ${s}) rotate(${rot})`} strokeLinejoin="round" strokeLinecap="round">
        <path d={`M16 -68 L26 -122 Q56 -134 ${88 + ear * 8} ${-96 - ear * 12} Q66 -98 54 -58 Z`} fill={EAR} {...st(w)} /><path d="M34 -108 Q54 -112 66 -98" stroke={mix(EAR, COAT, 0.6)} strokeWidth={9} fill="none" />
        <path d="M-70 44 Q-88 -40 -32 -68 Q22 -88 58 -52 L90 -30 L150 -20 Q190 -14 188 12 Q184 40 144 46 L64 60 Q24 88 -30 78 Q-66 70 -70 44 Z" fill={COAT} {...st(w)} />
        {lump > 0 && <path d={`M-20 74 Q${8} ${74 + 44 * lump} ${46} ${66}`} fill={COAT} {...st(w)} />}
        <path d="M187 14 Q182 38 143 42 L66 56 Q48 62 34 58 Q60 34 104 30 Q150 26 187 14 Z" fill={mix(p.paper, '#ffffff', 0.4)} /><path d="M182 20 Q140 34 98 30" stroke={p.ink} strokeWidth={7} fill="none" />
        <ellipse cx={176} cy={-8} rx={19} ry={14} fill={p.ink} />
        {closed ? <path d="M42 -14 q14 11 30 2" stroke={p.ink} strokeWidth={9} fill="none" /> : <ellipse cx={58} cy={-16} rx={11} ry={12} fill={p.ink} />}<path d={`M38 ${-38 - brow * 6} q18 ${-12 + brow * 10} 38 ${-2 - brow * 2}`} stroke={mix(COAT, p.ink, 0.55)} strokeWidth={8} fill="none" />
        <path d={`M-40 -62 Q-4 -74 2 -38 Q${10 + ear * 6} 24 ${-18 - ear * 10} 58 Q-54 46 -60 0 Q-62 -44 -40 -62 Z`} fill={EAR} {...st(w)} /><path d="M-44 -40 Q-52 0 -34 30" stroke={mix(EAR, COAT, 0.5)} strokeWidth={8} fill="none" />
      </g>
    );
  };
  const limb = (d: string, c: string, w: number) => <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke={p.ink} strokeWidth={w + 15} /><path d={d} stroke={c} strokeWidth={w} /></g>;
  /** the whole dog standing in side view. Ground under its middle at x, y. About 420 wide by 400 tall at s 1 */
  const dogStand = (x: number, y: number, s: number, flip: 1 | -1, o: {wag?: number; nod?: number; brow?: number} = {}) => {
    const wag = o.wag ?? 0, far = sh(COAT, 0.32);
    return (
      <g transform={`translate(${x} ${y}) scale(${s * flip} ${s})`}>
        <ellipse cx={0} cy={2} rx={200} ry={16} fill={rgba(p.ink, 0.3)} />
        {limb(`M-140 -226 Q-196 -236 ${-216 + wag * 26} ${-300} Q${-222 + wag * 46} -330 ${-206 + wag * 66} -350`, COAT, 22)}
        {limb('M-110 -130 L-84 -80 L-108 -46 L-100 -12 L-84 -10', far, 27)}{limb('M96 -130 L100 -70 L96 -12 L112 -10', far, 26)}
        {limb('M100 -190 L156 -276', COAT, 82)}
        <path d="M-150 -196 Q-150 -250 -80 -246 Q20 -236 84 -252 Q146 -240 146 -176 Q138 -112 84 -106 Q20 -112 -26 -136 Q-80 -130 -104 -112 Q-152 -136 -150 -196 Z" fill={COAT} {...st(8)} />
        <path d="M96 -200 L156 -276" stroke={COAT} strokeWidth={80} strokeLinecap="round" /><path d="M150 -206 Q166 -150 116 -122 Q110 -160 132 -214 Z" fill={mix(p.paper, '#ffffff', 0.4)} />
        <path d="M-60 -240 Q10 -232 60 -244" stroke={mix(COAT, '#ffffff', 0.4)} strokeWidth={9} fill="none" strokeLinecap="round" />
        {limb('M-122 -150 L-104 -86 L-134 -48 L-126 -12 L-108 -10', COAT, 30)}{limb('M72 -140 L70 -74 L66 -12 L84 -10', COAT, 29)}<path d="M66 -34 L66 -12 L84 -10" stroke={mix(p.paper, '#ffffff', 0.4)} strokeWidth={28} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {dogHead(166, -298, 0.78, -6 + (o.nod ?? 0), 1, {brow: o.brow})}
      </g>
    );
  };

  // ------------------------------------------------------------------ rooms
  /** a post oak in late December: stubby, crooked, still holding russet leaves */
  const oak = (x: number, y: number, s: number, seed = 1) => (
    <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinecap="round" strokeLinejoin="round">
      {[[p.ink, 9], ['#6a4d3a', 0]].map(([c, w]) => <g key={String(c)} stroke={String(c)} fill="none"><path d="M0 6 Q-10 -70 4 -130" strokeWidth={34 + Number(w)} /><path d="M2 -110 Q-50 -140 -96 -196 M4 -120 Q54 -150 84 -214 M0 -80 Q50 -96 104 -110 M4 -130 Q0 -190 -14 -244 M-60 -160 Q-104 -150 -140 -158" strokeWidth={14 + Number(w)} /></g>)}
      {Array.from({length: 26}).map((_, i) => {const a = hash01(seed * 3 + i * 1.7) * Math.PI * 2, d = 40 + hash01(seed + i * 2.9) * 112; return <path key={i} d={blob(15 + hash01(i * 4.1 + seed) * 15, seed + i, 0.42)} transform={`translate(${Math.cos(a) * d * 1.12 - 6} ${-190 + Math.sin(a) * d * 0.72})`} fill={['#b65a33', '#cf7a3d', '#a34c2c'][i % 3]} {...st(4.5)} />;})}
    </g>
  );
  /** the lab. H is the floor line behind the bench. variant decides what hangs there */
  const lab = (H: number, v: number, o: {beam?: boolean; wall?: string; tile?: boolean} = {}) => {
    const wl = o.wall ?? p.sky, tile = mix(wl, '#ffffff', 0.55);
    return (
      <g>
        <rect x={-700} y={-600} width={2500} height={H + 620} fill={wl} />
        {o.beam !== false && <path d={v % 2 ? `M-100 -600 L520 -600 L1240 ${H} L640 ${H} Z` : `M700 -600 L1300 -600 L560 ${H} L-60 ${H} Z`} fill={mix(wl, '#ffffff', 0.28)} />}
        {o.tile !== false && <g><rect x={-700} y={H - 250} width={2500} height={250} fill={tile} /><path d={`M-700 ${H - 250} L1800 ${H - 250}`} stroke={p.ink} strokeWidth={7} />{Array.from({length: 18}).map((_, i) => <path key={i} d={`M${-640 + i * 136} ${H - 250} l0 250`} stroke={mix(tile, p.shade, 0.35)} strokeWidth={5} />)}<path d={`M-700 ${H - 125} L1800 ${H - 125}`} stroke={mix(tile, p.shade, 0.35)} strokeWidth={5} /></g>}
        <rect x={-700} y={H} width={2500} height={1800} fill={mix(p.paper, p.shade, 0.2)} />
      </g>
    );
  };
  /** a window onto the post oak savannah around College Station in late December: tawny grass, russet oaks, a wire fence */
  const win = (x: number, y: number, w: number, h: number, id: string, bars = 1) => (
    <g><clipPath id={`cm-w-${id}`}><rect x={x} y={y} width={w} height={h} /></clipPath><g clipPath={`url(#cm-w-${id})`}><rect x={x} y={y} width={w} height={h} fill={mix(p.sky, '#ffffff', 0.68)} />
      <path d={`M${x - 10} ${y + h * 0.8} Q${x + w * 0.4} ${y + h * 0.72} ${x + w + 10} ${y + h * 0.79} L${x + w + 10} ${y + h + 10} L${x - 10} ${y + h + 10} Z`} fill="#d9b872" stroke={p.ink} strokeWidth={6} />
      {oak(x + w * 0.24, y + h * 0.88, h / 400, 2)}{oak(x + w * 0.78, y + h * 0.85, h / 480, 5)}
      {[0, 0.34, 0.68, 1].map((q) => <path key={q} d={`M${x + w * q} ${y + h * 0.97} l-3 ${-h * 0.17}`} stroke={p.ink} strokeWidth={10} strokeLinecap="round" />)}<path d={`M${x} ${y + h * 0.85} L${x + w} ${y + h * 0.83} M${x} ${y + h * 0.91} L${x + w} ${y + h * 0.89}`} stroke={p.ink} strokeWidth={4} /></g>
      <rect x={x} y={y} width={w} height={h} fill="none" stroke={p.ink} strokeWidth={34} /><rect x={x} y={y} width={w} height={h} fill="none" stroke={p.paper} strokeWidth={18} />{Array.from({length: bars}).map((_, i) => <path key={i} d={`M${x + (w * (i + 1)) / (bars + 1)} ${y} l0 ${h}`} stroke={p.ink} strokeWidth={26} />)}{Array.from({length: bars}).map((_, i) => <path key={i} d={`M${x + (w * (i + 1)) / (bars + 1)} ${y} l0 ${h}`} stroke={p.paper} strokeWidth={12} />)}</g>
  );
  /** a paper wall map of Texas with Brazos County inked in. x, y is the top left corner. Real county lines, never hand drawn */
  const map = (x: number, y: number, k: number, rot = -1.5) => (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`}><rect x={-18} y={-12} width={452} height={432} fill={rgba(p.ink, 0.25)} /><rect x={-28} y={-24} width={452} height={432} fill={p.paper} {...st(9)} />
      <path d={GEO.outline} fill={mix(p.accent2, p.paper, 0.45)} {...st(8)} /><path d={LINES} fill="none" stroke={mix(p.accent2, p.ink, 0.4)} strokeWidth={0.9} opacity={0.7} />
      <path d={GEO.counties.Brazos.d} fill={p.accent} stroke={p.accent} strokeWidth={9} strokeLinejoin="round" /><circle cx={311} cy={208} r={27} fill="none" stroke={p.ink} strokeWidth={7} />
      <circle cx={-6} cy={-4} r={8} fill={p.accent} {...st(4)} /><circle cx={402} cy={-4} r={8} fill={p.accent} {...st(4)} /></g>
  );
  /** lacquered blue bench across the frame, top edge at y */
  const bench = (y: number, o: {col?: string; depth?: number; drawers?: boolean} = {}) => {
    const {depth = 110, drawers = true} = o, top = mix(CREAM, p.paper, 0.4), fr = o.col ?? p.shade;
    return (
      <g><path d={`M-700 ${y} L1800 ${y} L1800 ${y + depth} L-700 ${y + depth} Z`} fill={top} {...st(9)} /><path d={`M-700 ${y + depth} L1800 ${y + depth} L1800 2700 L-700 2700 Z`} fill={fr} {...st(9)} /><path d={`M-700 ${y + depth + 16} L1800 ${y + depth + 16}`} stroke={mix(fr, p.ink, 0.35)} strokeWidth={24} />
        {drawers && [-460, -80, 300, 680, 1060].map((x) => <g key={x}><rect x={x + 20} y={y + depth + 70} width={340} height={230} rx={8} fill={o.col ? mix(fr, p.paper, 0.22) : mix(fr, p.sky, 0.18)} {...st(8)} /><rect x={x + 130} y={y + depth + 118} width={120} height={22} rx={10} fill={STEEL} {...st(6)} /><rect x={x + 20} y={y + depth + 340} width={340} height={500} rx={8} fill={o.col ? mix(fr, p.paper, 0.22) : mix(fr, p.sky, 0.18)} {...st(8)} /></g>)}</g>
    );
  };
  /** the exam room: cream wall, aqua dado, a steel table */
  const exam = (H: number, poster = true) => (
    <g><rect x={-700} y={-600} width={2500} height={H + 620} fill={mix(CREAM, '#ffd9a8', 0.4)} /><path d={`M-200 -600 L420 -600 L980 ${H} L420 ${H} Z`} fill={mix(CREAM, '#ffffff', 0.5)} /><rect x={-700} y={H - 230} width={2500} height={230} fill={mix(p.sky, p.shade, 0.12)} {...st(7)} /><rect x={-700} y={H} width={2500} height={1800} fill={sh(p.ground, 0.2)} />
      {poster && <g transform="translate(660 490) rotate(-1.5)"><rect x={-86} y={-116} width={172} height={226} fill={p.paper} {...st(8)} /><g transform="translate(-10 12) scale(0.34)">{dogHead(-40, 0, 1.4, 0, 1)}</g><path d="M-54 78 l100 0" stroke={p.ink} strokeWidth={7} /></g>}</g>
  );
  const table = (y: number) => <g><path d={`M-120 ${y} L1200 ${y} L1200 ${y + 64} L-120 ${y + 64} Z`} fill={STEEL} {...st(9)} /><path d={`M-120 ${y + 12} L1200 ${y + 12}`} stroke="#ffffff" strokeWidth={9} /><path d={`M-120 ${y + 44} L1200 ${y + 44}`} stroke={sh(STEEL, 0.4)} strokeWidth={18} /><path d={`M470 ${y + 64} L430 2100 L650 2100 L610 ${y + 64} Z`} fill={sh(STEEL, 0.35)} {...st(9)} /></g>;
  const ticks = (x: number, y: number, r: number, on: number, col = p.ink, n = 8, w = 10) => on > 0 && on < 1 && (
    <g stroke={col} strokeWidth={w} strokeLinecap="round">{Array.from({length: n}).map((_, i) => {const a = (i / n) * Math.PI * 2 + 0.3, r0 = r * (1 + on * 0.35), r1 = r * (1.22 + on * 0.55); return <path key={i} d={`M${x + Math.cos(a) * r0} ${y + Math.sin(a) * r0} L${x + Math.cos(a) * r1} ${y + Math.sin(a) * r1}`} />;})}</g>
  );
  /** a syringe. Needle tip at 0,0, body running back along rot. pull 0..1 draws the plunger */
  const syringe = (x: number, y: number, rot: number, s: number, pull: number) => (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} strokeLinejoin="round"><path d="M0 0 L-130 0" stroke={p.ink} strokeWidth={9} strokeLinecap="round" /><path d="M-6 0 L-128 0" stroke="#ffffff" strokeWidth={3} /><path d="M-126 -14 L-160 -20 L-160 20 L-126 14 Z" fill={p.shade} {...st(6)} />
      <path d={`M-380 0 L${-420 - pull * 80} 0`} stroke={p.ink} strokeWidth={26} /><path d={`M-380 0 L${-420 - pull * 80} 0`} stroke={CREAM} strokeWidth={14} /><rect x={-440 - pull * 80} y={-34} width={18} height={68} rx={6} fill={CREAM} {...st(6)} />
      <rect x={-380} y={-32} width={222} height={64} rx={8} fill={mix(p.sky, '#ffffff', 0.8)} {...st(7)} /><rect x={-166 - pull * 60} y={-26} width={8 + pull * 58} height={52} fill={mix(p.accent, p.paper, 0.5)} /><rect x={-190 - pull * 60} y={-27} width={22} height={54} fill={mix(p.ink, p.shade, 0.3)} /><path d="M-350 -18 l170 0" stroke="#ffffff" strokeWidth={7} strokeLinecap="round" /><rect x={-396} y={-50} width={18} height={100} rx={6} fill={mix(p.sky, '#ffffff', 0.5)} {...st(6)} /></g>
  );
  /** a chrome tally clicker, no digits: the little window shows a turning drum */
  const clicker = (x: number, y: number, s: number, press: number, turn: number, rot = 0) => (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}><rect x={-22} y={-150 + press * 26} width={44} height={70} rx={10} fill={p.ground} {...st(8)} /><circle r={104} fill={STEEL} {...st(10)} /><path d="M-76 -40 Q-54 -78 -14 -84" stroke="#ffffff" strokeWidth={13} fill="none" strokeLinecap="round" /><path d="M40 90 A100 100 0 0 0 98 14" stroke={sh(STEEL, 0.4)} strokeWidth={14} fill="none" strokeLinecap="round" />
      <rect x={-62} y={-26} width={124} height={54} rx={8} fill={p.paper} {...st(8)} />{[-40, 0, 40].map((a, i) => <g key={a}>{Array.from({length: 1 + ((turn + i * 2) % 3)}).map((_, n, all) => <path key={n} d={`M${a + (n - (all.length - 1) / 2) * 8 + 2} -9 l-3 21`} stroke={p.ink} strokeWidth={3.4} strokeLinecap="round" />)}{i < 2 && <path d={`M${a + 20} -24 l0 50`} stroke={p.ink} strokeWidth={5} />}</g>)}<circle cy={66} r={12} fill={sh(STEEL, 0.5)} {...st(5)} /></g>
  );
  void t;
  return {st, sh, shadow, blob, cell, heap, pan, balance, load, scope, slide, phone, field, scatter, flag, hand, dogHead, dogStand, limb, oak, win, map, lab, bench, exam, table, ticks, syringe, clicker, brass, brassD, brassL};
};
