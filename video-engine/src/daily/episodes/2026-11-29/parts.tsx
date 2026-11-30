import React from 'react';
import {ContactShadow, Glow, clamp01, ease, easeOutBack, lerp} from '../../../look/Kit';
import {light, line, mix, shade} from '../../../look/color';
import {Oak} from '../../../look/regions';
import {FONT} from '../../../lib/type';

/**
 * line-listens-1129 parts: the Brazos County 9-1-1 dispatch room in Bryan and everything in it. Post oak savannah shows
 * through the window (gold grass, lone post oaks), because Brazos County is post oak country. Every drawing is original,
 * lit from the upper left, outlined in its own deep hue, with no sign, badge or logo of any real agency or company.
 */
export const AMBER = '#ffb23e';
export const RED = '#ff4b5c';
export const NAVY = '#26306e';
export const WALL = '#3b4a9a';
export const GOLDG = '#e2b257';
export const MINT = '#5fe0b8';
export const PAPER = '#fff6e4';
export const INK = '#241c4a';

export const after = (since: number, dur: number) => (since < 0 ? 0 : ease(since / dur));
export const pop = (since: number, dur = 0.5, k = 1.7) => (since < 0 ? 0 : easeOutBack(clamp01(since / dur), k));

/** bold text with a deep rim of its own hue */
export const Word: React.FC<{x: number; y: number; t: string; size?: number; c?: string; anchor?: 'start' | 'middle' | 'end'; op?: number;
  rot?: number}> = ({x, y, t, size = 48, c = '#fff6e6', anchor = 'middle', op = 1, rot = 0}) => (
  <g opacity={op} transform={`rotate(${rot} ${x} ${y})`}>
    <text x={x} y={y} textAnchor={anchor} fontFamily={FONT.body} fontWeight={900} fontSize={size} fill={line(c)} stroke={line(c)}
      strokeWidth={size * 0.18} strokeLinejoin="round">{t}</text>
    <text x={x} y={y} textAnchor={anchor} fontFamily={FONT.body} fontWeight={900} fontSize={size} fill={c}>{t}</text>
  </g>
);

export const Ink: React.FC<{x: number; y: number; t: string; size?: number; c?: string; anchor?: 'start' | 'middle' | 'end'; op?: number}> = ({
  x, y, t, size = 40, c = INK, anchor = 'start', op = 1}) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily={FONT.body} fontWeight={800} fontSize={size} fill={c} opacity={op}>{t}</text>
);

/** a lit rounded panel */
export const Panel: React.FC<{x: number; y: number; w: number; h: number; r?: number; c: string; sw?: number; op?: number}> = ({
  x, y, w, h, r = 28, c, sw = 7, op = 1}) => (
  <g opacity={op}>
    <rect x={x} y={y + 8} width={w} height={h} rx={r} fill={shade(c, 0.45)} opacity={0.5} />
    <rect x={x} y={y} width={w} height={h} rx={r} fill={shade(c, 0.22)} stroke={line(c)} strokeWidth={sw} />
    <rect x={x + sw} y={y + sw * 0.7} width={w - sw * 2.6} height={h - sw * 2.4} rx={Math.max(6, r - sw)} fill={c} />
    <rect x={x + w * 0.07} y={y + Math.min(18, h * 0.12)} width={w * 0.46} height={Math.max(5, Math.min(12, h * 0.05))} rx={6} fill={light(c, 0.6)} opacity={0.7} />
  </g>
);

/**
 * THE ROOM. A night-blue dispatch room: a wall in violet blue, a long window onto the post oak savannah (gold grass,
 * lone post oaks, a soft evening sky), a row of glowing consoles at the back and a dark carpet from `floor`.
 */
export const DispatchRoom: React.FC<{frame: number; win?: {x: number; y: number; w: number; h: number}; floor?: number; back?: boolean;
  dusk?: number; wall?: string}> = ({frame, win = {x: 120, y: 200, w: 840, h: 460}, floor = 1380, back = true, dusk = 0, wall = WALL}) => {
  const {x, y, w, h} = win;
  const skyTop = mix('#5e8fe6', '#3a3f8e', dusk), skyLow = mix('#ffd9a0', '#f39a7a', dusk);
  const oaks = [[0.12, 0.78, 0.5, 2], [0.36, 0.74, 0.34, 5], [0.62, 0.8, 0.58, 8], [0.86, 0.75, 0.38, 11]];
  return (
    <g>
      <defs>
        <linearGradient id={`ll-wall-${wall.slice(1)}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={light(wall, 0.1)} /><stop offset="100%" stopColor={shade(wall, 0.3)} /></linearGradient>
        <linearGradient id="ll-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={skyTop} /><stop offset="100%" stopColor={skyLow} /></linearGradient>
        <linearGradient id="ll-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2c2a62" /><stop offset="100%" stopColor="#1b1a44" /></linearGradient>
        <linearGradient id="ll-grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={light(GOLDG, 0.15)} /><stop offset="100%" stopColor={shade(GOLDG, 0.2)} /></linearGradient>
      </defs>
      <rect x={x} y={y} width={w} height={h} fill="url(#ll-sky)" />
      <circle cx={x + w * 0.8} cy={y + h * 0.36} r={46} fill="#fff1c4" opacity={0.9} />
      {[0.2, 0.55].map((u, i) => <ellipse key={i} cx={x + w * u + Math.sin(frame / 80 + i) * 12} cy={y + h * (0.16 + i * 0.07)} rx={w * 0.1} ry={h * 0.035} fill="#ffffff" opacity={0.6} />)}
      {/* low rolling savannah, paler and bluer far off */}
      <path d={`M${x} ${y + h * 0.66} Q${x + w * 0.3} ${y + h * 0.6} ${x + w * 0.55} ${y + h * 0.65} T${x + w} ${y + h * 0.62} L${x + w} ${y + h} L${x} ${y + h} Z`} fill={mix(GOLDG, '#b9b3e0', 0.45)} />
      <path d={`M${x} ${y + h * 0.76} Q${x + w * 0.4} ${y + h * 0.7} ${x + w} ${y + h * 0.75} L${x + w} ${y + h} L${x} ${y + h} Z`} fill="url(#ll-grass)" />
      {oaks.map(([u, v, s, seed], i) => <Oak key={i} x={x + u * w} y={y + h * v} s={s * (h / 460)} depth={i % 2 ? 0.45 : 0.2} seed={seed} frame={frame} color="#5f8a3a" />)}
      {Array.from({length: 18}, (_, i) => <path key={i} d={`M${x + 20 + i * w / 18} ${y + h * 0.95} q6 -26 12 0`} stroke={shade(GOLDG, 0.15)} strokeWidth={5} fill="none" strokeLinecap="round" />)}
      {/* the wall with the window cut out */}
      <path d={`M-240 -240 L1320 -240 L1320 2160 L-240 2160 Z M${x + 34} ${y} L${x + w - 34} ${y} Q${x + w} ${y} ${x + w} ${y + 34} L${x + w} ${y + h - 34} Q${x + w} ${y + h} ${x + w - 34} ${y + h} L${x + 34} ${y + h} Q${x} ${y + h} ${x} ${y + h - 34} L${x} ${y + 34} Q${x} ${y} ${x + 34} ${y} Z`}
        fill={`url(#ll-wall-${wall.slice(1)})`} fillRule="evenodd" />
      <rect x={x - 12} y={y - 12} width={w + 24} height={h + 24} rx={44} fill="none" stroke="#cdd3f2" strokeWidth={20} />
      {[1, 2].map((k) => <rect key={k} x={x + (w * k) / 3 - 6} y={y} width={12} height={h} fill="#cdd3f2" />)}
      {/* a wall clock and a big status screen, no logos */}
      {back && <g>
        <circle cx={1000} cy={140} r={0} />
        <rect x={-240} y={floor - 300} width={1560} height={300} fill={shade(WALL, 0.42)} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <g key={i} transform={`translate(${-60 + i * 240} ${floor - 250})`}>
            <rect x={0} y={0} width={190} height={120} rx={18} fill="#1c1d4a" stroke="#4b55a8" strokeWidth={5} />
            <rect x={12} y={12} width={166} height={96} rx={10} fill={mix('#3ac0d0', '#2a2f7a', 0.4 + 0.2 * Math.sin(frame / 20 + i))} />
            <circle cx={170} cy={-14} r={10} fill={i % 3 === 1 ? RED : AMBER} opacity={0.55 + 0.45 * Math.sin(frame / 6 + i * 1.7)} />
          </g>))}
      </g>}
      <rect x={-240} y={floor} width={1560} height={2160 - floor} fill="url(#ll-floor)" />
      <Glow x={260} y={260} r={620} color="#9fb2ff" opacity={0.22} />
    </g>
  );
};

export type LampState = 'amber' | 'red' | 'off' | 'green';
const lampColor = (s: LampState) => (s === 'red' ? RED : s === 'amber' ? AMBER : s === 'green' ? MINT : '#4a4f7e');

/** a row of round line lamps on a lit strip; `blink` makes the lit ones pulse, `big` index swells one */
export const LampRow: React.FC<{x: number; y: number; s?: number; frame: number; lamps: LampState[]; big?: number; swell?: number;
  offsets?: Array<{dx: number; dy: number; sc?: number}>}> = ({x, y, s = 1, frame, lamps, big = -1, swell = 0, offsets}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-300} y={-62} width={600} height={124} rx={62} fill="#1d1f4f" stroke="#5a64b8" strokeWidth={7} />
    <rect x={-284} y={-50} width={568} height={22} rx={11} fill="#ffffff" opacity={0.08} />
    {lamps.map((st, i) => {
      const c = lampColor(st);
      const o = offsets?.[i] ?? {dx: 0, dy: 0, sc: 1};
      const pulse = st === 'off' ? 0 : 0.6 + 0.4 * Math.sin(frame / (st === 'red' ? 3 : 5) + i * 1.3);
      const sc = (o.sc ?? 1) * (i === big ? 1 + swell * 0.5 : 1);
      return (
        <g key={i} transform={`translate(${-224 + i * 112 + o.dx} ${o.dy}) scale(${sc})`}>
          {st !== 'off' && <circle r={70} fill={c} opacity={0.22 * pulse} />}
          <circle r={40} fill={shade(c, 0.35)} stroke={line(c)} strokeWidth={6} />
          <circle r={32} fill={st === 'off' ? c : mix(c, '#ffffff', 0.15 * pulse)} />
          <ellipse cx={-11} cy={-13} rx={11} ry={7} fill="#ffffff" opacity={st === 'off' ? 0.2 : 0.7} />
        </g>
      );
    })}
  </g>
);

/** the console desk front, a dark navy desk with a lit edge from x0 to x1 at y */
export const Desk: React.FC<{y: number; x0?: number; x1?: number; props?: boolean}> = ({y, x0 = -240, x1 = 1320, props = true}) => (
  <g>
    <defs>
      <linearGradient id="ll-desktop-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5560b8" /><stop offset="100%" stopColor="#2e3274" /></linearGradient>
    </defs>
    <rect x={x0} y={y} width={x1 - x0} height={2160 - y} fill="url(#ll-desktop-grad)" />
    <rect x={x0} y={y + 40} width={x1 - x0} height={10} fill="#ffffff" opacity={0.06} />
    {props && x1 - x0 > 900 && <g>
      {/* the keyboard, lit keys */}
      <g transform={`translate(${(x0 + x1) / 2 - 40} ${y + 360}) rotate(-3)`}>
        <rect x={-260} y={-14} width={520} height={150} rx={30} fill="#1f2156" opacity={0.5} />
        <rect x={-260} y={-24} width={520} height={150} rx={30} fill="#3a3f8e" stroke={line('#3a3f8e')} strokeWidth={6} />
        {Array.from({length: 33}, (_, i) => <rect key={i} x={-236 + (i % 11) * 43} y={-6 + Math.floor(i / 11) * 40} width={34} height={30} rx={8} fill="#6f78c8" />)}
        <rect x={-150} y={110} width={300} height={10} rx={5} fill={MINT} opacity={0.4} />
      </g>
      {/* a mug, steaming */}
      <g transform={`translate(${x1 - 330} ${y + 330})`}>
        <ContactShadow x={0} y={86} w={140} opacity={0.4} />
        <rect x={-54} y={-10} width={108} height={96} rx={26} fill="#f2b632" stroke={line('#f2b632')} strokeWidth={6} />
        <path d="M54 14 q40 0 40 30 q0 30 -40 30" stroke="#f2b632" strokeWidth={14} fill="none" />
        <ellipse cx={0} cy={-8} rx={50} ry={14} fill="#6a3f24" />
        <path d="M-14 -30 q-14 -30 4 -60 M16 -30 q-14 -30 4 -60" stroke="#ffffff" strokeWidth={6} fill="none" opacity={0.35} strokeLinecap="round" />
      </g>
      {/* a notepad with a pen */}
      <g transform={`translate(${x0 + 420} ${y + 360}) rotate(8)`}>
        <rect x={-90} y={-70} width={180} height={150} rx={16} fill={PAPER} stroke={line(PAPER)} strokeWidth={5} />
        {[0, 1, 2].map((i) => <rect key={i} x={-62} y={-40 + i * 34} width={110 - i * 20} height={10} rx={5} fill="#c9c2e0" />)}
        <rect x={60} y={-80} width={18} height={150} rx={9} fill={RED} transform="rotate(20 69 -5)" />
      </g>
    </g>}
    <rect x={x0} y={y - 26} width={x1 - x0} height={40} rx={18} fill="#6f78c8" stroke={line('#6f78c8')} strokeWidth={6} />
    <rect x={x0} y={y - 22} width={x1 - x0} height={10} fill="#ffffff" opacity={0.35} />
  </g>
);

/** a dispatch monitor on a stand, screen content in a 300 x 190 box */
export const Monitor: React.FC<{x: number; y: number; s?: number; children?: React.ReactNode; glow?: string}> = ({x, y, s = 1, children, glow = '#3a7fd6'}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-20} y={110} width={40} height={60} fill="#3a3f7a" />
    <rect x={-80} y={164} width={160} height={20} rx={10} fill="#4a50a0" />
    <rect x={-172} y={-110} width={344} height={228} rx={26} fill="#22235a" stroke={line('#5a64b8')} strokeWidth={6} />
    <rect x={-152} y={-92} width={304} height={190} rx={14} fill={glow} />
    <g transform="translate(-152 -92)">{children}</g>
  </g>
);

/** a headset worn by a v2 Figure standing at (x, y) at `scale` with face turn `turn`; drawn over the figure */
export const Headset: React.FC<{x: number; y: number; scale: number; turn?: number; c?: string; glow?: number}> = ({x, y, scale, turn = 0, c = '#2d2f66', glow = 0}) => {
  const hy = -420, r = 92, fx = turn * 22;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d={`M${-r + 6 + fx * 0.3} ${hy + 4} Q${fx} ${hy - r - 46} ${r - 6 + fx * 0.3} ${hy + 4}`} stroke={c} strokeWidth={14} fill="none" strokeLinecap="round" />
      <rect x={-r - 12 + fx * 0.3} y={hy - 30} width={30} height={64} rx={14} fill={c} stroke={line(c)} strokeWidth={4} />
      <rect x={r - 18 + fx * 0.3} y={hy - 30} width={30} height={64} rx={14} fill={c} stroke={line(c)} strokeWidth={4} />
      <path d={`M${-r + 2 + fx * 0.3} ${hy + 22} Q${-r + 14} ${hy + 86} ${-30 + fx} ${hy + 70}`} stroke={c} strokeWidth={8} fill="none" strokeLinecap="round" />
      <circle cx={-26 + fx} cy={hy + 70} r={11} fill={glow > 0 ? mix(c, MINT, glow) : '#4a4f8e'} />
    </g>
  );
};

export type SpeakerMood = 'sleep' | 'happy' | 'talk' | 'wide' | 'worried' | 'proud' | 'oops';

/**
 * THE HERO. The call assistant: a round desk speaker, a soft dome with a woven grille ring and a glass face on its front.
 * `awake` 0 is dark and asleep, 1 is lit. `talk` 0..1 opens the mouth on a cycle. `rise` 0..1 lifts it out of the desk.
 * Centred on its face at (x, y); about 300 wide at s 1. `children` draw above it (bubbles).
 */
export const Speaker: React.FC<{x: number; y: number; s?: number; frame: number; mood?: SpeakerMood; awake?: number; talk?: number;
  tilt?: number; look?: number; brow?: number}> = ({x, y, s = 1, frame, mood = 'happy', awake = 1, talk = 0, tilt = 0, look = 0, brow = 0}) => {
  const blink = (frame % 97) < 4 ? 0.12 : 1;
  const bob = Math.sin(frame / 14) * 5 * awake;
  const face = mix('#20245a', '#2b3a8a', awake);
  const eye = mix('#3a3f7a', MINT, awake);
  const open = mood === 'sleep' ? 0.08 : mood === 'wide' || mood === 'oops' ? 1.25 : 1;
  const mouthOpen = talk > 0 ? 6 + Math.abs(Math.sin(frame / 2.4)) * 22 * talk : mood === 'wide' || mood === 'oops' ? 18 : 0;
  const lx = look * 16;
  return (
    <g transform={`translate(${x} ${y + bob}) rotate(${tilt}) scale(${s})`}>
      <ContactShadow x={0} y={150} w={300} opacity={0.42} />
      {/* the base */}
      <path d="M-120 110 Q-130 150 -90 152 L90 152 Q130 150 120 110 Z" fill="#4a4f9a" stroke={line('#4a4f9a')} strokeWidth={6} />
      {/* the dome body */}
      <ellipse cx={0} cy={0} rx={150} ry={140} fill={shade('#7a86e0', 0.25)} stroke={line('#7a86e0')} strokeWidth={7} />
      <ellipse cx={-10} cy={-8} rx={138} ry={128} fill="#7a86e0" />
      {Array.from({length: 9}, (_, i) => <path key={i} d={`M${-120 + i * 30} ${-90 + Math.abs(i - 4) * 10} Q${-120 + i * 30} 0 ${-120 + i * 30} ${90 - Math.abs(i - 4) * 10}`}
        stroke={shade('#7a86e0', 0.15)} strokeWidth={5} fill="none" opacity={0.6} />)}
      <ellipse cx={-62} cy={-80} rx={46} ry={22} fill="#ffffff" opacity={0.35} transform="rotate(-24 -62 -80)" />
      <path d="M128 -60 Q150 0 128 60" stroke="#c8d0ff" strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.7} />
      {/* the glass face */}
      <rect x={-96} y={-62} width={192} height={128} rx={56} fill={face} stroke={line('#2b3a8a')} strokeWidth={6} />
      {awake > 0.05 && <Glow x={0} y={0} r={130} color={MINT} opacity={0.18 * awake} />}
      {/* brows */}
      {awake > 0.3 && [-1, 1].map((sd) => {
        const lift = (mood === 'wide' || mood === 'oops' ? -14 : mood === 'worried' ? -6 : 0) + brow;
        const slant = mood === 'worried' ? sd * -10 : mood === 'proud' ? sd * 6 : 0;
        return <path key={sd} d={`M${sd * 58 - 22 + lx} ${-30 + lift + slant} Q${sd * 58 + lx} ${-40 + lift} ${sd * 58 + 22 + lx} ${-30 + lift - slant}`}
          stroke={eye} strokeWidth={8} fill="none" strokeLinecap="round" />;
      })}
      {/* eyes */}
      {[-1, 1].map((sd) => (mood === 'happy' || mood === 'proud') && awake > 0.5 && talk === 0
        ? <path key={sd} d={`M${sd * 46 - 18 + lx} ${-2} Q${sd * 46 + lx} ${-24} ${sd * 46 + 18 + lx} ${-2}`} stroke={eye} strokeWidth={10} fill="none" strokeLinecap="round" />
        : <g key={sd}><ellipse cx={sd * 46 + lx} cy={-6} rx={17} ry={22 * open * blink} fill={eye} />
          {awake > 0.5 && <circle cx={sd * 46 + lx - 5} cy={-14} r={5} fill="#ffffff" opacity={0.9} />}</g>)}
      {/* mouth */}
      {awake > 0.3 && (mouthOpen > 1
        ? <ellipse cx={lx * 0.5} cy={36} rx={mood === 'oops' ? 14 : 22} ry={mouthOpen / 2} fill={eye} />
        : <path d={`M${-22 + lx * 0.5} 32 Q${lx * 0.5} ${mood === 'worried' ? 22 : 46} ${22 + lx * 0.5} 32`} stroke={eye} strokeWidth={8} fill="none" strokeLinecap="round" />)}
      {mood === 'sleep' && awake < 0.5 && <text x={110} y={-120} fontFamily={FONT.body} fontWeight={900} fontSize={54} fill="#c8d0ff" opacity={0.8}>z</text>}
    </g>
  );
};

/** a classic handset, centred, length about 220 at s 1 */
export const Handset: React.FC<{x: number; y: number; s?: number; rot?: number; c?: string}> = ({x, y, s = 1, rot = 0, c = '#f0e6d2'}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M-110 -10 Q-118 -46 -80 -50 L-60 -50 Q-40 -50 -42 -26 L-46 -8 Q40 -20 46 -8 L42 -26 Q40 -50 60 -50 L80 -50 Q118 -46 110 -10 Q104 20 70 20 L-70 20 Q-104 20 -110 -10 Z"
      fill={c} stroke={line(c)} strokeWidth={6} strokeLinejoin="round" />
    <path d="M-80 -40 L80 -40" stroke="#ffffff" strokeWidth={6} opacity={0.5} strokeLinecap="round" />
  </g>
);

/** a curly phone cord from (x0, y0) to (x1, y1) */
export const Cord: React.FC<{x0: number; y0: number; x1: number; y1: number; c?: string; p?: number}> = ({x0, y0, x1, y1, c = '#c8d0ff', p = 1}) => {
  const n = 18, pts: string[] = [];
  const ex = lerp(x0, x1, p), ey = lerp(y0, y1, p);
  const dx = ex - x0, dy = ey - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
  for (let i = 0; i <= n * 4; i++) {
    const u = i / (n * 4), a = u * n * Math.PI * 2, sag = Math.sin(u * Math.PI) * 50;
    pts.push(`${x0 + dx * u + nx * Math.sin(a) * 12} ${y0 + dy * u + ny * Math.sin(a) * 12 + sag}`);
  }
  return <path d={`M${pts.join(' L')}`} stroke={c} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
};

/** a call slip card with a coloured edge and a short label */
export const CallCard: React.FC<{x: number; y: number; s?: number; c?: string; t?: string; rot?: number; op?: number}> = ({x, y, s = 1, c = AMBER, t = '', rot = 0, op = 1}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={op}>
    <rect x={-110} y={-58} width={220} height={124} rx={22} fill={shade(PAPER, 0.3)} />
    <rect x={-110} y={-66} width={220} height={124} rx={22} fill={PAPER} stroke={line(c)} strokeWidth={6} />
    <rect x={-110} y={-66} width={36} height={124} rx={18} fill={c} />
    {t ? <text x={14} y={6} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={30} fill={INK}>{t}</text>
      : [0, 1, 2].map((i) => <rect key={i} x={-56} y={-38 + i * 30} width={130 - i * 30} height={12} rx={6} fill="#c9c2e0" />)}
  </g>
);

/** a tower of stacked slips from the floor at (x, y) up by h, in colour c */
export const Tower: React.FC<{x: number; y: number; w?: number; h: number; c: string; frame: number}> = ({x, y, w = 220, h, c, frame}) => {
  const n = Math.max(1, Math.floor(h / 26));
  return (
    <g>
      <ContactShadow x={x} y={y + 6} w={w * 1.3} opacity={0.45} />
      {Array.from({length: n}, (_, i) => {
        const jog = Math.sin(i * 2.3) * 10 + Math.sin(frame / 20 + i * 0.4) * 1.5;
        return <rect key={i} x={x - w / 2 + jog} y={y - (i + 1) * 26} width={w} height={24} rx={10}
          fill={i % 2 ? c : light(c, 0.12)} stroke={line(c)} strokeWidth={4} />;
      })}
      <rect x={x - w / 2 + 8} y={y - n * 26} width={14} height={n * 26} rx={6} fill="#ffffff" opacity={0.18} />
    </g>
  );
};

/** a tear-off wall calendar; `flip` 0..1 animates the top page flipping up */
export const Calendar: React.FC<{x: number; y: number; s?: number; month: string; day: string; year: string; flip?: number; question?: boolean}> = ({
  x, y, s = 1, month, day, year, flip = 0, question = false}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-210} y={-250} width={420} height={500} rx={40} fill={shade(PAPER, 0.35)} />
    <rect x={-210} y={-262} width={420} height={500} rx={40} fill={PAPER} stroke={line(PAPER)} strokeWidth={7} />
    <rect x={-210} y={-262} width={420} height={130} rx={40} fill={RED} />
    <rect x={-210} y={-170} width={420} height={38} fill={RED} />
    <text x={0} y={-176} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={64} fill="#fff6e6">{month}</text>
    <text x={0} y={60} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={200} fill={INK}>{day}</text>
    <text x={0} y={170} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={60} fill={shade(INK, -0.4)}>{year}</text>
    {question && <circle cx={150} cy={-60} r={56} fill="none" stroke={AMBER} strokeWidth={9} strokeDasharray="18 12" />}
    {question && <text x={150} y={-36} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={72} fill={AMBER}>?</text>}
    {[-120, -40, 40, 120].map((cx) => <circle key={cx} cx={cx} cy={-262} r={16} fill="#8a90c8" stroke={line('#8a90c8')} strokeWidth={5} />)}
    {flip > 0 && flip < 1 && <g transform={`translate(0 -262) scale(1 ${1 - flip * 2})`}>
      <rect x={-210} y={0} width={420} height={500} rx={40} fill={light(PAPER, 0.3)} stroke={line(PAPER)} strokeWidth={6} opacity={0.95} />
    </g>}
  </g>
);

/** the abandoned sedan: dusty, a flat tyre, headlight eyes that droop; `mood` sad or wave */
export const Sedan: React.FC<{x: number; y: number; s?: number; frame: number; sag?: number; wake?: number}> = ({x, y, s = 1, frame, sag = 1, wake = 0}) => {
  const c = '#8a9ac0';
  const droop = 10 * sag * (1 - wake);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ContactShadow x={0} y={4} w={560} opacity={0.42} />
      <g transform={`rotate(${2 * sag} 200 0)`}>
        <path d="M-260 -40 Q-262 -110 -200 -116 L-120 -120 Q-80 -200 0 -206 L110 -206 Q170 -200 200 -126 L250 -116 Q280 -100 276 -40 Z" fill={c} stroke={line(c)} strokeWidth={7} strokeLinejoin="round" />
        <path d="M-100 -126 Q-70 -186 -4 -190 L40 -190 L40 -126 Z" fill="#c9e6f6" stroke={line(c)} strokeWidth={5} />
        <path d="M58 -190 L104 -190 Q150 -186 176 -126 L58 -126 Z" fill="#c9e6f6" stroke={line(c)} strokeWidth={5} />
        <path d="M-240 -110 L250 -110" stroke="#ffffff" strokeWidth={6} opacity={0.35} />
        {/* dust and a rust drip */}
        {Array.from({length: 14}, (_, i) => <circle key={i} cx={-220 + ((i * 73) % 470)} cy={-60 - ((i * 37) % 50)} r={6 + (i % 3) * 3} fill="#c9a87a" opacity={0.4} />)}
        <path d="M160 -80 q4 26 -2 40" stroke="#b5652e" strokeWidth={8} strokeLinecap="round" opacity={0.7} />
        {/* headlight eyes */}
        {[-1].map(() => (
          <g key="eyes">
            <ellipse cx={240} cy={-74} rx={26} ry={22} fill="#fff6d0" stroke={line('#fff6d0')} strokeWidth={5} />
            <circle cx={238} cy={-70 + droop * 0.3} r={9} fill={INK} />
            <path d={`M212 ${-96 + droop} Q240 ${-108 + droop * 0.4} 266 ${-98 - droop * 0.2}`} stroke={line(c)} strokeWidth={8} fill="none" strokeLinecap="round" />
          </g>
        ))}
        <path d={`M200 -30 Q236 ${-40 + 10 * sag} 266 -30`} stroke={line(c)} strokeWidth={7} fill="none" strokeLinecap="round" />
      </g>
      {/* wheels, the front one flat */}
      <g><ellipse cx={-150} cy={-14} rx={56} ry={sag > 0.5 ? 40 : 56} fill="#2a2846" /><circle cx={-150} cy={-14} r={24} fill="#8a90c8" /></g>
      <g><circle cx={160} cy={-40 + (sag > 0.5 ? 0 : 0)} r={56} fill="#2a2846" /><circle cx={160} cy={-40} r={24} fill="#8a90c8" /></g>
      <Glow x={240} y={-74} r={60 + Math.sin(frame / 10) * 4} color="#fff3b0" opacity={0.2} />
    </g>
  );
};

/** a boom box on a porch step that thumps */
export const BoomBox: React.FC<{x: number; y: number; s?: number; frame: number; thump?: number}> = ({x, y, s = 1, frame, thump = 1}) => {
  const k = thump * Math.abs(Math.sin(frame / 3.2));
  return (
    <g transform={`translate(${x} ${y}) scale(${s * (1 + k * 0.05)} ${s * (1 - k * 0.04)})`}>
      <ContactShadow x={0} y={4} w={320} opacity={0.4} />
      <path d="M-90 -170 Q-90 -220 -40 -220 L40 -220 Q90 -220 90 -170" stroke="#4a4f7e" strokeWidth={14} fill="none" />
      <rect x={-160} y={-170} width={320} height={170} rx={36} fill="#d64560" stroke={line('#d64560')} strokeWidth={7} />
      {[-1, 1].map((sd) => <g key={sd}><circle cx={sd * 88} cy={-84} r={52 + k * 6} fill="#2a2846" /><circle cx={sd * 88} cy={-84} r={22} fill="#8a90c8" /></g>)}
      <rect x={-30} y={-140} width={60} height={30} rx={8} fill="#fff1c4" />
      {k > 0.3 && [0, 1, 2].map((i) => <path key={i} d={`M${180 + i * 30} ${-150 + i * 10} q24 40 0 80`} stroke={AMBER} strokeWidth={8} fill="none" strokeLinecap="round" opacity={k} />)}
      {k > 0.3 && <text x={-230} y={-190} fontFamily={FONT.body} fontWeight={900} fontSize={70} fill={AMBER} opacity={k}>♪</text>}
    </g>
  );
};

/** a speech scroll, unrolled to length len from (x, y) to the right; ends in a roll */
export const Scroll: React.FC<{x: number; y: number; len: number; s?: number}> = ({x, y, len, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d={`M0 0 Q${len * 0.25} 40 ${len * 0.5} 10 T${len} 20 L${len} 120 Q${len * 0.75} 150 ${len * 0.5} 120 T0 110 Z`} fill={PAPER} stroke={line(PAPER)} strokeWidth={6} />
    {Array.from({length: Math.max(0, Math.floor(len / 60))}, (_, i) => <rect key={i} x={20 + i * 60} y={48 + Math.sin(i) * 10} width={40} height={10} rx={5} fill="#c9c2e0" />)}
    {Array.from({length: Math.max(0, Math.floor(len / 60))}, (_, i) => <rect key={`b${i}`} x={20 + i * 60} y={74 + Math.sin(i) * 10} width={32} height={10} rx={5} fill="#c9c2e0" />)}
    <ellipse cx={len} cy={70} rx={34} ry={56} fill={shade(PAPER, 0.2)} stroke={line(PAPER)} strokeWidth={6} />
  </g>
);

/** a sticky note with three short lines */
export const Sticky: React.FC<{x: number; y: number; s?: number; rot?: number}> = ({x, y, s = 1, rot = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-96} y={-90} width={192} height={192} rx={18} fill={shade('#ffe36a', 0.3)} />
    <rect x={-96} y={-98} width={192} height={192} rx={18} fill="#ffe36a" stroke={line('#ffe36a')} strokeWidth={6} />
    {[0, 1, 2].map((i) => <rect key={i} x={-66} y={-58 + i * 44} width={[130, 100, 80][i]} height={16} rx={8} fill="#a8862a" />)}
  </g>
);

/** a price tag on a string, with text */
export const PriceTag: React.FC<{x: number; y: number; s?: number; rot?: number; t: string}> = ({x, y, s = 1, rot = 0, t}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M0 -150 L0 -60" stroke="#e8e0c8" strokeWidth={6} />
    <path d="M-150 -60 L120 -60 L180 0 L120 60 L-150 60 Q-176 60 -176 34 L-176 -34 Q-176 -60 -150 -60 Z" fill={shade(MINT, 0.15)} stroke={line(MINT)} strokeWidth={7} />
    <path d="M-150 -52 L116 -52 L166 0 L116 50 L-150 50 Z" fill={MINT} />
    <circle cx={130} cy={0} r={14} fill={shade(MINT, 0.4)} />
    <text x={-20} y={22} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={62} fill={INK}>{t}</text>
  </g>
);

/** an hourglass; `p` 0..1 is how much sand has run, `turn` 0..1 rotates it over */
export const Hourglass: React.FC<{x: number; y: number; s?: number; p?: number; turn?: number}> = ({x, y, s = 1, p = 0, turn = 1}) => (
  <g transform={`translate(${x} ${y}) rotate(${180 * (1 - turn)}) scale(${s})`}>
    <rect x={-90} y={-150} width={180} height={24} rx={12} fill="#b5652e" stroke={line('#b5652e')} strokeWidth={5} />
    <rect x={-90} y={126} width={180} height={24} rx={12} fill="#b5652e" stroke={line('#b5652e')} strokeWidth={5} />
    <path d="M-70 -126 Q-70 -30 -10 0 Q-70 30 -70 126 L70 126 Q70 30 10 0 Q70 -30 70 -126 Z" fill="#dff3ff" opacity={0.55} stroke="#9fc8e6" strokeWidth={5} />
    <path d={`M${-60 * (1 - p)} ${-120 + 110 * p} Q0 ${-90 + 100 * p} ${60 * (1 - p)} ${-120 + 110 * p} L0 -8 Z`} fill={GOLDG} opacity={1 - p * 0.95} />
    <path d={`M-64 122 Q0 ${122 - 110 * p} 64 122 Z`} fill={GOLDG} />
    {p > 0 && p < 1 && <rect x={-3} y={-8} width={6} height={124} fill={GOLDG} />}
  </g>
);

/** a small phone held up, screen as children in a 160 x 290 box */
export const PhoneSmall: React.FC<{x: number; y: number; s?: number; rot?: number; buzz?: number; frame?: number; children?: React.ReactNode}> = ({
  x, y, s = 1, rot = 0, buzz = 0, frame = 0, children}) => {
  const j = buzz > 0 ? Math.sin(frame * 2.8) * 6 * buzz : 0;
  return (
    <g transform={`translate(${x + j} ${y}) rotate(${rot + j * 0.6}) scale(${s})`}>
      <rect x={-90} y={-166} width={180} height={332} rx={34} fill="#2a2346" stroke={line('#2a2346')} strokeWidth={6} />
      <rect x={-78} y={-150} width={156} height={300} rx={22} fill="#e9ecff" />
      <g transform="translate(-78 -150)">{children}</g>
      {buzz > 0 && [0, 1].map((k) => <path key={k} d={`M${104 + k * 22} -60 q16 30 0 60 M${-104 - k * 22} -60 q-16 30 0 60`} stroke={MINT} strokeWidth={7} fill="none" strokeLinecap="round" opacity={buzz} />)}
    </g>
  );
};

/** a speech bubble with a word, tail pointing down-left */
export const Bubble: React.FC<{x: number; y: number; w?: number; t: string; c?: string; s?: number; rot?: number; op?: number; size?: number}> = ({
  x, y, w = 260, t, c = '#ffffff', s = 1, rot = 0, op = 1, size = 44}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={op}>
    <rect x={-w / 2} y={-50} width={w} height={108} rx={54} fill={shade(c, 0.18)} />
    <rect x={-w / 2} y={-58} width={w} height={108} rx={54} fill={c} stroke={line(c)} strokeWidth={6} />
    <path d="M-30 46 L-56 92 L6 48 Z" fill={c} stroke={line(c)} strokeWidth={5} strokeLinejoin="round" />
    <text x={0} y={12} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={size} fill={INK}>{t}</text>
  </g>
);

/** a rolling office chair, empty, facing left or right */
export const Chair: React.FC<{x: number; y: number; s?: number; c?: string; facing?: 1 | -1}> = ({x, y, s = 1, c = '#4a50a0', facing = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s * facing} ${s})`}>
    <ContactShadow x={0} y={4} w={180} opacity={0.4} />
    {[-60, 0, 60].map((dx) => <circle key={dx} cx={dx} cy={-10} r={12} fill="#2a2846" />)}
    <rect x={-8} y={-110} width={16} height={100} fill="#6a70b0" />
    <rect x={-80} y={-150} width={160} height={46} rx={22} fill={shade(c, 0.2)} stroke={line(c)} strokeWidth={6} />
    <rect x={30} y={-330} width={60} height={190} rx={28} fill={c} stroke={line(c)} strokeWidth={6} />
  </g>
);

/** a tow-free amber noise card: a sieve, a mesh bowl that words fall through */
export const Sieve: React.FC<{x: number; y: number; s?: number; shake?: number}> = ({x, y, s = 1, shake = 0}) => (
  <g transform={`translate(${x + shake} ${y}) scale(${s})`}>
    <path d="M-300 0 Q0 260 300 0 Z" fill="#9aa6e6" opacity={0.35} stroke={line('#9aa6e6')} strokeWidth={8} />
    {Array.from({length: 11}, (_, i) => <path key={i} d={`M${-260 + i * 52} ${10} Q${-260 + i * 52 + (i - 5) * 6} 120 ${-250 + i * 50} ${170 - Math.abs(i - 5) * 24}`} stroke="#c8d0ff" strokeWidth={4} fill="none" opacity={0.7} />)}
    {Array.from({length: 4}, (_, i) => <path key={`h${i}`} d={`M${-280 + i * 30} ${30 + i * 40} Q0 ${60 + i * 60} ${280 - i * 30} ${30 + i * 40}`} stroke="#c8d0ff" strokeWidth={4} fill="none" opacity={0.7} />)}
    <rect x={-330} y={-18} width={660} height={36} rx={18} fill="#7a86e0" stroke={line('#7a86e0')} strokeWidth={7} />
    <rect x={300} y={-14} width={180} height={28} rx={14} fill="#6a70b0" stroke={line('#6a70b0')} strokeWidth={6} />
  </g>
);

/** a word pill falling through the sieve */
export const WordPill: React.FC<{x: number; y: number; t: string; c?: string; s?: number; rot?: number; op?: number}> = ({x, y, t, c = '#b9bedf', s = 1, rot = 0, op = 1}) => {
  const w = 40 + t.length * 26;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={op}>
      <rect x={-w / 2} y={-34} width={w} height={68} rx={34} fill={shade(c, 0.2)} stroke={line(c)} strokeWidth={5} />
      <rect x={-w / 2 + 4} y={-36} width={w - 8} height={62} rx={30} fill={c} />
      <text x={0} y={12} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={38} fill={INK}>{t}</text>
    </g>
  );
};

/** a porch front: steps, a post and a screen door, warm light, for a resident at home */
export const Porch: React.FC<{x: number; y: number; s?: number; frame: number; night?: boolean}> = ({x, y, s = 1, frame, night = false}) => {
  const wood = '#c98a5a', wall = night ? '#5a5f9a' : '#e7d3b0';
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-520} y={-760} width={1040} height={760} fill={wall} stroke={line(wall)} strokeWidth={6} />
      {Array.from({length: 14}, (_, i) => <rect key={i} x={-520} y={-760 + i * 54} width={1040} height={6} fill={shade(wall, 0.15)} />)}
      <rect x={120} y={-620} width={240} height={480} rx={20} fill="#3a2a2a" />
      <rect x={136} y={-604} width={208} height={448} rx={14} fill={night ? '#f6d27a' : '#8fb5cf'} opacity={0.85} />
      <rect x={-380} y={-560} width={260} height={220} rx={22} fill={night ? '#f6d27a' : '#bfe3f2'} stroke="#f4e2c4" strokeWidth={12} />
      <rect x={-560} y={-140} width={1120} height={60} rx={14} fill={wood} stroke={line(wood)} strokeWidth={6} />
      <rect x={-600} y={-80} width={1200} height={80} rx={14} fill={shade(wood, 0.15)} stroke={line(wood)} strokeWidth={6} />
      {[-480, 480].map((px) => <rect key={px} x={px - 22} y={-900} width={44} height={760} rx={14} fill={light(wood, 0.2)} stroke={line(wood)} strokeWidth={6} />)}
      <rect x={-600} y={-940} width={1200} height={60} rx={20} fill={shade(wood, 0.1)} stroke={line(wood)} strokeWidth={6} />
      {night && <Glow x={240} y={-700} r={220 + Math.sin(frame / 15) * 6} color="#ffd98a" opacity={0.4} />}
    </g>
  );
};

export {lerp, clamp01, ease, easeOutBack};
