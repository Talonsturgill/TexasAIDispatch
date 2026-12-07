import React from 'react';
import {DEFAULT_ART, useArtV3} from '../../../look3/art';
import {voiceFor} from '../../../look3/fonts';
import {clamp01, hash01, mix, rgba} from '../../../look3/paint';

/**
 * rack-count-1207 parts. Flat look v3: one fill and one shade toward palette.shade, lit from screen left,
 * ink line work, no gradients, glass, blur or glow, and NO FACE ON ANY MACHINE. The scan mast is a plain
 * column on a round base: its readers are small boxes stepped up ONE side (never a pair), and it acts
 * through its climbing light bar, its wheels and the tags it changes.
 * Colour jobs (board.art.palette_jobs): accent crimson is the robot's call, a slot flagged for review.
 * accent2 teal is "known": a slot the scan has read and the twin has filled. Everything else is the
 * building's own muted colour: tag stock, galvanized grey, worn beam ochre, kraft cartons, sealed concrete.
 */
export const usePaint = () => {
  const art = useArtV3() ?? DEFAULT_ART;
  const p = art.palette;
  const shd = (c: string, k = 0.42) => mix(c, p.shade, k);
  const voice = voiceFor(art.type);
  const floor = p.ground;
  const wall = mix(p.sky, p.shade, 0.18);
  const ceiling = mix(p.sky, p.shade, 0.32);
  const upright = mix('#3d5266', p.shade, 0.25);
  const beam = mix('#c08a3a', p.shade, 0.3);
  const kraft = mix('#b88d5c', p.shade, 0.18);
  const kraftDk = mix('#8f6a42', p.shade, 0.25);
  const wood = mix('#a88a5c', p.shade, 0.3);
  const steel = mix('#a9b0b4', p.shade, 0.2);
  const robotBody = mix('#e4e2da', p.shade, 0.12);
  const robotDark = mix(p.ink, p.shade, 0.35);
  const liftYellow = mix('#d8b13a', p.shade, 0.22);
  const hivis = mix('#cfd23e', p.shade, 0.15);
  const room = mix(p.ink, p.shade, 0.35);
  return {p, shd, voice, floor, wall, ceiling, upright, beam, kraft, kraftDk, wood, steel, robotBody, robotDark, liftYellow,
    hivis, room, art};
};
export type Paint = ReturnType<typeof usePaint>;

export {clamp01, hash01, mix, rgba};
export const ease = (u: number) => {const q = clamp01(u); return q * q * (3 - 2 * q);};
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** overshoot then settle, 0 to 1 */
export const pop = (s: number, d = 0.35) => {
  if (s <= 0) return 0;
  const q = s / d;
  if (q < 1) return 1.12 * (1 - Math.pow(1 - q, 3));
  return 1 + 0.12 * Math.exp(-(q - 1) * 4) * Math.cos((q - 1) * 6);
};
/** a wind-up before a drive: pulls back, travels past, settles */
export const drive = (s: number, wind = 0.14, travel = 0.22) => {
  if (s <= 0) return 0;
  if (s < wind) return -0.12 * Math.sin((s / wind) * Math.PI * 0.5);
  const q = (s - wind) / travel;
  if (q < 1) return -0.12 + 1.2 * (1 - Math.pow(1 - q, 3));
  return 1 + 0.08 * Math.exp(-(q - 1) * 3) * Math.cos((q - 1) * 5);
};
/** a damped bounce after an impact at s = 0 */
export const jolt = (s: number) => (s <= 0 ? 0 : Math.exp(-s * 4.2) * Math.sin(s * 15 + 0.3));

export const svg = (children: React.ReactNode) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>{children}</svg>
);

export const Shadow: React.FC<{P: Paint; x: number; y: number; w: number; o?: number}> = ({P, x, y, w, o = 0.42}) => (
  <ellipse cx={x + w * 0.08} cy={y + 4} rx={w / 2} ry={w * 0.08} fill={rgba(P.p.ink, o * 0.5)} />
);

export const Txt: React.FC<{P: Paint; x: number; y: number; size?: number; fill?: string; anchor?: 'start' | 'middle' | 'end';
  weight?: number; children: React.ReactNode; body?: boolean; spacing?: number; opacity?: number}> =
  ({P, x, y, size = 40, fill, anchor = 'middle', weight = 700, children, body, spacing = 1.5, opacity = 1}) => (
    <text x={x} y={y} textAnchor={anchor} fontFamily={body ? P.voice.body : P.voice.display} fontWeight={weight} fontSize={size}
      fill={fill ?? P.p.ink} letterSpacing={spacing} opacity={opacity}>{children}</text>
  );

// ============================================================================================ the building
/**
 * THE WAREHOUSE, seen down an aisle: a ceiling of high-bay lamp strips, a back wall with one dock door,
 * and sealed concrete. Drawn over the whole frame EXCEPT the dock door, which is cut out so the stage's
 * Blackland region shows through it. `door` is the door rect in frame pixels, or null for no door.
 */
export const Building: React.FC<{P: Paint; horizon?: number; door?: [number, number, number, number] | null; open?: number;
  lamps?: boolean}> = ({P, horizon = 900, door = [430, 620, 220, 280], open = 1, lamps = true}) => {
  const {p, wall, ceiling, floor, shd} = P;
  const [dx, dy, dw, dh] = door ?? [0, 0, 0, 0];
  const dTop = dy + dh * (1 - open);
  const hole = door && open > 0.02 ? ` M${dx} ${dTop} L${dx + dw} ${dTop} L${dx + dw} ${dy + dh} L${dx} ${dy + dh} Z` : '';
  return (
    <g>
      <path d={`M-20 -20 L1100 -20 L1100 1940 L-20 1940 Z${hole}`} fill={wall} fillRule="evenodd" />
      <rect x={-20} y={-20} width={1120} height={horizon - 380} fill={ceiling} />
      {/* roof trusses: flat ink lines receding */}
      {Array.from({length: 6}, (_, i) => {
        const y = 40 + i * i * 14;
        return <path key={i} d={`M-20 ${y} L1100 ${y}`} stroke={shd(ceiling, 0.35)} strokeWidth={10 - i} />;
      })}
      {lamps && Array.from({length: 5}, (_, i) => {
        const y = 70 + i * i * 16, w = 260 - i * 38;
        return <g key={i}>
          <rect x={540 - w / 2} y={y} width={w} height={14 - i * 2} fill={mix(p.paper, '#ffffff', 0.5)} stroke={p.ink} strokeWidth={2} />
        </g>;
      })}
      {/* the dock door frame and its rolled shutter */}
      {door && <g>
        <rect x={dx - 14} y={dy - 30} width={dw + 28} height={dh + 30} fill="none" stroke={p.ink} strokeWidth={6} />
        <rect x={dx - 14} y={dy - 30} width={dw + 28} height={30 + dh * (1 - open)} fill={shd(wall, 0.25)} stroke={p.ink} strokeWidth={4} />
        {Array.from({length: Math.floor((dh * (1 - open)) / 18)}, (_, k) => (
          <path key={k} d={`M${dx - 14} ${dy + 6 + k * 18} L${dx + dw + 14} ${dy + 6 + k * 18}`} stroke={shd(wall, 0.45)} strokeWidth={2} />
        ))}
        <rect x={dx - 30} y={dy + dh - 8} width={dw + 60} height={16} fill={mix(p.ink, p.shade, 0.4)} />
      </g>}
      {/* the floor: sealed concrete with flat bands and two yellow aisle lines */}
      <rect x={-20} y={horizon} width={1120} height={1960 - horizon} fill={floor} />
      <rect x={-20} y={horizon} width={1120} height={40} fill={shd(floor, 0.18)} />
      <path d={`M540 ${horizon} L-200 1940 M540 ${horizon} L1280 1940`} stroke={mix(P.hivis, floor, 0.35)} strokeWidth={10} />
      {/* worn patches: maintained but worn */}
      {[[220, 1500, 260], [700, 1300, 180]].map(([x, y, w], i) => (
        <path key={i} d={`M${x - w / 2} ${y} L${x + w / 2} ${y} M${x - w / 3} ${y + 14} L${x + w / 4} ${y + 14}`} stroke={shd(floor, 0.12)} strokeWidth={5} />
      ))}
    </g>
  );
};

/** where a slot's tag state lives: 'blank' tag stock, 'pencil' a tally, 'known' teal, 'flag' crimson, 'tick' checked */
export type TagState = 'blank' | 'pencil' | 'known' | 'flag' | 'tick';

/** A PAPER TAG hung on a beam: card stock with a punched hole, a string, a slot code, and its state. */
export const Tag: React.FC<{P: Paint; x: number; y: number; s?: number; state: TagState; code?: string; swing?: number;
  label?: string}> = ({P, x, y, s = 1, state, code = '4C', swing = 0, label}) => {
  const {p, shd} = P;
  const fill = state === 'known' ? p.accent2 : state === 'flag' ? p.accent : p.paper;
  const ink = state === 'known' || state === 'flag' ? p.paper : p.ink;
  return (
    <g transform={`translate(${x} ${y}) rotate(${swing}) scale(${s})`}>
      <path d="M0 -40 L0 -6" stroke={p.ink} strokeWidth={3} />
      <path d="M-46 0 L36 0 L52 18 L52 108 L-46 108 Z" fill={fill} stroke={p.ink} strokeWidth={4} />
      <path d="M36 0 L52 18 L36 18 Z" fill={shd(fill, 0.3)} stroke={p.ink} strokeWidth={2} />
      <circle cx={-26} cy={18} r={8} fill={P.wall} stroke={p.ink} strokeWidth={3} />
      <text x={6} y={60} textAnchor="middle" fontFamily={P.voice.display} fontWeight={800} fontSize={34} fill={ink}>{code}</text>
      {state === 'pencil' && <path d="M-30 80 l6 18 M-18 80 l6 18 M-6 80 l6 18 M6 80 l6 18 M-34 92 L18 84" stroke={mix(p.ink, p.shade, 0.3)}
        strokeWidth={3} strokeLinecap="round" />}
      {state === 'known' && <path d="M-24 88 L36 88" stroke={p.paper} strokeWidth={5} strokeDasharray="6 5" />}
      {state === 'flag' && <text x={4} y={96} textAnchor="middle" fontFamily={P.voice.body} fontWeight={800} fontSize={17} fill={p.paper}>{label ?? 'REVIEW'}</text>}
      {state === 'tick' && <g>
        <rect x={-46} y={0} width={98} height={108} fill={rgba(p.accent, 0.18)} />
        <path d="M-22 84 L-6 98 L30 66" fill="none" stroke={p.ink} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
      </g>}
    </g>
  );
};

/** a stack of cartons on a pallet, flat cel shaded, a little lopsided. `damaged` dents a corner. */
export const PalletLoad: React.FC<{P: Paint; x: number; y: number; w: number; h: number; seed?: number; damaged?: boolean;
  empty?: boolean}> = ({P, x, y, w, h, seed = 0, damaged, empty}) => {
  const {p, shd, kraft, kraftDk, wood} = P;
  const ph = Math.max(8, h * 0.12);
  const rows = 2 + Math.floor(hash01(seed) * 2), cols = 2 + Math.floor(hash01(seed * 3 + 1) * 2);
  const ch = (h - ph) / rows * (0.86 + hash01(seed * 5) * 0.12), cw = w / cols;
  return (
    <g>
      <rect x={x} y={y - ph} width={w} height={ph} fill={wood} stroke={p.ink} strokeWidth={2.5} />
      {[0.08, 0.46, 0.84].map((u, i) => <rect key={i} x={x + w * u - 6} y={y - ph * 0.6} width={12} height={ph * 0.6} fill={shd(wood, 0.5)} />)}
      {!empty && Array.from({length: rows * cols}, (_, k) => {
        const r = Math.floor(k / cols), c = k % cols;
        const lean = (hash01(seed * 11 + k) - 0.5) * 3;
        const bx = x + c * cw + 2, by = y - ph - (r + 1) * ch;
        const dent = damaged && r === rows - 1 && c === cols - 1;
        const d = dent
          ? `M${bx} ${by + ch} L${bx} ${by} L${bx + cw * 0.55} ${by} L${bx + cw - 4} ${by + ch * 0.35} L${bx + cw - 10} ${by + ch * 0.5} L${bx + cw - 4} ${by + ch} Z`
          : `M${bx} ${by + ch} L${bx + lean} ${by} L${bx + cw - 4 + lean} ${by} L${bx + cw - 4} ${by + ch} Z`;
        return <g key={k}>
          <path d={d} fill={c === cols - 1 ? shd(kraft, 0.22) : kraft} stroke={p.ink} strokeWidth={2.5} strokeLinejoin="round" />
          <path d={`M${bx + cw * 0.15} ${by + ch * 0.5} L${bx + cw * 0.7} ${by + ch * 0.5}`} stroke={kraftDk} strokeWidth={3} />
        </g>;
      })}
    </g>
  );
};

/**
 * A RACK FACE seen straight on: uprights, beams at each level, a pallet load in each bay, and a tag on the
 * beam under each slot. `slot(level, bay)` returns that slot's state and whether it is empty or damaged.
 * x, y are the bottom left of the rack at the floor; levels count upward.
 */
export const RackFace: React.FC<{P: Paint; x: number; y: number; bays: number; levels: number; bayW: number; levelH: number;
  slot?: (level: number, bay: number) => {tag?: TagState; empty?: boolean; damaged?: boolean; code?: string; label?: string} | undefined;
  tagScale?: number; seed?: number}> = ({P, x, y, bays, levels, bayW, levelH, slot, tagScale = 0.5, seed = 0}) => {
  const {p, shd, upright, beam} = P;
  const W = bays * bayW, H = levels * levelH;
  const uw = Math.max(8, bayW * 0.06);
  const out: React.ReactNode[] = [];
  for (let L = 0; L < levels; L++) {
    for (let b = 0; b < bays; b++) {
      const st = slot?.(L, b) ?? {};
      const bx = x + b * bayW + uw, by = y - L * levelH;
      out.push(<PalletLoad key={`l${L}b${b}`} P={P} x={bx + bayW * 0.05} y={by - (L === 0 ? 0 : levelH * 0.08)} w={bayW - uw - bayW * 0.1}
        h={levelH * 0.78} seed={seed + L * 13 + b * 7} empty={st.empty} damaged={st.damaged} />);
    }
  }
  return (
    <g>
      <rect x={x + 12} y={y - H} width={W + uw} height={H} fill={rgba(p.ink, 0.08)} />
      {out}
      {Array.from({length: levels}, (_, L) => {
        const by = y - L * levelH - (L === 0 ? 0 : levelH * 0.08);
        return L === 0 ? null : <g key={L}>
          <rect x={x} y={by} width={W + uw} height={Math.max(10, levelH * 0.07)} fill={beam} stroke={p.ink} strokeWidth={2.5} />
          <rect x={x} y={by + Math.max(10, levelH * 0.07) * 0.6} width={W + uw} height={Math.max(4, levelH * 0.03)} fill={shd(beam, 0.4)} />
        </g>;
      })}
      {Array.from({length: bays + 1}, (_, b) => (
        <g key={b}>
          <rect x={x + b * bayW} y={y - H - 10} width={uw} height={H + 10} fill={upright} stroke={p.ink} strokeWidth={2.5} />
          {Array.from({length: Math.floor(H / 40)}, (_, k) => <rect key={k} x={x + b * bayW + uw * 0.35} y={y - H + 10 + k * 40} width={uw * 0.3}
            height={10} fill={shd(upright, 0.5)} />)}
        </g>
      ))}
      {Array.from({length: levels}, (_, L) => Array.from({length: bays}, (_, b) => {
        const st = slot?.(L, b);
        if (!st?.tag) return null;
        const by = y - L * levelH - (L === 0 ? 0 : levelH * 0.08);
        // the tag hangs INSIDE its own bay, at the front of the deck, so it reads with the slot it names
        const ty = by - 118 * tagScale - Math.max(8, levelH * 0.12);
        const ring = st.tag === 'flag' && st.empty;
        return <g key={`t${L}${b}`}>
          {ring && <rect x={x + b * bayW + uw + 6} y={by - levelH * 0.86} width={bayW - uw - 12} height={levelH * 0.78} fill="none" stroke={p.accent}
            strokeWidth={6} strokeDasharray="22 12" />}
          <Tag P={P} x={x + b * bayW + bayW * 0.5} y={ty + 30 * tagScale} s={tagScale} state={st.tag} code={st.code ?? ''}
          label={st.label} /></g>;
      }))}
    </g>
  );
};

/**
 * THE SCAN MAST, the lead. A round wheeled base, a plain column `h` px tall, readers stepped up its left
 * side (one each, off-centre, so nothing reads as a pair of eyes), a status lamp on the base and ONE light
 * bar that rides up the column to `bar` (0 to 1). `beam` draws the read beam from the bar toward +x.
 * (x, y) is the centre of the base on the floor.
 */
export const ScanMast: React.FC<{P: Paint; x: number; y: number; h: number; bar?: number; beam?: number; dir?: 1 | -1;
  spin?: number; lamp?: 'teal' | 'crimson' | 'off'}> = ({P, x, y, h, bar = 0, beam = 0, dir = 1, spin = 0, lamp = 'teal'}) => {
  const {p, shd, robotBody, robotDark} = P;
  const k = h / 1000;
  const bw = 300 * k, bh = 120 * k, cw = 70 * k;
  const colTop = y - bh - h * 0.86;
  const barY = lerp(y - bh - 40 * k, colTop + 30 * k, clamp01(bar));
  const readers = [0.18, 0.38, 0.58, 0.78];
  return (
    <g>
      <Shadow P={P} x={x} y={y} w={bw * 1.2} />
      {/* the base: a drum with a flat lit face and a shaded side */}
      <path d={`M${x - bw / 2} ${y - bh} L${x + bw / 2} ${y - bh} L${x + bw / 2} ${y - 18 * k} Q${x} ${y + 14 * k} ${x - bw / 2} ${y - 18 * k} Z`}
        fill={robotBody} stroke={p.ink} strokeWidth={Math.max(2.5, 5 * k)} />
      <path d={`M${x + bw * 0.18} ${y - bh} L${x + bw / 2} ${y - bh} L${x + bw / 2} ${y - 18 * k} Q${x + bw * 0.35} ${y - 4 * k} ${x + bw * 0.18} ${y - 6 * k} Z`}
        fill={shd(robotBody, 0.35)} />
      <ellipse cx={x} cy={y - bh} rx={bw / 2} ry={bh * 0.22} fill={mix(robotBody, '#ffffff', 0.2)} stroke={p.ink} strokeWidth={Math.max(2.5, 5 * k)} />
      <rect x={x - bw * 0.42} y={y - bh * 0.55} width={bw * 0.5} height={bh * 0.14} fill={robotDark} />
      {/* wheels, turning */}
      {[-0.3, 0.3].map((u, i) => (
        <g key={i} transform={`translate(${x + bw * u} ${y - 8 * k})`}>
          <circle r={26 * k} fill={robotDark} stroke={p.ink} strokeWidth={Math.max(2, 4 * k)} />
          <path d={`M${-18 * k * Math.cos(spin)} ${-18 * k * Math.sin(spin)} L${18 * k * Math.cos(spin)} ${18 * k * Math.sin(spin)}`}
            stroke={P.steel} strokeWidth={Math.max(2, 5 * k)} />
        </g>
      ))}
      {/* status lamp, on the base, right of centre */}
      <rect x={x + bw * 0.22} y={y - bh * 0.72} width={26 * k} height={18 * k} fill={lamp === 'off' ? robotDark : lamp === 'teal' ? p.accent2 : p.accent}
        stroke={p.ink} strokeWidth={Math.max(2, 3 * k)} />
      {/* the column */}
      <rect x={x - cw / 2} y={colTop} width={cw} height={y - bh - colTop} fill={robotBody} stroke={p.ink} strokeWidth={Math.max(2.5, 5 * k)} />
      <rect x={x + cw * 0.12} y={colTop} width={cw * 0.38} height={y - bh - colTop} fill={shd(robotBody, 0.3)} />
      <rect x={x - cw * 0.7} y={colTop - 20 * k} width={cw * 1.4} height={24 * k} fill={robotDark} stroke={p.ink} strokeWidth={Math.max(2, 4 * k)} />
      {/* readers stepped up the column, all on the reading side */}
      {readers.map((u, i) => {
        const ry = lerp(y - bh, colTop, u);
        return <g key={i}>
          <rect x={dir > 0 ? x + cw / 2 : x - cw / 2 - 46 * k} y={ry - 18 * k} width={46 * k} height={36 * k} fill={robotDark} stroke={p.ink}
            strokeWidth={Math.max(2, 4 * k)} />
          <rect x={dir > 0 ? x + cw / 2 + 30 * k : x - cw / 2 - 42 * k} y={ry - 8 * k} width={12 * k} height={16 * k} fill={P.steel} />
        </g>;
      })}
      {/* the read beam: a flat wedge from the bar toward the racks */}
      {beam > 0 && <path d={`M${x + dir * cw / 2} ${barY - 6 * k} L${x + dir * (cw / 2 + 520 * k * beam)} ${barY - 150 * k} L${x + dir * (cw / 2 + 520 * k * beam)} ${barY + 150 * k} Z`}
        fill={rgba(p.accent2, 0.22)} stroke={rgba(p.accent2, 0.7)} strokeWidth={Math.max(1.5, 3 * k)} />}
      {/* the light bar */}
      <rect x={x - cw * 0.62} y={barY - 12 * k} width={cw * 1.24} height={24 * k} fill={p.accent2} stroke={p.ink} strokeWidth={Math.max(2, 4 * k)} />
    </g>
  );
};

/**
 * THE ORDER PICKER LIFT: a yellow truck base, a two rail mast, and a caged platform raised `lift` px. The
 * platform's floor is returned by platformY so a person can stand on it. (x, y) is the base on the floor.
 */
export const platformY = (y: number, lift: number) => y - 150 - lift;
export const Lift: React.FC<{P: Paint; x: number; y: number; lift: number; s?: number; children?: React.ReactNode}> = ({P, x, y, lift, s = 1, children}) => {
  const {p, shd, liftYellow, robotDark, steel} = P;
  const py = platformY(y, lift);
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})`}>
      <Shadow P={P} x={x} y={y} w={340} />
      <rect x={x - 150} y={y - 150} width={300} height={130} fill={liftYellow} stroke={p.ink} strokeWidth={5} />
      <rect x={x + 40} y={y - 150} width={110} height={130} fill={shd(liftYellow, 0.3)} />
      {[-100, 100].map((u, i) => <circle key={i} cx={x + u} cy={y - 18} r={26} fill={robotDark} stroke={p.ink} strokeWidth={4} />)}
      {/* the mast rails */}
      {[-60, 40].map((u, i) => <rect key={i} x={x + u} y={py - 340} width={20} height={y - 150 - py + 340} fill={steel} stroke={p.ink} strokeWidth={3.5} />)}
      {/* platform and cage */}
      <rect x={x - 140} y={py} width={280} height={22} fill={liftYellow} stroke={p.ink} strokeWidth={4} />
      {children}
      <path d={`M${x - 140} ${py} L${x - 140} ${py - 150} L${x + 140} ${py - 150} L${x + 140} ${py} M${x - 140} ${py - 75} L${x + 140} ${py - 75}`}
        fill="none" stroke={mix(liftYellow, p.ink, 0.25)} strokeWidth={8} />
    </g>
  );
};

/** a pallet jack with a load, pushed from its handle at the left; (x, y) is the fork tips on the floor */
export const PalletJack: React.FC<{P: Paint; x: number; y: number; s?: number}> = ({P, x, y, s = 1}) => {
  const {p, steel, robotDark} = P;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Shadow P={P} x={-160} y={0} w={380} />
      <PalletLoad P={P} x={-320} y={-18} w={300} h={260} seed={41} />
      <rect x={-330} y={-26} width={330} height={16} fill={robotDark} stroke={p.ink} strokeWidth={3} />
      <circle cx={-20} cy={-8} r={10} fill={robotDark} />
      <path d="M-330 -20 L-380 -26 L-420 -200" stroke={steel} strokeWidth={14} strokeLinecap="round" fill="none" />
      <path d="M-420 -200 L-450 -205" stroke={p.ink} strokeWidth={16} strokeLinecap="round" />
      <circle cx={-370} cy={-8} r={16} fill={robotDark} stroke={p.ink} strokeWidth={3} />
    </g>
  );
};

/** THE WALL CALENDAR, a month grid. `marks(d)` gives a day's mark: 'count' sticker, 'tick' teal, or none. */
export const Calendar: React.FC<{P: Paint; x: number; y: number; w: number; marks: (d: number) => 'count' | 'tick' | null;
  title?: string; pop?: (d: number) => number}> = ({P, x, y, w, marks, title = 'DECEMBER', pop: popAt}) => {
  const {p, shd} = P;
  const cw = w / 7, rows = 5, h = cw * rows + 110;
  return (
    <g>
      <rect x={x + 12} y={y + 14} width={w} height={h} fill={rgba(p.ink, 0.18)} />
      <rect x={x} y={y} width={w} height={h} fill={mix(p.paper, '#ffffff', 0.3)} stroke={p.ink} strokeWidth={5} />
      <rect x={x} y={y} width={w} height={90} fill={p.ink} />
      <Txt P={P} x={x + w / 2} y={y + 62} size={50} fill={p.paper} spacing={6}>{title}</Txt>
      {Array.from({length: 35}, (_, d) => {
        const r = Math.floor(d / 7), c = d % 7;
        const cx = x + c * cw, cy = y + 100 + r * cw;
        const m = marks(d);
        const sc = popAt ? popAt(d) : 1;
        return <g key={d}>
          <rect x={cx + 4} y={cy + 4} width={cw - 8} height={cw - 8} fill="none" stroke={shd(p.paper, 0.35)} strokeWidth={2} />
          <text x={cx + 12} y={cy + 30} fontFamily={P.voice.body} fontSize={20} fill={shd(p.ink, 0.1)}>{d < 31 ? d + 1 : ''}</text>
          {m === 'count' && sc > 0 && <g transform={`translate(${cx + cw / 2} ${cy + cw / 2 + 6}) scale(${sc})`}>
            <rect x={-cw * 0.38} y={-cw * 0.2} width={cw * 0.76} height={cw * 0.4} fill={P.beam} stroke={p.ink} strokeWidth={3} />
            <text y={cw * 0.08} textAnchor="middle" fontFamily={P.voice.display} fontWeight={800} fontSize={cw * 0.17} fill={p.ink}>COUNT</text>
          </g>}
          {m === 'tick' && sc > 0 && <g transform={`translate(${cx + cw / 2} ${cy + cw / 2 + 6}) scale(${sc})`}>
            <path d={`M${-cw * 0.22} 0 L${-cw * 0.05} ${cw * 0.17} L${cw * 0.25} ${-cw * 0.2}`} fill="none" stroke={p.accent2} strokeWidth={cw * 0.1}
              strokeLinecap="round" strokeLinejoin="round" />
          </g>}
        </g>;
      })}
    </g>
  );
};

/** THE CLIPBOARD, rows of pencil tallies. `rows` how many are written, `cross` crosses one out. */
export const Clipboard: React.FC<{P: Paint; x: number; y: number; w: number; rows: number; cross?: number; rot?: number}> =
  ({P, x, y, w, rows, cross = 0, rot = 0}) => {
    const {p, shd, wood, steel} = P;
    const h = w * 1.35;
    return (
      <g transform={`rotate(${rot} ${x + w / 2} ${y + h / 2})`}>
        <rect x={x + 10} y={y + 12} width={w} height={h} fill={rgba(p.ink, 0.2)} />
        <rect x={x} y={y} width={w} height={h} rx={10} fill={wood} stroke={p.ink} strokeWidth={5} />
        <rect x={x + w * 0.06} y={y + w * 0.1} width={w * 0.88} height={h - w * 0.14} fill={mix(p.paper, '#ffffff', 0.4)} stroke={p.ink} strokeWidth={3} />
        <rect x={x + w * 0.3} y={y - w * 0.04} width={w * 0.4} height={w * 0.12} rx={8} fill={steel} stroke={p.ink} strokeWidth={4} />
        {Array.from({length: 9}, (_, r) => {
          const ly = y + w * 0.24 + r * (h - w * 0.34) / 9;
          const n = Math.floor(clamp01(rows - r) * (3 + Math.floor(hash01(r * 5) * 5)));
          return <g key={r}>
            <path d={`M${x + w * 0.1} ${ly + 22} L${x + w * 0.9} ${ly + 22}`} stroke={shd(p.paper, 0.35)} strokeWidth={2} />
            <text x={x + w * 0.12} y={ly + 16} fontFamily={P.voice.body} fontSize={w * 0.06} fill={shd(p.ink, 0.15)}>{`4${'ABCDEFGHJ'[r]}`}</text>
            {Array.from({length: n}, (_, t) => t % 5 === 4
              ? <path key={t} d={`M${x + w * 0.3 + (t - 4) * 14} ${ly + 16} L${x + w * 0.3 + t * 14 + 4} ${ly - 2}`} stroke={mix(p.ink, p.shade, 0.35)} strokeWidth={3} />
              : <path key={t} d={`M${x + w * 0.3 + t * 14} ${ly - 4} l${2 + hash01(r * 9 + t) * 3} 20`} stroke={mix(p.ink, p.shade, 0.35)} strokeWidth={3} strokeLinecap="round" />)}
            {cross > 0 && r === 3 && <path d={`M${x + w * 0.26} ${ly + 6} L${x + w * 0.26 + (w * 0.56) * clamp01(cross)} ${ly + 2}`} stroke={p.accent}
              strokeWidth={5} strokeLinecap="round" />}
            {cross > 0.9 && r === 3 && <text x={x + w * 0.86} y={ly + 14} textAnchor="end" fontFamily={P.voice.display} fontWeight={800} fontSize={w * 0.06}
              fill={p.accent}>RECOUNT</text>}
          </g>;
        })}
      </g>
    );
  };

/** THE TABLET and its digital twin of the rack: a grid of slots, read slots teal, flags crimson. */
export const Tablet: React.FC<{P: Paint; x: number; y: number; w: number; filled: number; flags: number[]; flagPop?: (i: number) => number;
  hi?: number}> = ({P, x, y, w, filled, flags, flagPop, hi = -1}) => {
  const {p, shd, robotDark} = P;
  const h = w * 0.72, cols = 8, rows = 5;
  const gx = x + w * 0.06, gy = y + w * 0.12, gw = w * 0.88, gh = h - w * 0.18;
  const cw = gw / cols, ch = gh / rows;
  return (
    <g>
      <rect x={x + 10} y={y + 12} width={w} height={h} rx={22} fill={rgba(p.ink, 0.22)} />
      <rect x={x} y={y} width={w} height={h} rx={22} fill={robotDark} stroke={p.ink} strokeWidth={5} />
      <rect x={x + w * 0.04} y={y + w * 0.04} width={w * 0.92} height={h - w * 0.08} rx={8} fill={mix(p.paper, p.shade, 0.08)} />
      <text x={gx} y={gy - 10} fontFamily={P.voice.display} fontWeight={800} fontSize={w * 0.045} fill={p.ink}>AISLE 4 · TWIN</text>
      {Array.from({length: rows * cols}, (_, i) => {
        const r = rows - 1 - Math.floor(i / cols), c = i % cols;
        const isFlag = flags.includes(i);
        const known = i < filled;
        const sc = isFlag && flagPop ? flagPop(flags.indexOf(i)) : 1;
        const fill = isFlag && sc > 0 ? p.accent : known ? p.accent2 : mix(p.paper, p.shade, 0.22);
        return <g key={i}>
          <rect x={gx + c * cw + 3} y={gy + r * ch + 3} width={cw - 6} height={ch - 6} fill={fill} stroke={i === hi ? p.ink : shd(p.paper, 0.4)}
            strokeWidth={i === hi ? 6 : 2} />
          {isFlag && sc > 0 && <text x={gx + c * cw + cw / 2} y={gy + r * ch + ch / 2 + 10} textAnchor="middle" fontFamily={P.voice.display}
            fontWeight={800} fontSize={cw * 0.4} fill={p.paper}>!</text>}
        </g>;
      })}
    </g>
  );
};
