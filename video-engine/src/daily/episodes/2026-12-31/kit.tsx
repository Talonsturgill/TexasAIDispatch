import county from '../../../modern/texasCounties.json';
import React from 'react';
import {clamp01, hash01, lerp, mix, rgba} from '../2026-12-07/parts';

/** bat-falls-1231 kit: bats, dotted paths, the tripod heat camera, turbines, South Texas scrub, flags, night sheets. Flat v3, drawn from p.
 *  THE RULE OF THE PICTURE: coral loops are living bats. A yellow line is a fall. Solid dots are real or flagged, hollow rings are pretend. */
export type Pal = {ink: string; shade: string; paper: string; sky: string; ground: string; accent: string; accent2: string};
export type P2 = [number, number];
export type Path = {q: P2[]; d: number[]; len: number};
const GEO = county as unknown as {outline: string; counties: Record<string, {d: string}>};
const LINES = Object.values(GEO.counties).map((c) => c.d).join('');

/** a smooth path through points, measured so dots can sit evenly on it */
export const spline = (pts: P2[], closed = false): Path => {
  const n = pts.length, q: P2[] = [], g = (i: number) => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < 26; k++) {
    const t = k / 26, [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)], f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t * t * t);
    q.push([f(0), f(1)]);
  }
  q.push(closed ? pts[0] : pts[n - 1]);
  const d = [0]; for (let i = 1; i < q.length; i++) d.push(d[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  return {q, d, len: d[d.length - 1]};
};
export const on = (path: Path, u: number): [number, number, number] => {
  const s = clamp01(u) * path.len; let i = 1; while (i < path.d.length - 1 && path.d[i] < s) i++;
  const a = path.q[i - 1], b = path.q[i], f = (s - path.d[i - 1]) / Math.max(0.001, path.d[i] - path.d[i - 1]);
  return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI];
};
/** a seeded wandering loop inside a box */
export const wander = (seed: number, x0: number, y0: number, x1: number, y1: number, n = 7): Path => spline(Array.from({length: n}).map((_, i) => {
  const a = i * 1.9 + seed * 2.1, r = 0.28 + 0.22 * hash01(seed * 7 + i);
  return [lerp(x0, x1, 0.5 + Math.cos(a) * r + (hash01(seed + i * 3.3) - 0.5) * 0.3), lerp(y0, y1, 0.5 + Math.sin(a * 1.3 + seed) * r + (hash01(seed * 5 + i) - 0.5) * 0.3)] as P2;
}));

export const makeKit = (p: Pal, t: number) => {
  const st = (w = 7) => ({stroke: p.ink, strokeWidth: w, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const});
  const NIGHT = mix(p.shade, p.ink, 0.42), DEEP = mix(p.shade, p.ink, 0.7), VIOLET = mix(p.shade, '#7b4fc4', 0.4), TEAL = mix(p.sky, p.ink, 0.3), PALE = mix(p.sky, p.paper, 0.55), DAWN = mix(p.sky, p.paper, 0.38), ROSE = '#e7a9b4';
  const EARTH = mix(p.ground, p.shade, 0.24), SCRUB = mix(p.sky, p.ink, 0.42), STEEL = mix(p.sky, p.paper, 0.72);
  const shadow = (x: number, y: number, w: number, o = 0.34) => <ellipse cx={x + w * 0.1} cy={y} rx={w} ry={w * 0.13} fill={rgba(p.ink, o)} />;
  const fill = (c: string) => <rect x={-500} y={-500} width={2100} height={3000} fill={c} />;
  const stars = (n = 40, seed = 1, y1 = 1000) => <g fill={p.paper}>{Array.from({length: n}).map((_, i) => <circle key={i} cx={hash01(i * 3.1 + seed) * 1240 - 80} cy={hash01(i * 7.7 + seed) * y1} r={2.5 + hash01(i * 1.9) * 3.5} opacity={0.55 + 0.35 * Math.sin(t * 2 + i * 2)} />)}</g>;
  /** dots along a path from u0 to u1 */
  const dots = (path: Path, u0: number, u1: number, o: {r?: number; gap?: number; col?: string; edge?: number; hollow?: boolean; op?: number} = {}) => {
    const {r = 9, gap = 27, col = p.accent2, edge = 0, hollow = false, op = 1} = o, n = Math.floor(path.len / gap), out: React.ReactNode[] = [];
    for (let i = 0; i <= n; i++) {const u = i / Math.max(1, n); if (u < u0 || u > u1) continue; const [x, y] = on(path, u); out.push(<circle key={i} cx={x} cy={y} r={r} fill={hollow ? 'none' : col} stroke={hollow ? col : edge ? p.ink : 'none'} strokeWidth={hollow ? r * 0.55 : edge} />);}
    return <g opacity={op}>{out}</g>;
  };
  /** a fall: dead straight, evenly spaced. k is how much has dropped, hol how much has emptied to rings */
  const fall = (a: P2, b: P2, k: number, o: {r?: number; gap?: number; hol?: number; col?: string; edge?: number; gone?: number} = {}) => {
    const {r = 17, gap = 48, hol = 0, col = p.accent, edge = 5, gone = 0} = o, L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / gap);
    return k > 0 && <g>{Array.from({length: n + 1}).map((_, i) => {
      const u = i / n; if (u > k || u < gone) return null; const x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u), fresh = 1 + 0.7 * Math.max(0, 1 - (k - u) * 5) * (k < 1 ? 1 : 0), h = hol > u;
      return h ? <g key={i} fill="none"><circle cx={x} cy={y} r={r} stroke={p.ink} strokeWidth={r * 0.55 + edge * 2} /><circle cx={x} cy={y} r={r} stroke={col} strokeWidth={r * 0.55} /></g> : <circle key={i} cx={x} cy={y} r={r * fresh} fill={col} stroke={edge ? p.ink : 'none'} strokeWidth={edge} />;
    })}</g>;
  };
  /** a Mexican free-tailed bat from the front: long narrow wings, big round ears, a tail past the skin. f is the wingbeat, -1 to 1 */
  const bat = (x: number, y: number, s: number, f: number, rot = 0, o: {col?: string; paper?: boolean} = {}) => {
    const c = o.paper ? p.paper : o.col ?? p.accent2, m = mix(c, p.shade, o.paper ? 0.2 : 0.36), w = 7 / Math.max(0.55, Math.min(1.2, s));
    const wing = (g: 1 | -1) => {
      const W: P2 = [64, -48 - 30 * f], T: P2 = [206, -14 - 92 * f], A: P2 = [136, 36 - 46 * f], B: P2 = [76, 52 - 12 * f];
      return <g transform={`scale(${g} 1)`}><path d={`M10 -24 Q34 ${-46 - 16 * f} ${W[0]} ${W[1]} Q${138} ${-74 - 84 * f} ${T[0]} ${T[1]} Q${158} ${8 - 66 * f} ${A[0]} ${A[1]} Q${104} ${20 - 30 * f} ${B[0]} ${B[1]} Q44 34 12 44 Z`} fill={m} {...st(w)} /><path d={`M${W[0]} ${W[1]} L${A[0]} ${A[1]} M${W[0]} ${W[1]} L${B[0]} ${B[1]} M12 -20 Q36 ${-40 - 14 * f} ${W[0]} ${W[1]} Q${136} ${-68 - 82 * f} ${T[0] - 8} ${T[1]}`} fill="none" stroke={c} strokeWidth={w * 0.9} strokeLinecap="round" /></g>;
    };
    return (
      <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
        <path d="M0 46 Q4 70 -3 92" fill="none" {...st(w)} />{wing(1)}{wing(-1)}
        <path d="M-19 -30 Q-27 12 0 58 Q27 12 19 -30 Z" fill={c} {...st(w)} /><path d="M-6 -8 l3 8 M4 -4 l2 8 M-2 14 l2 8" {...st(w * 0.5)} opacity={0.6} />
        <path d="M-20 -46 Q-36 -74 -14 -76 Q-2 -72 -4 -58 Z M20 -46 Q36 -74 14 -76 Q2 -72 4 -58 Z" fill={m} {...st(w)} />
        <path d="M-20 -44 Q-20 -64 0 -64 Q20 -64 20 -44 Q16 -24 0 -22 Q-16 -24 -20 -44 Z" fill={c} {...st(w)} /><circle cx={-8} cy={-45} r={3.6} fill={p.ink} /><circle cx={8} cy={-45} r={3.6} fill={p.ink} /><path d="M-4 -33 Q0 -30 4 -33" fill="none" {...st(w * 0.5)} />
      </g>
    );
  };
  const flap = (hz = 6, ph = 0) => Math.sin((t * hz + ph) * Math.PI * 2);
  /** a bat riding a path with its own trail */
  const flyer = (path: Path, u: number, s: number, ph = 0, o: {trail?: number; r?: number; gap?: number; hz?: number} = {}) => {const [x, y, a] = on(path, u), k = Math.cos(a * Math.PI / 180); return <g>{dots(path, Math.max(0, u - (o.trail ?? 0.5)), u - 0.02, {r: o.r ?? 9, gap: o.gap ?? 27})}{bat(x, y, s, flap(o.hz ?? 6, ph), k * 14 + (a > 90 || a < -90 ? -10 : 10))}</g>;};
  // ------------------------------------------------------------------ scrub
  const pear = (x: number, y: number, s: number, seed = 1) => {
    const g = mix(p.sky, '#3f9a6a', 0.45), d = mix(g, p.shade, 0.34);
    const pad = (cx: number, cy: number, r: number, a: number, c: string, i: number) => <g key={i} transform={`translate(${cx} ${cy}) rotate(${a})`}><path d={`M0 0 Q${-r * 1.02} ${-r * 0.5} ${-r * 0.8} ${-r * 1.3} Q${-r * 0.4} ${-r * 2.02} ${r * 0.1} ${-r * 1.96} Q${r * 0.94} ${-r * 1.7} ${r * 0.8} ${-r * 0.9} Q${r * 0.66} ${-r * 0.3} 0 0 Z`} fill={c} {...st(9)} />{[[-0.4, -0.8], [0.3, -0.7], [0, -1.2], [-0.35, -1.5], [0.42, -1.35]].map(([a1, b1], j) => <path key={j} d={`M${a1 * r} ${b1 * r} l-9 -13 m9 13 l9 -11`} stroke={p.paper} strokeWidth={4.5} strokeLinecap="round" />)}</g>;
    return <g transform={`translate(${x} ${y}) scale(${s})`}>{pad(-70, 6, 86, -34 + seed, d, 0)}{pad(74, 10, 92, 30, d, 1)}{pad(0, 20, 108, 4, g, 2)}{pad(-34, -176, 66, -26, g, 3)}{pad(52, -160, 72, 24 - seed, g, 4)}{pad(-128, -118, 56, -46, g, 5)}</g>;
  };
  /** honey mesquite: several crooked trunks from one root, a wide thin lopsided crown that droops, sky showing through it */
  const mesquite = (x: number, y: number, s: number, seed = 1, c = SCRUB) => {
    const f = (i: number) => hash01(seed * 9.1 + i * 2.7), g = seed % 2 ? 1 : -1, l = mix(c, '#4f9a62', 0.3);
    const tr: P2[][] = [[[-8, 8], [-60, -70], [-40, -128], [-128, -196]], [[4, 8], [30, -84], [6, -150], [40, -246]], [[14, 8], [92, -58], [150, -96], [214, -150]], [[-40, -128], [-10, -190], [-70, -262]], [[92, -58], [118, -130], [150, -214]], [[-60, -70], [-140, -96], [-206, -128]]];
    const ends: [number, number, number][] = [[-70, -262, 1.0], [40, -246, 1.2], [150, -214, 1.0], [-128, -196, 1.15], [-206, -128, 1.05], [214, -150, 1.1], [-20, -186, 0.8], [262, -66, 0.95], [-246, -44, 0.9], [96, -132, 0.8], [-150, -70, 0.7]];
    // fine compound leaves: each clump is a loose spray of thin ribs carrying rows of small leaflets, going every way, never a dome
    const N = 11, J = (i: number, m: number) => (f(i * 17 + m) - 0.5), rib = (i: number, n: number) => {const an = (-200 + (n / (N - 1)) * 220 + J(i, n) * 30) * Math.PI / 180, L = 62 + f(i * 5 + n * 3) * 54, X = Math.cos(an) * L * 1.02, Y = Math.sin(an) * L * 0.98; return `M0 0 Q${X * 0.45} ${Y * 1.1 - 10} ${X} ${Y + 26 + f(i + n) * 26}`;};
    /** seen close, each leaflet is its own thin tapered blade, hung in uneven pairs and longest mid-rib */
    const spray = (i: number, n: number) => {
      const m = rib(i, n).match(/-?[\d.]+(?:e-?\d+)?/g)!.map(Number), out: string[] = [], K2 = 11;
      for (let q = 1; q <= K2; q++) for (const sd of [-1, 1]) {
        const v = (q + J(i + q, n) * 0.5) / (K2 + 0.4), w = 1 - v, X = 2 * w * v * m[2] + v * v * m[4], Y = 2 * w * v * m[3] + v * v * m[5];
        const an = Math.atan2(w * m[3] + v * (m[5] - m[3]), w * m[2] + v * (m[4] - m[2])) + sd * (0.95 + J(i + q * 3, n) * 0.6), L = (10 + 13 * Math.sin(Math.PI * Math.min(1, v * 0.8 + 0.15))) * (0.75 + f(i * 3 + q * 7 + n) * 0.5);
        const ex = X + Math.cos(an) * L, ey = Y + Math.sin(an) * L + 4, nx = -Math.sin(an) * 2.7, ny = Math.cos(an) * 2.7, mx = X + (ex - X) * 0.45, my = Y + (ey - Y) * 0.45;
        out.push(`M${X.toFixed(1)} ${Y.toFixed(1)} L${(mx + nx).toFixed(1)} ${(my + ny).toFixed(1)} L${ex.toFixed(1)} ${ey.toFixed(1)} L${(mx - nx).toFixed(1)} ${(my - ny).toFixed(1)} Z`);
      }
      return out.join(' ');
    };
    return <g transform={`translate(${x} ${y}) scale(${s * g * (1.06 + f(3) * 0.16)} ${s * (0.92 + f(5) * 0.16)})`}>{tr.map((q, i) => <path key={i} d={'M' + q.map((v, n) => `${v[0] + (n ? (f(i * 4 + n) - 0.5) * 40 : 0)} ${v[1]}`).join(' L')} fill="none" stroke={p.ink} strokeWidth={i < 3 ? 24 : 13} strokeLinecap="round" strokeLinejoin="round" />)}{tr.slice(0, 3).map((q, i) => <path key={i} d={'M' + q.map((v, n) => `${v[0] + (n ? (f(i * 4 + n) - 0.5) * 40 : 0)} ${v[1]}`).join(' L')} fill="none" stroke={mix(p.ground, p.shade, 0.5)} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />)}
      {ends.map(([a, b, q], i) => {const w = Math.sin(t * 1.2 + i * 1.3) * 3, col = i % 3 === 1 ? l : c; return <g key={i} transform={`translate(${a + J(i, 1) * 44} ${b + J(i, 2) * 40}) rotate(${w}) scale(${q})`} fill="none" strokeLinecap="butt">
        {s > 1 && Array.from({length: N}).map((_, n) => {const d = spray(i, n), cc = n % 3 === 1 ? mix(col, p.paper, 0.16) : col; return <g key={`s${n}`} strokeLinejoin="round"><path d={rib(i, n)} stroke={p.ink} strokeWidth={5} /><path d={d} stroke={p.ink} strokeWidth={5} fill={p.ink} /><path d={d} stroke="none" fill={cc} /></g>;})}
        {s <= 1 && <>{Array.from({length: N}).map((_, n) => <path key={n} d={rib(i, n)} stroke={p.ink} strokeWidth={25} style={{strokeLinecap: "butt", strokeDasharray: "8 6"}} />)}{Array.from({length: N}).map((_, n) => <path key={n} d={rib(i, n)} stroke={n % 3 === 1 ? mix(col, p.paper, 0.16) : col} strokeWidth={18} style={{strokeLinecap: "butt", strokeDasharray: "5 9", strokeDashoffset: -1.5}} />)}{Array.from({length: N}).map((_, n) => <path key={n} d={rib(i, n)} stroke={mix(c, p.ink, 0.6)} strokeWidth={3.4} />)}</>}</g>;})}</g>;
  };
  /** blackbrush: a low knot of stiff thorny twigs with small leaves */
  const brush = (x: number, y: number, s: number, seed = 1) => {
    const c = mix(p.sky, '#5a8a4a', 0.4), d = mix(c, p.shade, 0.4);
    return <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinecap="round" fill="none">{Array.from({length: 15}).map((_, i) => {const a = lerp(-1.25, 1.25, (i + hash01(i + seed)) / 15), L = 150 + hash01(i * 3 + seed) * 110, w = Math.sin(t * 1.5 + i) * 0.02, X = Math.sin(a + w) * L, Y = -Math.cos(a + w) * L, bx = X * 0.5 + (hash01(i * 5 + seed) - 0.5) * 50; return <g key={i}><path d={`M0 10 L${bx} ${Y * 0.5} L${X} ${Y}`} stroke={p.ink} strokeWidth={12} strokeLinejoin="round" />{[0.45, 0.62, 0.8, 1].map((u, n) => {const lx = lerp(bx, X, (u - 0.4) / 0.6) + (n % 2 ? 16 : -16), ly = Y * u; return <ellipse key={n} cx={lx} cy={ly} rx={21} ry={13} transform={`rotate(${n * 50 + i * 20} ${lx} ${ly})`} fill={(i + n) % 3 ? c : d} stroke={p.ink} strokeWidth={6} />;})}</g>;})}</g>;
  };
  /** Spanish dagger: a shaggy trunk and a burst of stiff blades */
  const yucca = (x: number, y: number, s: number, seed = 1) => {
    const c = mix(p.sky, '#5a9a5a', 0.45), d = mix(c, p.shade, 0.42);
    return <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-34 20 L-26 -150 L24 -154 L36 20 Z" fill={mix(p.ground, p.ink, 0.35)} {...st(9)} />{[-110, -70, -30].map((q) => <path key={q} d={`M-28 ${q} l14 22 l12 -20 l14 22 l14 -22`} fill="none" {...st(6)} />)}
      {Array.from({length: 17}).map((_, i) => {const o = [0, 16, 1, 15, 2, 14, 3, 13, 4, 12, 5, 11, 6, 10, 7, 9, 8][i], a = lerp(-118, 118, o / 16) + (hash01(o + seed) - 0.5) * 9, L = 190 + hash01(o * 3 + seed) * 50; return <path key={i} transform={`translate(0 -150) rotate(${a + Math.sin(t * 1.4 + o) * 1.2})`} d={`M-13 0 Q-19 ${-L * 0.4} 0 ${-L} Q19 ${-L * 0.4} 13 0 Z`} fill={o % 2 ? c : d} {...st(7)} />;})}</g>;
  };
  /** a cedar post with two strands of ranch wire */
  const post = (x: number, y: number, s: number) => <g transform={`translate(${x} ${y}) scale(${s})`}>{[-250, -150].map((q) => <g key={q}><path d={`M-900 ${q + 20} Q-400 ${q + 44} 0 ${q} Q500 ${q + 40} 1300 ${q + 6}`} fill="none" stroke={p.ink} strokeWidth={8} />{[-520, -330, -150, 170, 360, 560].map((b) => <path key={b} d={`M${b - 9} ${q + 14} l18 26 m0 -26 l-18 26`} stroke={p.ink} strokeWidth={6} strokeLinecap="round" />)}</g>)}<path d="M-34 60 L-40 -290 L-14 -322 L22 -306 L32 60 Z" fill={mix(p.ground, p.shade, 0.3)} {...st(11)} /><path d="M-12 -280 L-16 20 M10 -260 L12 -60" {...st(6)} opacity={0.5} /></g>;
  /** a bat head down with its wings half shut: the shape at the tip of a fall. Never on the ground */
  const fold = (x: number, y: number, s: number, rot = 0, c = p.accent) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>{[-1, 1].map((g) => <g key={g} transform={`scale(${g} 1) rotate(${Math.sin(t * 13 + x) * 3})`}><path d="M8 20 L74 -30 L66 -128 Q56 -92 42 -98 Q40 -66 24 -68 Q22 -46 4 -44 Z" fill={mix(c, p.shade, 0.3)} {...st(8)} /><path d="M12 14 L74 -30 M74 -30 L42 -96 M74 -30 L24 -66" fill="none" stroke={p.ink} strokeWidth={5} strokeLinecap="round" /><path d="M2 50 L27 96 L28 38 Z" fill={mix(c, p.shade, 0.15)} {...st(7)} /></g>)}<path d="M-17 26 Q-21 -26 0 -64 Q21 -26 17 26 Z" fill={c} {...st(8)} /><circle cy={38} r={22} fill={c} {...st(8)} /><circle cx={-8} cy={40} r={4} fill={p.ink} /><circle cx={8} cy={40} r={4} fill={p.ink} /><ellipse cy={30} rx={5} ry={3.4} fill={p.ink} /></g>;
  const tufts = (y: number, n = 16, h = 60, c = mix(p.ground, p.paper, 0.34), seed = 3, x0 = -60, x1 = 1140) => <g strokeLinecap="round" fill="none">{Array.from({length: n}).map((_, i) => {const x = lerp(x0, x1, (i + hash01(i * 3 + seed)) / n), q = h * (0.6 + hash01(i + seed) * 0.8), w = Math.sin(t * 1.7 + i) * 6; const d = `M${x} ${y + hash01(i * 7) * 16} q${-6 + w} ${-q * 0.6} ${-18 + w} ${-q} m18 ${q} q${3 + w} ${-q * 0.6} ${4 + w} ${-q * 1.15} m-4 ${q * 1.15} q${10 + w} ${-q * 0.5} ${24 + w} ${-q * 0.86}`; return <g key={i}><path d={d} stroke={p.ink} strokeWidth={13} /><path d={d} stroke={c} strokeWidth={6.5} /></g>;})}</g>;
  /** the flat scrub plain: a far brush line, caliche, near earth */
  const land = (y: number, o: {earth?: string; brush?: string; road?: boolean} = {}) => {
    const e = o.earth ?? EARTH, b = o.brush ?? SCRUB;
    return <g><path d={`M-400 ${y + 6} ${Array.from({length: 24}).map((_, i) => `Q${-400 + i * 80 + 40} ${y - 26 - hash01(i * 3.3) * 46} ${-400 + (i + 1) * 80} ${y - 4}`).join(' ')} L1520 ${y + 60} L-400 ${y + 60} Z`} fill={b} {...st(8)} /><path d={`M-400 ${y + 22} Q300 ${y + 4} 1500 ${y + 26} L1500 2600 L-400 2600 Z`} fill={e} {...st(9)} />
      {o.road === true && <path d={`M640 ${y + 14} Q520 ${y + 190} 60 ${y + 1000} L900 ${y + 1000} Q760 ${y + 240} 690 ${y + 14} Z`} fill={mix(e, p.paper, 0.3)} />}{Array.from({length: 9}).map((_, i) => <path key={i} d={`M${hash01(i * 5) * 1080} ${y + 90 + i * 74} q60 -9 128 0`} stroke={mix(e, p.ink, 0.3)} strokeWidth={8} strokeLinecap="round" fill="none" />)}</g>;
  };
  const moon = (x: number, y: number, r: number) => <g><circle cx={x} cy={y} r={r} fill={p.paper} {...st(10)} /><path d={`M${x + r * 0.42} ${y - r * 0.84} Q${x + r * 0.98} ${y} ${x + r * 0.32} ${y + r * 0.9} Q${x + r * 1.28} ${y + r * 0.4} ${x + r * 0.42} ${y - r * 0.84} Z`} fill={mix(p.paper, p.shade, 0.24)} />{[[-0.36, -0.3, 0.17], [0.12, 0.28, 0.22], [-0.42, 0.36, 0.1], [0.2, -0.42, 0.1]].map(([a, b, q], i) => <ellipse key={i} cx={x + a * r} cy={y + b * r} rx={q * r} ry={q * r * 0.8} fill={mix(p.paper, p.shade, 0.2)} />)}</g>;
  // ------------------------------------------------------------------ turbine
  const blade = (L: number, w: number, c = STEEL) => <g><path d={`M0 ${-w * 0.55} Q${L * 0.1} ${-w * 0.7} ${L * 0.2} ${-w * 1.5} Q${L * 0.5} ${-w * 1.05} ${L} ${-w * 0.12} Q${L * 1.012} ${w * 0.1} ${L * 0.98} ${w * 0.22} Q${L * 0.5} ${w * 0.5} ${L * 0.18} ${w * 0.62} L0 ${w * 0.55} Z`} fill={c} {...st(9)} /><path d={`M${L * 0.18} ${w * 0.3} Q${L * 0.5} ${w * 0.2} ${L * 0.95} ${w * 0.1}`} stroke={mix(c, p.shade, 0.4)} strokeWidth={w * 0.32} fill="none" strokeLinecap="round" /></g>;
  const rotor = (x: number, y: number, L: number, w: number, deg: number, blur = 0, c = STEEL) => <g transform={`translate(${x} ${y})`}>{blur > 0.03 && [1, 2, 3, 4].map((g) => [0, 120, 240].map((a) => <g key={`${g}${a}`} transform={`rotate(${deg + a - g * 9 * blur})`} opacity={0.3 * (1 - g / 5.5) * Math.min(1, blur * 1.6)}><path d={`M0 ${-w * 0.5} Q${L * 0.2} ${-w * 1.4} ${L} 0 Q${L * 0.4} ${w * 0.6} 0 ${w * 0.5} Z`} fill={c} /></g>))}{[0, 120, 240].map((a) => <g key={a} transform={`rotate(${deg + a})`}>{blade(L, w, c)}</g>)}<circle r={w * 1.15} fill={c} {...st(9)} /><circle cx={-w * 0.2} cy={-w * 0.2} r={w * 0.5} fill={mix(c, p.paper, 0.5)} /></g>;
  const tower = (x: number, y0: number, y1: number, w0: number, w1: number, c = STEEL) => <g><path d={`M${x - w0} ${y0} L${x + w0} ${y0} L${x + w1} ${y1} L${x - w1} ${y1} Z`} fill={c} {...st(9)} /><path d={`M${x + w0 * 0.3} ${y0} L${x + w0} ${y0} L${x + w1} ${y1} L${x + w1 * 0.3} ${y1} Z`} fill={mix(c, p.shade, 0.36)} />{[0.3, 0.62].map((k) => <path key={k} d={`M${x - lerp(w0, w1, k)} ${lerp(y0, y1, k)} L${x + lerp(w0, w1, k)} ${lerp(y0, y1, k)}`} {...st(5)} />)}</g>;
  const turbine = (x: number, hub: number, base: number, L: number, deg: number, blur = 0, c = STEEL) => <g>{tower(x, hub, base, L * 0.036, L * 0.07, c)}<rect x={x - L * 0.075} y={hub - L * 0.06} width={L * 0.2} height={L * 0.11} rx={8} fill={mix(c, p.shade, 0.25)} {...st(7)} />{rotor(x, hub, L, L * 0.05, deg, blur, c)}</g>;
  // ------------------------------------------------------------------ the lead: a stubby teal heat camera on three uneven legs. No face
  const camBox = (tilt: number, lit = 1) => {const c = mix(p.sky, p.paper, 0.12), d = mix(c, p.shade, 0.4); return (
    <g transform={`rotate(${tilt})`}>
      <path d="M-150 -62 L92 -74 L92 74 L-150 62 Q-168 0 -150 -62 Z" fill={c} {...st(11)} /><path d="M-152 18 L92 24 L92 74 L-150 62 Z" fill={d} /><path d="M-170 -76 L132 -104 L132 -70 L-160 -46 Z" fill={mix(c, p.paper, 0.3)} {...st(10)} />
      <path d="M92 -56 L146 -66 L146 66 L92 56 Z" fill={mix(p.ink, p.shade, 0.3)} {...st(10)} /><ellipse cx={146} cy={0} rx={24} ry={66} fill={mix(p.shade, p.ink, 0.2)} {...st(10)} /><ellipse cx={148} cy={0} rx={13} ry={40} fill={mix(p.shade, p.accent2, lit * 0.75)} {...st(6)} /><path d="M146 -26 Q152 -14 150 0" stroke={p.paper} strokeWidth={6} fill="none" strokeLinecap="round" />
      <path d="M-120 -20 L-60 -23 M-120 0 L-60 -2" {...st(7)} /><circle cx={-30} cy={2} r={10} fill={lit > 0.5 ? p.paper : p.ink} {...st(5)} /><path d="M-96 -52 l52 -3" stroke={mix(c, p.paper, 0.6)} strokeWidth={9} strokeLinecap="round" />
    </g>);};
  const heatCam = (x: number, y: number, s: number, tilt: number, o: {lit?: number; leg?: number; legs?: number} = {}) => {
    const {lit = 1, leg = 1, legs = 430} = o, wood = mix(p.ground, p.paper, 0.22), L = (dx: number, dy: number, k: number) => <g key={k}><path d={`M${dx * 0.08} 74 L${dx} ${dy}`} stroke={p.ink} strokeWidth={42} strokeLinecap="round" /><path d={`M${dx * 0.08} 74 L${dx} ${dy}`} stroke={k === 1 ? mix(wood, p.shade, 0.35) : wood} strokeWidth={23} strokeLinecap="round" /><path d={`M${dx * 0.55} ${74 + (dy - 74) * 0.55} l${dx * 0.05 + 10} 4`} {...st(16)} /></g>;
    return <g transform={`translate(${x} ${y}) scale(${s})`}>{L(26, legs - 16, 1)}{L(-190, legs + 18, 0)}{L(lerp(262, 206, leg), lerp(legs - 110, legs + 34, leg), 2)}<path d="M-44 52 L44 52 L34 96 L-34 96 Z" fill={mix(p.ink, p.shade, 0.35)} {...st(9)} />{camBox(tilt, lit)}</g>;
  };
  const battery = (x: number, y: number, s: number) => <g transform={`translate(${x} ${y}) scale(${s})`}><rect x={-110} y={-120} width={220} height={150} rx={12} fill={mix(p.shade, p.paper, 0.3)} {...st(11)} /><rect x={-110} y={-24} width={220} height={54} rx={8} fill={mix(p.shade, p.ink, 0.15)} /><rect x={-124} y={-138} width={248} height={42} rx={9} fill={mix(p.shade, p.paper, 0.5)} {...st(10)} /><path d="M-14 -78 L-34 -46 L-6 -50 L-20 -16 L26 -60 L-2 -56 L12 -80 Z" fill={p.paper} {...st(6)} /></g>;
  const solar = (x: number, y: number, s: number) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-60 20 L-90 210 M90 -10 L120 210" {...st(24)} /><path d="M-190 60 L-110 -120 L220 -150 L170 40 Z" fill={mix(p.shade, p.sky, 0.45)} {...st(12)} />{[0.25, 0.5, 0.75].map((k) => <path key={k} d={`M${lerp(-190, 170, k)} ${lerp(60, 40, k)} L${lerp(-110, 220, k)} ${lerp(-120, -150, k)}`} stroke={p.paper} strokeWidth={6} />)}<path d="M-150 -30 L196 -56" stroke={p.paper} strokeWidth={6} /></g>;
  // ------------------------------------------------------------------ things people leave
  const flagPin = (x: number, y: number, s: number, k = 1, seed = 1) => k > 0 && <g transform={`translate(${x} ${y}) scale(${s} ${s * k})`}><path d="M0 0 L4 -150" {...st(17)} /><path d="M0 0 L4 -150" stroke={STEEL} strokeWidth={6} strokeLinecap="round" /><path d={`M4 -150 Q40 ${-160 + Math.sin(t * 3 + seed) * 7} 88 ${-140 + Math.sin(t * 3.4 + seed) * 6} L84 -84 Q44 -98 5 -90 Z`} fill={p.paper} {...st(9)} /></g>;
  const print = (x: number, y: number, s: number, rot = 0) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} fill={p.paper} stroke={p.ink} strokeWidth={5}><ellipse cx={-16} rx={20} ry={11} /><ellipse cx={18} rx={10} ry={9} /></g>;
  const map = (x: number, y: number, k: number, lit: number) => (
    <g transform={`translate(${x} ${y}) scale(${k})`}><path d={GEO.outline} transform="translate(5 7)" fill={rgba(p.ink, 0.5)} /><path d={GEO.outline} fill={p.ground} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" /><path d={LINES} fill="none" stroke={mix(p.ground, p.ink, 0.45)} strokeWidth={0.8} />
      <path d={GEO.counties.Zapata.d} fill={mix(p.ground, p.paper, lit)} stroke={p.ink} strokeWidth={2.4} strokeLinejoin="round" /></g>
  );
  const arrow = (x: number, y: number, len: number, deg: number, c = p.paper) => <g transform={`translate(${x} ${y}) rotate(${deg})`}><path d={`M0 -13 L${len - 44} -13 L${len - 44} -38 L${len} 0 L${len - 44} 38 L${len - 44} 13 L0 13 Z`} fill={c} {...st(8)} /></g>;
  /** big lettering that holds on any picture */
  const big = (x: number, y: number, text: string, size: number, font: string, o: {anchor?: 'start' | 'middle'; col?: string; w?: number} = {}) => <text x={x} y={y} textAnchor={o.anchor ?? 'middle'} fontFamily={font} fontWeight={800} fontSize={size} fill={o.col ?? p.paper} stroke={p.ink} strokeWidth={o.w ?? size * 0.2} strokeLinejoin="round" style={{paintOrder: 'stroke'}}>{text}</text>;
  /** a big close hand. origin is the wrist, fingers toward +x */
  const hand = (x: number, y: number, rot: number, s: number, skin: string, sleeve: string, pose: 'point' | 'grip' | 'flat' | 'pinch', flip: 1 | -1 = 1) => {
    const S = st(7), sk2 = mix(skin, p.shade, 0.3), sh = (c: string, k: number) => mix(c, p.shade, k);
    const fin = (d: string, w = 30, c = skin) => <g><path d={d} fill="none" stroke={p.ink} strokeWidth={w + 13} strokeLinecap="round" strokeLinejoin="round" /><path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" /></g>;
    return (
      <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s} ${s * flip})`}>
        <path d="M-1100 -72 L-60 -58 L-60 58 L-1100 80 Z" fill={sleeve} {...S} /><path d="M-1100 40 L-64 28 L-64 56 L-1100 78 Z" fill={sh(sleeve, 0.35)} /><rect x={-94} y={-64} width={46} height={128} rx={10} fill={sh(sleeve, 0.2)} {...S} />
        <path d="M-52 -42 L0 -46 Q14 0 0 46 L-52 42 Z" fill={skin} {...S} />
        {pose === 'point' && <g>{fin('M70 34 L104 40 L92 60')}{fin('M72 8 L116 14 L104 38')}<path d="M-8 -48 Q40 -66 84 -44 Q100 0 84 46 Q40 62 -8 46 Z" fill={skin} {...S} />{fin('M78 -26 L176 -34')}{fin('M20 40 Q60 66 92 24', 28)}</g>}
        {pose === 'pinch' && <g>{fin('M62 40 Q110 52 142 34', 27, sk2)}{fin('M68 20 Q124 30 158 14', 29)}<path d="M-8 -48 Q40 -66 82 -44 Q98 0 80 48 Q40 60 -8 46 Z" fill={skin} {...S} />{fin('M74 -24 Q130 -34 182 -6', 30)}{fin('M34 -40 Q86 -78 120 -40 L176 14', 28)}<path d="M40 -8 q14 20 4 38" stroke={sk2} strokeWidth={6} fill="none" strokeLinecap="round" /></g>}
        {pose === 'grip' && <g>{fin('M60 34 Q120 48 128 8', 28)}{fin('M64 14 Q132 24 138 -12', 30)}{fin('M66 -10 Q136 -4 140 -36', 30)}<path d="M-8 -48 Q40 -66 80 -46 Q96 0 78 46 Q40 62 -8 46 Z" fill={skin} {...S} />{fin('M66 -34 Q128 -40 130 -66', 30)}{fin('M14 -42 Q40 -92 88 -92', 30)}</g>}
        {pose === 'flat' && <g>{fin('M70 36 L142 44', 28)}{fin('M74 14 L166 16')}{fin('M74 -10 L172 -14')}{fin('M70 -32 L154 -44', 29)}<path d="M-8 -48 Q40 -62 82 -48 Q92 0 82 50 Q40 60 -8 46 Z" fill={skin} {...S} /><path d="M66 -34 l22 -4 M70 -11 l24 -1 M70 14 l24 1 M66 36 l22 3" stroke={skin} strokeWidth={24} />{fin('M10 -40 Q36 -84 84 -86', 28)}</g>}
      </g>
    );
  };
  return {brush, yucca, post, fold, st, NIGHT, DEEP, VIOLET, TEAL, PALE, DAWN, ROSE, EARTH, SCRUB, STEEL, shadow, fill, stars, dots, fall, bat, flap, flyer, pear, mesquite, tufts, land, moon, blade, rotor, tower, turbine, camBox, heatCam, battery, solar, flagPin, print, map, arrow, big, hand};
};
