import React from 'react';
import {DEFAULT_ART, useArtV3} from '../../../look3/art';
import {voiceFor} from '../../../look3/fonts';
import {clamp01, hash01, mix, rgba} from '../../../look3/paint';

/**
 * clear-day-1202 parts. Every drawing here is flat look v3: one fill and one shade toward palette.shade,
 * lit from screen left, ink line work, no gradients, glass or glow, and no face on any machine.
 * Colour jobs (board.art.palette_jobs): accent marigold is what the AI hands back, accent2 slate blue is
 * the old way (IMAGE, the shuffled rows, the Korean top result).
 */
export const usePaint = () => {
  const art = useArtV3() ?? DEFAULT_ART;
  const p = art.palette;
  const shd = (c: string, k = 0.42) => mix(c, p.shade, k);
  const voice = voiceFor(art.type);
  const wall = mix(p.paper, p.shade, 0.16);
  const floor = mix(p.ground, p.paper, 0.5);
  const wood = mix(mix('#9a7a52', p.ground, 0.25), p.paper, 0.15);
  const grey = mix(p.paper, p.shade, 0.45);
  return {p, shd, voice, wall, floor, wood, grey, art};
};
export type Paint = ReturnType<typeof usePaint>;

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
export const drive = (s: number, wind = 0.14, travel = 0.2) => {
  if (s <= 0) return 0;
  if (s < wind) return -0.12 * Math.sin((s / wind) * Math.PI * 0.5);
  const q = (s - wind) / travel;
  if (q < 1) return -0.12 + 1.2 * (1 - Math.pow(1 - q, 3));
  return 1 + 0.08 * Math.exp(-(q - 1) * 3) * Math.cos((q - 1) * 5);
};

export const Shadow: React.FC<{P: Paint; x: number; y: number; w: number; o?: number}> = ({P, x, y, w, o = 0.42}) => (
  <ellipse cx={x + w * 0.08} cy={y + 4} rx={w / 2} ry={w * 0.08} fill={rgba(P.p.ink, o * 0.5)} />
);

/**
 * THE LAB. A back wall in cool plaster, fluorescent tube fixtures on the ceiling, a window on the
 * Forty Acres: limestone, a red tile roof and a live oak in late-summer haze. `win` places the window.
 */
export const Room: React.FC<{P: Paint; floorY?: number; win?: {x: number; y: number; w: number; h: number} | null;
  frame: number; tubes?: number; board?: boolean; kind?: 'lab' | 'studio' | 'hall'}> = ({P, floorY = 1500, win = {x: 620, y: 420, w: 380, h: 470},
  frame, tubes = 3, kind = 'lab'}) => {
  const {p, shd, floor} = P;
  const wall = kind === 'studio' ? mix(P.wall, p.accent2, 0.14) : kind === 'hall' ? mix(P.wood, p.paper, 0.45) : P.wall;
  const id = 'win' + (win ? `${win.x}-${win.y}` : 'none');
  return (
    <g>
      <rect x={-40} y={-40} width={1160} height={floorY + 40} fill={wall} />
      {/* a flat shade band down the right of the wall, the side away from the tubes' key */}
      <rect x={820} y={-40} width={300} height={floorY + 40} fill={shd(wall, 0.12)} />
      <rect x={-40} y={floorY} width={1160} height={2000 - floorY} fill={floor} />
      <rect x={-40} y={floorY} width={1160} height={14} fill={shd(floor, 0.4)} />
      <path d={`M-40 ${floorY} L1120 ${floorY}`} stroke={p.ink} strokeWidth={4} />
      {kind === 'hall' && Array.from({length: 7}, (_, i) => (
        <rect key={`pn${i}`} x={-20 + i * 170} y={floorY - 520} width={150} height={480} fill="none" stroke={shd(wall, 0.35)} strokeWidth={6} />
      ))}
      {kind === 'hall' && <rect x={-40} y={floorY - 560} width={1160} height={20} fill={shd(wall, 0.3)} stroke={p.ink} strokeWidth={3} />}
      {kind === 'studio' && (
        <g>
          <rect x={60} y={200} width={420} height={230} fill={mix(P.wood, p.paper, 0.3)} stroke={p.ink} strokeWidth={5} />
          {Array.from({length: 6}, (_, i) => (
            <g key={`cd${i}`} transform={`translate(${100 + (i % 3) * 130} ${230 + Math.floor(i / 3) * 100}) rotate(${(hash01(i + 4) - 0.5) * 10})`}>
              <rect x={0} y={0} width={100} height={70} fill={i === 4 ? mix(p.accent, p.paper, 0.4) : mix(p.paper, '#ffffff', 0.4)} stroke={p.ink} strokeWidth={3} />
              <rect x={12} y={16} width={64} height={8} rx={4} fill={mix(p.ink, p.paper, 0.5)} />
              <circle cx={50} cy={6} r={7} fill={p.accent2} stroke={p.ink} strokeWidth={2} />
            </g>
          ))}
          <text x={270} y={185} textAnchor="middle" fontFamily={P.voice.body} fontWeight={700} fontSize={28} fill={p.ink} letterSpacing={4}>AI STUDIO</text>
        </g>
      )}
      {/* ceiling tubes: two flat tubes in a fixture, one flickers once in a while */}
      {Array.from({length: tubes}, (_, i) => {
        const x = 90 + i * (900 / Math.max(1, tubes - 1 || 1)) - (tubes === 1 ? -350 : 0);
        const flick = (Math.floor(frame / 3) + i * 7) % 97 === 0 ? 0.55 : 1;
        return (
          <g key={i} transform={`translate(${x} 90)`}>
            <rect x={-130} y={-18} width={260} height={46} rx={4} fill={mix(p.paper, p.shade, 0.3)} stroke={p.ink} strokeWidth={3} />
            <rect x={-118} y={-8} width={236} height={10} rx={5} fill={mix(p.paper, '#ffffff', 0.5)} opacity={flick} />
            <rect x={-118} y={8} width={236} height={10} rx={5} fill={mix(p.paper, '#ffffff', 0.5)} opacity={flick} />
          </g>
        );
      })}
      {win && (
        <g>
          <defs><clipPath id={id}><rect x={win.x} y={win.y} width={win.w} height={win.h} /></clipPath></defs>
          <g clipPath={`url(#${id})`}>
            <rect x={win.x} y={win.y} width={win.w} height={win.h} fill={p.sky} />
            {/* a limestone hall with a red tile roof, low in the window */}
            <rect x={win.x + 30} y={win.y + win.h * 0.5} width={win.w * 0.8} height={win.h * 0.5} fill={mix('#d9cba8', p.sky, 0.25)} />
            <rect x={win.x + 30 + win.w * 0.55} y={win.y + win.h * 0.5} width={win.w * 0.25} height={win.h * 0.5} fill={shd(mix('#d9cba8', p.sky, 0.25), 0.25)} />
            <path d={`M${win.x + 10} ${win.y + win.h * 0.5} L${win.x + 30 + win.w * 0.4} ${win.y + win.h * 0.36} L${win.x + 50 + win.w * 0.8} ${win.y + win.h * 0.5} Z`}
              fill={mix('#b5553a', p.sky, 0.2)} stroke={p.ink} strokeWidth={2} />
            {Array.from({length: 5}, (_, k) => <rect key={k} x={win.x + 60 + k * win.w * 0.14} y={win.y + win.h * 0.6} width={win.w * 0.06}
              height={win.h * 0.12} fill={mix(p.ink, p.sky, 0.5)} />)}
            {/* a live oak, wide and low, never a lollipop */}
            {[[0.12, 0.62, 0.18], [0.28, 0.55, 0.16], [0.05, 0.5, 0.13], [0.2, 0.45, 0.12]].map(([fx, fy, fr], k) => (
              <circle key={k} cx={win.x + win.w * fx} cy={win.y + win.h * fy} r={win.w * fr} fill={mix('#56704a', p.sky, 0.2)} />
            ))}
            <rect x={win.x + win.w * 0.16} y={win.y + win.h * 0.62} width={14} height={win.h * 0.4} fill={mix(p.ink, '#56704a', 0.3)} />
          </g>
          <rect x={win.x} y={win.y} width={win.w} height={win.h} fill="none" stroke={p.ink} strokeWidth={10} />
          <path d={`M${win.x + win.w / 2} ${win.y} L${win.x + win.w / 2} ${win.y + win.h} M${win.x} ${win.y + win.h * 0.42} L${win.x + win.w} ${win.y + win.h * 0.42}`}
            stroke={p.ink} strokeWidth={6} />
          <rect x={win.x - 18} y={win.y + win.h} width={win.w + 36} height={18} fill={mix(p.paper, p.shade, 0.25)} stroke={p.ink} strokeWidth={4} />
        </g>
      )}
    </g>
  );
};

/** a lab desk across the frame: top slab with its front edge, the cabinet under it in shade */
export const Desk: React.FC<{P: Paint; y: number; x0?: number; x1?: number; h?: number}> = ({P, y, x0 = -40, x1 = 1120, h = 700}) => {
  const {p, shd, wood} = P;
  return (
    <g>
      <rect x={x0} y={y} width={x1 - x0} height={h} fill={shd(wood, 0.55)} />
      <rect x={x0} y={y - 26} width={x1 - x0} height={40} fill={wood} stroke={p.ink} strokeWidth={5} />
      <rect x={x0} y={y + 6} width={x1 - x0} height={8} fill={shd(wood, 0.3)} />
    </g>
  );
};

/** a monitor; children draw in screen space (0..w, 0..h) */
export const Monitor: React.FC<{P: Paint; x: number; y: number; w: number; h: number; children?: React.ReactNode; stand?: boolean}> = ({
  P, x, y, w, h, children, stand = true,
}) => {
  const {p, shd} = P;
  const bezel = mix(p.ink, p.shade, 0.25);
  const cid = `mon-${Math.round(x)}-${Math.round(y)}-${Math.round(w)}`;
  return (
    <g transform={`translate(${x} ${y})`}>
      {stand && <>
        <rect x={w / 2 - 30} y={h} width={60} height={110} fill={shd(bezel, 0.2)} stroke={p.ink} strokeWidth={4} />
        <rect x={w / 2 - 130} y={h + 100} width={260} height={24} rx={8} fill={bezel} stroke={p.ink} strokeWidth={4} />
      </>}
      <rect x={-24} y={-24} width={w + 48} height={h + 48} rx={18} fill={bezel} stroke={p.ink} strokeWidth={6} />
      <rect x={w * 0.7} y={-24} width={w * 0.3 + 24} height={h + 48} rx={18} fill={shd(bezel, 0.25)} />
      <defs><clipPath id={cid}><rect x={0} y={0} width={w} height={h} /></clipPath></defs>
      <rect x={0} y={0} width={w} height={h} fill={p.paper} />
      <g clipPath={`url(#${cid})`}>{children}</g>
      <rect x={0} y={0} width={w} height={h} fill="none" stroke={p.ink} strokeWidth={3} />
    </g>
  );
};

/**
 * THE DESK SPEAKER. A squat box with slot grille lines (never round holes, so nothing reads as eyes) and
 * a paper slot on top that the speech tape feeds out of. `talk` 0 to 1 pulses the grille slots.
 */
export const Speaker: React.FC<{P: Paint; x: number; y: number; s?: number; talk?: number}> = ({P, x, y, s = 1, talk = 0}) => {
  const {p, shd} = P;
  const body = mix(p.ink, p.shade, 0.5);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={14} cy={4} rx={120} ry={12} fill={rgba(p.ink, 0.22)} />
      <path d="M-100 0 L-90 -200 L90 -200 L100 0 Z" fill={body} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
      <path d="M30 0 L38 -200 L90 -200 L100 0 Z" fill={shd(body, 0.3)} />
      <rect x={-60} y={-214} width={120} height={18} rx={4} fill={p.ink} />
      {Array.from({length: 6}, (_, i) => (
        <rect key={i} x={-66 + (i % 2) * 4} y={-160 + i * 22} width={130 - (i % 2) * 8} height={8 + talk * (i % 3 === 1 ? 6 : 3)} rx={4}
          fill={mix(p.ink, body, 0.3)} />
      ))}
      <circle cx={70} cy={-24} r={7} fill={talk > 0.05 ? p.accent : mix(p.shade, body, 0.5)} stroke={p.ink} strokeWidth={2} />
    </g>
  );
};

export type TapeLine = {t: string; c: 'old' | 'new' | 'ink'} | {dash: number; c: 'new' | 'old'};
/**
 * THE SPEECH TAPE, the lead. A thermal paper strip that prints every word the computer speaks. It feeds
 * from (x, y) downward along a gentle S, `len` px long, and prints `lines` top to bottom, the last one
 * still feeding. A bar line is described text, drawn as marigold dashes so the description stays
 * unreadable (the source never says what the figure showed).
 */
export const Tape: React.FC<{P: Paint; x: number; y: number; len: number; lines: TapeLine[]; w?: number; sway?: number;
  frame: number; curl?: number; dir?: 1 | -1}> = ({P, x, y, len, lines, w = 150, sway = 30, frame, curl = 1, dir = 1}) => {
  const {p, shd, voice} = P;
  const seg = 24;
  const pts = Array.from({length: seg + 1}, (_, i) => {
    const u = i / seg;
    const yy = y + u * len;
    const xx = x + Math.sin(u * Math.PI * 1.3 + frame / 22) * sway * u * dir;
    return [xx, yy] as const;
  });
  const left = pts.map(([px, py]) => `${px - w / 2} ${py}`).join(' L');
  const right = pts.slice().reverse().map(([px, py]) => `${px + w / 2} ${py}`).join(' L');
  const end = pts[pts.length - 1];
  const lh = 46;
  return (
    <g>
      <path d={`M${left} L${right} Z`} fill={rgba(p.ink, 0.12)} transform="translate(10 12)" />
      <path d={`M${left} L${right} Z`} fill={mix(p.paper, '#ffffff', 0.4)} stroke={p.ink} strokeWidth={4} strokeLinejoin="round" />
      {/* shade on the right edge of the strip */}
      <path d={`M${pts.map(([px, py]) => `${px + w * 0.28} ${py}`).join(' L')} L${right} Z`} fill={rgba(p.shade, 0.18)} />
      {curl > 0 && <ellipse cx={end[0] + 10} cy={end[1] + 6} rx={w * 0.5} ry={18 * curl} fill={shd(p.paper, 0.2)} stroke={p.ink} strokeWidth={4} />}
      {lines.map((ln, i) => {
        const u = Math.min(0.97, (40 + i * lh) / Math.max(1, len));
        const k = Math.round(u * seg);
        const [lx, ly] = pts[Math.min(seg, k)];
        if (40 + i * lh > len - 10) return null;
        const col = ln.c === 'old' ? p.accent2 : ln.c === 'new' ? mix(p.accent, p.ink, 0.15) : p.ink;
        if ('dash' in ln) {
          return (
            <g key={i}>
              {[0, 1, 2].map((j) => {
                const ww = (w - 30) * (0.2 + hash01(i * 5 + j) * 0.25);
                const xs = lx - w / 2 + 14 + [0, 0.36, 0.7][j] * (w - 30);
                return j < Math.ceil(ln.dash * 3) ? <rect key={j} x={xs} y={ly - 14} width={Math.min(ww, (w - 30) * 0.3)} height={14} rx={7} fill={col} /> : null;
              })}
            </g>
          );
        }
        return <text key={i} x={lx - w / 2 + 14} y={ly} fontFamily={voice.body} fontWeight={700} fontSize={30} fill={col}
          letterSpacing={1}>{ln.t}</text>;
      })}
    </g>
  );
};

/**
 * THE FIGURE BOX, the throughline. `stamp` 0 to 1 slams the slate IMAGE stamp; `lit` 0 to 1 names the
 * figure's parts one at a time in marigold, bracketed as they are named. The figure itself is generic
 * shapes, because the source does not say what it showed. `dotted` draws it as a marker sketch.
 */
export const FigureBox: React.FC<{P: Paint; x: number; y: number; w: number; h: number; stamp?: number; lit?: number;
  dotted?: boolean; frame?: number}> = ({P, x, y, w, h, stamp = 1, lit = 0, dotted = false}) => {
  const {p, grey, voice} = P;
  const dash = dotted ? '14 12' : undefined;
  const parts = [
    {x: 0.1, y: 0.18, w: 0.3, h: 0.26}, {x: 0.58, y: 0.14, w: 0.3, h: 0.3},
    {x: 0.12, y: 0.6, w: 0.28, h: 0.28}, {x: 0.56, y: 0.58, w: 0.34, h: 0.3},
  ];
  const named = lit * parts.length;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={0} width={w} height={h} fill={dotted ? 'none' : (lit > 0 ? mix(p.paper, p.accent, 0.08) : grey)} stroke={p.ink}
        strokeWidth={dotted ? 6 : 5} strokeDasharray={dash} />
      {(lit > 0 || dotted) && parts.map((r, i) => {
        const on = clamp01(named - i);
        const fill = dotted ? 'none' : on > 0 ? mix(p.accent, p.paper, 0.25 * (1 - on)) : mix(p.paper, p.shade, 0.3);
        return (
          <g key={i}>
            <rect x={r.x * w} y={r.y * h} width={r.w * w} height={r.h * h} rx={6} fill={fill} stroke={p.ink} strokeWidth={4} strokeDasharray={dash} />
            {i < 3 && <path d={`M${(r.x + r.w) * w} ${(r.y + r.h / 2) * h} L${parts[i + 1].x * w} ${(parts[i + 1].y + parts[i + 1].h / 2) * h}`}
              stroke={p.ink} strokeWidth={4} strokeDasharray={dash ?? (on > 0 ? undefined : '6 8')} />}
            {/* the bracket that steps across as each part is named */}
            {!dotted && on > 0 && on < 1 && (
              <path d={`M${r.x * w - 12} ${r.y * h - 12 + 24} l0 -24 l24 0 M${(r.x + r.w) * w + 12} ${(r.y + r.h) * h + 12 - 24} l0 24 l-24 0`}
                stroke={p.accent} strokeWidth={7} fill="none" />
            )}
          </g>
        );
      })}
      {stamp > 0 && lit < 0.05 && !dotted && (
        <g transform={`translate(${w / 2} ${h / 2}) rotate(-6) scale(${lerp(1.6, 1, Math.min(1, stamp))})`} opacity={Math.min(1, stamp * 3)}>
          <rect x={-w * 0.36} y={-h * 0.14} width={w * 0.72} height={h * 0.28} fill="none" stroke={p.accent2} strokeWidth={8} />
          <text x={0} y={h * 0.08} textAnchor="middle" fontFamily={voice.display} fontWeight={800} fontSize={h * 0.2} fill={p.accent2}
            letterSpacing={4}>IMAGE</text>
        </g>
      )}
    </g>
  );
};

/** a journal page: text rules in ink, the figure box in the middle */
export const JournalPage: React.FC<{P: Paint; w: number; h: number; stamp?: number; lit?: number}> = ({P, w, h, stamp = 1, lit = 0}) => {
  const {p} = P;
  return (
    <g>
      <rect x={0} y={0} width={w} height={h} fill={p.paper} />
      {Array.from({length: 4}, (_, i) => <rect key={i} x={w * 0.08} y={h * 0.07 + i * h * 0.055} width={w * (i === 3 ? 0.5 : 0.84)} height={h * 0.022}
        rx={4} fill={mix(p.ink, p.paper, 0.6)} />)}
      <FigureBox P={P} x={w * 0.14} y={h * 0.32} w={w * 0.72} h={h * 0.4} stamp={stamp} lit={lit} />
      {Array.from({length: 3}, (_, i) => <rect key={i} x={w * 0.08} y={h * 0.78 + i * h * 0.055} width={w * (i === 2 ? 0.4 : 0.84)} height={h * 0.022}
        rx={4} fill={mix(p.ink, p.paper, 0.6)} />)}
    </g>
  );
};

/**
 * DATABASE RESULT ROWS on a screen, in slate (the old way). `shuffle` in seconds swaps rows round,
 * `korean` 0 to 1 clicks a row of Korean-shaped glyph blocks into first place, its author someone else.
 */
export const ResultRows: React.FC<{P: Paint; w: number; h: number; shuffle: number; korean?: number; sorted?: number; frame: number}> = ({
  P, w, h, shuffle, korean = 0, sorted = 0,
}) => {
  const {p, voice} = P;
  const n = 5;
  const rowH = h / (n + 1.4);
  const order = (i: number) => {
    if (sorted > 0) return i;
    const k = Math.floor(Math.max(0, shuffle) / 0.45);
    return (i * 3 + k * 2) % n;
  };
  const glyph = (gx: number, gy: number, s: number, seed: number, col: string) => (
    <g transform={`translate(${gx} ${gy}) scale(${s})`} stroke={col} strokeWidth={4} fill="none" strokeLinecap="round">
      {hash01(seed) > 0.5 ? <path d="M0 0 l14 0 l0 14 M22 -4 l0 22 M22 6 l8 0" /> : <path d="M2 2 l12 0 M8 2 l0 10 M0 16 l18 0 M24 -2 l0 20" />}
      <circle cx={8} cy={26} r={6} />
    </g>
  );
  return (
    <g>
      <rect x={0} y={0} width={w} height={rowH * 0.9} fill={mix(p.accent2, p.paper, 0.75)} />
      <rect x={w * 0.05} y={rowH * 0.22} width={w * 0.6} height={rowH * 0.42} rx={8} fill={p.paper} stroke={p.ink} strokeWidth={3} />
      <text x={w * 0.08} y={rowH * 0.55} fontFamily={voice.body} fontWeight={700} fontSize={rowH * 0.3} fill={mix(p.ink, p.paper, 0.3)}>SEARCH</text>
      {[0, 1, 3, 4, 2].map((i) => {
        const slot = order(i);
        const ks = order(2);
        // the Korean row (i 2) climbs to the top; every row it passes steps down one place
        const kslot = korean > 0 ? (i === 2 ? 0 : slot < ks ? slot + 1 : slot) : slot;
        const y = rowH * (1.1 + lerp(slot, kslot, ease(korean)) );
        const isK = i === 2 && korean > 0;
        const tw = 0.35 + hash01(i * 13) * 0.4;
        return (
          <g key={i} transform={`translate(0 ${y})`}>
            <rect x={w * 0.04} y={0} width={w * 0.92} height={rowH * 0.82} fill={isK ? mix(p.accent2, p.paper, 0.6) : mix(p.paper, p.shade, 0.1)}
              stroke={p.ink} strokeWidth={3} />
            {isK
              ? <g>
                  <text x={w * 0.08} y={rowH * 0.42} fontFamily="'WenQuanYi Zen Hei', 'Noto Sans CJK KR', sans-serif" fontWeight={700}
                    fontSize={rowH * 0.32} fill={p.ink}>시각장애 학생의 정보 접근</text>
                  <rect x={w * 0.7} y={rowH * 0.1} width={w * 0.18} height={rowH * 0.3} rx={6} fill={p.accent2} />
                  <text x={w * 0.79} y={rowH * 0.32} textAnchor="middle" fontFamily={voice.body} fontWeight={800} fontSize={rowH * 0.2} fill={p.paper}>KOREAN</text>
                </g>
              : <rect x={w * 0.08} y={rowH * 0.18} width={w * tw} height={rowH * 0.18} rx={5} fill={p.accent2} />}
            <rect x={w * 0.08} y={rowH * 0.5} width={w * (isK ? 0.3 : tw * 0.6)} height={rowH * 0.12} rx={4} fill={mix(p.ink, p.paper, 0.55)} />
            {isK && <text x={w * 0.5} y={rowH * 0.74} fontFamily={voice.body} fontWeight={700} fontSize={rowH * 0.2} fill={p.ink}>BY SOMEONE ELSE</text>}
            {/* a buried download button: tiny, grey, hard to find (not on the Korean row, where the byline sits) */}
            {!isK && <rect x={w * 0.86} y={rowH * 0.56} width={w * 0.06} height={rowH * 0.16} rx={3} fill={mix(p.paper, p.shade, 0.35)} />}
          </g>
        );
      })}
    </g>
  );
};

/** a paper slip (the request, the link): mono text, a stamp */
export const Slip: React.FC<{P: Paint; x: number; y: number; w?: number; h?: number; rot?: number; lines: string[];
  color?: string; stamp?: string; stampOn?: number; fill?: string}> = ({P, x, y, w = 300, h = 150, rot = 0, lines, color, stamp, stampOn = 0, fill}) => {
  const {p, shd, voice} = P;
  const f = fill ?? mix(p.paper, '#ffffff', 0.4);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-w / 2 + 8} y={-h / 2 + 10} width={w} height={h} fill={rgba(p.ink, 0.15)} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={f} stroke={p.ink} strokeWidth={4} />
      <rect x={w * 0.25} y={-h / 2} width={w * 0.25} height={h} fill={shd(f, 0.08)} />
      {lines.map((t, i) => <text key={i} x={-w / 2 + 18} y={-h / 2 + 42 + i * 40} fontFamily={voice.body} fontWeight={700}
        fontSize={28} fill={color ?? p.ink}>{t}</text>)}
      {stamp && stampOn > 0 && (
        <g transform={`translate(${w * 0.18} ${h * 0.12}) rotate(-10) scale(${lerp(1.5, 1, Math.min(1, stampOn))})`} opacity={Math.min(1, stampOn * 3)}>
          <rect x={-90} y={-28} width={180} height={56} fill="none" stroke={p.ink} strokeWidth={5} />
          <text x={0} y={12} textAnchor="middle" fontFamily={voice.display} fontWeight={800} fontSize={32} fill={p.ink} letterSpacing={3}>{stamp}</text>
        </g>
      )}
    </g>
  );
};

/** a whiteboard on the wall, crowded with equations in ink marker */
export const Whiteboard: React.FC<{P: Paint; x: number; y: number; w: number; h: number; crowd?: number}> = ({P, x, y, w, h, crowd = 1}) => {
  const {p, shd, voice} = P;
  const eq = ['dy/dx = ax + b', 'f(t) = a sin(wt)', 'x = -b / a', 'S = k log W', 'p(A|B) = p(B|A)p(A)/p(B)', 'E = sum x_i', 'n! / k!(n-k)!'];
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={10} y={14} width={w} height={h} fill={rgba(p.ink, 0.14)} />
      <rect x={-14} y={-14} width={w + 28} height={h + 28} fill={mix(p.paper, p.shade, 0.35)} stroke={p.ink} strokeWidth={5} />
      <rect x={0} y={0} width={w} height={h} fill={mix(p.paper, '#ffffff', 0.6)} stroke={p.ink} strokeWidth={3} />
      <rect x={w * 0.75} y={0} width={w * 0.25} height={h} fill={shd(mix(p.paper, '#ffffff', 0.6), 0.06)} />
      {eq.slice(0, Math.ceil(eq.length * crowd)).map((t, i) => (
        <text key={i} x={24 + (i % 2) * w * 0.12} y={52 + i * (h - 70) / eq.length} fontFamily={voice.body} fontWeight={600}
          fontSize={Math.min(34, w / 16)} fill={mix(p.ink, p.paper, 0.15)} transform={`rotate(${(hash01(i) - 0.5) * 3} ${24} ${52 + i * 40})`}>{t}</text>
      ))}
      <rect x={w * 0.08} y={h + 14} width={w * 0.84} height={16} fill={mix(p.paper, p.shade, 0.4)} stroke={p.ink} strokeWidth={3} />
    </g>
  );
};

/** a pinned calendar page, APRIL 2027 */
export const CalendarPage: React.FC<{P: Paint; x: number; y: number; s?: number; rot?: number; pin?: number}> = ({P, x, y, s = 1, rot = 3, pin = 1}) => {
  const {p, shd, voice} = P;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <rect x={-120 + 8} y={10} width={240} height={250} fill={rgba(p.ink, 0.15)} />
      <rect x={-120} y={0} width={240} height={250} fill={mix(p.paper, '#ffffff', 0.4)} stroke={p.ink} strokeWidth={4} />
      <rect x={-120} y={0} width={240} height={62} fill={p.ink} />
      <text x={0} y={44} textAnchor="middle" fontFamily={voice.display} fontWeight={800} fontSize={36} fill={p.paper} letterSpacing={3}>APRIL</text>
      <text x={0} y={150} textAnchor="middle" fontFamily={voice.display} fontWeight={800} fontSize={76} fill={p.accent}>2027</text>
      {Array.from({length: 14}, (_, i) => <rect key={i} x={-100 + (i % 7) * 29} y={180 + Math.floor(i / 7) * 30} width={20} height={14} fill={shd(p.paper, 0.3)} />)}
      <g transform={`translate(0 ${-30 * (1 - pin)})`} opacity={pin}>
        <circle cx={0} cy={-8} r={14} fill={p.accent2} stroke={p.ink} strokeWidth={4} />
      </g>
    </g>
  );
};

/** a phone held up, its screen a photo of the board */
export const Phone: React.FC<{P: Paint; x: number; y: number; s?: number; rot?: number; flash?: number}> = ({P, x, y, s = 1, rot = 0, flash = 0}) => {
  const {p} = P;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <rect x={-60} y={-110} width={120} height={220} rx={18} fill={mix(p.ink, p.shade, 0.2)} stroke={p.ink} strokeWidth={4} />
      <rect x={-50} y={-96} width={100} height={190} rx={8} fill={mix(p.paper, '#ffffff', 0.5)} />
      {Array.from({length: 5}, (_, i) => <rect key={i} x={-40} y={-80 + i * 34} width={60 + (i % 2) * 18} height={8} rx={4} fill={mix(p.ink, p.paper, 0.4)} />)}
      {flash > 0 && <rect x={-50} y={-96} width={100} height={190} rx={8} fill="#ffffff" opacity={flash} />}
    </g>
  );
};

/** a laptop on a table, screen tilted toward the viewer */
export const Laptop: React.FC<{P: Paint; x: number; y: number; s?: number}> = ({P, x, y, s = 1}) => {
  const {p, shd} = P;
  const body = mix(p.paper, p.shade, 0.4);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-170 -230 L170 -230 L160 0 L-160 0 Z" fill={mix(p.ink, p.shade, 0.25)} stroke={p.ink} strokeWidth={5} />
      <rect x={-140} y={-208} width={280} height={180} fill={p.paper} />
      {Array.from({length: 5}, (_, i) => <rect key={i} x={-120} y={-188 + i * 32} width={180 + (i % 2) * 40} height={12} rx={6}
        fill={i % 2 ? mix(p.accent, p.paper, 0.2) : mix(p.ink, p.paper, 0.55)} />)}
      <path d="M-200 0 L200 0 L220 30 L-220 30 Z" fill={body} stroke={p.ink} strokeWidth={5} />
      <path d="M60 0 L200 0 L220 30 L70 30 Z" fill={shd(body, 0.3)} />
    </g>
  );
};

/** a thick bound journal, the traditionalist's */
export const BoundJournal: React.FC<{P: Paint; x: number; y: number; s?: number; rot?: number}> = ({P, x, y, s = 1, rot = 0}) => {
  const {p, shd, voice} = P;
  const cover = mix('#5b3a32', p.shade, 0.25);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <rect x={-150} y={-60} width={300} height={90} fill={mix(p.paper, p.shade, 0.15)} stroke={p.ink} strokeWidth={4} />
      {Array.from({length: 6}, (_, i) => <path key={i} d={`M-146 ${-50 + i * 14} L146 ${-50 + i * 14}`} stroke={mix(p.ink, p.paper, 0.6)} strokeWidth={2} />)}
      <rect x={-160} y={-80} width={320} height={26} fill={cover} stroke={p.ink} strokeWidth={4} />
      <rect x={-160} y={28} width={320} height={26} fill={shd(cover, 0.3)} stroke={p.ink} strokeWidth={4} />
      <text x={-140} y={-61} fontFamily={voice.display} fontWeight={800} fontSize={18} fill={mix(p.paper, cover, 0.2)} letterSpacing={2}>JOURNAL</text>
    </g>
  );
};
