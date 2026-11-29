import React from 'react';
import {ContactShadow, Glow, clamp01, ease, easeOutBack, lerp} from '../../../look/Kit';
import {line, light, shade} from '../../../look/color';
import {Pine} from '../../../look/regions';
import {FONT} from '../../../lib/type';

/**
 * ai-host-1128 parts. Every drawing is original and follows LOOK_V2: round corners, a key from the upper left,
 * shade toward violet, hue-tinted line, a contact shadow under anything that stands. The restaurant is illustrative,
 * not the real dining room: no sign, no logo, no real person's likeness. Through the front window stands Spring, north
 * Houston, Harris County: loblolly pines over a low strip of shops and a wide farm-to-market road, under humid Gulf sky.
 */

export const after = (since: number, dur: number) => (since < 0 ? 0 : ease(since / dur));
export const pop = (since: number, dur = 0.5, k = 1.7) => (since < 0 ? 0 : easeOutBack(clamp01(since / dur), k));

export const CHILI = '#e2483d';
export const GOLD = '#f2b632';
export const TEAL = '#1fa5a0';
export const CREAM = '#fff4e2';
export const STEEL = '#b9c3d6';
export const SCREEN = '#2a2160';
export const GLOWC = '#7af0d8';

/** bold text with a deep rim of its own hue */
export const Word: React.FC<{x: number; y: number; t: string; size?: number; c?: string; anchor?: 'start' | 'middle' | 'end'; op?: number;
  rot?: number; weight?: number}> = ({x, y, t, size = 48, c = '#fff6e6', anchor = 'middle', op = 1, rot = 0, weight = 900}) => (
  <g opacity={op} transform={`rotate(${rot} ${x} ${y})`}>
    <text x={x} y={y} textAnchor={anchor} fontFamily={FONT.body} fontWeight={weight} fontSize={size} fill={line(c)} stroke={line(c)}
      strokeWidth={size * 0.18} strokeLinejoin="round">{t}</text>
    <text x={x} y={y} textAnchor={anchor} fontFamily={FONT.body} fontWeight={weight} fontSize={size} fill={c}>{t}</text>
  </g>
);

/** plain dark text */
export const Ink: React.FC<{x: number; y: number; t: string; size?: number; c?: string; anchor?: 'start' | 'middle' | 'end'; weight?: number;
  op?: number}> = ({x, y, t, size = 40, c = '#2a2346', anchor = 'start', weight = 800, op = 1}) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily={FONT.body} fontWeight={weight} fontSize={size} fill={c} opacity={op}>{t}</text>
);

/** a lit rounded box */
export const LitBox: React.FC<{x: number; y: number; w: number; h: number; r?: number; c: string; sw?: number; op?: number}> = ({
  x, y, w, h, r = 24, c, sw = 7, op = 1}) => (
  <g opacity={op}>
    <rect x={x} y={y} width={w} height={h} rx={r} fill={shade(c, 0.25)} stroke={line(c)} strokeWidth={sw} />
    <rect x={x + sw * 0.6} y={y + sw * 0.6} width={w * 0.94 - sw} height={h * 0.9 - sw} rx={Math.max(4, r - sw)} fill={c} />
    <rect x={x + w * 0.08} y={y + h * 0.08} width={w * 0.5} height={Math.max(4, h * 0.05)} rx={Math.max(2, h * 0.025)} fill={light(c, 0.55)} opacity={0.7} />
  </g>
);

/**
 * THE DINING ROOM. A warm wall over teal tile wainscot, a lamp glow, a tiled floor from `floor`, and the front window
 * (`win`) onto Spring. `night` turns the window dark blue with a moon and the room low, `dark` dims the wall.
 */
export const Room: React.FC<{frame: number; win?: {x: number; y: number; w: number; h: number}; floor?: number; night?: number; dark?: number;
  wall?: string}> = ({frame, win = {x: 560, y: 220, w: 460, h: 520}, floor = 1380, night = 0, dark = 0, wall = '#d9643f'}) => {
  const {x, y, w, h} = win;
  const wl = shade(wall, dark + night * 0.55);
  const skyTop = night > 0.5 ? '#1c2257' : '#9fd0ef';
  const skyLow = night > 0.5 ? '#3b3f7e' : '#f7ead2';
  const pines = [0.02, 0.12, 0.2, 0.33, 0.45, 0.58, 0.7, 0.83, 0.94];
  return (
    <g>
      <defs>
        <linearGradient id="ah-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={light(wl, 0.12)} /><stop offset="100%" stopColor={shade(wl, 0.18)} /></linearGradient>
        <linearGradient id="ah-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={skyTop} /><stop offset="100%" stopColor={skyLow} /></linearGradient>
        <linearGradient id="ah-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={shade('#c98f5a', 0.1 + night * 0.5)} /><stop offset="100%" stopColor={shade('#8a5a3a', 0.15 + night * 0.5)} /></linearGradient>
      </defs>
      {/* the view: humid sky, pines, a strip of low shops, the road */}
      <rect x={x} y={y} width={w} height={h} fill="url(#ah-sky)" />
      {night > 0.5
        ? <g><circle cx={x + w * 0.78} cy={y + h * 0.2} r={38} fill="#fff6d8" /><circle cx={x + w * 0.78 + 14} cy={y + h * 0.2 - 8} r={34} fill={skyTop} opacity={0.0} />
          {[0.15, 0.4, 0.6].map((u, i) => <circle key={i} cx={x + w * u} cy={y + h * (0.1 + i * 0.07)} r={3} fill="#ffffff" opacity={0.5 + 0.5 * Math.sin(frame / 12 + i)} />)}</g>
        : <g>{[0.2, 0.62].map((u, i) => <ellipse key={i} cx={x + w * u + Math.sin(frame / 90 + i) * 10} cy={y + h * (0.14 + i * 0.06)} rx={w * 0.14} ry={h * 0.04} fill="#ffffff" opacity={0.7} />)}</g>}
      <rect x={x} y={y + h * 0.5} width={w} height={h * 0.2} fill={night > 0.5 ? '#2c3168' : '#e9e1d2'} opacity={0.5} />
      {pines.map((u, i) => (
        <Pine key={i} x={x + u * w + (i % 2 ? 8 : -6)} y={y + h * (0.66 + (i % 3) * 0.015)} s={(h * (0.62 + ((i * 7) % 5) * 0.05)) / 620} depth={i % 3 === 1 ? 0.35 : 0.1}
          seed={i + 3} frame={frame} />
      ))}
      {night > 0.5 && <rect x={x} y={y + h * 0.2} width={w} height={h * 0.55} fill="#1a1f4a" opacity={0.72} />}
      {/* a low strip of shops across the road, no signage */}
      <rect x={x} y={y + h * 0.6} width={w} height={h * 0.14} fill={night > 0.5 ? '#2f2f5a' : '#e8d3b0'} />
      {Array.from({length: 6}, (_, i) => <rect key={i} x={x + i * w / 6 + 10} y={y + h * 0.64} width={w / 6 - 20} height={h * 0.08} rx={8}
        fill={night > 0.5 ? '#f6d27a' : '#8fb5cf'} opacity={night > 0.5 ? 0.55 : 0.8} />)}
      <rect x={x} y={y + h * 0.74} width={w} height={h * 0.26} fill={night > 0.5 ? '#25264a' : '#9a9aa8'} />
      <path d={`M${x} ${y + h * 0.87} L${x + w} ${y + h * 0.87}`} stroke="#f6e7b0" strokeWidth={6} strokeDasharray="34 28" opacity={0.7} />
      {/* the wall with the window cut out */}
      <path d={`M-240 -240 L1320 -240 L1320 2160 L-240 2160 Z M${x + 30} ${y} L${x + w - 30} ${y} Q${x + w} ${y} ${x + w} ${y + 30} L${x + w} ${y + h - 30} Q${x + w} ${y + h} ${x + w - 30} ${y + h} L${x + 30} ${y + h} Q${x} ${y + h} ${x} ${y + h - 30} L${x} ${y + 30} Q${x} ${y} ${x + 30} ${y} Z`}
        fill="url(#ah-wall)" fillRule="evenodd" />
      {/* window frame and mullion */}
      <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} rx={40} fill="none" stroke={shade('#f4e2c4', night * 0.5)} strokeWidth={20} />
      <rect x={x + w / 2 - 6} y={y} width={12} height={h} fill={shade('#f4e2c4', night * 0.5)} />
      {/* teal tile wainscot with a talavera band */}
      <rect x={-240} y={floor - 380} width={1560} height={380} fill={shade(TEAL, 0.1 + night * 0.5)} />
      <rect x={-240} y={floor - 400} width={1560} height={34} rx={10} fill={shade(GOLD, night * 0.5)} />
      {Array.from({length: 24}, (_, i) => (
        <g key={i} transform={`translate(${-200 + i * 70} ${floor - 330})`} opacity={0.45}>
          <circle r={18} fill="none" stroke={light(TEAL, 0.5)} strokeWidth={5} />
          <path d="M-12 0 L0 -12 L12 0 L0 12Z" fill={light(TEAL, 0.6)} />
        </g>
      ))}
      {/* the floor */}
      <rect x={-240} y={floor} width={1560} height={2160 - floor} fill="url(#ah-floor)" />
      {Array.from({length: 9}, (_, i) => <path key={i} d={`M${540 + (i - 4) * 140} ${floor} L${540 + (i - 4) * 420} 2160`} stroke="#6e4630" strokeWidth={4} opacity={0.3} />)}
      {/* a pendant lamp glow */}
      <Glow x={300} y={300} r={600} color={night > 0.5 ? '#5560c8' : '#ffd79a'} opacity={0.3} />
    </g>
  );
};

export type HostMood = 'sleep' | 'happy' | 'talk' | 'sad' | 'squint' | 'beam' | 'wide';

/**
 * THE HERO. Haniya: a rounded tablet with a face on its screen. `awake` 0 is a dark sleeping screen, 1 is lit. `mood`
 * sets the eyes and mouth, `talk` 0..1 opens the mouth on a cycle, `stand` draws it on a slim pedestal (the host
 * stand). Centred on the screen at (x, y), the tablet is 300 x 220 at s 1. `children` draw on the screen's lower band.
 */
export const Haniya: React.FC<{x: number; y: number; s?: number; frame: number; mood?: HostMood; awake?: number; talk?: number; stand?: number;
  tilt?: number; look?: number; children?: React.ReactNode}> = ({x, y, s = 1, frame, mood = 'happy', awake = 1, talk = 0, stand = 0, tilt = 0, look = 0, children}) => {
  const blink = (frame % 113) < 4 ? 0.15 : 1;
  const bob = Math.sin(frame / 11) * 3 * awake;
  const sc = SCREEN;
  const eyeH = mood === 'sleep' ? 2 : mood === 'squint' ? 7 : mood === 'wide' ? 30 : 22;
  const mouthOpen = talk > 0 ? (0.5 + 0.5 * Math.sin(frame / 2.2)) * talk : 0;
  const mouth = mood === 'sad' ? 'M-34 24 Q0 4 34 24' : mood === 'squint' ? 'M-24 16 L24 12' : mood === 'beam' ? 'M-44 6 Q0 52 44 6' : 'M-36 8 Q0 36 36 8';
  return (
    <g transform={`translate(${x} ${y + bob}) rotate(${tilt}) scale(${s})`}>
      {stand > 0 && (
        <g>
          <ContactShadow x={0} y={520} w={300} opacity={0.4} />
          <rect x={-22} y={110} width={44} height={400} rx={22} fill={shade('#c7cfe0', 0.15)} stroke={line('#c7cfe0')} strokeWidth={6} />
          <rect x={-14} y={120} width={10} height={380} rx={5} fill="#ffffff" opacity={0.5} />
          <ellipse cx={0} cy={514} rx={120} ry={24} fill={shade('#c7cfe0', 0.2)} stroke={line('#c7cfe0')} strokeWidth={6} />
        </g>
      )}
      <Glow x={0} y={0} r={300} color={GLOWC} opacity={0.35 * awake} />
      <rect x={-162} y={-116} width={324} height={240} rx={46} fill={shade('#3a3360', 0.3)} />
      <rect x={-160} y={-120} width={320} height={240} rx={46} fill="#3a3360" stroke={line('#3a3360')} strokeWidth={7} />
      <rect x={-140} y={-100} width={280} height={200} rx={32} fill={lerp(0, 1, awake) > 0.5 ? sc : '#16122e'} />
      <rect x={-140} y={-100} width={280} height={200} rx={32} fill={GLOWC} opacity={0.12 * awake} />
      {/* the face */}
      <g opacity={0.25 + 0.75 * awake} transform={`translate(${look * 18} ${children ? -28 : 0})`}>
        {[-1, 1].map((k) => (
          <g key={k}>
            <rect x={k * 52 - 15} y={-26 - eyeH / 2 * blink} width={30} height={Math.max(3, eyeH * blink)} rx={15} fill={GLOWC} />
            {eyeH > 10 && <circle cx={k * 52 - 5} cy={-30} r={5 * blink} fill="#ffffff" />}
            {mood === 'sad' && <path d={`M${k * 52 - 20} ${-58 + (k > 0 ? -8 : 8)} L${k * 52 + 20} ${-58 + (k > 0 ? 8 : -8)}`} stroke={GLOWC} strokeWidth={6} strokeLinecap="round" />}
            {mood === 'squint' && <path d={`M${k * 52 - 20} -56 L${k * 52 + 20} ${-50 - k * 6}`} stroke={GLOWC} strokeWidth={6} strokeLinecap="round" />}
          </g>
        ))}
        {mouthOpen > 0.05
          ? <ellipse cx={0} cy={30} rx={26} ry={6 + 18 * mouthOpen} fill={GLOWC} />
          : <path d={mouth} transform="translate(0 16)" stroke={GLOWC} strokeWidth={8} fill="none" strokeLinecap="round" />}
        {(mood === 'beam' || mood === 'happy') && awake > 0.5 && [-1, 1].map((k) => <ellipse key={k} cx={k * 92} cy={18} rx={18} ry={10} fill="#ff8fb0" opacity={0.6} />)}
        {mood === 'sleep' && <text x={100} y={-50} fontFamily={FONT.body} fontWeight={900} fontSize={34} fill={GLOWC} opacity={0.6 + 0.4 * Math.sin(frame / 8)}>z</text>}
      </g>
      {children && <g transform="translate(0 62)">{children}</g>}
      <path d="M-120 -96 Q-60 -110 20 -96" stroke="#ffffff" strokeWidth={8} opacity={0.18} fill="none" strokeLinecap="round" />
    </g>
  );
};

/** THE THROUGHLINE. The tip jar: glass with a lid ring and a label band; `fill` 0..1 of coins and bills, `label` on the band */
export const TipJar: React.FC<{x: number; y: number; s?: number; fill?: number; label?: string; frame: number; shine?: number}> = ({
  x, y, s = 1, fill = 0.1, label = 'TIPS', frame, shine = 0}) => {
  const top = 150 - 260 * clamp01(fill);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ContactShadow x={0} y={160} w={210} opacity={0.4} />
      {shine > 0 && <Glow x={0} y={0} r={240} color={GOLD} opacity={0.4 * shine} />}
      <clipPath id={`ah-jar-${Math.round(x)}-${Math.round(y)}`}><rect x={-88} y={-120} width={176} height={276} rx={40} /></clipPath>
      <rect x={-92} y={-124} width={184} height={284} rx={44} fill="#e8f4fb" opacity={0.35} stroke={line('#bcd6e6')} strokeWidth={7} />
      <g clipPath={`url(#ah-jar-${Math.round(x)}-${Math.round(y)})`}>
        <rect x={-90} y={top} width={180} height={300} fill={shade(GOLD, 0.1)} />
        {Array.from({length: 22}, (_, i) => {
          const cx = -70 + ((i * 37) % 140), cy = top + 12 + Math.floor(i / 6) * 34 + (i % 2) * 8;
          return cy < 160 ? (i % 5 === 0
            ? <rect key={i} x={cx - 26} y={cy - 12} width={52} height={26} rx={6} fill="#7cc48a" stroke={line('#7cc48a')} strokeWidth={4} transform={`rotate(${(i * 23) % 40 - 20} ${cx} ${cy})`} />
            : <ellipse key={i} cx={cx} cy={cy} rx={18} ry={10} fill={light(GOLD, 0.2)} stroke={line(GOLD)} strokeWidth={4} />) : null;
        })}
      </g>
      <rect x={-70} y={-110} width={22} height={240} rx={11} fill="#ffffff" opacity={0.45} />
      <rect x={-100} y={-146} width={200} height={34} rx={17} fill={shade(STEEL, 0.1)} stroke={line(STEEL)} strokeWidth={6} />
      <rect x={-78} y={-6 - 30} width={156} height={60} rx={18} fill={CREAM} stroke={line(CREAM)} strokeWidth={5} />
      <text x={0} y={8} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={label.length > 6 ? 26 : 34} fill={CHILI}>{label}</text>
      {fill > 0.85 && [0, 1, 2].map((k) => <circle key={k} cx={-40 + k * 40} cy={-160 - ((frame * 3 + k * 20) % 60)} r={6} fill="#fff6c8" opacity={0.8 - ((frame * 3 + k * 20) % 60) / 80} />)}
    </g>
  );
};

/** a server's apron: a red half apron with a pocket and ties, hanging from (x, y) by its loop; `fall` 0..1 drops it, `swing` rocks it */
export const Apron: React.FC<{x: number; y: number; s?: number; fall?: number; swing?: number; frame: number}> = ({x, y, s = 1, fall = 0, swing = 0, frame}) => {
  const rot = Math.sin(frame / 5) * 12 * swing + fall * 70;
  const dy = fall * fall * 700;
  return (
    <g transform={`translate(${x + fall * 120} ${y + dy}) rotate(${rot}) scale(${s})`}>
      <path d="M-60 20 Q0 -90 60 20" stroke={CHILI} strokeWidth={16} fill="none" strokeLinecap="round" />
      <path d="M-60 20 Q0 -90 60 20" stroke={line(CHILI)} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.6} />
      <path d="M-90 20 Q0 0 90 20 L110 260 Q0 290 -110 260 Z" fill={shade(CHILI, 0.2)} />
      <path d="M-86 14 Q0 -6 86 14 L104 250 Q0 280 -104 250 Z" fill={CHILI} stroke={line(CHILI)} strokeWidth={7} strokeLinejoin="round" />
      <rect x={-104} y={70} width={208} height={16} fill="#fff4e2" opacity={0.85} />
      <rect x={-56} y={110} width={112} height={70} rx={20} fill={shade(CHILI, 0.18)} stroke={line(CHILI)} strokeWidth={5} />
      <path d="M-86 60 Q-170 90 -150 220 M86 60 Q170 90 150 220" stroke={CHILI} strokeWidth={14} fill="none" strokeLinecap="round" />
      <path d="M-60 30 Q-20 22 30 26" stroke="#ffffff" strokeWidth={8} opacity={0.3} fill="none" strokeLinecap="round" />
    </g>
  );
};

/** a wall hook peg */
export const Hook: React.FC<{x: number; y: number}> = ({x, y}) => (
  <g>
    <rect x={x - 50} y={y - 30} width={100} height={36} rx={14} fill="#8a5a3a" stroke={line('#8a5a3a')} strokeWidth={5} />
    <path d={`M${x} ${y} q0 26 18 30`} stroke="#c9cfe0" strokeWidth={10} fill="none" strokeLinecap="round" />
  </g>
);

/** a desk phone that rattles when `ring` > 0 */
export const DeskPhone: React.FC<{x: number; y: number; s?: number; ring?: number; frame: number; c?: string}> = ({x, y, s = 1, ring = 0, frame, c = '#33a0d6'}) => {
  const jig = ring > 0 ? Math.sin(frame * 2.6) * 7 * ring : 0;
  const lift = ring > 0 ? Math.abs(Math.sin(frame * 1.3)) * 14 * ring : 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ContactShadow x={0} y={50} w={220} opacity={0.4} />
      <rect x={-100} y={-30} width={200} height={84} rx={30} fill={shade(c, 0.2)} stroke={line(c)} strokeWidth={6} />
      <rect x={-92} y={-36} width={184} height={74} rx={28} fill={c} />
      {Array.from({length: 6}, (_, i) => <circle key={i} cx={-30 + (i % 3) * 30} cy={-14 + Math.floor(i / 3) * 26} r={9} fill={light(c, 0.6)} />)}
      <g transform={`translate(${jig} ${-56 - lift}) rotate(${jig})`}>
        <path d="M-110 0 Q-110 -40 -70 -40 L70 -40 Q110 -40 110 0 L80 6 Q70 -14 50 -14 L-50 -14 Q-70 -14 -80 6 Z" fill={c} stroke={line(c)} strokeWidth={6} strokeLinejoin="round" />
      </g>
      {ring > 0 && [0, 1].map((k) => <path key={k} d={`M${120 + k * 26} -80 q20 30 0 60 M${-120 - k * 26} -80 q-20 30 0 60`} stroke={GOLD} strokeWidth={8}
        fill="none" strokeLinecap="round" opacity={ring * (0.5 + 0.5 * Math.sin(frame / 2 + k))} />)}
    </g>
  );
};

/** a small table tent with a QR pattern; `p` 0..1 pops it up */
export const QRStand: React.FC<{x: number; y: number; s?: number; p?: number; seed?: number}> = ({x, y, s = 1, p = 1, seed = 1}) => {
  if (p <= 0) return null;
  const cells = Array.from({length: 25}, (_, i) => ((i * 7 + seed * 13) % 5) < 3 ? i : -1).filter((i) => i >= 0);
  return (
    <g transform={`translate(${x} ${y}) scale(${s * p} ${s * (p > 0.98 ? 1 : p * 1.15)})`}>
      <path d="M-60 0 L-46 -150 L46 -150 L60 0 Z" fill={CREAM} stroke={line(CREAM)} strokeWidth={6} strokeLinejoin="round" />
      <rect x={-38} y={-128} width={76} height={76} rx={8} fill="#ffffff" />
      {cells.map((i) => <rect key={i} x={-34 + (i % 5) * 14} y={-124 + Math.floor(i / 5) * 14} width={12} height={12} rx={2} fill="#2a2346" />)}
      {[[-34, -124], [22, -124], [-34, -68]].map(([a, b], k) => <rect key={k} x={a} y={b} width={18} height={18} rx={4} fill="none" stroke="#2a2346" strokeWidth={4} />)}
      <rect x={-30} y={-36} width={60} height={12} rx={6} fill={CHILI} />
    </g>
  );
};

/** a smartphone, screen content as children in a 300 x 560 box; centred at (x, y) */
export const Phone: React.FC<{x: number; y: number; s?: number; rot?: number; children?: React.ReactNode}> = ({x, y, s = 1, rot = 0, children}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-176} y={-316} width={352} height={640} rx={60} fill={shade('#2a2346', 0.2)} />
    <rect x={-172} y={-320} width={344} height={636} rx={58} fill="#2a2346" stroke={line('#2a2346')} strokeWidth={6} />
    <clipPath id="ah-phone-screen"><rect x={-150} y={-280} width={300} height={560} rx={36} /></clipPath>
    <g clipPath="url(#ah-phone-screen)"><g transform="translate(-150 -280)">{children}</g></g>
    <rect x={-40} y={-306} width={80} height={14} rx={7} fill="#16122e" />
  </g>
);

/** a pot on the pass: 'wok', 'karahi' or 'basket', steaming */
export const Pot: React.FC<{x: number; y: number; s?: number; kind: 'wok' | 'karahi' | 'basket'; frame: number; p?: number}> = ({x, y, s = 1, kind, frame, p = 1}) => {
  if (p <= 0) return null;
  const c = kind === 'wok' ? '#3a3a52' : kind === 'karahi' ? '#b5652e' : '#c9a066';
  return (
    <g transform={`translate(${x} ${y}) scale(${s * p})`}>
      <ContactShadow x={0} y={40} w={240} opacity={0.4} />
      {kind === 'basket'
        ? <g><path d="M-100 -40 L100 -40 L80 40 L-80 40 Z" fill={c} stroke={line(c)} strokeWidth={6} strokeLinejoin="round" />
          {[0, 1, 2].map((k) => <path key={k} d={`M-90 ${-20 + k * 22} L90 ${-20 + k * 22}`} stroke={shade(c, 0.3)} strokeWidth={5} />)}
          {[-50, 0, 50].map((dx, k) => <ellipse key={k} cx={dx} cy={-50} rx={46} ry={20} fill="#f2d39a" stroke={line('#f2d39a')} strokeWidth={4} />)}</g>
        : <g><path d="M-130 -30 Q0 80 130 -30 Z" fill={shade(c, 0.1)} stroke={line(c)} strokeWidth={7} strokeLinejoin="round" />
          <ellipse cx={0} cy={-30} rx={130} ry={22} fill={kind === 'wok' ? '#e9a23b' : '#c0392b'} stroke={line(c)} strokeWidth={6} />
          {kind === 'wok' ? <path d="M130 -30 L230 -60" stroke="#6a4a2a" strokeWidth={18} strokeLinecap="round" />
            : [-1, 1].map((k) => <path key={k} d={`M${k * 130} -30 q${k * 30} -10 ${k * 30} 20`} stroke={line(c)} strokeWidth={10} fill="none" strokeLinecap="round" />)}
          {kind === 'wok' && [-40, 10, 50].map((dx, k) => <circle key={k} cx={dx} cy={-34} r={10} fill={k === 1 ? '#7cc48a' : '#f6efe0'} />)}</g>}
      {[0, 1, 2].map((k) => <path key={k} d={`M${-40 + k * 40} ${-70 - ((frame * 2 + k * 25) % 70)} q16 -20 0 -40`} stroke="#ffffff" strokeWidth={8} fill="none"
        strokeLinecap="round" opacity={0.6 - ((frame * 2 + k * 25) % 70) / 120} />)}
    </g>
  );
};

/** a wok flame: `h` 0..1 of its height */
export const Flame: React.FC<{x: number; y: number; s?: number; h?: number; frame: number}> = ({x, y, s = 1, h = 0.5, frame}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <Glow x={0} y={-80 * h} r={260 * (0.5 + h)} color="#ff9a3c" opacity={0.5} />
    {[0, 1, 2].map((k) => {
      const ww = [110, 80, 48][k], hh = (180 + Math.sin(frame / 2 + k) * 30) * (0.3 + h) * [1, 0.8, 0.6][k];
      return <path key={k} d={`M${-ww} 0 Q${-ww * 0.8} ${-hh * 0.5} ${Math.sin(frame / 3 + k) * 20} ${-hh} Q${ww * 0.8} ${-hh * 0.5} ${ww} 0 Z`}
        fill={['#ff6a2a', '#ffb02e', '#fff0a0'][k]} />;
    })}
  </g>
);

/** a kitchen ticket printer; `p` 0..1 feeds the ticket out */
export const Printer: React.FC<{x: number; y: number; s?: number; p?: number; frame: number}> = ({x, y, s = 1, p = 0, frame}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ContactShadow x={0} y={120} w={420} opacity={0.4} />
    {p > 0 && (
      <g transform={`translate(0 ${-60 - 300 * p})`}>
        <rect x={-110} y={0} width={220} height={320 * p + 40} rx={12} fill="#ffffff" stroke={line('#ffffff')} strokeWidth={5} />
        {Array.from({length: 6}, (_, i) => i * 50 < 300 * p ? <rect key={i} x={-80} y={30 + i * 48} width={i % 2 ? 110 : 160} height={14} rx={7} fill="#5a5470" /> : null)}
        {p > 0.8 && <text x={0} y={340 * p - 10} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={34} fill="#2fbf71">PAID</text>}
      </g>
    )}
    <rect x={-170} y={-70} width={340} height={190} rx={50} fill={shade('#4a4a68', 0.2)} stroke={line('#4a4a68')} strokeWidth={7} />
    <rect x={-160} y={-80} width={320} height={170} rx={46} fill="#4a4a68" />
    <rect x={-130} y={-74} width={260} height={18} rx={9} fill="#16122e" />
    <circle cx={110} cy={40} r={14} fill={p > 0 ? '#2fbf71' : '#ff6a6a'} opacity={0.6 + 0.4 * Math.sin(frame / 4)} />
    <rect x={-120} y={-50} width={110} height={12} rx={6} fill="#ffffff" opacity={0.25} />
  </g>
);

/** a round wall clock; `turns` spins the hands */
export const Clock: React.FC<{x: number; y: number; r?: number; turns?: number}> = ({x, y, r = 110, turns = 0}) => (
  <g transform={`translate(${x} ${y})`}>
    <ContactShadow x={8} y={r + 16} w={r * 1.4} opacity={0.2} />
    <circle r={r + 14} fill={shade(GOLD, 0.15)} stroke={line(GOLD)} strokeWidth={7} />
    <circle r={r} fill={CREAM} />
    {Array.from({length: 12}, (_, i) => <rect key={i} x={-5} y={-r + 10} width={10} height={i % 3 ? 14 : 26} rx={5} fill="#5a5470" transform={`rotate(${i * 30})`} />)}
    <rect x={-8} y={-r * 0.55} width={16} height={r * 0.6} rx={8} fill="#2a2346" transform={`rotate(${turns * 30})`} />
    <rect x={-5} y={-r * 0.82} width={10} height={r * 0.86} rx={5} fill={CHILI} transform={`rotate(${turns * 360})`} />
    <circle r={14} fill="#2a2346" />
  </g>
);

/** a round dining table with two chairs seen from the front; centre top at (x, y) */
export const Table: React.FC<{x: number; y: number; s?: number; cloth?: string}> = ({x, y, s = 1, cloth = '#f7efe0'}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ContactShadow x={0} y={300} w={360} opacity={0.4} />
    {[-1, 1].map((k) => (
      <g key={k}>
        <rect x={k * 190 - 40} y={-60} width={80} height={200} rx={30} fill={shade('#9a5a34', 0.2)} stroke={line('#9a5a34')} strokeWidth={6} />
        <rect x={k * 190 - 40} y={140} width={10} height={160} rx={5} fill={line('#9a5a34')} />
        <rect x={k * 190 + 30} y={140} width={10} height={160} rx={5} fill={line('#9a5a34')} />
      </g>
    ))}
    <rect x={-14} y={30} width={28} height={260} rx={12} fill="#6a4a3a" />
    <ellipse cx={0} cy={290} rx={90} ry={16} fill="#6a4a3a" />
    <ellipse cx={0} cy={20} rx={200} ry={46} fill={shade(cloth, 0.12)} stroke={line(cloth)} strokeWidth={6} />
    <ellipse cx={0} cy={10} rx={196} ry={40} fill={cloth} />
    <ellipse cx={-60} cy={0} rx={70} ry={10} fill="#ffffff" opacity={0.5} />
  </g>
);

/** a ten dollar bill seen flat, rounded corners, no real currency art */
export const Bill: React.FC<{x: number; y: number; s?: number; rot?: number; op?: number}> = ({x, y, s = 1, rot = 0, op = 1}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={op}>
    <rect x={-120} y={-52} width={240} height={104} rx={16} fill={shade('#8fcf8a', 0.15)} stroke={line('#8fcf8a')} strokeWidth={5} />
    <rect x={-110} y={-44} width={220} height={88} rx={12} fill="#a8dca0" />
    <circle cx={0} cy={0} r={30} fill="none" stroke="#5c9a5a" strokeWidth={5} />
    <text x={-80} y={-12} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={30} fill="#3f7a40">10</text>
    <text x={80} y={30} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={30} fill="#3f7a40">10</text>
  </g>
);

/** a speech bubble with a word in it, tail toward (tx, ty) relative */
export const Bubble: React.FC<{x: number; y: number; w?: number; t: string; c?: string; s?: number; rot?: number; op?: number}> = ({
  x, y, w = 260, t, c = '#ffffff', s = 1, rot = 0, op = 1}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={op}>
    <rect x={-w / 2} y={-52} width={w} height={104} rx={52} fill={shade(c, 0.12)} stroke={line(c)} strokeWidth={6} />
    <rect x={-w / 2 + 4} y={-56} width={w - 8} height={100} rx={50} fill={c} />
    <path d="M-20 44 L-40 84 L10 48 Z" fill={c} stroke={line(c)} strokeWidth={5} strokeLinejoin="round" />
    <text x={0} y={14} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={40} fill="#2a2346">{t}</text>
  </g>
);

/** the steel kitchen pass, a long counter at y with a heat-lamp bar above */
export const Pass: React.FC<{y: number; frame: number; lamp?: boolean}> = ({y, frame, lamp = true}) => (
  <g>
    {lamp && <g>
      <rect x={-240} y={y - 520} width={1560} height={40} rx={20} fill="#5a5470" />
      {[160, 540, 920].map((x, i) => <g key={i}><Glow x={x} y={y - 400} r={220} color="#ff9a3c" opacity={0.25 + 0.05 * Math.sin(frame / 7 + i)} />
        <rect x={x - 70} y={y - 480} width={140} height={30} rx={14} fill="#ffb878" /></g>)}
    </g>}
    <rect x={-240} y={y} width={1560} height={70} rx={20} fill={shade(STEEL, 0.1)} stroke={line(STEEL)} strokeWidth={7} />
    <rect x={-240} y={y + 8} width={1560} height={14} fill="#ffffff" opacity={0.45} />
    <rect x={-240} y={y + 70} width={1560} height={900} fill={shade(STEEL, 0.35)} />
    {Array.from({length: 8}, (_, i) => <rect key={i} x={-200 + i * 200} y={y + 120} width={160} height={300} rx={24} fill={shade(STEEL, 0.28)} stroke={line(STEEL)} strokeWidth={4} />)}
  </g>
);

/** a growing stack of bills, n bills, bottom at (x, y) */
export const BillStack: React.FC<{x: number; y: number; n: number; s?: number}> = ({x, y, n, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ContactShadow x={0} y={10} w={280} opacity={0.4} />
    {Array.from({length: Math.max(0, Math.floor(n))}, (_, i) => (
      <g key={i} transform={`translate(${Math.sin(i * 1.7) * 6} ${-i * 14})`}>
        <rect x={-120} y={-12} width={240} height={22} rx={8} fill={i % 2 ? '#94d08c' : '#a8dca0'} stroke={line('#8fcf8a')} strokeWidth={3} />
      </g>
    ))}
  </g>
);

/**
 * A PERSON SEEN FROM BEHIND, walking away: the back of the head in hair, a ponytail that swings, a tee, arms that
 * swing against the stride, legs that alternate. Feet at (x, y), about 520 tall at s 1. Illustrative, no likeness.
 */
export const BackWalker: React.FC<{x: number; y: number; s?: number; walk: number; skin?: string; hair?: string; shirt?: string; pants?: string}> = ({
  x, y, s = 1, walk, skin = '#c98a5a', hair = '#20140e', shirt = '#2a2346', pants = '#3a3550'}) => {
  const st = Math.sin(walk * Math.PI * 2 * 1.6);
  const bob = Math.abs(st) * 8;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ContactShadow x={0} y={4} w={200} opacity={0.4} />
      <g transform={`translate(0 ${-bob})`}>
        {[-1, 1].map((k) => (
          <g key={k} transform={`rotate(${st * 16 * k} ${k * 30} -230)`}>
            <rect x={k * 30 - 24} y={-240} width={48} height={236} rx={24} fill={pants} stroke={line(pants)} strokeWidth={6} />
            <ellipse cx={k * 30} cy={-6} rx={34} ry={18} fill="#2a2346" />
          </g>
        ))}
        {[-1, 1].map((k) => (
          <g key={`a${k}`} transform={`rotate(${-st * 22 * k} ${k * 78} -440)`}>
            <rect x={k * 78 - 20} y={-450} width={40} height={190} rx={20} fill={shade(shirt, 0.1)} stroke={line(shirt)} strokeWidth={6} />
            <circle cx={k * 78} cy={-255} r={22} fill={skin} stroke={line(skin)} strokeWidth={5} />
          </g>
        ))}
        <rect x={-92} y={-470} width={184} height={250} rx={60} fill={shirt} stroke={line(shirt)} strokeWidth={7} />
        <path d="M-60 -440 Q0 -456 60 -440" stroke="#ffffff" strokeWidth={8} opacity={0.18} fill="none" strokeLinecap="round" />
        <rect x={-22} y={-500} width={44} height={40} rx={14} fill={skin} />
        <circle cx={0} cy={-560} r={72} fill={hair} stroke={line(hair)} strokeWidth={6} />
        <path d={`M0 -520 Q${10 + st * 18} -440 ${st * 26} -390`} stroke={hair} strokeWidth={34} fill="none" strokeLinecap="round" />
        <circle cx={-24} cy={-590} r={18} fill="#ffffff" opacity={0.12} />
      </g>
    </g>
  );
};

export {lerp, clamp01, ease, easeOutBack};
