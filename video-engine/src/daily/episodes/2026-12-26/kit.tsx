import React from 'react';
import {clamp01, hash01, lerp, mix, rgba} from '../2026-12-07/parts';
import type {Pt} from './acting';

/** dog-car-1226 kit: the dogs, the street, the car, the pickup and the phone. Flat v3, drawn from p (the board palette). */
export type Pal = {ink: string; shade: string; paper: string; sky: string; ground: string; accent: string; accent2: string};
const D = Math.PI / 180;
export const COATS = ['#a08c72', '#4a4038', '#cfc8ba', '#7d5a3c', '#8a8d8c', '#8f6248', '#5c5650', '#b39b80'];

export type DogOpts = {col?: string; dir?: 1 | -1; phase?: number; still?: boolean; hollow?: boolean; edge?: string | null; look?: number; wag?: number;
  saddle?: boolean; sock?: boolean; low?: number; headUp?: number; blink?: boolean; stubby?: boolean; key?: React.Key};

export const makeKit = (p: Pal, t: number) => {
  /** one dog in side view, trotting on diagonal pairs. (x, y) is the ground under its middle, about 320 by 260 at s 1 */
  const dog = (x: number, y: number, s: number, o: DogOpts = {}) => {
    const {dir = 1, phase = 0, still = false, hollow = false, edge = null, wag = 0, saddle = false, sock = false, low = 0, headUp = 0} = o;
    const col = o.col ?? COATS[0], dk = mix(col, p.ink, 0.45), lw = 7;
    const ph = phase * Math.PI * 2, bob = still ? 0 : Math.abs(Math.sin(ph)) * -7 + low * 26, by = bob;
    const step = (a: number): [number, number] => (still ? [0, 0] : [Math.cos(ph + a) * 38, Math.max(0, Math.sin(ph + a)) * -26]);
    const foreL = (a: number): string => {const [dx, dy] = step(a); return `M82 ${-122 + by} L${88 + dx * 0.35} ${-66 + by * 0.5} L${84 + dx} ${-10 + dy} L${96 + dx} ${-8 + dy}`;};
    const hindL = (a: number): string => {const [dx, dy] = step(a); return `M-84 ${-132 + by} L${-66 + dx * 0.3} ${-92 + by * 0.6} L${-104 + dx * 0.75} ${-50 + dy * 0.7} L${-92 + dx} ${-10 + dy} L${-80 + dx} ${-8 + dy}`;};
    const w1 = wag || Math.sin(ph * 2) * 8;
    const tail = o.stubby ? `M-104 ${-168 + by} Q-126 ${-184 + by} -134 ${-196 + by + w1}` : `M-104 ${-168 + by} Q-140 ${-160 + by} -160 ${-180 + by + w1 * 0.6} Q-176 ${-198 + by + w1} -170 ${-222 + by + w1}`;
    const body = `M-108 ${-158 + by} Q-100 ${-188 + by} -50 ${-184 + by} Q20 ${-178 + by} 66 ${-190 + by} Q114 ${-186 + by} 112 ${-138 + by} Q106 ${-94 + by} 66 ${-90 + by} Q20 ${-96 + by} -20 ${-116 + by} Q-60 ${-126 + by} -80 ${-110 + by} Q-118 ${-122 + by} -108 ${-158 + by} Z`;
    const hy = -218 + by - headUp * 14, ha = -headUp * 12;
    const neck = `M80 ${-156 + by} L122 ${hy + 10}`;
    const head = 'M-34 6 Q-38 -30 -4 -34 Q22 -34 34 -14 L66 -6 Q80 -2 78 12 Q74 26 54 26 L18 30 Q-22 32 -34 6 Z';
    const ear1 = 'M-28 -12 L-36 -70 Q-10 -58 2 -28 Z', ear2 = 'M-4 -28 L2 -74 Q26 -60 30 -24 Z';
    const cap = {strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none'};
    const all = (c: string, w: number) => (
      <g {...cap} stroke={c}>
        <path d={tail} strokeWidth={15 + w} />{[Math.PI, 0].map((a) => <g key={a}><path d={hindL(a)} strokeWidth={21 + w} /><path d={foreL(a + Math.PI)} strokeWidth={20 + w} /></g>)}
        <path d={neck} strokeWidth={52 + w} /><path d={body} strokeWidth={w} fill={c} />
        <g transform={`translate(128 ${hy}) rotate(${ha})`}><path d={head} strokeWidth={w} fill={c} /><path d={ear1} strokeWidth={w} fill={c} /><path d={ear2} strokeWidth={w} fill={c} /></g>
      </g>
    );
    const limb = (d: string, c: string, w: number) => <g {...cap}><path d={d} stroke={p.ink} strokeWidth={w + 2 * lw} /><path d={d} stroke={c} strokeWidth={w} /></g>;
    if (hollow) {
      return (
        <g key={o.key} transform={`translate(${x} ${y}) scale(${s * dir} ${s})`}>
          {all(p.ink, 13)}{all(mix(p.paper, p.sky, 0.3), 0)}
        </g>
      );
    }
    const far = mix(col, p.ink, 0.28);
    return (
      <g key={o.key} transform={`translate(${x} ${y}) scale(${s * dir} ${s})`}>
        <ellipse cx={0} cy={2} rx={140} ry={13} fill={rgba(p.ink, 0.3)} />
        {edge && all(p.ink, 48)}{edge && all(edge, 36)}
        {limb(tail, col, 13)}
        {limb(hindL(Math.PI), far, 19)}{limb(foreL(0), far, 18)}
        {limb(neck, col, 48)}
        {limb(hindL(0), col, 21)}{limb(foreL(Math.PI), col, 20)}
        <path d={body} fill={col} stroke={p.ink} strokeWidth={lw} strokeLinejoin="round" />
        <path d={neck} stroke={col} strokeWidth={46} strokeLinecap="round" />
        {saddle && <path d={`M-96 ${-174 + by} Q-40 ${-188 + by} 40 ${-180 + by} Q58 ${-160 + by} 26 ${-148 + by} Q-30 ${-136 + by} -84 ${-146 + by} Q-104 ${-156 + by} -96 ${-174 + by} Z`} fill={dk} />}
        <path d={`M-70 ${-104 + by} Q-48 ${-126 + by} -62 ${-146 + by} M60 ${-104 + by} Q46 ${-122 + by} 58 ${-144 + by}`} stroke={p.ink} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.55} />
        {sock && (() => {const [dx, dy] = step(Math.PI); return <path d={`M${85 + dx} ${-24 + dy} L${84 + dx} ${-10 + dy} L${96 + dx} ${-8 + dy}`} stroke={p.paper} strokeWidth={18} fill="none" strokeLinecap="round" strokeLinejoin="round" />;})()}
        <g transform={`translate(128 ${hy}) rotate(${ha})`}>
          <path d={ear1} fill={dk} stroke={p.ink} strokeWidth={lw} strokeLinejoin="round" />
          <path d={head} fill={col} stroke={p.ink} strokeWidth={lw} strokeLinejoin="round" />
          <path d="M34 -10 L66 -5 Q78 -1 76 11 Q73 24 54 24 L30 24 Q22 8 34 -10 Z" fill={mix(col, p.paper, 0.35)} />
          <path d={ear2} fill={dk} stroke={p.ink} strokeWidth={lw} strokeLinejoin="round" />
          {o.blink ? <path d="M12 -8 l14 2" stroke={p.ink} strokeWidth={5} strokeLinecap="round" /> : <ellipse cx={20} cy={-8} rx={6.5} ry={5} fill={p.ink} />}
          <ellipse cx={72} cy={-1} rx={10} ry={8} fill={p.ink} /><path d="M68 14 Q50 20 38 14" stroke={p.ink} strokeWidth={4} fill="none" strokeLinecap="round" />
        </g>
      </g>
    );
  };

  /** the same dog facing the lens. turn -1..1 swings the muzzle, ears 0 flat to 1 up. About 170 by 330 at s 1 */
  const fdog = (x: number, y: number, s: number, o: {col?: string; turn?: number; ears?: number; edge?: string | null; edgeK?: number; tilt?: number; sock?: boolean; closed?: boolean; key?: React.Key; headOnly?: boolean; plainEar?: boolean} = {}) => {
    const {turn = 0, ears = 1, edge = null, tilt = 0, edgeK = 1} = o, col = o.col ?? COATS[0], dk = mix(col, p.ink, 0.42), lt = mix(col, p.paper, 0.38);
    const mx = turn * 30, ex = turn * 16;
    const chest = 'M-58 -196 Q-84 -110 -60 -62 L-52 -4 L-16 -4 L-14 -70 L14 -70 L16 -4 L52 -4 L60 -62 Q84 -110 58 -196 Z';
    const skull = 'M-56 -18 Q-58 -66 0 -68 Q58 -66 56 -18 Q52 22 30 38 Q0 50 -30 38 Q-52 22 -56 -18 Z';
    const el = `M-50 -40 L${-74 - (1 - ears) * 16} ${-112 + (1 - ears) * 84} Q-30 -98 -14 -62 Z`, er = `M50 -40 L${70 + (1 - ears) * 18} ${-104 + (1 - ears) * 78} Q74 -72 84 ${-56 + (1 - ears) * 22} Q70 -36 54 -24 Z`;
    const H = `translate(${ex * 0.6} -232) rotate(${tilt})`;
    const sil = (c: string, w: number) => <g stroke={c} strokeWidth={w} strokeLinejoin="round" fill={c}>{!o.headOnly && <path d={chest} />}<g transform={H}><path d={skull} /><path d={el} /><path d={er} /></g></g>;
    return (
      <g key={o.key} transform={`translate(${x} ${y}) scale(${s})`}>
        {!o.headOnly && <ellipse cx={0} cy={0} rx={86} ry={14} fill={rgba(p.ink, 0.3)} />}
        {edge && edgeK > 0 && <g>{sil(p.ink, 12 + 38 * edgeK)}{sil(edge, 40 * edgeK)}</g>}
        {!o.headOnly && <g><path d={chest} fill={col} stroke={p.ink} strokeWidth={7} strokeLinejoin="round" /><path d="M-24 -180 Q0 -96 24 -180 Z" fill={lt} />
          <path d="M-48 -4 q-10 -20 6 -26 l26 0 q12 8 4 26 Z M48 -4 q10 -20 -6 -26 l-26 0 q-12 8 -4 26 Z" fill={o.sock ? p.paper : col} stroke={p.ink} strokeWidth={6} /></g>}
        <g transform={H}>
          <path d={el} fill={dk} stroke={p.ink} strokeWidth={7} strokeLinejoin="round" /><path d={er} fill={dk} stroke={p.ink} strokeWidth={7} strokeLinejoin="round" />
          <path d={skull} fill={col} stroke={p.ink} strokeWidth={7} strokeLinejoin="round" />
          <path d={`M${mx - 9} -60 Q${mx * 0.7} -30 ${mx - 18} -8 Q${mx - 38} 20 ${mx * 0.8 - 18} 36 Q${mx * 0.8} 44 ${mx * 0.8 + 18} 36 Q${mx + 38} 20 ${mx + 18} -8 Q${mx * 0.7 + 10} -30 ${mx + 9} -60 Z`} fill={lt} />
          {o.closed ? <path d={`M${ex - 36} -18 q10 9 20 0 M${ex + 16} -18 q10 9 20 0`} stroke={p.ink} strokeWidth={6} fill="none" strokeLinecap="round" />
            : <g fill={p.ink}><ellipse cx={ex - 26} cy={-18} rx={8} ry={7} /><ellipse cx={ex + 26} cy={-18} rx={8} ry={7} /></g>}
          <path d={`M${mx - 15} 0 Q${mx} -8 ${mx + 15} 0 Q${mx + 10} 15 ${mx} 17 Q${mx - 10} 15 ${mx - 15} 0 Z`} fill={p.ink} />
          <path d={`M${mx} 16 L${mx} 24 M${mx - 14} 28 Q${mx} 34 ${mx + 14} 28`} stroke={p.ink} strokeWidth={4} fill="none" strokeLinecap="round" />
        </g>
      </g>
    );
  };

  /** a tail lying out of a shadow. root at x, y. out 0 hidden to 1 full. flick turns the tip */
  const tail = (x: number, y: number, s: number, out: number, flick: number, dir: 1 | -1 = -1) => {
    if (out <= 0.02) return null;
    const L = 210 * out, d = `M0 0 Q${dir * L * 0.45} ${18} ${dir * L * 0.78} ${-4 + flick * 12} Q${dir * L * 1.0} ${-20 + flick * 22} ${dir * L * 1.04} ${-54 + flick * 34}`;
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" strokeLinecap="round">
        <defs>{([['a', p.ink], ['b', COATS[0]], ['c', mix(COATS[0], p.paper, 0.6)]] as const).map(([k, c]) => <linearGradient key={k} id={`dc-tl-${k}`} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={dir * 120} y2={0}><stop offset="0" stopColor={c} stopOpacity={0} /><stop offset="1" stopColor={c} stopOpacity={1} /></linearGradient>)}</defs>
        <path d={d} stroke="url(#dc-tl-a)" strokeWidth={42} strokeLinecap="butt" /><path d={d} stroke="url(#dc-tl-b)" strokeWidth={28} strokeLinecap="butt" /><path d={d} stroke="url(#dc-tl-c)" strokeWidth={9} transform="translate(-2 -8)" />
        <path d={`M${dir * L * 1.0} ${-28 + flick * 26} L${dir * L * 1.04} ${-54 + flick * 34}`} stroke={p.paper} strokeWidth={24} />
      </g>
    );
  };

  // ------------------------------------------------------------------ the street
  const sky = (H: number, seed = 0) => (
    <g>
      <rect x={-600} y={-500} width={2280} height={H + 900} fill={p.sky} />
      {[0, 1, 2, 3, 4].map((i) => {const y = H - 640 + i * 120 + hash01(i + seed) * 40, x = hash01(i * 3.7 + seed) * 700 - 200, w = 700 + hash01(i * 1.9 + seed) * 500;
        return <path key={i} d={`M${x} ${y} Q${x + w * 0.2} ${y - 46} ${x + w * 0.42} ${y - 20} Q${x + w * 0.62} ${y - 62} ${x + w * 0.8} ${y - 16} Q${x + w} ${y - 20} ${x + w * 1.06} ${y + 10} Z`} fill={mix(p.sky, i % 2 ? p.paper : p.shade, i % 2 ? 0.55 : 0.14)} />;})}
    </g>
  );
  const WALLS = ['#b4503e', '#e09d94', '#b4d6bf', '#5c8cb0', '#e8ddb6', '#86ad7e'];
  /** 0 shotgun house, 1 stucco bungalow, 2 corner tiendita in pressed tin. base centre at x, y, about 330 wide */
  const house = (x: number, y: number, s: number, kind: number, seed: number, key: React.Key = 0) => {
    const c = mix(WALLS[Math.floor(hash01(seed * 5.1) * 6)], p.shade, 0.04), roof = mix('#5a5f63', p.shade, 0.3), trim = mix(p.paper, p.shade, 0.12), st = {stroke: p.ink, strokeWidth: 5, strokeLinejoin: 'round' as const};
    const pane = mix(p.ink, p.sky, 0.32);
    return (
      <g key={key} transform={`translate(${x} ${y}) scale(${s})`}>
        {kind === 0 && <g>
          <rect x={-128} y={-248} width={256} height={222} fill={c} {...st} />{[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M-126 ${-222 + i * 28} l252 0`} stroke={mix(c, p.ink, 0.2)} strokeWidth={2.5} />)}
          <path d="M-156 -240 L4 -356 L156 -240 Z" fill={c} {...st} /><path d="M-170 -232 L4 -360 L170 -232" fill="none" stroke={p.ink} strokeWidth={22} strokeLinejoin="round" /><path d="M-170 -232 L4 -360 L170 -232" fill="none" stroke={roof} strokeWidth={12} strokeLinejoin="round" />
          <rect x={-18} y={-318} width={40} height={34} fill={pane} {...st} strokeWidth={4} />
          <rect x={-96} y={-196} width={66} height={92} fill={pane} {...st} /><path d="M-63 -196 l0 92 M-96 -150 l66 0" stroke={trim} strokeWidth={5} /><rect x={20} y={-206} width={68} height={160} fill={mix(c, p.ink, 0.4)} {...st} />
          <path d="M-160 -196 L160 -196 L174 -168 L-174 -168 Z" fill={roof} {...st} />{[-150, 144].map((a) => <rect key={a} x={a} y={-170} width={12} height={130} fill={trim} stroke={p.ink} strokeWidth={4} />)}
          <rect x={-168} y={-44} width={336} height={18} fill={trim} {...st} /><path d="M20 -26 l76 0 l0 14 l10 0 l0 12 l-96 0 l0 -12 l10 0 Z" fill={mix(trim, p.shade, 0.25)} {...st} strokeWidth={4} />{[-140, -60, 130].map((a) => <rect key={a} x={a} y={-26} width={20} height={26} fill={mix(p.shade, p.ink, 0.3)} />)}
        </g>}
        {kind === 1 && <g>
          <rect x={-160} y={-196} width={320} height={196} fill={c} {...st} /><path d="M-186 -190 L-120 -272 L128 -276 L188 -190 Z" fill={roof} {...st} /><path d="M-100 -272 l-14 80 M-30 -274 l-6 82 M44 -275 l6 82 M110 -276 l18 84" stroke={mix(roof, p.ink, 0.3)} strokeWidth={3} />
          <rect x={-128} y={-150} width={92} height={74} fill={pane} {...st} /><path d="M-82 -150 l0 74" stroke={trim} strokeWidth={5} /><rect x={-104} y={-98} width={44} height={30} fill={trim} stroke={p.ink} strokeWidth={3.5} /><path d="M-60 -68 q6 30 0 60" stroke={mix('#8a5a40', c, 0.4)} strokeWidth={5} fill="none" />
          <path d="M14 0 L14 -122 Q56 -156 98 -122 L98 0 Z" fill={mix(c, p.ink, 0.42)} {...st} /><rect x={118} y={-140} width={30} height={64} fill={pane} {...st} strokeWidth={4} />
        </g>}
        {kind === 2 && <g>
          <rect x={-166} y={-232} width={332} height={232} fill={mix('#aeb6b8', p.shade, 0.12)} {...st} />{Array.from({length: 6}).map((_, r) => Array.from({length: 8}).map((__, k) => <rect key={`${r}-${k}`} x={-160 + k * 40} y={-226 + r * 38} width={34} height={32} fill="none" stroke={mix('#aeb6b8', p.ink, 0.28)} strokeWidth={2.5} />))}
          <path d="M-176 -232 L-176 -290 L-90 -290 L-90 -312 L94 -312 L94 -290 L176 -290 L176 -232 Z" fill={c} {...st} /><rect x={-134} y={-150} width={104} height={96} fill={pane} {...st} /><rect x={22} y={-164} width={84} height={164} fill={mix(c, p.ink, 0.35)} {...st} />
          <path d="M-180 -176 L180 -176 L196 -148 L-196 -148 Z" fill={mix('#8d4a42', p.shade, 0.15)} {...st} />
        </g>}
      </g>
    );
  };
  /** a live oak (wide, dipping limbs) or a tall thinning pecan */
  const tree = (x: number, y: number, s: number, pecan = false, key: React.Key = 0) => {
    const g = pecan ? mix('#7d7a52', p.shade, 0.25) : mix('#566a4e', p.shade, 0.25), dk = mix(g, p.ink, 0.3), tr = mix('#6b5d50', p.shade, 0.3);
    return (
      <g key={key} transform={`translate(${x} ${y}) scale(${s})`}>
        {pecan ? <g><path d="M-10 0 Q-14 -160 -4 -250 M-6 -170 Q-60 -250 -76 -330 M-4 -190 Q50 -270 58 -360" stroke={p.ink} strokeWidth={30} fill="none" strokeLinecap="round" /><path d="M-10 0 Q-14 -160 -4 -250 M-6 -170 Q-60 -250 -76 -330 M-4 -190 Q50 -270 58 -360" stroke={tr} strokeWidth={20} fill="none" strokeLinecap="round" />
          <path d="M-150 -300 Q-170 -380 -96 -400 Q-80 -470 -10 -452 Q40 -500 88 -440 Q150 -420 124 -350 Q140 -300 78 -296 Q40 -270 6 -306 Q-30 -270 -70 -292 Q-120 -262 -150 -300 Z" fill={g} stroke={p.ink} strokeWidth={5} /><path d="M-90 -360 q30 -20 60 0 M10 -390 q30 -18 56 4 M-30 -330 q30 -14 54 6" stroke={dk} strokeWidth={8} fill="none" strokeLinecap="round" /></g>
          : <g><path d="M0 0 Q8 -70 -4 -120 M-2 -90 Q-90 -130 -170 -110 M2 -100 Q80 -160 170 -120" stroke={p.ink} strokeWidth={42} fill="none" strokeLinecap="round" /><path d="M0 0 Q8 -70 -4 -120 M-2 -90 Q-90 -130 -170 -110 M2 -100 Q80 -160 170 -120" stroke={tr} strokeWidth={30} fill="none" strokeLinecap="round" />
            <path d="M-270 -112 Q-300 -190 -214 -210 Q-190 -280 -96 -266 Q-30 -320 50 -276 Q140 -296 176 -226 Q268 -214 262 -132 Q230 -84 172 -116 Q120 -76 66 -120 Q10 -88 -40 -124 Q-100 -84 -150 -114 Q-220 -66 -270 -112 Z" fill={g} stroke={p.ink} strokeWidth={5} /><path d="M-200 -170 q50 -26 96 -2 M-50 -212 q50 -26 100 0 M90 -180 q44 -22 90 2 M-90 -140 q40 -18 80 2" stroke={dk} strokeWidth={9} fill="none" strokeLinecap="round" /></g>}
      </g>
    );
  };
  const pole = (x: number, y: number, s: number, key: React.Key = 0) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${s}) rotate(1.6)`}><rect x={-9} y={-560} width={18} height={560} fill={mix('#6b5a48', p.shade, 0.25)} stroke={p.ink} strokeWidth={4} /><rect x={-74} y={-520} width={148} height={14} fill={mix('#6b5a48', p.shade, 0.25)} stroke={p.ink} strokeWidth={4} />
      {[-62, 0, 56].map((a) => <path key={a} d={`M${a} -522 l0 -14`} stroke={p.ink} strokeWidth={9} />)}<rect x={10} y={-470} width={34} height={54} rx={8} fill={mix(p.shade, p.paper, 0.3)} stroke={p.ink} strokeWidth={4} /></g>
  );
  /** a row of homes along a street. base is their ground line. slide scrolls it left in pixels */
  const row = (base: number, s: number, seed = 0, slide = 0, wires = true) => {
    const step = 420 * s, n = Math.ceil(2300 / step) + 2, first = Math.floor(slide / step);
    const items = Array.from({length: n}).map((_, k) => first + k - 1);
    return (
      <g>
        {items.map((i) => {const x = -400 + i * step - slide, r = hash01(i * 7.3 + seed); return r > 0.45 && tree(x + step * 0.5, base - 14, s * (0.8 + r * 0.5), r > 0.75, `t${i}`);})}
        {items.map((i) => {const x = -400 + i * step - slide, r = hash01(i * 3.1 + seed); return house(x, base, s, r < 0.5 ? 0 : r < 0.86 ? 1 : 2, i + seed * 3 + 7, `h${i}`);})}
        {items.filter((i) => ((i % 2) + 2) % 2 === 0).map((i) => pole(-400 + i * step - slide + step * 0.52, base + 18, s * 1.05, `p${i}`))}
        {wires && items.filter((i) => ((i % 2) + 2) % 2 === 0).map((i) => {const x = -400 + i * step - slide + step * 0.52, y = base - 535 * s * 1.05; return <path key={`w${i}`} d={`M${x} ${y} Q${x + step} ${y + 70 * s} ${x + step * 2} ${y} M${x + 50 * s} ${y} Q${x + step} ${y + 92 * s} ${x + step * 2 + 50 * s} ${y}`} stroke={p.ink} strokeWidth={3} fill="none" />;})}
      </g>
    );
  };
  /** lawn, sidewalk, curb and road from the homes' ground line down */
  const road = (base: number, walk: number, curb: number, slide = 0) => {
    const grass = mix('#8f9572', p.shade, 0.22), con = mix(p.paper, p.shade, 0.26);
    return (
      <g>
        <rect x={-600} y={base - 4} width={2280} height={walk - base + 8} fill={grass} /><path d={`M-600 ${base - 3} L1680 ${base - 3}`} stroke={mix(grass, p.ink, 0.4)} strokeWidth={4} />
        {Array.from({length: 40}).map((_, i) => {const x = ((((i * 61 + hash01(i) * 40 - slide) % 2280) + 2280) % 2280) - 600, y = base + 8 + hash01(i * 3.3) * Math.max(4, walk - base - 14); return <path key={i} d={`M${x} ${y} l-5 -14 M${x + 5} ${y} l3 -17`} stroke={mix(grass, i % 2 ? p.paper : p.ink, 0.28)} strokeWidth={3} strokeLinecap="round" />;})}
        <rect x={-600} y={walk} width={2280} height={curb - walk} fill={con} stroke={p.ink} strokeWidth={4} />
        {Array.from({length: 13}).map((_, i) => {const x = ((((i * 190 - slide) % 2470) + 2470) % 2470) - 700; return <path key={i} d={`M${x} ${walk} L${x - 26} ${curb}`} stroke={mix(con, p.ink, 0.35)} strokeWidth={4} />;})}
        <rect x={-600} y={curb} width={2280} height={22} fill={mix(con, p.shade, 0.4)} stroke={p.ink} strokeWidth={4} />
        <rect x={-600} y={curb + 22} width={2280} height={2600 - curb} fill={p.ground} />
        {Array.from({length: 26}).map((_, i) => {const y = curb + 60 + Math.pow(i / 26, 1.3) * (1950 - curb), x = ((((hash01(i * 9.1) * 1700 - slide * 1.3) % 1900) + 1900) % 1900) - 400, w = 60 + i * 9; return <path key={i} d={`M${x} ${y} q${w * 0.4} ${6} ${w} ${-3}`} stroke={mix(p.ground, i % 3 ? p.ink : p.paper, 0.2)} strokeWidth={4 + i * 0.2} fill="none" strokeLinecap="round" />;})}
      </g>
    );
  };
  /** chain-link with a top rail between x0 and x1 */
  const fence = (x0: number, x1: number, y: number, h: number, id: string) => (
    <g>
      <defs><pattern id={`dc-link-${id}`} width={h * 0.16} height={h * 0.16} patternUnits="userSpaceOnUse"><path d={`M0 0 L${h * 0.16} ${h * 0.16} M${h * 0.16} 0 L0 ${h * 0.16}`} stroke={mix(p.shade, p.ink, 0.35)} strokeWidth={Math.max(2, h * 0.013)} /></pattern></defs>
      <rect x={x0} y={y - h} width={x1 - x0} height={h} fill={`url(#dc-link-${id})`} />
      {Array.from({length: Math.max(2, Math.round((x1 - x0) / (h * 1.5)) + 1)}).map((_, i, a) => {const x = lerp(x0, x1, i / (a.length - 1)); return <g key={i}><path d={`M${x} ${y + 4} L${x + (i % 2 ? 3 : -2)} ${y - h - 12}`} stroke={p.ink} strokeWidth={h * 0.075} strokeLinecap="round" /><path d={`M${x} ${y + 4} L${x + (i % 2 ? 3 : -2)} ${y - h - 12}`} stroke={mix('#a9b0b4', p.shade, 0.2)} strokeWidth={h * 0.035} strokeLinecap="round" /></g>;})}
      <path d={`M${x0 - 6} ${y - h} L${x1 + 6} ${y - h}`} stroke={p.ink} strokeWidth={h * 0.075} strokeLinecap="round" /><path d={`M${x0 - 6} ${y - h} L${x1 + 6} ${y - h}`} stroke={mix('#a9b0b4', p.shade, 0.2)} strokeWidth={h * 0.035} strokeLinecap="round" />
    </g>
  );
  /** prickly pear and kerbside stuff standing in front of the lens along the bottom */
  const fore = (seed = 0, side: 'left' | 'right' | 'both' = 'both') => {
    const g = mix('#5f7556', p.ink, 0.35), g2 = mix('#5f7556', p.ink, 0.5);
    const pad = (x: number, y: number, r: number, a: number, k: number, c: string) => <g key={k} transform={`translate(${x} ${y}) rotate(${a})`}><ellipse cx={0} cy={-r * 0.95} rx={r * 0.68} ry={r} fill={c} stroke={p.ink} strokeWidth={6} />{[[-0.3, -0.6], [0.25, -0.9], [-0.1, -1.3], [0.3, -1.45], [-0.36, -1.1]].map(([a1, b1], i) => <path key={i} d={`M${a1 * r} ${b1 * r} l-7 -10 M${a1 * r} ${b1 * r} l8 -9`} stroke={p.paper} strokeWidth={3} strokeLinecap="round" opacity={0.7} />)}</g>;
    const bush = (x: number, k: number) => <g key={x}>{pad(x, 1960, 150 * k, -6, 1, g2)}{pad(x - 70 * k, 1760, 110 * k, -34, 2, g)}{pad(x + 70 * k, 1740, 116 * k, 26, 3, g2)}{pad(x + 10 * k, 1700, 104 * k, 4, 4, g)}{pad(x + 160 * k, 1900, 120 * k, 40, 5, g)}{pad(x - 150 * k, 1920, 118 * k, -38, 6, g)}{pad(x - 110 * k, 1570, 66 * k, -20, 7, g2)}</g>;
    return <g>{side !== 'right' && bush(90 + hash01(seed) * 60, 1.05)}{side !== 'left' && bush(980 - hash01(seed + 2) * 60, 0.92)}</g>;
  };

  // ------------------------------------------------------------------ the machines
  const wheel = (x: number, y: number, r: number, roll = 0) => (
    <g transform={`translate(${x} ${y}) rotate(${roll})`}><circle r={r} fill={mix(p.ink, p.shade, 0.15)} stroke={p.ink} strokeWidth={r * 0.1} /><circle r={r * 0.56} fill={mix('#a9b0b4', p.shade, 0.3)} stroke={p.ink} strokeWidth={r * 0.08} />{[0, 72, 144, 216, 288].map((a) => <path key={a} d={`M0 0 L${Math.cos(a * D) * r * 0.5} ${Math.sin(a * D) * r * 0.5}`} stroke={p.ink} strokeWidth={r * 0.1} />)}<circle r={r * 0.13} fill={p.ink} /></g>
  );
  /** a plain survey hatchback in side view, facing left at dir -1. phone draws the lens on its rear side window. About 720 wide at s 1 */
  const car = (x: number, y: number, s: number, dir: 1 | -1, roll: number, phone = true, rider: React.ReactNode = null, col = '#7a8790') => {
    const c = mix(col, p.shade, 0.15), gl = mix(p.sky, p.paper, 0.35);
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <ellipse cx={0} cy={4} rx={390} ry={26} fill={rgba(p.ink, 0.42)} />
        <g transform={`scale(${dir} 1)`}>
          <path d="M-352 -62 L-356 -150 Q-350 -186 -300 -192 L-232 -286 Q-220 -304 -190 -304 L60 -304 Q92 -304 112 -284 L196 -196 L318 -174 Q356 -166 358 -120 L354 -62 Z" fill={c} stroke={p.ink} strokeWidth={9} strokeLinejoin="round" />
          <path d="M-356 -112 L358 -112" stroke={mix(c, p.ink, 0.35)} strokeWidth={6} /><path d="M-352 -62 L354 -62 L354 -84 L-354 -84 Z" fill={mix(c, p.ink, 0.45)} />
          <path d="M-262 -196 L-206 -276 L-70 -276 L-70 -196 Z M-50 -196 L-50 -276 L62 -276 Q80 -276 92 -262 L154 -196 Z" fill={gl} stroke={p.ink} strokeWidth={8} strokeLinejoin="round" />
        </g>
        <clipPath id={`dc-win-${Math.round(s * 100)}-${dir}`}><path d="M-262 -196 L-206 -276 L-70 -276 L-70 -196 Z M-50 -196 L-50 -276 L62 -276 Q80 -276 92 -262 L154 -196 Z" transform={`scale(${dir} 1)`} /></clipPath>
        <g clipPath={`url(#dc-win-${Math.round(s * 100)}-${dir})`}>{rider}</g>
        <g transform={`scale(${dir} 1)`}>
          <path d="M-60 -276 L-60 -70 M160 -190 L148 -70 M-266 -190 L-244 -120" stroke={p.ink} strokeWidth={5} fill="none" /><rect x={-104} y={-168} width={34} height={11} rx={5} fill={p.ink} /><rect x={104} y={-168} width={34} height={11} rx={5} fill={p.ink} />
          <path d="M320 -158 l34 10 l0 24 l-34 -4 Z" fill={p.paper} stroke={p.ink} strokeWidth={5} /><path d="M-354 -164 l24 0 l0 34 l-26 0 Z" fill={mix('#8d4a42', p.shade, 0.1)} stroke={p.ink} strokeWidth={5} />
          {phone && <g><rect x={-168} y={-270} width={44} height={80} rx={8} fill={p.ink} stroke={p.paper} strokeWidth={5} /><circle cx={-146} cy={-250} r={9} fill={p.sky} stroke={p.paper} strokeWidth={4} /><rect x={-176} y={-196} width={60} height={14} rx={5} fill={mix(p.shade, p.ink, 0.3)} stroke={p.ink} strokeWidth={4} /></g>}
        </g>
        {wheel(-212 * dir, -44, 62, roll)}{wheel(206 * dir, -44, 62, roll)}
      </g>
    );
  };
  /** a parked pickup in side view with the ink dark under it. About 900 wide at s 1 */
  const pickup = (x: number, y: number, s: number, dir: 1 | -1 = 1, inside: React.ReactNode = null) => {
    const c = mix('#7a3b3b', p.shade, 0.25), gl = mix(p.sky, p.shade, 0.2);
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <path d="M-470 14 L-430 -116 L440 -116 L480 14 Q0 40 -470 14 Z" fill={mix(p.ink, '#000000', 0.35)} />{inside}
        <g transform={`scale(${dir} 1)`}>
          <path d="M-446 -110 L-450 -246 L-80 -246 L-80 -380 Q-78 -404 -48 -404 L130 -404 Q156 -404 170 -384 L236 -262 L410 -240 Q446 -232 448 -190 L446 -110 Z" fill={c} stroke={p.ink} strokeWidth={9} strokeLinejoin="round" />
          <path d="M-52 -262 L-52 -376 L28 -376 L28 -262 Z M46 -262 L46 -376 L128 -376 L190 -262 Z" fill={gl} stroke={p.ink} strokeWidth={7} strokeLinejoin="round" /><path d="M-80 -240 L-80 -112 M208 -244 L200 -112 M-450 -196 L446 -196" stroke={mix(c, p.ink, 0.5)} strokeWidth={6} />
          <rect x={150} y={-228} width={40} height={11} rx={5} fill={p.ink} /><path d="M412 -222 l32 8 l0 30 l-32 -4 Z" fill={p.paper} stroke={p.ink} strokeWidth={5} /><path d="M-300 -160 q30 -26 66 -8" stroke={mix(c, p.ink, 0.35)} strokeWidth={6} fill="none" /><path d="M-458 -118 l40 0 M418 -118 l38 0" stroke={mix('#a9b0b4', p.shade, 0.1)} strokeWidth={20} strokeLinecap="round" />
        </g>
        {wheel(-276 * dir, -66, 78)}{wheel(300 * dir, -66, 78)}
      </g>
    );
  };
  /** a phone in portrait. children are drawn in screen space 0..w-2b by 0..h-2b */
  const phone = (x: number, y: number, w: number, h: number, rot: number, id: string, screen: React.ReactNode, bz = 20) => (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-w / 2 + 10} y={-h / 2 + 14} width={w} height={h} rx={w * 0.09} fill={rgba(p.ink, 0.3)} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={w * 0.09} fill={mix(p.ink, p.shade, 0.12)} stroke={p.ink} strokeWidth={6} />
      <clipPath id={`dc-ph-${id}`}><rect x={-w / 2 + bz} y={-h / 2 + bz} width={w - 2 * bz} height={h - 2 * bz} rx={w * 0.05} /></clipPath>
      <g clipPath={`url(#dc-ph-${id})`}><g transform={`translate(${-w / 2 + bz} ${-h / 2 + bz})`}>{screen}</g></g>
      <rect x={-w / 2 + bz} y={-h / 2 + bz} width={w - 2 * bz} height={h - 2 * bz} rx={w * 0.05} fill="none" stroke={p.ink} strokeWidth={5} />
      <circle cx={0} cy={-h / 2 + bz * 0.5} r={bz * 0.22} fill={p.shade} />
    </g>
  );
  /** a big hand in close-up. The wrist is at x, y and the fingers run along rot. pose: point, grip or flat */
  const hand = (x: number, y: number, rot: number, s: number, skin: string, sleeve: string, pose: 'point' | 'grip' | 'flat', flip: 1 | -1 = 1) => {
    const st = {stroke: p.ink, strokeWidth: 6, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const}, sk2 = mix(skin, p.shade, 0.25);
    const fin = (d: string, w = 30) => <g><path d={d} fill="none" stroke={p.ink} strokeWidth={w + 12} strokeLinecap="round" strokeLinejoin="round" /><path d={d} fill="none" stroke={skin} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" /></g>;
    return (
      <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s} ${s * flip})`}>
        <path d="M-900 -66 L-60 -56 L-60 56 L-900 74 Z" fill={sleeve} {...st} /><rect x={-92} y={-62} width={44} height={124} rx={10} fill={mix(sleeve, p.ink, 0.18)} {...st} /><path d="M-300 -20 q60 16 140 6 M-420 26 q80 14 170 2" stroke={mix(sleeve, p.ink, 0.35)} strokeWidth={5} fill="none" strokeLinecap="round" />
        <path d="M-52 -42 L0 -46 Q14 0 0 46 L-52 42 Z" fill={skin} {...st} />
        {pose === 'point' && <g>{fin('M70 34 L104 40 L92 60')}{fin('M72 8 L116 14 L104 38')}<path d="M-8 -48 Q40 -66 84 -44 Q100 0 84 46 Q40 62 -8 46 Z" fill={skin} {...st} />{fin('M78 -26 L176 -34')}<path d="M160 -46 q18 2 22 10" stroke={mix(skin, p.paper, 0.6)} strokeWidth={8} fill="none" strokeLinecap="round" />{fin('M20 40 Q60 66 92 24', 28)}</g>}
        {pose === 'grip' && <g>{fin('M60 34 Q120 48 128 8', 28)}{fin('M64 14 Q132 24 138 -12', 30)}{fin('M66 -10 Q136 -4 140 -36', 30)}<path d="M-8 -48 Q40 -66 80 -46 Q96 0 78 46 Q40 62 -8 46 Z" fill={skin} {...st} />{fin('M66 -34 Q128 -40 130 -66', 30)}{fin('M14 -42 Q40 -92 88 -92', 30)}<path d="M30 -20 q20 10 14 34" stroke={sk2} strokeWidth={6} fill="none" strokeLinecap="round" /></g>}
        {pose === 'flat' && <g>{fin('M70 36 L142 44', 28)}{fin('M74 14 L166 16')}{fin('M74 -10 L172 -14')}{fin('M70 -32 L154 -44', 29)}<path d="M-8 -48 Q40 -62 82 -48 Q92 0 82 50 Q40 60 -8 46 Z" fill={skin} {...st} /><path d="M66 -34 l22 -4 M70 -11 l24 -1 M70 14 l24 1 M66 36 l22 3" stroke={skin} strokeWidth={24} />{fin('M10 -40 Q36 -84 84 -86', 28)}<path d="M24 -24 q22 18 10 48" stroke={sk2} strokeWidth={6} fill="none" strokeLinecap="round" /></g>}
      </g>
    );
  };
  /** the machine's square. k 0 loose corners to 1 shut */
  const square = (x: number, y: number, w: number, h: number, k: number, lw = 16) => {
    const a = lerp(0.22, 0.5, clamp01(k)), X = w / 2, Y = h / 2;
    const d = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => `M${i * X} ${j * Y - j * h * a} L${i * X} ${j * Y} L${i * X - i * w * a} ${j * Y}`).join(' ');
    return <g transform={`translate(${x} ${y})`} fill="none" strokeLinecap="square"><path d={d} stroke={p.ink} strokeWidth={lw + 10} /><path d={d} stroke={p.accent} strokeWidth={lw} /></g>;
  };
  /** a knotted trash bag whose two plastic ends stand up like ears */
  const bag = (x: number, y: number, s: number, flop = 0) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={0} cy={2} rx={110} ry={14} fill={rgba(p.ink, 0.3)} />
      <path d="M-22 -150 L-58 -222 Q-20 -214 -6 -160 Z" fill={mix(p.ink, p.shade, 0.35)} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
      <g transform={`rotate(${flop * 62} 12 -156)`}><path d="M4 -156 L30 -232 Q56 -204 30 -148 Z" fill={mix(p.ink, p.shade, 0.35)} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" /></g>
      <path d="M-14 -150 Q-40 -128 -76 -100 Q-122 -50 -96 -8 Q0 14 98 -8 Q120 -56 72 -104 Q36 -130 18 -150 Q0 -166 -14 -150 Z" fill={mix(p.ink, p.shade, 0.22)} stroke={p.ink} strokeWidth={7} strokeLinejoin="round" />
      <path d="M-52 -92 Q-78 -50 -66 -24 M-8 -120 Q-22 -60 -8 -18 M36 -100 Q58 -60 44 -20" stroke={mix(p.shade, p.paper, 0.3)} strokeWidth={6} fill="none" strokeLinecap="round" />
      <path d="M-20 -150 Q0 -140 22 -150" stroke={mix(p.shade, p.paper, 0.4)} strokeWidth={8} fill="none" strokeLinecap="round" />
    </g>
  );
  const steelish = mix('#a9b0b4', p.shade, 0.15);
  const paw = (x: number, y: number, s: number, rot: number, k: React.Key, o = 0.5) => (
    <g key={k} transform={`translate(${x} ${y}) rotate(${rot}) scale(${s} ${s * 0.6})`} fill={rgba(p.ink, o)}><ellipse cx={0} cy={6} rx={13} ry={11} /><circle cx={-15} cy={-8} r={5.5} /><circle cx={-5} cy={-15} r={6} /><circle cx={7} cy={-15} r={6} /><circle cx={16} cy={-7} r={5.5} /></g>
  );
  const shadow = (x: number, y: number, w: number) => <ellipse cx={x} cy={y} rx={w} ry={w * 0.12} fill={rgba(p.ink, 0.28)} />;
  const mug = (x: number, y: number, s: number, rot = 0) => (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}><path d="M18 -8 q24 0 20 18 q-4 14 -22 12" fill="none" stroke={p.ink} strokeWidth={9} /><path d="M-20 -22 L20 -22 L16 26 L-16 26 Z" fill={mix('#7f98a8', p.shade, 0.1)} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" /></g>
  );
  /** the Tower of the Americas on the skyline. base at x, y, about 240 tall at s 1 */
  const tower = (x: number, y: number, s: number) => {const a = mix('#8d7f78', p.sky, 0.28), b = mix('#6f6a70', p.sky, 0.2), o = {stroke: mix(p.ink, p.sky, 0.25), strokeWidth: 2.6, strokeLinejoin: 'round' as const}; return (
    <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-10 0 L-6 -160 L6 -160 L10 0 Z" fill={a} {...o} /><path d="M0 0 L0 -156" stroke={b} strokeWidth={3} /><path d="M-18 -152 L18 -152 L38 -170 L38 -180 L-38 -180 L-38 -170 Z" fill={b} {...o} /><path d="M-34 -174 L34 -174" stroke={p.paper} strokeWidth={4} strokeDasharray="6 3" /><path d="M-28 -180 L28 -180 L24 -192 L-24 -192 Z M-14 -192 L14 -192 L11 -202 L-11 -202 Z" fill={a} {...o} /><path d="M0 -202 L0 -246" stroke={b} strokeWidth={4.5} /></g>);};
  /** a raspas stand, shutters up, cones on the counter */
  const raspas = (x: number, y: number, s: number) => {const o = {stroke: p.ink, strokeWidth: 6, strokeLinejoin: 'round' as const}, red = mix('#b4503e', p.shade, 0.06); return (
    <g transform={`translate(${x} ${y}) scale(${s})`}><rect x={-150} y={-230} width={300} height={230} fill={mix('#5c8cb0', p.paper, 0.15)} {...o} /><rect x={-126} y={-170} width={252} height={84} fill={mix(p.ink, p.sky, 0.3)} {...o} /><rect x={-138} y={-92} width={276} height={18} fill={p.paper} {...o} />
      {[-84, -20, 44].map((a, i) => <g key={a}><path d={`M${a - 14} -124 L${a + 14} -124 L${a} -92 Z`} fill={p.paper} stroke={p.ink} strokeWidth={4} /><circle cx={a} cy={-130} r={17} fill={[red, mix('#86ad7e', p.paper, 0.2), mix('#5c8cb0', p.paper, 0.3)][i]} stroke={p.ink} strokeWidth={4} /></g>)}
      {Array.from({length: 6}).map((_, i) => <path key={i} d={`M${-168 + i * 56} -196 l56 0 l0 30 q-28 26 -56 0 Z`} fill={i % 2 ? p.paper : red} {...o} strokeWidth={4} />)}<rect x={-160} y={-286} width={320} height={84} rx={6} fill={p.paper} {...o} /></g>);};
  /** our side of the street: curb, walk and yard close to the lens, with what a yard has lying in it */
  const yard = (y: number, seed = 0, what: 'bowl' | 'hose' | 'none' = 'bowl') => {const con = mix(p.paper, p.shade, 0.24), g = mix('#8f9572', p.shade, 0.2), o = {stroke: p.ink, strokeWidth: 9, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const}; return (
    <g><rect x={-600} y={y} width={2280} height={26} fill={mix(con, p.shade, 0.4)} {...o} strokeWidth={6} /><rect x={-600} y={y + 26} width={2280} height={104} fill={con} {...o} strokeWidth={6} />{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${-60 + i * 260 + hash01(seed) * 90} ${y + 26} l-40 104`} stroke={mix(con, p.ink, 0.35)} strokeWidth={6} />)}
      <rect x={-600} y={y + 130} width={2280} height={900} fill={g} stroke={p.ink} strokeWidth={6} />{Array.from({length: 46}).map((_, i) => {const a = hash01(i * 3.1 + seed) * 1300 - 100, b = y + 170 + hash01(i * 5.7 + seed) * 420; return <path key={i} d={`M${a} ${b} l-12 -34 M${a + 8} ${b} l3 -42 M${a + 16} ${b} l15 -30`} stroke={mix(g, i % 2 ? p.paper : p.ink, 0.3)} strokeWidth={6} strokeLinecap="round" />;})}
      {what === 'bowl' && <g transform={`translate(800 ${y + 440})`}><ellipse cx={0} cy={56} rx={190} ry={26} fill={rgba(p.ink, 0.3)} /><path d="M-140 -40 L140 -40 L178 52 L-178 52 Z" fill={mix('#b4503e', p.shade, 0.1)} {...o} /><ellipse cx={0} cy={-40} rx={140} ry={34} fill={steelish} {...o} /><ellipse cx={0} cy={-34} rx={108} ry={20} fill={mix(p.sky, p.shade, 0.15)} stroke={p.ink} strokeWidth={5} /></g>}
      {what === 'hose' && <g transform={`translate(800 ${y + 330})`} fill="none" strokeLinecap="round">{([[p.ink, 34], [mix('#86ad7e', p.shade, 0.25), 20]] as [string, number][]).map(([c, w]) => <path key={w} d="M420 -40 Q250 -110 60 -90 Q-190 -70 -180 10 Q-160 90 40 80 Q200 60 170 0 Q130 -50 0 -40 Q-90 -20 -60 16 Q-20 44 60 24" stroke={c} strokeWidth={w} />)}</g>}
    </g>);};
  /** a leash and a collar lying on the ground, big */
  const leash = (x: number, y: number, s: number, tag: string) => {const o = {fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const}, c = mix('#5c8cb0', p.shade, 0.15), d = 'M190 0 Q330 -90 430 0 Q520 100 380 130 Q240 140 260 60 Q290 -40 700 20'; return (
    <g transform={`translate(${x} ${y}) scale(${s})`}><path d={d} {...o} stroke={rgba(p.ink, 0.3)} strokeWidth={40} transform="translate(8 14)" /><path d={d} {...o} stroke={p.ink} strokeWidth={34} /><path d={d} {...o} stroke={c} strokeWidth={20} />
      <ellipse cx={0} cy={10} rx={176} ry={66} {...o} stroke={p.ink} strokeWidth={48} /><ellipse cx={0} cy={10} rx={176} ry={66} {...o} stroke={c} strokeWidth={33} /><circle cx={30} cy={112} r={34} fill={tag} stroke={p.ink} strokeWidth={8} /><circle cx={30} cy={92} r={7} fill={p.ink} /></g>);};
  void t;
  return {dog, fdog, tail, sky, house, tree, pole, row, road, fence, fore, wheel, car, pickup, phone, hand, square, bag, paw, shadow, mug, tower, raspas, yard, leash};
};
export type Kit = ReturnType<typeof makeKit>;
export const pt = (a: Pt, b: Pt, u: number): Pt => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
