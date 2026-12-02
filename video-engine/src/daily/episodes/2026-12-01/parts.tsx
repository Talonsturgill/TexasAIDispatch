import React from 'react';
import {ContactShadow, Glow, clamp01, ease, easeOutBack, lerp} from '../../../look/Kit';
import {light, line, mix, shade} from '../../../look/color';
import {FONT} from '../../../lib/type';

/**
 * june-july-1201 parts: a South Texas cotton farm on the Coastal Bend and the AgriLife team's digital twin of it. Every
 * drawing is original, lit from the upper left, outlined in its own deep hue, rounded, with no logo of any real
 * university, agency or company. The farmer and the team are illustrative v2 cast, never a real likeness.
 */
export const RED = '#ff4b5c';
export const AMBER = '#ffb23e';
export const MINT = '#3fe6b8';
export const MINT_D = '#14a37c';
export const PAPER = '#fff6e4';
export const INK = '#2a2156';
export const LEAF = '#5f9e3a';
export const SOIL = '#b9784a';
export const MUD = '#7a5236';
export const GREEN_OK = '#1fbf7a';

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

/** one cotton plant: a lit leafy bush with bolls that go from green and shut (open 0) to burst white lint (open 1).
 * `glass` draws it as the digital twin: translucent mint with a bright rim. `wet` greys and droops it. */
export const CottonPlant: React.FC<{x: number; y: number; s?: number; open?: number; glass?: boolean; wet?: number; frame?: number;
  seed?: number}> = ({x, y, s = 1, open = 0, glass = false, wet = 0, frame = 0, seed = 1}) => {
  const sway = Math.sin(frame / 22 + seed) * 3 * (1 - wet);
  const leaf = glass ? MINT : mix(LEAF, '#7a8a6a', wet * 0.6);
  const leafOp = glass ? 0.38 : 1;
  const stroke = glass ? '#b8fff0' : line(leaf);
  const bolls: [number, number][] = [[-38, -118], [30, -150], [-6, -196], [44, -88], [-52, -170]];
  const droop = wet * 14;
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${sway})`}>
      {!glass && <ContactShadow x={0} y={4} w={150} opacity={0.3} />}
      <path d="M0 0 Q-4 -80 -2 -200" stroke={glass ? '#b8fff0' : '#6b4a2a'} strokeWidth={10} strokeLinecap="round" fill="none" opacity={glass ? 0.7 : 1} />
      {[[-54, -70, 1.0], [52, -96, 0.9], [-40, -146, 0.85], [40, -176, 0.8], [0, -214, 0.7], [-70, -120, 0.75], [66, -140, 0.7]].map(([lx, ly, k], i) => (
        <g key={i} transform={`translate(${lx} ${ly + droop * (i % 2 ? 1 : 0.6)}) rotate(${(lx as number) > 0 ? 20 + droop : -20 - droop}) scale(${k})`}>
          <path d="M0 34 C-14 20 -40 14 -38 -6 C-36 -22 -20 -18 -16 -12 C-18 -30 -6 -40 0 -38 C6 -40 18 -30 16 -12 C20 -18 36 -22 38 -6 C40 14 14 20 0 34 Z" fill={leaf} opacity={leafOp} stroke={stroke} strokeWidth={5} />
          {!glass && <path d="M-6 -18 C8 -20 14 -6 6 10" stroke={light(leaf, 0.45)} strokeWidth={6} strokeLinecap="round" fill="none" opacity={0.7} />}
          {!glass && <path d="M0 -26 L0 26" stroke={shade(leaf, 0.3)} strokeWidth={3} opacity={0.6} />}
        </g>
      ))}
      {bolls.map(([bx, by], i) => {
        const o = clamp01(open * 1.3 - i * 0.08);
        const lint = glass ? '#eafff8' : mix('#fbf6ea', '#b8b2a8', wet * 0.7);
        return (
          <g key={`b${i}`} transform={`translate(${bx} ${by + droop})`}>
            {o < 0.5
              ? <ellipse cx={0} cy={0} rx={18 + o * 8} ry={22} fill={glass ? MINT : '#7fae4a'} opacity={glass ? 0.6 : 1} stroke={glass ? '#b8fff0' : line('#7fae4a')} strokeWidth={4} />
              : <g>
                  {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={Math.cos(a * Math.PI / 180) * 14 * o} cy={Math.sin(a * Math.PI / 180) * 12 * o}
                    rx={16 * o} ry={14 * o} fill={lint} opacity={glass ? 0.85 : 1} stroke={glass ? '#b8fff0' : line('#e8e2d4')} strokeWidth={3} />)}
                  <path d="M-14 16 L0 6 L14 16" stroke={glass ? MINT_D : '#6b4a2a'} strokeWidth={4} fill="none" strokeLinecap="round" />
                </g>}
          </g>
        );
      })}
      {glass && <ellipse cx={0} cy={-120} rx={110} ry={140} fill="none" stroke="#b8fff0" strokeWidth={3} opacity={0.35} />}
    </g>
  );
};

/** a 2024 June and July calendar side by side, the film's throughline. July's header circled in red, a pin in June 18th,
 * a green check on June 24th, a HARVEST tag that slides from June 18th to late July, rain soaking, a star, a heat strip
 * clipped on top and a storm cloud sticker. */
export const Calendar: React.FC<{x: number; y: number; s?: number; rot?: number; frame: number; circle?: number; pin?: number;
  glow?: number; check?: number; tag?: number; soak?: number; star?: number; heat?: number; cloud?: number}> = ({
  x, y, s = 1, rot = 0, frame, circle = 0, pin = 0, glow = 0, check = 0, tag = -1, soak = 0, star = 0, heat = 0, cloud = 0,
}) => {
  const W = 760, H = 540, CW = 48, CH = 46;
  const cell = (month: 0 | 1, d: number): [number, number] => {
    const start = month === 0 ? 6 : 1; // June 1st 2024 a Saturday, July 1st a Monday
    const k = start + d - 1;
    const ox = month === 0 ? -W / 2 + 30 : 22;
    return [ox + (k % 7) * CW + CW / 2, -H / 2 + 150 + Math.floor(k / 7) * CH + CH / 2];
  };
  const paper = mix(PAPER, '#c9d6e6', soak * 0.45);
  const month = (m: 0 | 1) => {
    const n = m === 0 ? 30 : 31;
    const [hx] = cell(m, 4);
    return (
      <g>
        <Word x={m === 0 ? -W / 4 + 8 : W / 4 - 8} y={-H / 2 + 96} t={m === 0 ? 'JUNE' : 'JULY'} size={56} c={m === 0 ? '#2f6fb8' : RED} />
        {Array.from({length: n}, (_, i) => {
          const [cx, cy] = cell(m, i + 1);
          const late = m === 1 && i + 1 >= 22 && i + 1 <= 26;
          return <g key={i}>
            <rect x={cx - CW / 2 + 3} y={cy - CH / 2 + 3} width={CW - 6} height={CH - 6} rx={10} fill={late && tag > 0.5 ? mix('#fff1c4', '#ffd27a', clamp01(tag)) : '#ffffff'}
              opacity={0.85} />
            <text x={cx} y={cy + 9} textAnchor="middle" fontFamily={FONT.body} fontWeight={800} fontSize={24} fill={mix(INK, '#4a5a8a', soak * 0.5)}>{i + 1}</text>
          </g>;
        })}
        <rect x={hx - 200} y={-H / 2 + 128} width={0} height={0} />
      </g>
    );
  };
  const [p18x, p18y] = cell(0, 18);
  const [p24x, p24y] = cell(0, 24);
  const [l26x, l26y] = cell(1, 24);
  const tq = clamp01(tag);
  const tx = lerp(p18x, l26x, ease(tq)), ty = lerp(p18y, l26y, ease(tq)) - Math.sin(tq * Math.PI) * 120;
  const circLen = 1100;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <ContactShadow x={0} y={H / 2 + 30} w={W * 0.9} opacity={0.28} />
      <rect x={-W / 2} y={-H / 2} width={W} height={H} rx={36} fill={line(paper)} transform="translate(8 10)" opacity={0.35} />
      <rect x={-W / 2} y={-H / 2} width={W} height={H} rx={36} fill={paper} stroke={line(paper)} strokeWidth={8} />
      <rect x={-W / 2 + 14} y={-H / 2 + 14} width={W - 28} height={30} rx={15} fill="#ffffff" opacity={0.5} />
      <path d={`M0 ${-H / 2 + 40} L0 ${H / 2 - 30}`} stroke={mix(PAPER, INK, 0.2)} strokeWidth={4} strokeDasharray="10 12" />
      {/* the binder clip */}
      <rect x={-70} y={-H / 2 - 40} width={140} height={70} rx={20} fill="#5a6078" stroke={line('#5a6078')} strokeWidth={6} />
      <rect x={-50} y={-H / 2 - 30} width={100} height={14} rx={7} fill="#9aa3bd" />
      {month(0)}{month(1)}
      {/* July circled in red, drawn on */}
      <ellipse cx={W / 4 - 8} cy={-H / 2 + 78} rx={150} ry={62} fill="none" stroke={RED} strokeWidth={14} strokeLinecap="round"
        strokeDasharray={`${circLen * clamp01(circle)} ${circLen}`} transform={`rotate(-6 ${W / 4 - 8} ${-H / 2 + 78})`} opacity={circle > 0 ? 1 : 0} />
      {/* the glowing June 18th pin */}
      {pin > 0 && <g transform={`translate(${p18x} ${p18y - 40 * (1 - clamp01(pin))}) scale(${0.6 + 0.4 * easeOutBack(clamp01(pin), 2)})`}>
        <Glow x={0} y={0} r={90} color={MINT} opacity={0.35 + glow * 0.5 * (0.6 + 0.4 * Math.sin(frame / 4))} />
        <circle cx={0} cy={0} r={30} fill="none" stroke={MINT_D} strokeWidth={8} />
        <path d="M0 -8 L0 -64" stroke="#7a8098" strokeWidth={8} strokeLinecap="round" />
        <circle cx={0} cy={-70} r={22} fill={MINT} stroke={line(MINT)} strokeWidth={6} />
        <circle cx={-7} cy={-77} r={7} fill="#ffffff" opacity={0.8} />
      </g>}
      {/* the green check on June 24th */}
      {check > 0 && <path d={`M${p24x - 26} ${p24y - 2} L${p24x - 6} ${p24y + 20} L${p24x + 34} ${p24y - 34}`} stroke={GREEN_OK} strokeWidth={13}
        strokeLinecap="round" strokeLinejoin="round" fill="none" strokeDasharray={`${160 * clamp01(check)} 200`} />}
      {/* a star by June 18th, drawn by the farmer at the end */}
      {star > 0 && <path d={`M${p18x + 40} ${p18y - 50} l8 18 l20 2 l-15 13 l5 20 l-18 -11 l-18 11 l5 -20 l-15 -13 l20 -2 Z`} fill={AMBER}
        stroke={line(AMBER)} strokeWidth={5} transform={`translate(${p18x + 40} ${p18y - 30}) scale(${easeOutBack(clamp01(star), 2.2)}) translate(${-p18x - 40} ${-p18y + 30})`} />}
      {/* the HARVEST tag, hopping from June 18th to late July */}
      {tag >= 0 && <g transform={`translate(${tx} ${ty}) rotate(${lerp(-6, 8, tq)})`}>
        <rect x={-70} y={-62} width={140} height={44} rx={16} fill={AMBER} stroke={line(AMBER)} strokeWidth={5} />
        <text x={0} y={-31} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={24} fill={INK}>HARVEST</text>
      </g>}
      {/* soaking: drips and runs down the page */}
      {soak > 0 && Array.from({length: 12}, (_, i) => {
        const dx = -W / 2 + 40 + i * 62, run = ((frame * (2 + (i % 3)) + i * 40) % 260);
        return <g key={i} opacity={soak}>
          <path d={`M${dx} ${-H / 2 + 20} l0 ${60 + run}`} stroke="#8fb4e8" strokeWidth={8} strokeLinecap="round" opacity={0.5} />
          <ellipse cx={dx} cy={-H / 2 + 84 + run} rx={8} ry={11} fill="#a8c8f0" opacity={0.8} />
        </g>;
      })}
      {/* the heat map strip clipped over the top */}
      {heat > 0 && <g transform={`translate(0 ${-H / 2 - 30 - (1 - ease(heat)) * 160}) rotate(-3)`} opacity={clamp01(heat * 2)}>
        <rect x={-300} y={-40} width={600} height={80} rx={20} fill="#2b2d4a" stroke={line('#2b2d4a')} strokeWidth={6} />
        {Array.from({length: 12}, (_, i) => <rect key={i} x={-284 + i * 47.5} y={-26} width={42} height={52} rx={8}
          fill={mix('#2fbf5a', '#ffcc3c', (Math.sin(i * 1.7) + 1) / 2)} />)}
      </g>}
      {/* the storm cloud sticker over late July */}
      {cloud > 0 && <g transform={`translate(${l26x + 20} ${l26y - 30}) scale(${easeOutBack(clamp01(cloud), 2.4)}) rotate(8)`}>
        <path d="M-60 20 Q-70 -20 -30 -24 Q-20 -60 20 -44 Q60 -50 60 -10 Q84 4 60 26 Z" fill="#5f6a8a" stroke={line('#5f6a8a')} strokeWidth={5} />
        <path d="M-10 26 l-10 26 l14 -4 l-8 24" stroke={AMBER} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>}
    </g>
  );
};

/** the red marker the farmer circles July with */
export const Marker: React.FC<{x: number; y: number; s?: number; rot?: number}> = ({x, y, s = 1, rot = 30}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-14} y={-90} width={28} height={110} rx={12} fill={RED} stroke={line(RED)} strokeWidth={5} />
    <rect x={-14} y={-96} width={28} height={30} rx={10} fill="#ffffff" stroke={line('#ffffff')} strokeWidth={4} />
    <path d="M-10 20 L0 44 L10 20 Z" fill="#3a2a2a" />
    <rect x={-8} y={-80} width={6} height={80} rx={3} fill="#ffffff" opacity={0.35} />
  </g>
);

/** the tailgate of the farmer's pickup, seen from behind at close range, the calendar clipped to it */
export const Tailgate: React.FC<{y: number; paint?: string; frame: number; sink?: number}> = ({y, paint = '#d64545', sink = 0}) => (
  <g transform={`translate(0 ${sink})`}>
    <rect x={40} y={y} width={1000} height={420} rx={50} fill={paint} stroke={line(paint)} strokeWidth={10} />
    <rect x={60} y={y + 20} width={960} height={60} rx={26} fill={light(paint, 0.25)} opacity={0.6} />
    <rect x={40} y={y + 320} width={1000} height={100} rx={40} fill={shade(paint, 0.35)} />
    <rect x={-20} y={y + 360} width={1120} height={70} rx={30} fill="#c9cfdf" stroke={line('#c9cfdf')} strokeWidth={6} />
    {[120, 960].map((lx) => <rect key={lx} x={lx - 40} y={y + 120} width={80} height={140} rx={24} fill="#ff6a6a" stroke={line('#ff6a6a')} strokeWidth={6} />)}
  </g>
);

/** a rain gauge on a fence post, with an inch scale, filling and overflowing */
export const RainGauge: React.FC<{x: number; y: number; s?: number; level: number; frame: number}> = ({x, y, s = 1, level, frame}) => {
  const lv = clamp01(level);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-60} y={-40} width={120} height={900} rx={30} fill="#8a6440" stroke={line('#8a6440')} strokeWidth={8} />
      <rect x={-44} y={-30} width={22} height={880} rx={10} fill={light('#8a6440', 0.25)} opacity={0.6} />
      <g transform="translate(0 -40)">
        <rect x={-90} y={-560} width={180} height={560} rx={60} fill="#e8f4ff" opacity={0.55} stroke="#cfe6ff" strokeWidth={8} />
        <rect x={-74} y={-544 + 520 * (1 - lv)} width={148} height={520 * lv} rx={40} fill="#4a9be8" opacity={0.85} />
        {[1, 2, 3, 4, 5].map((n) => <g key={n}>
          <path d={`M-90 ${-20 - n * 100} l40 0`} stroke={INK} strokeWidth={6} strokeLinecap="round" />
          <text x={-40} y={-10 - n * 100} fontFamily={FONT.body} fontWeight={900} fontSize={34} fill={INK}>{n}</text>
        </g>)}
        <rect x={50} y={-540} width={18} height={500} rx={9} fill="#ffffff" opacity={0.5} />
        {lv > 0.95 && [0, 1, 2, 3].map((i) => {
          const ph = ((frame / 8 + i * 0.27) % 1);
          return <ellipse key={i} cx={(i % 2 ? 1 : -1) * (100 + ph * 60)} cy={-560 + ph * 300} rx={10} ry={14} fill="#7ab8f5" opacity={1 - ph} />;
        })}
      </g>
    </g>
  );
};

/** a stack of coins */
export const Coins: React.FC<{x: number; y: number; s?: number; n?: number; tip?: number; sink?: number}> = ({x, y, s = 1, n = 7, tip = 0, sink = 0}) => (
  <g transform={`translate(${x} ${y + sink}) scale(${s})`}>
    {Array.from({length: n}, (_, i) => {
      const off = tip * i * i * 2.2;
      return <g key={i} transform={`translate(${off} ${-i * 26 + tip * i * 6}) rotate(${tip * i * 6})`}>
        <ellipse cx={0} cy={10} rx={70} ry={24} fill="#c8902a" stroke={line('#e8b23e')} strokeWidth={5} />
        <ellipse cx={0} cy={0} rx={70} ry={24} fill="#f3c44a" stroke={line('#f3c44a')} strokeWidth={5} />
        <ellipse cx={-14} cy={-4} rx={30} ry={8} fill="#fff1b8" opacity={0.7} />
      </g>;
    })}
  </g>
);

/** a satellite, two panels and a body with a little eye */
export const Satellite: React.FC<{x: number; y: number; s?: number; frame: number}> = ({x, y, s = 1, frame}) => (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(${-10 + Math.sin(frame / 20) * 4})`}>
    {[-1, 1].map((d) => <g key={d}>
      <rect x={d > 0 ? 60 : -200} y={-36} width={140} height={72} rx={14} fill="#3a5fc8" stroke={line('#3a5fc8')} strokeWidth={6} />
      {[0, 1, 2].map((i) => <path key={i} d={`M${(d > 0 ? 60 : -200) + 35 + i * 35} -36 l0 72`} stroke="#8fb0ff" strokeWidth={3} />)}
      <path d={`M${d * 40} 0 L${d * 60} 0`} stroke="#9aa3bd" strokeWidth={10} />
    </g>)}
    <rect x={-46} y={-50} width={92} height={100} rx={28} fill="#e9edf7" stroke={line('#e9edf7')} strokeWidth={6} />
    <circle cx={0} cy={0} r={18} fill="#2b2d4a" />
    <circle cx={4} cy={-4} r={7} fill={MINT} />
  </g>
);

/** a canopy heat map of crop rows, blooming row by row green to gold */
export const HeatMap: React.FC<{w: number; h: number; p: number; frame: number}> = ({w, h, p, frame}) => {
  const rows = 9, cols = 14;
  return (
    <g>
      <rect x={0} y={0} width={w} height={h} fill="#1f2740" />
      {Array.from({length: rows * cols}, (_, k) => {
        const r = Math.floor(k / cols), c = k % cols;
        const on = clamp01(p * (rows + 3) - r);
        const v = (Math.sin(c * 0.7 + r * 1.3) + Math.cos(c * 0.31 - r * 0.5) + 2) / 4;
        const col = mix('#2fbf5a', v > 0.6 ? '#ffcc3c' : '#7fe06a', v);
        return <rect key={k} x={20 + c * ((w - 40) / cols)} y={20 + r * ((h - 40) / rows)} width={(w - 40) / cols - 6} height={(h - 40) / rows - 8} rx={8}
          fill={col} opacity={on * (0.85 + 0.15 * Math.sin(frame / 6 + k))} />;
      })}
    </g>
  );
};

/** the drone case on the ground, its lid open */
export const DroneCase: React.FC<{x: number; y: number; s?: number; open?: number}> = ({x, y, s = 1, open = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ContactShadow x={0} y={6} w={300} opacity={0.35} />
    <rect x={-140} y={-80} width={280} height={84} rx={22} fill="#3a3f58" stroke={line('#3a3f58')} strokeWidth={6} />
    <rect x={-120} y={-70} width={240} height={30} rx={12} fill="#5a6078" />
    <g transform={`translate(-140 -80) rotate(${-110 * open})`}>
      <rect x={0} y={-12} width={280} height={24} rx={12} fill="#4a506c" stroke={line('#4a506c')} strokeWidth={6} />
    </g>
  </g>
);

/** a wall of storm cloud rolling in off the Gulf */
export const StormWall: React.FC<{x: number; y: number; w: number; frame: number; p: number}> = ({x, y, w, frame, p}) => (
  <g transform={`translate(${x} ${y})`} opacity={clamp01(p * 1.4)}>
    <path d={`M0 0 Q${w * 0.1} -120 ${w * 0.25} -60 Q${w * 0.35} -190 ${w * 0.5} -90 Q${w * 0.65} -200 ${w * 0.8} -80 Q${w * 0.95} -150 ${w} -40 L${w} 150 Q${w * 0.9} 230 ${w * 0.8} 160 Q${w * 0.7} 240 ${w * 0.6} 170 Q${w * 0.5} 250 ${w * 0.4} 165 Q${w * 0.3} 240 ${w * 0.2} 170 Q${w * 0.1} 235 0 160 Z`}
      fill="#4a5070" stroke={line('#4a5070')} strokeWidth={8} />
    <path d={`M${w * 0.1} -40 Q${w * 0.3} -120 ${w * 0.5} -50`} stroke="#8a90b0" strokeWidth={16} fill="none" strokeLinecap="round" opacity={0.6} />
    {Array.from({length: 9}, (_, i) => {
      const cx = w * (0.06 + i * 0.11), cy = -110 - ((i * 37) % 70) + Math.sin(frame / 25 + i) * 6, r = 90 + ((i * 53) % 50);
      return <g key={`p${i}`}><circle cx={cx} cy={cy} r={r} fill="#565c80" stroke={line('#565c80')} strokeWidth={6} />
        <circle cx={cx - r * 0.3} cy={cy - r * 0.35} r={r * 0.45} fill="#7a80a6" opacity={0.7} /></g>;
    })}
    {Array.from({length: 16}, (_, i) => {
      const rx = (i * 83 + frame * 6) % w;
      return <path key={i} d={`M${rx} 220 l-30 ${300 + (i % 3) * 80}`} stroke="#9fb0d8" strokeWidth={6} strokeLinecap="round" opacity={0.5} />;
    })}
  </g>
);

/** rain streaks over the whole frame */
export const Rain: React.FC<{frame: number; p: number; n?: number}> = ({frame, p, n = 60}) => (
  <g opacity={clamp01(p)}>
    {Array.from({length: n}, (_, i) => {
      const x = ((i * 137 + frame * 9) % 1240) - 80, y = ((i * 211 + frame * 46) % 2100) - 120;
      return <path key={i} d={`M${x} ${y} l-18 70`} stroke="#d6e4ff" strokeWidth={5} strokeLinecap="round" opacity={0.55} />;
    })}
  </g>
);

/** mud spray thrown from a spinning wheel */
export const MudSpray: React.FC<{x: number; y: number; frame: number; p: number}> = ({x, y, frame, p}) => (
  <g opacity={clamp01(p)}>
    {Array.from({length: 14}, (_, i) => {
      const ph = ((frame / 10 + i * 0.13) % 1);
      return <circle key={i} cx={x - ph * (160 + (i % 4) * 50)} cy={y - Math.sin(ph * Math.PI) * (140 + (i % 3) * 40)} r={12 - ph * 6} fill={MUD} />;
    })}
  </g>
);

export {ContactShadow, Glow};
