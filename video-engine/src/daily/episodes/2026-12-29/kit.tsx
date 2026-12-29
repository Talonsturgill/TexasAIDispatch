import React from 'react';
import {clamp01, hash01, lerp, mix, rgba} from '../2026-12-07/parts';

/** hands-know-1229 kit: the shop, its machines, the two tablets and the big gloved hands. Flat v3, drawn from p. No machine has a face. */
export type Pal = {ink: string; shade: string; paper: string; sky: string; ground: string; accent: string; accent2: string};
export const WALL = '#f2c53d', BLUE = '#4f93dc', CREAM = '#f3ead4', STEEL = '#c3d8e6', TAN = '#f2883a', CUFF = '#2f4a7a', BAY = '#7cc4bf', CGLOVE = '#f3e2b8', RUST = '#b4532f', PLUM = '#7a3d6b', COPPER = '#d8793a';

export const makeKit = (p: Pal) => {
  const st = (w = 7) => ({stroke: p.ink, strokeWidth: w, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const});
  const sh = (c: string, k = 0.3) => mix(c, p.shade, k);
  const shadow = (x: number, y: number, w: number, o = 0.3) => <ellipse cx={x + w * 0.1} cy={y} rx={w} ry={w * 0.13} fill={rgba(p.ink, o)} />;

  /** one live oak, far wider than tall, heavy on its right side, limbs near the ground. root at x, y */
  const oak = (x: number, y: number, s: number) => (
    <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinecap="round" strokeLinejoin="round">
      <path d="M-24 4 Q-14 -40 -30 -66 M0 0 Q10 -50 70 -84 M-20 -50 Q-90 -86 -170 -88 M40 -66 Q130 -92 230 -84" stroke={p.ink} strokeWidth={32} fill="none" /><path d="M-24 4 Q-14 -40 -30 -66 M0 0 Q10 -50 70 -84 M-20 -50 Q-90 -86 -170 -88 M40 -66 Q130 -92 230 -84 M-10 0 L-6 -40" stroke="#7a5a48" strokeWidth={21} fill="none" />
      <path d="M-236 -84 Q-268 -112 -224 -132 Q-206 -166 -150 -158 Q-116 -196 -52 -180 Q-10 -214 58 -196 Q112 -226 176 -196 Q250 -204 268 -164 Q330 -152 322 -112 Q338 -78 284 -76 Q240 -58 196 -82 Q150 -62 104 -90 Q52 -74 10 -98 Q-40 -78 -84 -98 Q-140 -70 -176 -88 Q-214 -66 -236 -84 Z" fill="#5e9a55" {...st(6)} />
      <path d="M-150 -158 Q-116 -196 -52 -180 Q-10 -214 58 -196 Q112 -226 176 -196 Q120 -176 60 -166 Q-40 -150 -150 -158 Z" fill={mix('#5e9a55', '#f6e58a', 0.35)} /><path d="M-196 -104 Q-130 -122 -90 -108 M-10 -116 Q50 -130 90 -108 M150 -104 Q220 -126 270 -100" stroke={mix('#5e9a55', p.ink, 0.45)} strokeWidth={8} fill="none" />
      <path d="M-120 -88 q-6 26 2 44 M170 -80 q8 24 0 46" stroke={mix('#8fa58a', p.paper, 0.2)} strokeWidth={7} fill="none" />
    </g>
  );
  /** flat Houston ground through a door: downtown far off in the haze, a freeway overpass, one live oak, wet grass. 0..w by 0..h */
  const outside = (w: number, h: number, night = 0) => {
    const hz = h * 0.62, n = (c: string) => mix(c, '#2b2358', night * 0.72), q = h / 670, far = n(mix('#7f9fc4', p.sky, 0.3)), far2 = n(mix('#6684b4', p.sky, 0.2)), ox = Math.max(w * 0.8, 150 * q);
    const deck = hz - 84 * q, cx = w * 0.46;
    return (
      <g>
        <rect x={0} y={0} width={w} height={h} fill={n(p.sky)} />
        <path d={`M0 ${h * 0.12} q${w * 0.2} -34 ${w * 0.42} -6 q${w * 0.2} -26 ${w * 0.34} 8 Z`} fill={n(mix(p.sky, p.paper, 0.75))} />
        {night > 0.5 && <circle cx={w * 0.8} cy={h * 0.14} r={h * 0.04} fill={p.paper} />}
        {/* downtown: the tall chamfered tower, the twin slant tops, the stepped gables, the round-shouldered one */}
        <g transform={`translate(${cx} ${hz}) scale(${q})`} stroke={n(mix('#4d5f94', p.ink, 0.2))} strokeWidth={4} strokeLinejoin="round">
          <path d="M-196 0 L-196 -150 L-150 -150 L-150 0 Z M118 0 L118 -128 L176 -128 L176 0 Z M196 0 L196 -96 L236 -96 L236 0 Z" fill={far} />
          <path d="M-40 0 L-40 -318 L-26 -332 L24 -332 L24 0 Z" fill={far2} />
          <path d="M-132 0 L-132 -196 L-94 -246 L-94 0 Z M-88 0 L-88 -246 L-50 -196 L-50 0 Z" fill={far} />
          <path d="M34 0 L34 -186 L44 -186 L44 -216 L54 -216 L54 -244 L66 -268 L78 -244 L78 -216 L88 -216 L88 -186 L98 -186 L98 0 Z" fill={far} />
          <path d="M104 0 L104 -270 Q104 -296 128 -296 Q152 -296 152 -270 L152 0 Z" fill={far2} />
          <path d="M-24 -290 L-24 -20 M-8 -300 L-8 -20 M8 -300 L8 -20 M116 -260 L116 -20 M140 -260 L140 -20" stroke={night > 0.5 ? '#ffd97a' : n(mix(p.sky, p.paper, 0.5))} strokeWidth={4} strokeDasharray="9 9" />
        </g>
        <rect x={0} y={hz - h * 0.12} width={w} height={h * 0.12} fill={n(mix(p.sky, p.paper, 0.7))} opacity={0.62} />
        {/* the overpass, cars on it */}
        {[0.06, 0.32, 0.6, 0.9].map((a) => <path key={a} d={`M${w * a - 9 * q} ${hz + 6} L${w * a - 9 * q} ${deck + 26 * q} L${w * a - 32 * q} ${deck + 14 * q} L${w * a + 32 * q} ${deck + 14 * q} L${w * a + 9 * q} ${deck + 26 * q} L${w * a + 9 * q} ${hz + 6} Z`} fill={n('#d9cdb8')} {...st(4)} />)}
        <path d={`M-20 ${deck - 12 * q} L${w + 20} ${deck - 22 * q} L${w + 20} ${deck + 8 * q} L-20 ${deck + 18 * q} Z`} fill={n('#e9dfcc')} {...st(5)} />
        <g transform={`translate(${w * 0.14} ${deck - 14 * q}) scale(${q})`}><path d="M0 0 L0 -34 L74 -34 L74 0 Z" fill={n('#f3ead4')} {...st(4)} /><path d="M76 0 L76 -24 L96 -24 L106 -10 L106 0 Z" fill={n('#d8432f')} {...st(4)} /></g><path d={`M${w * 0.62} ${deck - 18 * q} l${8 * q} ${-16 * q} l${30 * q} 0 l${12 * q} ${16 * q} Z`} fill={n('#4f93dc')} {...st(4)} />
        <rect x={0} y={hz} width={w} height={h - hz} fill={n('#8fb261')} />
        <path d={`M0 ${hz + h * 0.12} Q${w * 0.5} ${hz + h * 0.08} ${w} ${hz + h * 0.14} L${w} ${h} L0 ${h} Z`} fill={n('#d9c9a8')} stroke={p.ink} strokeWidth={4} />
        <path d={`M${w * 0.12} ${hz + h * 0.05} q${w * 0.14} -10 ${w * 0.3} 2`} stroke={n(p.sky)} strokeWidth={9} fill="none" strokeLinecap="round" />
        {oak(ox, hz + h * 0.07, q * 0.92)}
      </g>
    );
  };

  /** the shop. H is where wall meets floor. door: [x, y, w] opening down to H */
  const room = (H: number, o: {door?: [number, number, number] | null; seed?: number; night?: number; dark?: number; light?: boolean; line?: number; id?: string; wall?: string; office?: boolean} = {}) => {
    const {wall = WALL, office = false, door = null, seed = 1, night = 0, dark = 0, light = true, line = 1, id = 'r'} = o;
    const d = (c: string) => mix(c, '#3a2a63', Math.max(dark * 0.75, night * 0.4)), wl = d(wall), dado = d(wall === WALL ? mix(WALL, '#d9822b', 0.55) : mix(wall, '#2b5f8a', 0.45)), fl = d(p.ground), seam = wall === WALL ? '#b86f1c' : '#2b5f8a';
    return (
      <g>
        <rect x={-700} y={-600} width={2500} height={H + 600} fill={wl} />
        {!office && Array.from({length: 17}).map((_, i) => <path key={i} d={wall === WALL ? `M${-640 + i * 140} -600 L${-640 + i * 140} ${H}` : `M-700 ${H - 240 - i * 74} L1800 ${H - 240 - i * 74}`} stroke={mix(wl, seam, 0.28)} strokeWidth={5} />)}
        <rect x={-700} y={-600} width={2500} height={700} fill={d(mix(p.shade, p.ink, 0.25))} /><path d="M-700 100 L1800 100" stroke={p.ink} strokeWidth={14} />
        <path d="M-700 60 L-560 -60 L-420 60 L-280 -60 L-140 60 L0 -60 L140 60 L280 -60 L420 60 L560 -60 L700 60 L840 -60 L980 60 L1120 -60 L1260 60 L1400 -60" stroke={d(mix(p.shade, p.paper, 0.35))} strokeWidth={13} fill="none" />
        <path d={`M-700 ${H - 640} L1800 ${H - 640}`} stroke={p.ink} strokeWidth={24} /><path d={`M-700 ${H - 640} L1800 ${H - 640}`} stroke={d('#e9eef0')} strokeWidth={13} />
        <rect x={-700} y={H - 230} width={2500} height={230} fill={dado} /><path d={`M-700 ${H - 230} L1800 ${H - 230}`} stroke={p.ink} strokeWidth={5} />
        {Array.from({length: 13}).map((_, i) => {const x = -500 + i * 170 + hash01(i + seed) * 90, y = H - 170 + hash01(i * 2.3 + seed) * 90; return <path key={i} d={`M${x} ${y} l${40 + hash01(i * 5 + seed) * 80} ${-6 + hash01(i * 3) * 14}`} stroke={i % 3 ? mix(dado, p.ink, 0.42) : d(p.paper)} strokeWidth={6} strokeLinecap="round" />;})}
        {door && <g>
          <clipPath id={`hk-door-${id}`}><rect x={door[0]} y={door[1]} width={door[2]} height={H - door[1]} /></clipPath>
          <g clipPath={`url(#hk-door-${id})`}><g transform={`translate(${door[0]} ${door[1]})`}>{outside(door[2], H - door[1], night)}</g></g>
          <rect x={door[0]} y={door[1]} width={door[2]} height={H - door[1]} fill="none" stroke={p.ink} strokeWidth={22} /><rect x={door[0] - 16} y={door[1] - 84} width={door[2] + 32} height={88} fill={d('#dfe6ea')} {...st(8)} />
          {[0, 1, 2].map((i) => <path key={i} d={`M${door[0] - 12} ${door[1] - 62 + i * 22} l${door[2] + 24} 0`} stroke={p.shade} strokeWidth={4} />)}
        </g>}
        <rect x={-700} y={H} width={2500} height={2400} fill={fl} /><path d={`M-700 ${H} L1800 ${H}`} stroke={p.ink} strokeWidth={8} />
        {door && light && <path d={`M${door[0]} ${H + 5} L${door[0] + door[2]} ${H + 5} L${door[0] + door[2] + 560} 2300 L${door[0] + 220} 2300 Z`} fill={mix(fl, '#ffcf70', 0.5 * (1 - night))} />}
        {line > 0 && <g><path d={`M-700 ${H + 190 * line} L1800 ${H + 110 * line}`} stroke={d(p.paper)} strokeWidth={34} /><path d={`M120 ${H + 158 * line} l70 -4 M610 ${H + 152 * line} l40 -2 M860 ${H + 134 * line} l90 -4`} stroke={fl} strokeWidth={24} /></g>}
        {Array.from({length: 12}).map((_, i) => {const x = -260 + hash01(i * 4.1 + seed) * 1600, y = H + 60 + hash01(i * 6.7 + seed) * 760; return <path key={i} d={`M${x} ${y} q50 -10 ${90 + hash01(i) * 90} 4`} stroke={i % 3 === 0 ? mix(fl, p.paper, 0.4) : mix(fl, p.ink, 0.26)} strokeWidth={8} fill="none" strokeLinecap="round" />;})}
      </g>
    );
  };

  /** a steel slat with folded lips and a row of lock buttons. centred, w by h */
  const slat = (x: number, y: number, w: number, h: number, rot: number, o: {row?: 'top' | 'bot' | 'none'; joined?: boolean; k?: number} = {}) => {
    const {row = 'bot', k = 1} = o, n = Math.max(3, Math.round(w / (92 * k)));
    return (
      <g transform={`translate(${x} ${y}) rotate(${rot})`}>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={5} fill={STEEL} {...st(8 * k)} />
        <rect x={-w / 2 + 5 * k} y={-h / 2 + 4 * k} width={w - 10 * k} height={h * 0.16} fill={mix(STEEL, '#ffffff', 0.65)} /><rect x={-w / 2 + 5 * k} y={h / 2 - h * 0.18} width={w - 10 * k} height={h * 0.18 - 4 * k} fill={sh(STEEL, 0.38)} />
        <path d={`M${-w * 0.34} ${-h * 0.06} l${w * 0.2} ${-h * 0.03} M${w * 0.08} ${h * 0.09} l${w * 0.26} ${-h * 0.03}`} stroke={sh(STEEL, 0.35)} strokeWidth={5 * k} strokeLinecap="round" />
        {row !== 'none' && Array.from({length: n}).map((_, i) => <ellipse key={i} cx={-w / 2 + (w * (i + 0.5)) / n} cy={row === 'bot' ? h * 0.27 : -h * 0.24} rx={11 * k} ry={8 * k} fill={sh(STEEL, 0.5)} stroke={p.ink} strokeWidth={4 * k} />)}
      </g>
    );
  };

  /** a big gloved hand. Fingers point up from the palm at x, y. part: under (fingers) goes behind what it holds, over (thumb, heel, sleeve) in front */
  const hand = (x: number, y: number, s: number, rot: number, flip: 1 | -1, part: 'under' | 'over' | 'all', o: {col?: string; sleeve?: string; cuff?: string; curl?: number; point?: boolean; seam?: boolean; arm?: number; thumb?: number} = {}) => {
    const {col = TAN, sleeve = RUST, cuff = col === TAN ? CUFF : col === CGLOVE ? '#e8563c' : mix(col, p.ink, 0.12), curl = 0, point = false, arm = 900, thumb = 0} = o, dk = sh(col, 0.3);
    const F: [number, number, number, number][] = [[-58, -34, -70, -138], [-18, -46, -20, -172], [24, -44, 28, -168], [62, -28, 76, -130]];
    const fold = (i: number) => (point ? (i === 0 ? 0 : 0.62) : curl);
    const fingers = F.map(([a, b, c, d], i) => {const k = 1 - fold(i); return `M${a} ${b} L${lerp(a, c, k)} ${lerp(b, d, k)}`;});
    return (
      <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s * flip} ${s})`} strokeLinecap="round" strokeLinejoin="round" fill="none">
        {part !== 'over' && <g>
          {fingers.map((d, i) => <path key={`a${i}`} d={d} stroke={p.ink} strokeWidth={56} />)}{fingers.map((d, i) => <path key={`b${i}`} d={d} stroke={i > 2 ? dk : col} strokeWidth={42} />)}
          {F.map(([a, b, c, d], i) => {const k = (1 - fold(i)) * 0.55; return k > 0.2 && <path key={`c${i}`} d={`M${lerp(a, c, k) - 13} ${lerp(b, d, k)} q13 7 26 0`} stroke={p.ink} strokeWidth={5} opacity={0.6} />;})}
        </g>}
        {part !== 'under' && <g>
          <path d={`M-10 150 L-6 ${arm}`} stroke={p.ink} strokeWidth={150} strokeLinecap="butt" /><path d={`M-10 150 L-6 ${arm}`} stroke={sleeve} strokeWidth={134} strokeLinecap="butt" /><path d={`M38 160 L42 ${arm}`} stroke={sh(sleeve, 0.35)} strokeWidth={34} strokeLinecap="butt" />
          <path d="M-86 -30 Q-94 40 -70 104 Q-10 128 58 104 Q92 40 90 -26 Q0 -66 -86 -30 Z" fill={col} stroke={p.ink} strokeWidth={8} /><path d="M52 -34 Q74 40 46 104 L58 104 Q92 40 88 -26 Z" fill={dk} />
          <path d={`M-58 56 Q-112 20 ${-124 + thumb * 30} ${-54 - thumb * 20}`} stroke={p.ink} strokeWidth={62} /><path d={`M-58 56 Q-112 20 ${-124 + thumb * 30} ${-54 - thumb * 20}`} stroke={col} strokeWidth={47} />
          <path d="M-52 82 Q-74 62 -88 42" stroke={col} strokeWidth={40} />
          <path d="M-30 -20 q22 -12 46 -2 M-40 40 q40 18 84 2" stroke={p.ink} strokeWidth={5} opacity={0.55} />
          <rect x={-92} y={96} width={170} height={62} rx={14} fill={cuff} stroke={p.ink} strokeWidth={8} /><path d="M-78 112 l142 0" stroke={mix(cuff, p.paper, 0.45)} strokeWidth={6} />
        </g>}
      </g>
    );
  };

  /** a thick shop tablet. children draw in screen space 0..w by 0..h. his: ink case, paper tape. hers: cream case, green tape */
  const tablet = (x: number, y: number, w: number, h: number, rot: number, id: string, screen: React.ReactNode, o: {hers?: boolean; bz?: number; wake?: number} = {}) => {
    const {hers = false, bz = Math.max(18, w * 0.075), wake = 1} = o, cs = hers ? '#e8563c' : mix(p.ink, p.shade, 0.18), W = w + bz * 2, H = h + bz * 2, e = bz * 0.55;
    return (
      <g transform={`translate(${x} ${y}) rotate(${rot})`}>
        <rect x={-W / 2 + e * 1.8} y={-H / 2 + e * 2.2} width={W} height={H} rx={bz * 1.1} fill={rgba(p.ink, 0.28)} />
        <rect x={-W / 2 + e} y={-H / 2 + e} width={W} height={H} rx={bz * 1.1} fill={sh(cs, 0.45)} {...st(7)} /><rect x={-W / 2} y={-H / 2} width={W} height={H} rx={bz * 1.1} fill={cs} {...st(8)} />
        <clipPath id={`hk-tb-${id}`}><rect x={-w / 2} y={-h / 2} width={w} height={h} rx={bz * 0.35} /></clipPath>
        <g clipPath={`url(#hk-tb-${id})`}><rect x={-w / 2} y={-h / 2} width={w} height={h} fill={wake > 0 ? mix('#4a4163', p.paper, clamp01(wake) * 0.93) : '#4a4163'} /><g transform={`translate(${-w / 2} ${-h / 2})`} opacity={clamp01(wake * 2 - 0.6)}>{screen}</g></g>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={bz * 0.35} fill="none" {...st(6)} />
        <g transform={`translate(${W / 2 - bz * 0.7} ${-H / 2 + bz * 0.7}) rotate(42)`}><rect x={-bz * 1.9} y={-bz * 0.75} width={bz * 3.8} height={bz * 1.4} fill={hers ? p.accent2 : p.paper} {...st(5)} /><path d={`M${-bz * 1.1} ${-bz * 0.7} l${bz * 0.3} ${bz * 1.3}`} stroke={p.ink} strokeWidth={3} opacity={0.5} /></g>
        <path d={`M${-W / 2 + bz * 0.5} ${H / 2 - bz * 2.4} l${bz * 0.5} ${bz * 0.9} M${-W * 0.1} ${H / 2 - bz * 0.5} l${W * 0.14} 0`} stroke={hers ? mix(cs, p.ink, 0.45) : mix(cs, p.paper, 0.5)} strokeWidth={5} strokeLinecap="round" />
      </g>
    );
  };

  /** one picture his camera took. 0 apart, 1 lined up, 2 palm hit, 3 locked and turned, 4 fingertip on the seam. violet on paper, 0..w by 0..h */
  const pic = (w: number, h: number, kind: number, id: string, ink = false) => {
    const V = ink ? p.ink : p.accent, lt = mix(V, p.paper, ink ? 1 : 0.8), k = h / 300, hc = ink ? p.paper : mix(V, p.paper, 0.45), sl = ink ? p.paper : mix(V, p.paper, 0.22), cx = w / 2, cy = h / 2;
    const blade = (x: number, y: number, r: number) => <rect x={-150 * k} y={-34 * k} width={300 * k} height={68 * k} rx={4} transform={`translate(${x} ${y}) rotate(${r})`} fill={mix(lt, '#ffffff', 0.55)} stroke={V} strokeWidth={8 * k} />;
    const hd = (x: number, y: number, r: number, f: 1 | -1, pt: 'under' | 'over' | 'all', point = false, curl = 0) => (
      <g transform={`translate(${x} ${y}) rotate(${r}) scale(${0.72 * k * f} ${0.72 * k})`} strokeLinecap="round" strokeLinejoin="round" fill="none">
        {pt !== 'over' && [[-58, -34, -70, -138], [-18, -46, -20, -172], [24, -44, 28, -168], [62, -28, 76, -130]].map(([a, b, c, d], i) => {const q = 1 - (point ? (i ? 0.62 : 0) : curl); return <g key={i}><path d={`M${a} ${b} L${lerp(a, c, q)} ${lerp(b, d, q)}`} stroke={V} strokeWidth={58} /><path d={`M${a} ${b} L${lerp(a, c, q)} ${lerp(b, d, q)}`} stroke={hc} strokeWidth={38} /></g>;})}
        {pt !== 'under' && <g><path d="M-10 110 L-6 700" stroke={V} strokeWidth={150} strokeLinecap="butt" /><path d="M-10 110 L-6 700" stroke={sl} strokeWidth={126} strokeLinecap="butt" /><path d="M-86 -30 Q-94 40 -70 104 Q-10 128 58 104 Q92 40 90 -26 Q0 -66 -86 -30 Z" fill={hc} stroke={V} strokeWidth={11} /><path d="M-58 56 Q-112 20 -124 -54" stroke={V} strokeWidth={62} /><path d="M-58 56 Q-112 20 -124 -54" stroke={hc} strokeWidth={42} /><path d="M-52 82 Q-74 62 -88 42" stroke={hc} strokeWidth={36} /></g>}
      </g>
    );
    return (
      <g><clipPath id={`hk-pic-${id}`}><rect x={0} y={0} width={w} height={h} /></clipPath>
        <g clipPath={`url(#hk-pic-${id})`}><rect width={w} height={h} fill={lt} />
          {!ink && <path d={`M0 ${h * 0.8} L${w} ${h * 0.7}`} stroke={mix(V, p.paper, 0.6)} strokeWidth={7 * k} />}
          {kind === 0 && <g>{hd(cx - 132 * k, cy + 70 * k, 52, 1, 'under')}{hd(cx + 132 * k, cy + 74 * k, -52, -1, 'under')}{blade(cx - 24 * k, cy - 62 * k, -9)}{blade(cx + 22 * k, cy + 34 * k, 7)}{hd(cx - 150 * k, cy + 86 * k, 52, 1, 'over')}{hd(cx + 150 * k, cy + 90 * k, -52, -1, 'over')}</g>}
          {kind === 1 && <g>{hd(cx - 130 * k, cy + 50 * k, 58, 1, 'under')}{blade(cx, cy - 34 * k, -3)}{blade(cx, cy + 32 * k, -3)}{hd(cx - 160 * k, cy + 66 * k, 58, 1, 'over')}</g>}
          {kind === 2 && <g>{blade(cx - 30 * k, cy + 10 * k, -4)}{blade(cx - 28 * k, cy + 74 * k, -4)}{hd(cx + 84 * k, cy - 10 * k, -104, 1, 'all')}<path d={`M${cx - 70 * k} ${cy - 60 * k} l${-34 * k} ${-34 * k} M${cx - 20 * k} ${cy - 78 * k} l${-6 * k} ${-46 * k} M${cx - 100 * k} ${cy - 20 * k} l${-46 * k} ${-8 * k}`} stroke={V} strokeWidth={10 * k} strokeLinecap="round" /></g>}
          {kind === 3 && <g>{hd(cx + 90 * k, cy + 60 * k, -40, -1, 'under')}{blade(cx - 20 * k, cy - 20 * k, -34)}{blade(cx + 18 * k, cy + 34 * k, -34)}{hd(cx + 112 * k, cy + 84 * k, -40, -1, 'over')}</g>}
          {kind === 5 && <g>{blade(cx - 50 * k, cy - 44 * k, 0)}{blade(cx - 50 * k, cy + 28 * k, 0)}{hd(cx + 178 * k, cy + 66 * k, -8, 1, 'all')}<path d={`M${cx + 60 * k} ${cy - 96 * k} l${-60 * k} 0 M${cx + 60 * k} ${cy + 82 * k} l${-60 * k} 0`} stroke={V} strokeWidth={10 * k} strokeLinecap="round" /></g>}
          {kind === 4 && <g>{blade(cx, cy - 44 * k, 4)}{blade(cx, cy + 22 * k, 4)}{hd(cx + 60 * k, cy + 130 * k, -28, 1, 'all', true)}</g>}
        </g>
        <rect width={w} height={h} fill="none" stroke={p.ink} strokeWidth={Math.max(4, 6 * k)} />
      </g>
    );
  };
  /** a picture with its paper edge and shadow, centred */
  const card = (x: number, y: number, w: number, h: number, rot: number, kind: number, id: string, o: {ink?: boolean; k?: number} = {}) => {
    const m = Math.max(8, w * 0.045);
    return (
      <g key={id} transform={`translate(${x} ${y}) rotate(${rot}) scale(${o.k ?? 1})`}>
        <rect x={-w / 2 - m + 9} y={-h / 2 - m + 12} width={w + 2 * m} height={h + 2 * m} fill={rgba(p.ink, 0.28)} /><rect x={-w / 2 - m} y={-h / 2 - m} width={w + 2 * m} height={h + 2 * m} rx={4} fill={p.paper} {...st(6)} />
        <g transform={`translate(${-w / 2} ${-h / 2})`}>{pic(w, h, kind, id, o.ink)}</g>
      </g>
    );
  };

  /** the blue button-lock machine: bed, a row of rolls, a drive box. About 900 wide, base at y */
  const machine = (x: number, y: number, s: number, roll: number) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {shadow(0, 0, 440)}
      <path d="M-380 -6 L-350 -210 L-290 -210 L-300 -6 Z M300 -6 L290 -210 L350 -210 L380 -6 Z" fill={sh(BLUE, 0.45)} {...st(8)} />
      <rect x={-430} y={-330} width={860} height={140} rx={12} fill={BLUE} {...st(10)} /><rect x={-424} y={-232} width={848} height={40} fill={sh(BLUE, 0.4)} /><path d="M-400 -306 l240 0" stroke={mix(BLUE, '#ffffff', 0.55)} strokeWidth={10} strokeLinecap="round" />
      <rect x={-470} y={-362} width={940} height={36} rx={6} fill={mix(STEEL, p.shade, 0.15)} {...st(8)} />
      {[-1, 0, 1, 2, 3].map((i) => <g key={i} transform={`translate(${-60 + i * 104} -392)`}><circle r={44} fill={mix(STEEL, p.shade, 0.2)} {...st(8)} /><g transform={`rotate(${roll * (i % 2 ? -1 : 1)})`}><path d="M-30 0 L30 0 M0 -30 L0 30" stroke={p.ink} strokeWidth={7} /></g><circle r={11} fill={p.ink} /></g>)}
      <path d="M-180 -470 L330 -470 L330 -540 Q330 -566 300 -566 L-150 -566 Q-180 -566 -180 -540 Z" fill={BLUE} {...st(10)} /><path d="M-176 -486 L326 -486" stroke={sh(BLUE, 0.4)} strokeWidth={22} /><path d="M-184 -470 L-184 -350 M334 -470 L334 -350" stroke={p.ink} strokeWidth={34} /><path d="M-184 -470 L-184 -350 M334 -470 L334 -350" stroke={sh(BLUE, 0.25)} strokeWidth={18} />
      <path d="M60 -540 l120 0" stroke={sh(BLUE, 0.5)} strokeWidth={9} strokeLinecap="round" /><path d="M-396 -286 l60 6 l-20 22 M210 -270 l90 -4" stroke={mix(BLUE, STEEL, 0.75)} strokeWidth={8} fill="none" strokeLinecap="round" />
    </g>
  );

  /** the cream spot welder, side on: a column with two long arms reaching left and copper tips. close 0..1. base at y */
  const welder = (x: number, y: number, s: number, close: number, glow = 0) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {shadow(20, 0, 210)}
      <path d="M-60 0 L-60 -900 Q-60 -940 -20 -940 L170 -940 Q210 -940 210 -900 L210 0 Z" fill={CREAM} {...st(11)} /><path d="M130 -934 L204 -934 L204 -6 L130 -6 Z" fill={sh(CREAM, 0.32)} />
      <path d="M-96 0 L246 0 L246 -46 L-96 -46 Z" fill={sh(CREAM, 0.5)} {...st(9)} />
      <g transform={`rotate(${lerp(7, 0, close)} 20 -780)`}><path d="M10 -826 L-330 -800 L-330 -746 L10 -730 Z" fill={mix(CREAM, p.paper, 0.4)} {...st(10)} /><path d="M-310 -748 L-310 -662 L-286 -628 L-262 -662 L-262 -748 Z" fill={COPPER} {...st(8)} /></g>
      <path d="M10 -520 L-330 -520 L-330 -466 L10 -430 Z" fill={sh(CREAM, 0.2)} {...st(10)} /><path d="M-310 -518 L-310 -580 L-286 -612 L-262 -580 L-262 -518 Z" fill={COPPER} {...st(8)} />
      <path d="M-60 -160 L-190 -40 L-232 -40" fill="none" stroke={p.ink} strokeWidth={30} strokeLinejoin="round" /><path d="M-60 -160 L-190 -40 L-232 -40" fill="none" stroke={sh(STEEL, 0.4)} strokeWidth={14} strokeLinejoin="round" />
      <rect x={-20} y={-700} width={130} height={170} rx={10} fill={sh(STEEL, 0.3)} {...st(8)} /><circle cx={44} cy={-584} r={26} fill="#d8432f" {...st(8)} /><path d="M6 -672 l78 0 M6 -646 l48 0" stroke={p.ink} strokeWidth={8} strokeLinecap="round" />
      <path d="M-30 -330 q26 -10 60 6 M100 -220 l40 -10" stroke={mix(CREAM, p.ink, 0.4)} strokeWidth={6} fill="none" />{glow > 0 && <circle cx={-286} cy={-620} r={60 * glow} fill="#ffffff" stroke="#ffd23c" strokeWidth={18} />}
    </g>
  );

  /** odd duct parts, no two alike. centred, about 200 across at s 1 */
  const duct = (x: number, y: number, s: number, kind: number, rot = 0, key0: React.Key = 0, tint = STEEL) => {
    const key = `${key0}-${kind}-${s}`;  // siblings must never share a key, or React leaves one behind at the cut
    const a = tint, b = sh(tint, 0.36), c = mix(tint, '#ffffff', 0.6), S = st(7);
    return (
      <g key={key} transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
        {kind % 18 === 0 && <g><path d="M-90 -50 L50 -50 L50 80 L-90 80 Z" fill={a} {...S} /><path d="M50 -50 L92 -86 L92 40 L50 80 Z" fill={b} {...S} /><path d="M-90 -50 L-48 -86 L92 -86 L50 -50 Z" fill={c} {...S} /></g>}
        {kind % 18 === 1 && <g><path d="M-90 90 L-90 10 Q-90 -90 20 -90 L90 -90 L90 -10 L30 -10 Q0 -10 0 20 L0 90 Z" fill={a} {...S} /><path d="M-60 90 L-60 14 Q-58 -58 22 -62 L90 -62" fill="none" stroke={b} strokeWidth={12} /><path d="M-102 74 l114 0 M74 -102 l0 104" stroke={p.ink} strokeWidth={13} strokeLinecap="round" /></g>}
        {kind % 18 === 2 && <g><path d="M-96 90 L96 90 L52 -40 L-52 -40 Z" fill={a} {...S} /><path d="M20 90 L96 90 L52 -40 L16 -40 Z" fill={b} /><path d="M-52 -40 L-52 -92 L52 -92 L52 -40 Z" fill={c} {...S} /><path d="M-96 90 L96 90 L52 -40 L-52 -40 Z" fill="none" {...S} /></g>}
        {kind % 18 === 3 && <g><path d="M-28 90 L-28 10 L-92 -70 L-46 -100 L0 -40 L46 -100 L92 -70 L28 10 L28 90 Z" fill={a} {...S} /><path d="M4 90 L4 6 L70 -84 L92 -70 L28 10 L28 90 Z" fill={b} /><path d="M-40 60 l80 0" stroke={p.ink} strokeWidth={12} strokeLinecap="round" /></g>}
        {kind % 18 === 4 && <g><rect x={-94} y={-84} width={188} height={168} fill={b} {...S} />{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M-80 ${-62 + i * 31} l160 0 l-8 17 l-144 0 Z`} fill={i % 2 ? c : a} {...st(5)} />)}</g>}
        {kind % 18 === 5 && <g><circle r={94} fill={a} {...S} /><circle r={62} fill={b} {...S} /><path d="M-62 0 A62 62 0 0 1 62 0 Z" fill={mix(p.ink, p.shade, 0.4)} />{[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={Math.cos(i * 1.047) * 79} cy={Math.sin(i * 1.047) * 79} r={6} fill={p.ink} />)}</g>}
        {kind % 18 === 6 && <g><path d="M-98 -34 L-20 -34 L20 34 L98 34 L98 96 L-6 96 L-46 30 L-98 30 Z" fill={a} {...S} /><path d="M-98 10 L-34 10 L6 76 L98 76 L98 96 L-6 96 L-46 30 L-98 30 Z" fill={b} /></g>}
        {kind % 18 === 7 && <g><path d="M-96 -20 L96 -20 L96 50 L34 50 L34 98 L-34 98 L-34 50 L-96 50 Z" fill={a} {...S} /><path d="M-96 26 L96 26 L96 50 L34 50 L34 98 L6 98 L6 50 L-96 50 Z" fill={b} /><path d="M-74 -34 l0 98 M74 -34 l0 98" stroke={p.ink} strokeWidth={12} strokeLinecap="round" /></g>}
        {kind % 18 === 8 && <g><path d="M-40 -96 L40 -96 L98 80 L-98 80 Z" fill={a} {...S} /><path d="M10 -96 L40 -96 L98 80 L30 80 Z" fill={b} /><ellipse cx={0} cy={80} rx={98} ry={20} fill={mix(p.ink, p.shade, 0.35)} {...S} /></g>}
        {kind % 18 === 9 && <g><rect x={-70} y={-96} width={140} height={192} rx={8} fill={a} {...S} /><g transform="rotate(-28)"><rect x={-84} y={-13} width={168} height={26} rx={12} fill={c} {...S} /></g><path d="M70 0 L112 0 L112 -40" stroke={p.ink} strokeWidth={13} fill="none" strokeLinecap="round" /></g>}
        {kind % 18 === 10 && <g>{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={-96 + i * 39} y={-52 - (i % 2) * 8} width={38} height={110 + (i % 2) * 16} rx={9} fill={i % 2 ? a : b} {...st(6)} />)}</g>}
        {kind % 18 === 11 && <g><path d="M0 -98 L90 -30 L56 86 L-56 86 L-90 -30 Z" fill={a} {...S} /><path d="M0 -58 L54 -16 L34 52 L-34 52 L-54 -16 Z" fill={mix(p.ink, p.shade, 0.35)} {...S} /></g>}
        {kind % 18 === 12 && <g><rect x={-104} y={-40} width={208} height={80} rx={6} fill={a} {...S} />{[-70, -30, 10, 50].map((q) => <path key={q} d={`M${q} -40 l30 80`} stroke={p.ink} strokeWidth={8} />)}<ellipse cx={104} cy={0} rx={18} ry={40} fill={mix(p.ink, p.shade, 0.35)} {...S} /></g>}
        {kind % 18 === 13 && <g><rect x={-94} y={-94} width={188} height={188} fill={c} {...S} /><rect x={-64} y={-64} width={128} height={128} fill={a} {...S} /><rect x={-34} y={-34} width={68} height={68} fill={b} {...S} /><path d="M-94 -94 L-34 -34 M94 -94 L34 -34 M-94 94 L-34 34 M94 94 L34 34" stroke={p.ink} strokeWidth={6} /></g>}
        {kind % 18 === 14 && <g><path d="M-86 96 A172 172 0 0 1 86 -76 L86 -16 A112 112 0 0 0 -26 96 Z" fill={a} {...S} /><path d="M-78 44 L-16 62 M-46 -16 L8 24 M8 -60 L34 -4" stroke={p.ink} strokeWidth={8} /></g>}
        {kind % 18 === 15 && <g><circle cx={-16} cy={8} r={76} fill={a} {...S} /><path d="M-16 -68 L98 -68 L98 -8 L58 -8" fill={c} {...S} /><circle cx={-16} cy={8} r={38} fill={mix(p.ink, p.shade, 0.35)} {...S} />{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M-16 8 L${-16 + Math.cos(i * 1.05) * 34} ${8 + Math.sin(i * 1.05) * 34}`} stroke={c} strokeWidth={8} />)}</g>}
        {kind % 18 === 16 && <g><path d="M-18 -98 L18 -98 L18 -10 L88 70 L60 96 L0 28 L-60 96 L-88 70 L-18 -10 Z" fill={a} {...S} /><path d="M18 -10 L88 70 L74 83 L4 2 L4 -98 L18 -98 Z" fill={b} /><path d="M-30 -78 l60 0" stroke={p.ink} strokeWidth={12} /></g>}
        {kind % 18 === 17 && <g>{[0, 1, 2].map((i) => <path key={i} d={`M-96 ${-62 + i * 56} Q-48 ${-92 + i * 56} 0 ${-62 + i * 56} T96 ${-62 + i * 56} L96 ${-28 + i * 56} Q48 ${2 + i * 56} 0 ${-28 + i * 56} T-96 ${-28 + i * 56} Z`} fill={i % 2 ? b : a} {...st(6)} />)}</g>}
      </g>
    );
  };

  /** a louver: a frame and angled slats. ang per slat, -1 none. centred w by h */
  const louver = (x: number, y: number, w: number, h: number, ang: number[], rot = 0) => {
    const n = ang.length, g = (h - 40) / n;
    return (
      <g transform={`translate(${x} ${y}) rotate(${rot})`}>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={mix(p.ink, p.shade, 0.45)} {...st(8)} />
        {ang.map((a, i) => {if (a < 0) return null; const yy = -h / 2 + 22 + g * (i + 0.5), o = g * 0.42 * a; return <g key={i}><path d={`M${-w / 2 + 20} ${yy - o} L${w / 2 - 20} ${yy - o} L${w / 2 - 34} ${yy + o + 5} L${-w / 2 + 34} ${yy + o + 5} Z`} fill={i % 2 ? STEEL : mix(STEEL, '#ffffff', 0.3)} {...st(5)} /><path d={`M${-w / 2 + 36} ${yy + o - 3} L${w / 2 - 36} ${yy + o - 3}`} stroke={sh(STEEL, 0.45)} strokeWidth={6} /></g>;})}
        <path d={`M${-w / 2 + 2} ${-h / 2 + 2} L${w / 2 - 2} ${-h / 2 + 2} L${w / 2 - 2} ${h / 2 - 2} L${-w / 2 + 2} ${h / 2 - 2} Z`} fill="none" stroke={p.ink} strokeWidth={36} strokeLinejoin="miter" /><path d={`M${-w / 2 + 2} ${-h / 2 + 2} L${w / 2 - 2} ${-h / 2 + 2} L${w / 2 - 2} ${h / 2 - 2} L${-w / 2 + 2} ${h / 2 - 2} Z`} fill="none" stroke={STEEL} strokeWidth={20} />
      </g>
    );
  };

  /** a workbench across the frame. top edge at y */
  const bench = (y: number, o: {x0?: number; x1?: number; col?: string; depth?: number; seed?: number; stuff?: boolean; front?: 'panel' | 'shelf' | 'drawers' | 'cartons' | 'lockers'} = {}) => {
    const {front = 'shelf', x0 = -400, x1 = 1480, col = '#b9774a', depth = 90, seed = 1, stuff = true} = o, W = x1 - x0;
    return (
      <g>
        <path d={`M${x0 + 40} ${y + depth} L${x0 + 40} 2200 M${x1 - 40} ${y + depth} L${x1 - 40} 2200`} stroke={p.ink} strokeWidth={60} /><rect x={x0 + 30} y={y + depth} width={W - 60} height={1200} fill={mix(p.shade, p.ink, 0.42)} />
        <rect x={x0 + 30} y={y + depth + 420} width={W - 60} height={40} fill={sh(col, 0.4)} {...st(7)} />
        {front === 'drawers' && Array.from({length: Math.ceil(W / 330)}).map((_, i) => [0, 1, 2, 3].map((j) => <g key={`${i}-${j}`}><rect x={x0 + 44 + i * 330} y={y + depth + 14 + j * 190} width={312} height={174} rx={10} fill={mix('#2f9aa3', p.shade, j * 0.07)} {...st(8)} /><path d={`M${x0 + 140 + i * 330} ${y + depth + 64 + j * 190} l120 0`} stroke={p.ink} strokeWidth={26} strokeLinecap="round" /><path d={`M${x0 + 144 + i * 330} ${y + depth + 62 + j * 190} l112 0`} stroke={STEEL} strokeWidth={13} strokeLinecap="round" /><path d={`M${x0 + 70 + i * 330} ${y + depth + 150 + j * 190} l${40 + hash01(i * 3 + j) * 60} -6`} stroke={mix('#2f9aa3', p.paper, 0.5)} strokeWidth={6} strokeLinecap="round" /></g>))}
        {front === 'panel' && <g><rect x={x0 + 30} y={y + depth} width={W - 60} height={1200} fill={sh(col, 0.22)} {...st(9)} />{Array.from({length: Math.ceil(W / 460)}).map((_, i) => <path key={`p${i}`} d={`M${x0 + 90 + i * 460} ${y + depth + 70} l380 0 l0 700 l-380 0 Z`} fill="none" stroke={sh(col, 0.5)} strokeWidth={9} />)}</g>}
        {front === 'lockers' && Array.from({length: Math.ceil(W / 300)}).map((_, i) => <g key={`l${i}`}><rect x={x0 + 40 + i * 300} y={y + depth + 10} width={290} height={760} rx={8} fill={mix(BLUE, p.shade, (i % 2) * 0.16)} {...st(9)} />{[0, 1, 2, 3].map((j) => <path key={j} d={`M${x0 + 96 + i * 300} ${y + depth + 66 + j * 30} l178 0`} stroke={p.ink} strokeWidth={9} strokeLinecap="round" />)}<rect x={x0 + 262 + i * 300} y={y + depth + 260} width={28} height={92} rx={12} fill={WALL} {...st(7)} /><path d={`M${x0 + 90 + i * 300} ${y + depth + 420 + hash01(i) * 80} q60 -14 110 8`} stroke={mix(BLUE, p.paper, 0.5)} strokeWidth={7} fill="none" strokeLinecap="round" /></g>)}
        {front === 'cartons' && Array.from({length: Math.ceil(W / 350)}).map((_, i) => <g key={`c${i}`}>{[0, 1].map((j) => {const cx = x0 + 60 + i * 350 + (j ? 40 : 0), cy = y + depth + 60 + j * 330 + hash01(i + j) * 24; return <g key={j}><rect x={cx} y={cy} width={318} height={296} fill={mix('#d9a066', p.shade, 0.05 + hash01(i * 2 + j) * 0.12)} {...st(9)} /><path d={`M${cx} ${cy + 74} l318 0 M${cx + 159} ${cy} l0 74`} stroke={p.ink} strokeWidth={6} /><rect x={cx + 128} y={cy + 4} width={62} height={104} fill={mix('#d9a066', p.paper, 0.5)} stroke={p.ink} strokeWidth={5} />{duct(cx + 86, cy + 200, 0.5, i * 3 + j)}</g>;})}</g>)}
        {stuff && front === 'shelf' && Array.from({length: Math.floor(W / 250)}).map((_, i) => duct(x0 + 190 + i * 250, y + depth + 316 + hash01(i + seed) * 20, 0.98, Math.floor(hash01(i * 3.1 + seed) * 12), (hash01(i + seed * 2) - 0.5) * 14, i))}
        {stuff && front === 'shelf' && Array.from({length: Math.floor(W / 210)}).map((_, i) => duct(x0 + 130 + i * 210, y + depth + 590 + hash01(i * 2 + seed) * 16, 0.86, Math.floor(hash01(i * 5.7 + seed * 3) * 18), (hash01(i * 3 + seed) - 0.5) * 16, `lo${i}`, i % 4 === 1 ? '#e2705a' : i % 4 === 3 ? '#8fa3b8' : STEEL))}
        <path d={`M${x0} ${y} L${x1} ${y} L${x1} ${y + depth} L${x0} ${y + depth} Z`} fill={col} {...st(9)} /><path d={`M${x0 + 6} ${y + depth - 26} L${x1 - 6} ${y + depth - 26} L${x1 - 6} ${y + depth - 5} L${x0 + 6} ${y + depth - 5} Z`} fill={sh(col, 0.38)} />
        {Array.from({length: Math.floor(W / 190)}).map((_, i) => <path key={`s${i}`} d={`M${x0 + 60 + i * 190 + hash01(i + seed) * 60} ${y + 20 + hash01(i * 2 + seed) * 26} l${50 + hash01(i * 7) * 70} 3`} stroke={i % 2 ? mix(col, p.paper, 0.5) : mix(col, p.ink, 0.35)} strokeWidth={6} strokeLinecap="round" />)}
      </g>
    );
  };
  const stool = (x: number, y: number, h: number, w = 230) => (
    <g>{shadow(x, y + h, w * 0.6)}<path d={`M${x - w * 0.32} ${y} L${x - w * 0.46} ${y + h} M${x + w * 0.32} ${y} L${x + w * 0.46} ${y + h} M${x - w * 0.4} ${y + h * 0.62} L${x + w * 0.4} ${y + h * 0.62}`} stroke={p.ink} strokeWidth={30} strokeLinecap="round" /><path d={`M${x - w * 0.32} ${y} L${x - w * 0.46} ${y + h} M${x + w * 0.32} ${y} L${x + w * 0.46} ${y + h} M${x - w * 0.4} ${y + h * 0.62} L${x + w * 0.4} ${y + h * 0.62}`} stroke={sh(BLUE, 0.25)} strokeWidth={15} strokeLinecap="round" /><rect x={x - w / 2} y={y - 16} width={w} height={36} rx={14} fill="#b9774a" {...st(8)} /></g>
  );
  /** the violet camera strap on a head: call with the actor. drop lifts it off the head in head units */
  const headcam = (r: {head: [number, number]; dir: number; sc: number; lean: number; hh: number}, drop = 0, tilt = 0) => (
    <g transform={`translate(${r.head[0]} ${r.head[1]}) rotate(${r.lean + tilt}) scale(${r.sc * r.dir} ${r.sc}) translate(0 ${-drop})`} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d="M-39 -10 Q0 -30 41 -20" stroke={p.ink} strokeWidth={17} /><path d="M-39 -10 Q0 -30 41 -20" stroke={p.accent} strokeWidth={12} /><path d="M-30 -17 Q0 -30 30 -25" stroke={mix(p.accent, p.paper, 0.45)} strokeWidth={2.4} />
      <path d="M4 -46 L10 -27" stroke={p.ink} strokeWidth={13} /><path d="M4 -46 L10 -27" stroke={p.accent} strokeWidth={8.5} />
      <rect x={10} y={-40} width={30} height={22} rx={5} fill={mix(p.ink, p.shade, 0.15)} stroke={p.ink} strokeWidth={3} /><circle cx={30} cy={-29} r={7.6} fill={p.paper} stroke={p.ink} strokeWidth={2.6} /><circle cx={31} cy={-29} r={3.8} fill={p.accent} />
    </g>
  );
  const ticks = (x: number, y: number, r: number, on: number, col = p.ink, n = 8, w = 10) => on > 0 && on < 1 && (
    <g stroke={col} strokeWidth={w} strokeLinecap="round">{Array.from({length: n}).map((_, i) => {const a = (i / n) * Math.PI * 2 + 0.3, r0 = r * (1 + on * 0.35), r1 = r * (1.22 + on * 0.55); return <path key={i} d={`M${x + Math.cos(a) * r0} ${y + Math.sin(a) * r0} L${x + Math.cos(a) * r1} ${y + Math.sin(a) * r1}`} />;})}</g>
  );
  return {st, sh, shadow, oak, outside, room, slat, hand, tablet, pic, card, machine, welder, duct, louver, bench, stool, headcam, ticks};
};
