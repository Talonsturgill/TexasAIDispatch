import React from 'react';
import type {FilmRenderProps} from '../../../modern/types';
import {Txt, clamp01, ease, hash01, lerp, mix, pop, rgba, jolt, usePaint, type Paint} from '../2026-12-07/parts';

/**
 * ship-pings-1217 (December 17th, 2026): "The ship between the pings". At the Port of Corpus Christi the
 * people who coordinate port traffic use OPTICS, a 3D twin of the port. Ships report their position only
 * about every two minutes, so an AI model trained on about a year of the port's own ship movements predicts
 * where each ship is between reports. The stage acts the people (teacher-banks and commissioner-pham as port
 * staff with tablets on the refinery-coast quay). This file draws the coded shots: the twin on the tablet
 * (clock, lanes, ghost, snap, drill, ring, planned, twin).
 * Colour jobs: accent green is the tanker's dot and everything the model draws (the ghost hull, the lanes,
 * the snap); accent2 sodium amber is the clock and the drill (the sweep ring, the practice marker, the
 * 1,000 foot ring). Flat v3: one fill and one shade per form, lit from screen left, ink line work, no glow.
 * No machine has a face. Content sits between y 430 and 1300, clear of the chip band and the captions.
 */

type Word = {word: string; start: number; end: number};
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, '');

/** Shot-relative second at which a phrase of the voice begins (searched near the shot), or a fallback. */
const at = (board: unknown, shot: {start_s: number; duration_s: number}, phrase: string, fallback: number): number => {
  const words = ((board as {words?: Word[]}).words ?? []) as Word[];
  const want = phrase.split(/\s+/).map(norm);
  let best = -1;
  let bestGap = 1e9;
  for (let i = 0; i + want.length <= words.length; i++) {
    let ok = true;
    for (let j = 0; j < want.length; j++) if (norm(words[i + j].word) !== want[j]) { ok = false; break; }
    if (!ok) continue;
    const gap = Math.abs(words[i].start - (shot.start_s + shot.duration_s / 2));
    if (gap < bestGap) { bestGap = gap; best = i; }
  }
  return best >= 0 ? words[best].start - shot.start_s : fallback * shot.duration_s;
};

const B = 140;
const svg = (children: React.ReactNode) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

// ============================================================================ the twin's geography
/**
 * The twin is drawn in an oblique 3D view: map point (mx, my) in a 0..1000 square maps to the screen with
 * the far edge (my = 0) narrower and higher, as a game-engine camera sees a port from above and behind.
 */
type View = {cx: number; top: number; bottom: number; wTop: number; wBot: number};
const VIEW: View = {cx: 540, top: 530, bottom: 1010, wTop: 720, wBot: 1120};
const proj = (mx: number, my: number, v: View = VIEW): [number, number] => {
  const f = my / 1000;
  const k = Math.pow(f, 1.15);
  const y = lerp(v.top, v.bottom, k);
  const w = lerp(v.wTop, v.wBot, k);
  return [v.cx + (mx / 1000 - 0.5) * w, y];
};
const scaleAt = (my: number, v: View = VIEW) => lerp(v.wTop, v.wBot, Math.pow(my / 1000, 1.15)) / v.wBot;

/** The ship channel's centreline, from the bay (u = 0, bottom left) up past the docks to the inner harbor (u = 1). */
const CH: [number, number][] = [[-80, 980], [160, 820], [330, 690], [470, 610], [620, 520], [760, 400], [880, 250], [1080, 120]];
const chan = (u: number): [number, number] => {
  const q = clamp01(u) * (CH.length - 1);
  const i = Math.min(CH.length - 2, Math.floor(q));
  const f = q - i;
  const a = CH[Math.max(0, i - 1)];
  const b = CH[i];
  const c = CH[i + 1];
  const d = CH[Math.min(CH.length - 1, i + 2)];
  // Catmull-Rom
  const cr = (p0: number, p1: number, p2: number, p3: number) =>
    0.5 * (2 * p1 + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f);
  return [cr(a[0], b[0], c[0], d[0]), cr(a[1], b[1], c[1], d[1])];
};
const heading = (u: number) => {
  const a = chan(u - 0.01);
  const b = chan(u + 0.01);
  const pa = proj(a[0], a[1]);
  const pb = proj(b[0], b[1]);
  return (Math.atan2(pb[1] - pa[1], pb[0] - pa[0]) * 180) / Math.PI;
};
const pathOf = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
const chanPath = (off = 0, u0 = 0, u1 = 1, n = 60) => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const u = lerp(u0, u1, i / n);
    const [x, y] = chan(u);
    const a = chan(u + 0.005);
    const dx = a[0] - x;
    const dy = a[1] - y;
    const L = Math.hypot(dx, dy) || 1;
    pts.push(proj(x - (dy / L) * off, y + (dx / L) * off));
  }
  return pts;
};

/** A 3D box on the twin: a top face and the side facing the camera, lit from the left. */
const Box3: React.FC<{P: Paint; mx: number; my: number; w: number; d: number; h: number; fill: string; lit?: number}> =
  ({P, mx, my, w, d, h, fill, lit = 0}) => {
    const {p} = P;
    const s = scaleAt(my + d);
    const a = proj(mx, my);
    const b = proj(mx + w, my);
    const c = proj(mx + w, my + d);
    const e = proj(mx, my + d);
    const H = h * s;
    const top = `M${a[0]} ${a[1] - H} L${b[0]} ${b[1] - H} L${c[0]} ${c[1] - H} L${e[0]} ${e[1] - H} Z`;
    const front = `M${e[0]} ${e[1] - H} L${c[0]} ${c[1] - H} L${c[0]} ${c[1]} L${e[0]} ${e[1]} Z`;
    const right = `M${b[0]} ${b[1] - H} L${c[0]} ${c[1] - H} L${c[0]} ${c[1]} L${b[0]} ${b[1]} Z`;
    const f = lit > 0 ? mix(fill, p.accent2, 0.7 * lit) : fill;
    return (
      <g>
        <path d={right} fill={mix(f, p.shade, 0.55)} stroke={p.ink} strokeWidth={2} />
        <path d={front} fill={mix(f, p.shade, 0.35)} stroke={p.ink} strokeWidth={2} />
        <path d={top} fill={f} stroke={p.ink} strokeWidth={2} />
      </g>
    );
  };

/** A storage tank: a short cylinder. */
const Tank: React.FC<{P: Paint; mx: number; my: number; r: number; h: number; lit?: number}> = ({P, mx, my, r, h, lit = 0}) => {
  const {p} = P;
  const [x, y] = proj(mx, my);
  const s = scaleAt(my);
  const R = r * s;
  const H = h * s;
  const f = lit > 0 ? mix('#d9d2c2', p.accent2, 0.7 * lit) : mix('#d9d2c2', p.shade, 0.25);
  return (
    <g>
      <path d={`M${x - R} ${y - H} L${x - R} ${y} A ${R} ${R * 0.38} 0 0 0 ${x + R} ${y} L${x + R} ${y - H} Z`} fill={mix(f, p.shade, 0.4)} stroke={p.ink} strokeWidth={2} />
      <ellipse cx={x} cy={y - H} rx={R} ry={R * 0.38} fill={f} stroke={p.ink} strokeWidth={2} />
    </g>
  );
};

/** The port as the twin draws it: land, the channel, docks, tank farms and refinery blocks. */
const Port: React.FC<{P: Paint; t: number; dim?: number; lit?: (mx: number, my: number) => number}> = ({P, t, dim = 0, lit}) => {
  const {p} = P;
  const L = lit ?? (() => 0);
  const land = mix(mix(p.ground, '#9a8a62', 0.35), p.shade, 0.25 + 0.3 * dim);
  const water = mix(mix('#1f4b5e', p.shade, 0.3), p.ink, 0.25 + 0.3 * dim);
  const corners = [proj(0, 0), proj(1000, 0), proj(1000, 1000), proj(0, 1000)];
  const left = chanPath(-70);
  const right = chanPath(70);
  const water2 = [...left, ...right.slice().reverse()];
  // the bay at the bottom left
  return (
    <g>
      <path d={pathOf(corners) + ' Z'} fill={land} stroke={p.ink} strokeWidth={4} />
      {/* the grid of the game engine's ground, very faint */}
      {Array.from({length: 11}).map((_, i) => (
        <g key={i}>
          <path d={pathOf([proj(i * 100, 0), proj(i * 100, 1000)])} stroke={rgba(p.paper, 0.06)} strokeWidth={2} />
          <path d={pathOf([proj(0, i * 100), proj(1000, i * 100)])} stroke={rgba(p.paper, 0.06)} strokeWidth={2} />
        </g>
      ))}
      <path d={pathOf([proj(0, 760), proj(300, 1000), proj(0, 1000)]) + ' Z'} fill={water} />
      <path d={pathOf(water2) + ' Z'} fill={water} stroke={p.ink} strokeWidth={3} />
      {/* the dredged lane, dashed */}
      <path d={pathOf(chanPath(0))} fill="none" stroke={rgba(p.paper, 0.18)} strokeWidth={3} strokeDasharray="14 18"
        strokeDashoffset={-t * 10} />
      {/* docks along the north bank */}
      {[[300, 560, 120], [450, 470, 110], [600, 380, 100], [730, 280, 90]].map(([mx, my, w], i) => (
        <Box3 key={`d${i}`} P={P} mx={mx} my={my} w={w} d={34} h={10} fill={mix('#bdb6a4', p.shade, 0.25)} lit={L(mx + w / 2, my)} />
      ))}
      {/* tank farm, south bank */}
      {Array.from({length: 9}).map((_, i) => {
        const mx = 520 + (i % 3) * 70;
        const my = 700 + Math.floor(i / 3) * 70;
        return <Tank key={`t${i}`} P={P} mx={mx} my={my} r={26} h={22} lit={L(mx, my)} />;
      })}
      {/* refinery blocks and towers, north */}
      {[[180, 380, 90, 60, 40], [90, 250, 70, 70, 70], [320, 230, 60, 50, 110], [480, 180, 80, 60, 50], [650, 120, 70, 50, 80]].map(([mx, my, w, d, h], i) => (
        <Box3 key={`r${i}`} P={P} mx={mx} my={my} w={w} d={d} h={h} fill={mix('#9c94a0', p.shade, 0.2)} lit={L(mx + w / 2, my + d / 2)} />
      ))}
      {/* the south industrial yard */}
      {[[780, 640, 110, 70, 30], [860, 820, 90, 80, 24], [280, 860, 100, 60, 20]].map(([mx, my, w, d, h], i) => (
        <Box3 key={`y${i}`} P={P} mx={mx} my={my} w={w} d={d} h={h} fill={mix('#b39c7a', p.shade, 0.25)} lit={L(mx + w / 2, my + d / 2)} />
      ))}
    </g>
  );
};

/** The tanker's marker on the twin: a hull-shaped token. `ghost` draws it dashed and hollow. */
const Hull: React.FC<{P: Paint; u: number; s?: number; ghost?: boolean; grey?: number; o?: number; lift?: number}> =
  ({P, u, s = 1, ghost = false, grey = 0, o = 1, lift = 0}) => {
    const {p} = P;
    const [mx, my] = chan(u);
    const [x, y] = proj(mx, my);
    const k = scaleAt(my) * s;
    const a = heading(u);
    const solid = mix(p.accent, mix('#b8b4ac', p.shade, 0.25), grey);
    const d = 'M-62 -15 L40 -15 L66 0 L40 15 L-62 15 Z';
    return (
      <g transform={`translate(${x} ${y - lift}) rotate(${a}) scale(${k})`} opacity={o}>
        {!ghost && <path d={d} transform="translate(4 8)" fill={rgba(p.ink, 0.35)} />}
        {ghost ? (
          <path d={d} fill={rgba(p.accent, 0.14)} stroke={p.accent} strokeWidth={6} strokeDasharray="16 10" />
        ) : (
          <g>
            <path d={d} fill={solid} stroke={p.ink} strokeWidth={4} />
            <rect x={-56} y={-11} width={22} height={22} fill={mix(solid, p.shade, 0.4)} stroke={p.ink} strokeWidth={3} />
          </g>
        )}
      </g>
    );
  };

/** Another ship on the twin, small and quiet. */
const Other: React.FC<{P: Paint; u: number; side: number; s?: number; lit?: number}> = ({P, u, side, s = 0.7, lit = 0}) => {
  const {p} = P;
  const pts = chanPath(side, u, u + 0.0001, 1);
  const [x, y] = pts[0];
  const k = scaleAt(chan(u)[1]) * s;
  const f = lit > 0 ? mix('#cfc8b8', p.accent2, 0.8 * lit) : mix('#cfc8b8', p.shade, 0.3);
  return (
    <g transform={`translate(${x} ${y}) rotate(${heading(u)}) scale(${k})`}>
      <path d="M-50 -12 L34 -12 L52 0 L34 12 L-50 12 Z" fill={f} stroke={p.ink} strokeWidth={4} />
    </g>
  );
};

/** A sweep ring that drains around a point: what is left of the wait until the next report. */
const Sweep: React.FC<{P: Paint; x: number; y: number; r: number; left: number; o?: number}> = ({P, x, y, r, left, o = 1}) => {
  const {p} = P;
  const C = 2 * Math.PI * r;
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r} fill="none" stroke={rgba(p.ink, 0.5)} strokeWidth={16} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={p.accent2} strokeWidth={12} strokeDasharray={`${C * clamp01(left)} ${C}`}
        transform={`rotate(-90 ${x} ${y})`} strokeLinecap="round" />
    </g>
  );
};

/** The tablet the twin is seen on: a dark bezel, a status strip in console mono. */
const Tablet: React.FC<{P: Paint; t: number; children: React.ReactNode; title?: string; y0?: number; h?: number}> =
  ({P, t, children, title = 'OPTICS', y0 = 440, h = 620}) => {
    const {p} = P;
    const x0 = 30;
    const w = 1020;
    return (
      <g>
        <rect x={x0 - 26} y={y0 - 26} width={w + 52} height={h + 52} rx={56} fill={mix(p.ink, p.shade, 0.15)} stroke={p.ink} strokeWidth={6} />
        <defs><clipPath id="tabclip"><rect x={x0} y={y0} width={w} height={h} rx={30} /></clipPath></defs>
        <g clipPath="url(#tabclip)">
          <rect x={x0} y={y0} width={w} height={h} fill={mix(p.ink, '#1d3346', 0.5)} />
          {children}
          <rect x={x0} y={y0} width={w} height={64} fill={rgba(p.ink, 0.78)} />
          <circle cx={x0 + 40} cy={y0 + 32} r={10} fill={p.accent} opacity={0.6 + 0.4 * Math.sin(t * 5)} />
          <Txt P={P} x={x0 + 64} y={y0 + 46} size={36} anchor="start" spacing={6} fill={p.paper}>{title}</Txt>
        </g>
      </g>
    );
  };


/** The staffer's hands holding the tablet from below: dark brown skin, the rust cardigan's cuffs. `tap` lifts the right thumb onto the glass. */
const Hands: React.FC<{P: Paint; y: number; tap?: number}> = ({P, y, tap = 0}) => {
  const {p} = P;
  const skin = mix('#6b4430', p.shade, 0.12);
  const skinDk = mix(skin, p.ink, 0.3);
  const cuff = mix('#a8502c', p.shade, 0.25);
  const cuffDk = mix(cuff, p.shade, 0.45);
  // y is the tablet's bottom edge; forearms rise from the frame's bottom corners, hands grip the bezel corners
  const arm = (side: 1 | -1, thumbUp: number) => {
    const X = (x: number) => (side === 1 ? x : 1080 - x);
    return (
      <g>
        <path d={`M${X(-80)} 1960 L${X(170)} 1960 L${X(190)} ${y + 40} L${X(40)} ${y + 10} Z`} fill={cuff} stroke={p.ink} strokeWidth={5} />
        <path d={`M${X(120)} 1960 L${X(170)} 1960 L${X(190)} ${y + 40} L${X(160)} ${y + 34} Z`} fill={cuffDk} />
        <path d={`M${X(30)} ${y + 20} L${X(196)} ${y + 46}`} stroke={p.ink} strokeWidth={5} />
        <path d={`M${X(36)} ${y + 18} C ${X(20)} ${y - 40}, ${X(60)} ${y - 70}, ${X(120)} ${y - 60} C ${X(180)} ${y - 50}, ${X(200)} ${y - 10}, ${X(194)} ${y + 40} Z`}
          fill={skin} stroke={p.ink} strokeWidth={5} />
        <g transform={`translate(${X(120)} ${y - 58 - 22 * thumbUp})`}>
          <path d={`M0 0 C ${side * 20} -26, ${side * 60} -30, ${side * 80} -12 C ${side * 88} -2, ${side * 70} 10, ${side * 50} 10 Z`} fill={skin} stroke={p.ink} strokeWidth={5} />
          <path d={`M${side * 62} -14 l ${side * 12} 5`} stroke={skinDk} strokeWidth={4} />
        </g>
      </g>
    );
  };
  return <g>{arm(1, 0)}{arm(-1, tap)}</g>;
};

/** Dusk over the bay, behind the tablet: sky, the far refinery line and the flares, the water. */
const Dusk: React.FC<{P: Paint; t: number}> = ({P, t}) => {
  const {p} = P;
  return (
    <g>
      <rect x={-B} y={-B} width={1080 + 2 * B} height={1920 + 2 * B} fill={p.sky} />
      <rect x={-B} y={-B} width={1080 + 2 * B} height={420 + B} fill={mix(p.sky, p.shade, 0.35)} />
      <rect x={-B} y={1120} width={1080 + 2 * B} height={1000} fill={mix('#1f4b5e', p.ink, 0.45)} />
      {Array.from({length: 18}).map((_, i) => (
        <path key={i} d={`M${hash01(i * 3.1) * 1080} ${1180 + hash01(i * 1.7) * 500} l ${60 + hash01(i) * 80} 0`}
          stroke={rgba(p.accent2, 0.25)} strokeWidth={4} strokeDashoffset={t * 20} />
      ))}
      {/* the far bank of the channel: refinery towers, tanks and flares against the dusk water */}
      <rect x={-B} y={1690} width={1080 + 2 * B} height={400} fill={mix(p.ground, p.shade, 0.55)} />
      {[[30, 90, 26], [120, 150, 34], [190, 70, 60], [300, 120, 30], [380, 60, 80], [700, 100, 40], [780, 170, 28], [860, 80, 70], [990, 130, 34]].map(([x, h, w], i) => (
        <rect key={`tw${i}`} x={x} y={1690 - h} width={w} height={h} fill={mix(p.ink, p.shade, 0.35)} />
      ))}
      {[[120, 1540], [780, 1520]].map(([x, y], i) => (
        <path key={`fl${i}`} d={`M${x + 17} ${y} q -14 -40 0 -66 q 14 26 0 66`} fill={p.accent2}
          transform={`translate(0 ${3 * Math.sin(t * 9 + i)}) scale(1 ${1 + 0.12 * Math.sin(t * 7 + i * 2)})`} style={{transformOrigin: `${x + 17}px ${y}px`}} />
      ))}
      {[520, 600].map((x) => <ellipse key={x} cx={x} cy={1690} rx={36} ry={12} fill={mix('#d9d2c2', p.shade, 0.45)} />)}
      <Tanker P={P} x={((t * 70 + 200) % 1500) - 200} y={1440} s={0.5} />
    </g>
  );
};

/** The real tanker seen from the quay: a long low hull, a white house aft, running lights. */
const Tanker: React.FC<{P: Paint; x: number; y: number; s?: number}> = ({P, x, y, s = 1}) => {
  const {p} = P;
  const hull = mix('#7a2f2a', p.shade, 0.35);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-330 -40 L300 -40 L340 -70 L340 -30 L310 30 L-300 30 L-340 -20 Z" fill={hull} stroke={p.ink} strokeWidth={5} />
      <path d="M-330 -40 L300 -40" stroke={mix('#2b2b33', p.shade, 0.2)} strokeWidth={12} />
      <rect x={-300} y={-130} width={110} height={90} fill={mix('#e9e4d8', p.shade, 0.3)} stroke={p.ink} strokeWidth={4} />
      <rect x={-290} y={-160} width={70} height={30} fill={mix('#e9e4d8', p.shade, 0.45)} stroke={p.ink} strokeWidth={4} />
      <rect x={-262} y={-210} width={20} height={50} fill={mix(p.ink, p.shade, 0.3)} stroke={p.ink} strokeWidth={3} />
      {[-280, -250, -220].map((xx) => <rect key={xx} x={xx} y={-118} width={18} height={14} fill={rgba(p.accent2, 0.85)} />)}
      {[-120, 0, 120, 220].map((xx) => <path key={xx} d={`M${xx} -40 L${xx} -62 L${xx + 40} -62`} stroke={p.ink} strokeWidth={4} fill="none" />)}
      <circle cx={330} cy={-74} r={7} fill={p.accent} />
      <path d="M-300 40 L310 40" stroke={rgba(p.paper, 0.22)} strokeWidth={6} strokeDasharray="30 22" />
    </g>
  );
};

/** A plain lettered tag in the plate's voice, for the twin's own labels (no numerals unless a claim holds them). */
const Tag: React.FC<{P: Paint; x: number; y: number; text: string; fill?: string; ink?: string; o?: number; size?: number}> =
  ({P, x, y, text, fill, ink, o = 1, size = 40}) => {
    const {p} = P;
    const w = text.length * size * 0.66 + 48;
    return (
      <g opacity={o}>
        <rect x={x - w / 2} y={y - size - 12} width={w} height={size + 30} rx={8} fill={fill ?? p.paper} stroke={p.ink} strokeWidth={4} />
        <circle cx={x - w / 2 + 20} cy={y - size / 2 + 2} r={6} fill="none" stroke={p.ink} strokeWidth={3} />
        <Txt P={P} x={x + 10} y={y} size={size} spacing={3} fill={ink ?? p.ink}>{text}</Txt>
      </g>
    );
  };


/** A camera on the twin: zoom about a point with a slow drift, so each return of the twin is framed anew. */
const Cam: React.FC<{x: number; y: number; z: number; rot?: number; t: number; drift?: number; children: React.ReactNode}> =
  ({x, y, z, rot = 0, t, drift = 0.04, children}) => {
    const zz = z * (1 + drift * Math.min(1, t / 3));
    return <g transform={`translate(540 760) rotate(${rot}) scale(${zz}) translate(${-x} ${-y})`}>{children}</g>;
  };

const ptOn = (u: number): [number, number] => {
  const [mx, my] = chan(u);
  return proj(mx, my);
};

// ============================================================================ the film
export const ShipPingsFilm: React.FC<FilmRenderProps> = ({board, shot, shot_s}) => {
  const P = usePaint();
  const {p} = P;
  const t = shot_s;
  const L = Math.max(0.8, Number(shot.duration_s) || 2.5);
  switch (shot.view) {
    // -------------------------------------------------------- the hook: the real tanker slides on while its dot on the tablet stops
    case 'open': {
      const u0 = 0.4;
      const tF = Math.min(L * 0.55, 0.9);
      const frozen = clamp01((t - tF) / 0.25);
      const go = clamp01(t / (L + 1.5));
      const ud = u0 + 0.06 * Math.min(t, tF) / Math.max(0.1, tF);
      const shake = t > tF && t < tF + 0.3 ? 6 * Math.sin((t - tF) * 60) : 0;
      return svg(
        <g>
          <Dusk P={P} t={t} />
          <rect x={-B} y={360} width={1080 + 2 * B} height={260} fill={mix(p.sky, p.accent2, 0.18)} />
          {[60, 200, 330, 880, 990].map((x, i) => (
            <g key={i}>
              <rect x={x} y={360 - 70 - (i % 2) * 50} width={28} height={330} fill={mix(p.ink, p.shade, 0.4)} />
              <path d={`M${x + 14} ${290 - (i % 2) * 50} q -12 -34 0 -58 q 12 22 0 58`} fill={p.accent2}
                transform={`translate(0 ${2 * Math.sin(t * 9 + i)})`} />
            </g>
          ))}
          <rect x={-B} y={560} width={1080 + 2 * B} height={120} fill={mix('#1f4b5e', p.ink, 0.35)} />
          <Tanker P={P} x={lerp(300, 820, go)} y={600} s={0.8} />
          <g transform={`translate(${shake} 0)`}>
            <Tablet P={P} t={t} y0={700} h={380} title={frozen > 0.5 ? 'OPTICS  ·  LAST REPORT' : 'OPTICS  ·  LIVE'}>
              <g transform="translate(540 700) scale(0.7) translate(-540 -480)">
                <Port P={P} t={t} dim={0.2} />
                <Hull P={P} u={ud} grey={frozen} s={1.6} />
              </g>
            </Tablet>
          </g>
        </g>,
      );
    }
    // -------------------------------------------------------- the gap made visible: the real ship moves, the dot does not
    case 'clock': {
      const u0 = 0.36;
      const go = clamp01(t / L);
      const [dx, dy] = ptOn(u0);
      return svg(
        <g>
          <Dusk P={P} t={t} />
          {/* the real channel above: the tanker slides on */}
          <g>
            <rect x={-B} y={300} width={1080 + 2 * B} height={160} fill={mix(p.sky, p.accent2, 0.18)} />
            {[80, 210, 330, 860, 960].map((x, i) => (
              <g key={i}>
                <rect x={x} y={300 - 60 - (i % 2) * 40} width={26} height={160 + (i % 2) * 40} fill={mix(p.ink, p.shade, 0.4)} />
                <path d={`M${x + 13} ${240 - (i % 2) * 40} q -10 -30 0 -50 q 10 20 0 50`} fill={p.accent2}
                  transform={`translate(0 ${2 * Math.sin(t * 9 + i)})`} />
              </g>
            ))}
          </g>
          <Tanker P={P} x={lerp(-80, 760, go)} y={470} s={0.62} />
          <Tablet P={P} t={t} y0={600} h={470} title="OPTICS  ·  LAST REPORT">
            <g transform="translate(540 610) scale(0.86) translate(-540 -500)">
              <Port P={P} t={t} dim={0.25} />
              <Hull P={P} u={u0} grey={1} s={1.4} />
              <Sweep P={P} x={dx} y={dy} r={70} left={1 - go * 0.9} />
            </g>
          </Tablet>
          {/* the distance the unseen ship has crossed, drawn on the water between the two */}
          <path d={`M${lerp(-80, 760, 0) + 200} 560 L${lerp(-80, 760, go) + 200} 560`} stroke={p.accent2} strokeWidth={8} strokeDasharray="20 14" />
        </g>,
      );
    }
    // -------------------------------------------------------- a year of tracks piles up into lanes
    case 'lanes': {
      const n = 90;
      const shown = Math.floor(n * ease(clamp01(t / (L * 0.85))));
      return svg(
        <g>
          <Dusk P={P} t={t} />
          <Tablet P={P} t={t} title="OPTICS  ·  SHIP TRACKS">
            <g transform={`translate(540 760) scale(1.25 ${0.82 + 0.06 * clamp01(t / L)}) translate(-540 -760)`}>
            <Port P={P} t={t} dim={0.35} />
            {Array.from({length: shown}).map((_, i) => {
              const off = (hash01(i * 2.3) - 0.5) * 90;
              const u0 = hash01(i * 4.1) * 0.25;
              const u1 = 0.7 + hash01(i * 1.9) * 0.3;
              const age = clamp01((shown - i) / 10);
              return <path key={i} d={pathOf(chanPath(off, u0, u1, 30))} fill="none" stroke={p.accent}
                strokeWidth={2.5} opacity={0.12 + 0.18 * (1 - age)} />;
            })}
            {/* the newest track draws on at the head */}
            <path d={pathOf(chanPath((hash01(shown * 2.3) - 0.5) * 90, 0, clamp01((t * 3) % 1), 40))} fill="none" stroke={p.accent} strokeWidth={6} />
            </g>
          </Tablet>
        </g>,
      );
    }
    // -------------------------------------------------------- the ghost hull glides ahead of the frozen dot
    case 'ghost': {
      const u0 = 0.36;
      const tG = at(board, shot, 'each ship', 0.25);
      const g = ease(clamp01((t - tG + 0.5) / (L - tG + 0.3)));
      const [dx, dy] = ptOn(u0);
      return svg(
        <g>
          <Dusk P={P} t={t} />
          <Tablet P={P} t={t} title="OPTICS  ·  PREDICTED">
            <Cam x={dx + 60} y={dy - 20} z={1.9} rot={-6} t={t}>
            <Port P={P} t={t} dim={0.3} />
            {Array.from({length: 40}).map((_, i) => (
              <path key={i} d={pathOf(chanPath((hash01(i * 2.3) - 0.5) * 80, 0.1, 0.9, 30))} fill="none" stroke={p.accent} strokeWidth={2} opacity={0.12} />
            ))}
            <path d={pathOf(chanPath(0, u0, u0 + 0.16 * g + 0.001, 30))} fill="none" stroke={p.accent} strokeWidth={8} strokeDasharray="4 14" strokeLinecap="round" />
            <Hull P={P} u={u0} grey={1} s={1.3} o={0.9} />
            <Sweep P={P} x={dx} y={dy} r={64} left={0.45 - 0.3 * clamp01(t / L)} o={0.8} />
            <Hull P={P} u={u0 + 0.16 * g} ghost s={1.5} lift={6 * Math.sin(t * 3)} />
            </Cam>
          </Tablet>
        </g>,
      );
    }
    // -------------------------------------------------------- the report lands, the dot snaps solid
    case 'snap': {
      const u = 0.52;
      const tS = Math.max(0.3, at(board, shot, 'map has', 0.3));
      const drop = clamp01((t - tS + 0.45) / 0.45);
      const landed = t >= tS;
      const k = landed ? pop(t - tS, 0.3) : 0;
      const [x, y] = ptOn(u);
      return svg(
        <g>
          <Dusk P={P} t={t} />
          <Tablet P={P} t={t} title={landed ? 'OPTICS  ·  REPORT IN' : 'OPTICS  ·  PREDICTED'}>
            <g transform={`translate(${-x + 540} ${-y + 760}) scale(1)`}>
              <g transform={`translate(${x} ${y}) scale(${2.3}) rotate(8) translate(${-x} ${-y})`}>
                <Port P={P} t={t} dim={0.2} />
                {!landed && <Hull P={P} u={u} ghost s={1.4} />}
                {landed && <Hull P={P} u={u} ghost s={1.4} o={clamp01(1 - (t - tS) / 0.6)} />}
                {landed && <Hull P={P} u={u + 0.018} s={1.4 * (0.85 + 0.15 * k)} />}
              </g>
            </g>
            {/* the ping falling in, then its ripple */}
            {!landed && <g opacity={drop}>
              <circle cx={540} cy={lerp(520, 760, ease(drop))} r={22} fill={p.paper} stroke={p.ink} strokeWidth={5} />
              <path d={`M540 ${lerp(520, 760, ease(drop)) - 30} L540 ${lerp(470, 720, ease(drop)) - 60}`} stroke={rgba(p.paper, 0.5)} strokeWidth={6} />
            </g>}
            {landed && [0, 0.25, 0.5].map((d) => {
              const q = clamp01((t - tS - d) / 0.9);
              return q > 0 && q < 1 ? <circle key={d} cx={540} cy={760} r={40 + 260 * q} fill="none" stroke={p.accent} strokeWidth={10 * (1 - q)} /> : null;
            })}
          </Tablet>
        </g>,
      );
    }
    // -------------------------------------------------------- a year of incident pins, and a practice marker drops among them
    case 'drill': {
      const pins = 34;
      const shown = Math.floor(pins * ease(clamp01(t / (L * 0.6))));
      const tD = at(board, shot, 'built', 0.0);
      const m = pop(t - tD - 0.1, 0.35);
      const [mx, my] = proj(470, 520);
      return svg(
        <g>
          <Dusk P={P} t={t} />
          <Tablet P={P} t={t} title="OPTICS  ·  DRILL">
            <Cam x={mx} y={my - 30} z={1.5} rot={4} t={t}>
            <Port P={P} t={t} dim={0.3} />
            <Hull P={P} u={0.5} s={1.1} />
            {Array.from({length: shown}).map((_, i) => {
              const ax = 180 + hash01(i * 5.1) * 640;
              const ay = 180 + hash01(i * 2.7) * 520;
              const [x, y] = proj(ax, ay);
              const q = pop((shown - i) / 6, 0.4);
              return (
                <g key={i} transform={`translate(${x} ${y}) scale(${0.6 * Math.min(1.1, q)})`} opacity={0.5}>
                  <path d="M0 0 L-14 -30 A 16 16 0 1 1 14 -30 Z" fill="none" stroke={p.accent2} strokeWidth={5} />
                </g>
              );
            })}
            {m > 0 && (
              <g transform={`translate(${mx} ${my - 70 * (1 - Math.min(1, m))}) scale(${1.3 * m})`}>
                <circle r={46 + 8 * Math.sin(t * 6)} fill={rgba(p.accent2, 0.25)} />
                <path d="M0 0 L-24 -52 A 28 28 0 1 1 24 -52 Z" fill={p.accent2} stroke={p.ink} strokeWidth={5} />
                <circle cx={0} cy={-60} r={10} fill={p.ink} />
              </g>
            )}
            {m > 0.6 && <Tag P={P} x={mx} y={my + 110} text="PRACTICE" size={38} fill={p.paper} />}
            </Cam>
          </Tablet>
        </g>,
      );
    }
    // -------------------------------------------------------- everything within reach of the incident lights up
    case 'ring': {
      const tR = at(board, shot, 'every', 0.2);
      const r = 520 * ease(clamp01((t - tR + 0.3) / 1.6));
      const c = [470, 520];
      const lit = (ax: number, ay: number) => clamp01((r - Math.hypot(ax - c[0], (ay - c[1]) * 1.0) + 40) / 60);
      const [cx, cy] = proj(c[0], c[1]);
      const ry = r * 0.62;
      const rx = r * scaleAt(c[1]) * (VIEW.wBot / 1000);
      return svg(
        <g>
          <Dusk P={P} t={t} />
          <Tablet P={P} t={t} title="OPTICS  ·  WITHIN REACH">
            <Cam x={cx} y={cy} z={1.15} rot={-12} t={t} drift={-0.06}>
            <Port P={P} t={t} dim={0.3} lit={lit} />
            <Hull P={P} u={0.5} s={1.15} />
            {lit(chan(0.5)[0], chan(0.5)[1]) > 0.5 && <circle cx={ptOn(0.5)[0]} cy={ptOn(0.5)[1]} r={56} fill="none" stroke={p.accent2} strokeWidth={6} />}
            <Other P={P} u={0.3} side={-30} lit={lit(chan(0.3)[0], chan(0.3)[1])} />
            <Other P={P} u={0.7} side={30} lit={lit(chan(0.7)[0], chan(0.7)[1])} />
            <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={rgba(p.accent2, 0.1)} stroke={p.accent2} strokeWidth={8} strokeDasharray="22 12" />
            <g transform={`translate(${cx} ${cy})`}>
              <path d="M0 0 L-24 -52 A 28 28 0 1 1 24 -52 Z" fill={p.accent2} stroke={p.ink} strokeWidth={5} />
            </g>
            </Cam>
          </Tablet>
        </g>,
      );
    }
    // -------------------------------------------------------- two ships close on a bend; the alert box is empty
    case 'planned': {
      const a = ease(clamp01(t / L));
      const ua = lerp(0.5, 0.62, a);
      const ub = lerp(0.8, 0.68, a);
      const [bx, by] = ptOn(0.65);
      return svg(
        <g>
          <Dusk P={P} t={t} />
          <Tablet P={P} t={t} title="OPTICS">
            <Cam x={bx} y={by - 60} z={1.6} rot={10} t={t}>
            <Port P={P} t={t} dim={0.3} />
            <path d={pathOf(chanPath(-18, 0.45, ua, 20))} fill="none" stroke={p.accent} strokeWidth={6} strokeDasharray="4 12" strokeLinecap="round" />
            <Hull P={P} u={ua} s={1.2} />
            <g>
              {(() => {
                const pts = chanPath(28, ub, ub + 0.0001, 1);
                const [x, y] = pts[0];
                return (
                  <g transform={`translate(${x} ${y}) rotate(${heading(ub) + 180}) scale(${scaleAt(chan(ub)[1]) * 1.1})`}>
                    <path d="M-62 -15 L40 -15 L66 0 L40 15 L-62 15 Z" fill={mix('#cfc8b8', p.shade, 0.2)} stroke={p.ink} strokeWidth={4} />
                  </g>
                );
              })()}
            </g>
            {/* the alert the twin can't raise yet: an empty dashed box that never lights */}
            <g transform={`translate(${Math.min(720, Math.max(60, bx - 150))} ${Math.max(520, by - 300)})`}>
              <rect x={0} y={0} width={300} height={170} rx={14} fill={rgba(p.paper, 0.04)} stroke={rgba(p.paper, 0.55)} strokeWidth={5} strokeDasharray="18 12" />
              <path d="M150 170 L150 250" stroke={rgba(p.paper, 0.4)} strokeWidth={4} strokeDasharray="10 10" />
              <Txt P={P} x={150} y={104} size={44} spacing={6} fill={rgba(p.paper, 0.6)}>PLANNED</Txt>
            </g>
            </Cam>
          </Tablet>
        </g>,
      );
    }
    // -------------------------------------------------------- the button: the ghost rides with the real tanker, then the report lands
    case 'twin':
    default: {
      // the button mirrors the hook: the same tanker over the same tablet, and now the dot keeps up with it
      const go = clamp01(t / (L + 1.5));
      const u = lerp(0.4, 0.47, clamp01(t / L));
      const tP = L - 0.8;
      const landed = t >= tP;
      const k = landed ? pop(t - tP, 0.3) : 0;
      return svg(
        <g>
          <Dusk P={P} t={t} />
          <rect x={-B} y={360} width={1080 + 2 * B} height={260} fill={mix(p.sky, p.accent2, 0.18)} />
          {[60, 200, 330, 880, 990].map((x, i) => (
            <g key={i}>
              <rect x={x} y={360 - 70 - (i % 2) * 50} width={28} height={330} fill={mix(p.ink, p.shade, 0.4)} />
              <path d={`M${x + 14} ${290 - (i % 2) * 50} q -12 -34 0 -58 q 12 22 0 58`} fill={p.accent2}
                transform={`translate(0 ${2 * Math.sin(t * 9 + i)})`} />
            </g>
          ))}
          <rect x={-B} y={560} width={1080 + 2 * B} height={120} fill={mix('#1f4b5e', p.ink, 0.35)} />
          <Tanker P={P} x={lerp(300, 820, go)} y={600} s={0.8} />
          <Tablet P={P} t={t} y0={700} h={380} title={landed ? 'OPTICS  ·  REPORT IN' : 'OPTICS  ·  PREDICTED'}>
            <g transform="translate(540 700) scale(0.7) translate(-540 -480)">
              <Port P={P} t={t} dim={0.2} />
              <path d={pathOf(chanPath(0, 0.3, u, 30))} fill="none" stroke={p.accent} strokeWidth={6} strokeDasharray="4 12" strokeLinecap="round" />
              {!landed && <Hull P={P} u={u} ghost s={1.6} lift={5 * Math.sin(t * 3)} />}
              {landed && <Hull P={P} u={u} ghost s={1.6} o={clamp01(1 - (t - tP) / 0.6)} />}
              {landed && <Hull P={P} u={u + 0.015} s={1.6 * (0.85 + 0.15 * k)} />}
              {landed && (() => {
                const [x, y] = ptOn(u + 0.015);
                const q = clamp01((t - tP) / 0.7);
                return <circle cx={x} cy={y} r={40 + 160 * q} fill="none" stroke={p.accent} strokeWidth={10 * (1 - q)} />;
              })()}
            </g>
          </Tablet>
        </g>,
      );
    }
  }
};

export default ShipPingsFilm;
