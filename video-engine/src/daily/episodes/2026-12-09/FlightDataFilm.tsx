import React from 'react';
import type {FilmRenderProps} from '../../../modern/types';
import {Txt, clamp01, ease, hash01, lerp, mix, pop, rgba, usePaint, type Paint} from '../2026-12-07/parts';

/**
 * flight-data-1209 (December 9th, 2026): "The missing flight data". A Texas Tech team developed tools for Army aircraft
 * maintenance, and more than 18 students contributed. In testing the team's neural networks restored 37% of missing and
 * corrupted flight data and predicted maintenance. The stage acts the people (engineer-patel as the researcher,
 * student-nguyen as the student)
 * on the classroom set. This file draws only the coded shots: the flight record strip, the readiness fleet, the
 * mechanism, the phase meter, the engine life meter with the handoff, what is still open and the leader card.
 * Colour jobs: accent (blueprint blue) is what the network restores, accent2 (scarlet) is what is missing or failing.
 * Everything else is blueprint paper and ink. No machine has a face. Content sits between y 440 and 1180.
 * The 100 cell grids stand for 100 missing or corrupted data points: 37 are restored in testing, 63 are not.
 */

/**
 * Every beat time below is shot-relative and lands on a spoken word of the locked take. They are written by
 * the run lead's retimer from out/dispatch/words.json and the storyboard's shot starts, never typed by hand,
 * so a new take moves every landing with it (room round 2, the corrected take).
 */
// AT-BEGIN
const AT = {
  readinessTurnEnd: 4.13, readiness25: 4.16, readiness27: 4.95,
  mechNet: 2.76, mechGrid: 5.07,
  phaseFill: 1.54, phasePred: 2.63,
  engineCard: 1.37, engineHand: 2.56, engineStamp: 0.71,
  leftLand: 1.37,
  leaderOutline: 2.83, leaderGlow: 4.78, leaderLift: 4.19,
};
// AT-END

const len = (shot: unknown) => Math.max(0.8, Number((shot as {duration_s?: number}).duration_s) || 2.5);

/** A helicopter in plan view from the side, flat: body, tail boom, rotor line, skids. */
const Heli: React.FC<{P: Paint; x: number; y: number; s: number; fill: string; spin: number; air?: boolean}> = ({P, x, y, s, fill, spin, air}) => {
  const {p} = P;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {!air && <ellipse cx={0} cy={19} rx={44} ry={5} fill={rgba(p.ink, 0.2)} />}
      <path d="M-34 -6 C -34 -24, 10 -26, 22 -10 L 26 4 L -30 6 Z" fill={fill} stroke={p.ink} strokeWidth={3} />
      <path d="M20 -6 L 62 -10 L 64 -2 L 22 2 Z" fill={fill} stroke={p.ink} strokeWidth={3} />
      <path d="M58 -18 L 64 -2" stroke={p.ink} strokeWidth={4} />
      <path d="M-24 -10 L 4 -10 L 2 -2 L -22 -2 Z" fill={mix(p.sky, p.paper, 0.4)} stroke={p.ink} strokeWidth={2} />
      <path d="M-6 -24 L -6 -30" stroke={p.ink} strokeWidth={4} />
      <path d={`M${-6 - 46 * Math.cos(spin)} -31 L ${-6 + 46 * Math.cos(spin)} -31`} stroke={p.ink} strokeWidth={4} strokeLinecap="round" />
      <path d="M-28 16 L 20 16 M-20 6 L -22 16 M10 6 L 12 16" stroke={p.ink} strokeWidth={3} fill="none" />
    </g>
  );
};

const Head: React.FC<{P: Paint; title: string; t: number; now?: boolean}> = ({P, title, t, now}) => (
  <g opacity={now ? 1 : ease(clamp01(t / 0.3))}>
    <Txt P={P} x={870} y={480} size={48} anchor="end" spacing={2}>{title}</Txt>
    <path d={`M870 504 L${lerp(870, 300, ease(clamp01(t / 0.5)))} 504`} stroke={P.p.ink} strokeWidth={4} />
  </g>
);

/** Blueprint paper: a light grid. */
/**
 * The film's camera drifts a wall view up to about 25 px sideways and tilts it a third of a degree,
 * and the frozen engine leaves the 40 px gutter around the frame unpainted (ink). So this episode's
 * drawing is allowed past its own edge and its paper runs 120 px beyond the frame on every side: the
 * drift shows more paper, never a dark seam. Local to this episode, so no shipped edition changes.
 */
const BLEED = 120;
const svg = (children: React.ReactNode) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920"
    style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

const Grid: React.FC<{P: Paint}> = ({P}) => (
  <g>
    <rect x={-BLEED} y={-BLEED} width={1080 + 2 * BLEED} height={1920 + 2 * BLEED} fill={P.p.paper} />
    {Array.from({length: 27}).map((_, i) => <path key={`v${i}`} d={`M${(i - 2) * 50} ${-BLEED} L${(i - 2) * 50} ${1920 + BLEED}`} stroke={rgba(P.p.shade, 0.12)} strokeWidth={2} />)}
    {Array.from({length: 43}).map((_, i) => <path key={`h${i}`} d={`M${-BLEED} ${(i - 2) * 50} L${1080 + BLEED} ${(i - 2) * 50}`} stroke={rgba(P.p.shade, 0.12)} strokeWidth={2} />)}
  </g>
);

/** Material easing, defined here so no shipped edition's parts file changes: decelerate for entrances, accelerate for exits. */
const bezier = (x1: number, y1: number, x2: number, y2: number) => (u: number) => {
  const q = clamp01(u);
  if (q <= 0 || q >= 1) return q;
  const bx = (s: number) => 3 * x1 * s * (1 - s) * (1 - s) + 3 * x2 * s * s * (1 - s) + s * s * s;
  const by = (s: number) => 3 * y1 * s * (1 - s) * (1 - s) + 3 * y2 * s * s * (1 - s) + s * s * s;
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (bx(m) < q) lo = m; else hi = m; }
  return by((lo + hi) / 2);
};
const decel = bezier(0.05, 0.7, 0.1, 1);
const accel = bezier(0.3, 0, 0.8, 0.15);

/** The strip's one place on the page: frame 0 and the last frame draw it here, so the loop lands on itself. */
const STRIP_Y = 20;   // up 20 px so the frame-0 key and source sit clear of the caption box (panel round 2)
const STRIP_T = `translate(60 ${STRIP_Y}) scale(0.85)`;
/** The strip's bottom edge on the page, for what sits under it. */
const STRIP_BOTTOM = STRIP_Y + 1075 * 0.85;

/** The key under the strip: a scarlet dashed cell is what is missing. */
const MissingKey: React.FC<{P: Paint; y: number; opacity?: number}> = ({P, y, opacity = 1}) => (
  <g opacity={opacity}>
    {/* a compact key, so its words end inside x 900 even under the film's drift (panel round 1) */}
    <rect x={150} y={y - 30} width={70} height={20} fill="none" stroke={P.p.accent2} strokeWidth={3} strokeDasharray="8 6" />
    <path d={`M158 ${y - 26} l14 12 m0 -12 l-14 12 M190 ${y - 26} l14 12 m0 -12 l-14 12`} stroke={P.p.accent2} strokeWidth={3} />
    <Txt P={P} x={240} y={y} size={48} anchor="start" spacing={1} fill={P.p.accent2}>MISSING OR CORRUPTED</Txt>
  </g>
);

/** One generic aircraft in plan view, nose right: fuselage, swept wings, tailplane. No rotor, no marking. */
const Craft: React.FC<{P: Paint; x: number; y: number; s?: number; fill: string; draw?: number}> = ({P, x, y, s = 1, fill, draw = 1}) => {
  const d = 'M-52 0 C -50 -7, 40 -8, 54 0 C 40 8, -50 7, -52 0 Z M-6 -4 L -30 -28 L -18 -28 L 16 -4 Z M-6 4 L -30 28 L -18 28 L 16 4 Z '
    + 'M-44 -2 L -54 -14 L -46 -14 L -36 -2 Z M-44 2 L -54 14 L -46 14 L -36 2 Z';
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={d} fill={fill} fillOpacity={draw >= 1 ? 1 : 0} stroke={P.p.ink} strokeWidth={3} strokeLinejoin="round"
        pathLength={1} strokeDasharray="1" strokeDashoffset={1 - draw} />
    </g>
  );
};

/**
 * One aircraft as a tile on a status board: a rounded tag with a blank tail-number bar. No wings, rotor or tail, so the
 * picture claims no aircraft type. GAO's 27 are Army and Air Force aircraft of several kinds (c9, c23, c24), which the
 * board's plate names (room round 2, fact note 3).
 */
const Tile: React.FC<{P: Paint; x: number; y: number; s?: number; fill: string; draw?: number}> = ({P, x, y, s = 1, fill, draw = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-48} y={-20} width={96} height={40} rx={10} fill={fill} fillOpacity={draw >= 1 ? 1 : 0} stroke={P.p.ink} strokeWidth={3}
      pathLength={1} strokeDasharray="1" strokeDashoffset={1 - draw} />
    {draw >= 1 && <path d="M-30 0 L 30 0" stroke={rgba(P.p.ink, 0.45)} strokeWidth={5} strokeLinecap="round" />}
  </g>
);

const ROWS = 10;
const COLS = 5;
/** which cells of the record are missing (scarlet), fixed by hash; 16 of them */
const HOLES = [1, 2, 4, 8, 11, 12, 14, 19, 21, 25, 28, 31, 33, 36, 38, 41, 44, 47, 49];   // 19 cells
/** 7 of the 19 holes are restored: 36.8 percent, the 37 the release reports */
const FILLED = [1, 4, 7, 9, 12, 15, 17].map((k) => HOLES[k]);   // 7 of 19, 36.8 percent

/** The honest share: of every 100 missing or corrupted cells, 37 are restored in testing. Which ones is fixed by hash. */
const BLUE100 = new Set(Array.from({length: 100}, (_, i) => i).sort((a, b) => hash01(a * 7 + 3) - hash01(b * 7 + 3)).slice(0, 37));
const FILL_ORDER = [...BLUE100].sort((a, b) => hash01(a * 11 + 5) - hash01(b * 11 + 5));

/** The flight record strip: rows of data, with scarlet gaps. Optional threads from the neighbours and restored holes. */
const stripRecord = (P: Paint, t: number, o: {scroll: number; threads?: number; fill?: {start: number; per: number; dur: number}; pulse?: boolean; glow?: number}) => {
  const {p} = P;
  return (
    <g>
      <g transform={`translate(0 ${o.scroll + 50})`}>
        <rect x={130} y={585} width={820} height={ROWS * 42 + 20} fill={mix(p.paper, '#ffffff', 0.5)} stroke={p.ink} strokeWidth={4} />
        {Array.from({length: ROWS * COLS}).map((_, i) => {
          const r = Math.floor(i / COLS);
          const c = i % COLS;
          const x = 160 + c * 160;
          const y = 600 + r * 42;
          const hole = HOLES.includes(i);
          const hk = HOLES.indexOf(i);
          const fk = FILLED.indexOf(i);
          const w = 70 + 50 * hash01(i * 5 + 2);
          if (!hole) return <rect key={i} x={x} y={y} width={w} height={20} fill={rgba(p.ink, 0.55)} />;
          const fu = o.fill && fk >= 0 ? clamp01((t - o.fill.start - fk * o.fill.per) / o.fill.dur) : 0;
          const tk = o.threads ? clamp01(o.threads * 24 - hk) : 0;
          const blink = o.pulse ? 0.55 + 0.45 * Math.abs(Math.sin(t * 5 + i)) : 1;
          return (
            <g key={i}>
              {tk > 0 && fu < 1 && (
                <g>
                  <path d={`M${x - 34} ${y + 10} Q ${x - 14} ${y - 22} ${x + 30} ${y + 10}`} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - ease(tk)} stroke={p.accent} strokeWidth={4} fill="none" />
                  <path d={`M${x + 164} ${y + 10} Q ${x + 144} ${y - 22} ${x + 100} ${y + 10}`} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - ease(tk)} stroke={p.accent} strokeWidth={4} fill="none" />
                  <circle cx={x - 34} cy={y + 10} r={6} fill={p.accent} />
                  <circle cx={x + 164} cy={y + 10} r={6} fill={p.accent} />
                </g>
              )}
              {fu < 1 && (
                <g opacity={blink * (1 - fu)}>
                  <rect x={x} y={y} width={130} height={20} fill="none" stroke={p.accent2} strokeWidth={3} strokeDasharray="8 6" />
                  <path d={`M${x + 8} ${y + 4} l14 12 m0 -12 l-14 12 M${x + 40} ${y + 4} l14 12 m0 -12 l-14 12`} stroke={p.accent2} strokeWidth={3} />
                </g>
              )}
              {fu > 0 && <rect x={x} y={y} width={w * ease(fu)} height={20} fill={o.glow ? mix(p.accent, '#ffffff', 0.5 * o.glow) : p.accent} transform={`scale(1 ${0.6 + 0.4 * pop(fu)})`} style={{transformOrigin: `${x}px ${y + 10}px`}} />}
            </g>
          );
        })}
      </g>
    </g>
  );
};

/** 100 missing or corrupted cells in a 10 by 10 grid: restored ones inked blue, the rest ringed scarlet. */
const hundred = (P: Paint, t: number, o: {start: number; per: number; all?: boolean; pulse?: boolean; y0?: number; pitch?: number; blueOpacity?: number}) => {
  const {p} = P;
  let n = 0;
  const ch = 28;
  const cells = Array.from({length: 100}).map((_, i) => {
    const col = i % 10;
    const row = Math.floor(i / 10);
    const x = 170 + col * 72;   // inside x 150 to 880 under the drift (cut judge, T4)
    const y = (o.y0 ?? 672) + row * (o.pitch ?? 36);
    const blue = BLUE100.has(i);
    const k = blue ? FILL_ORDER.indexOf(i) : -1;
    const fu = blue ? (o.all ? 1 : clamp01((t - o.start - k * o.per) / 0.16)) : 0;
    if (fu >= 1) n += 1;
    const blink = o.pulse ? 0.6 + 0.4 * Math.abs(Math.sin(t * 4 + i * 0.7)) : 1;
    return (
      <g key={i}>
        {fu < 1 && (
          <g opacity={blink}>
            <rect x={x} y={y} width={60} height={ch} fill="none" stroke={p.accent2} strokeWidth={3} strokeDasharray="8 6" />
            <path d={`M${x + 20} ${y + 7} l20 14 m0 -14 l-20 14`} stroke={p.accent2} strokeWidth={2.5} />
          </g>
        )}
        {fu > 0 && <rect x={x} y={y} width={60} height={ch} fill={p.accent} opacity={o.blueOpacity ?? 1} stroke={p.ink} strokeWidth={2} transform={`scale(${0.7 + 0.3 * pop(fu)})`} style={{transformOrigin: `${x + 30}px ${y + ch / 2}px`}} />}
      </g>
    );
  });
  return {cells, n};
};

export const FlightDataFilm: React.FC<FilmRenderProps> = ({shot, shot_s}) => {
  const P = usePaint();
  const {p} = P;
  const t = shot_s;
  const L = len(shot);

  const handoffView = (t: number, L: number) => {
      const slide = clamp01(t / 0.3);
      const stamp = clamp01((t - AT.engineStamp) / 0.35);
      return svg(
        <g>
          <Grid P={P} />
          {/* the case, carrying the two tools */}
          <g opacity={ease(slide)} transform={`translate(510 760) scale(${0.85 + 0.15 * pop(slide)})`}>
            <ellipse cx={0} cy={150} rx={240} ry={16} fill={rgba(p.ink, 0.2)} />
            <rect x={-220} y={-130} width={440} height={270} rx={14} fill={mix(p.ground, p.ink, 0.2)} stroke={p.ink} strokeWidth={6} />
            <rect x={-60} y={-160} width={120} height={36} rx={10} fill="none" stroke={p.ink} strokeWidth={8} />
            <rect x={-180} y={-100} width={170} height={56} fill={p.paper} stroke={p.ink} strokeWidth={3} />
            <Txt P={P} x={-95} y={-52} size={48} spacing={2}>FSUI</Txt>
            <rect x={10} y={-100} width={170} height={56} fill={p.paper} stroke={p.ink} strokeWidth={3} />
            <Txt P={P} x={95} y={-52} size={48} spacing={2}>PSV</Txt>
            {stamp > 0 && (
              // after it lands, the stamp settles with one slow pulse, so the tail is never frozen (room round 3, note 26)
              <g transform={`translate(0 76) rotate(-6) scale(${lerp(1.6, 1, ease(stamp)) + 0.05 * Math.sin(Math.PI * clamp01((t - AT.engineStamp - 0.6) / 1.2))})`} opacity={ease(stamp)}>
                <rect x={-200} y={-40} width={400} height={80} fill={p.paper} stroke={p.accent} strokeWidth={8} />
                <Txt P={P} x={0} y={16} size={48} fill={p.accent} spacing={3}>PROVIDED</Txt>
              </g>
            )}
          </g>
          <Txt P={P} x={165} y={950} size={48} anchor="start" spacing={2}>FSUI, PLANNING TOOL</Txt>
          <Txt P={P} x={165} y={1000} size={48} anchor="start" spacing={2}>PSV, ENGINE TOOL</Txt>
        </g>,
      );
  };

  switch (shot.view) {
    // ------------------------------------------------------------------ b1: 25 of 27 aircraft missed readiness goals (GAO, Army and Air Force)
    case 'readiness': {
      const n = 27;
      const order = Array.from({length: n}, (_, i) => i).sort((a, b) => hash01(a * 3 + 1) - hash01(b * 3 + 1));
      const kept = [order[5], order[19]];
      const missed = order.filter((i) => !kept.includes(i));          // in turn order
      const step = (AT.readinessTurnEnd - 0.27) / (missed.length - 1);
      const turnAt = (i: number) => (kept.includes(i) ? AT.readiness27 : 0.27 + missed.indexOf(i) * step);
      const turned = missed.filter((i) => t >= turnAt(i) + 0.15).length;
      return svg(
        <g>
          <Grid P={P} />
          {/* right aligned: the plate's leader ends near x 246, y 540, and struck a left-set count (room round 2) */}
          {/* the count arrives whole on the spoken "25" (shot t 3.70), never rolling through unspoken numbers (room round 2) */}
          {t >= AT.readiness25 && <Txt P={P} x={860} y={560} size={96} anchor="end" spacing={3} fill={p.accent2}>25 OF 27</Txt>}
          {Array.from({length: n}).map((_, i) => {
            const col = i % 6;
            const row = Math.floor(i / 6);
            const drawn = decel(clamp01((t - i * 0.012) / 0.25));
            const u = clamp01((t - turnAt(i)) / 0.15);
            const tone = kept.includes(i) ? mix(p.shade, p.paper, 0.2) : p.accent2;
            // after the 27 lands, the 25 that missed breathe slowly, so the tail is never a frozen frame (room round 3, note 26)
            const breathe = !kept.includes(i) && t > AT.readiness27 + 0.3 ? 0.08 * (1 - Math.cos(2 * Math.PI * (t - AT.readiness27 - 0.3) / 1.4)) : 0;
            return <Tile key={i} P={P} x={253 + col * 115} y={640 + row * 62} s={0.85 + breathe} draw={drawn}
              fill={u > 0 ? mix(p.paper, tone, ease(u)) : 'none'} />;
          })}
          <g>
            <Tile P={P} x={205} y={955} s={0.7} fill={p.accent2} />
            <Txt P={P} x={260} y={972} size={48} anchor="start" spacing={2}>MISSED FY 2024 GOAL</Txt>
            <Tile P={P} x={205} y={1012} s={0.7} fill={mix(p.shade, p.paper, 0.2)} />
            <Txt P={P} x={260} y={1029} size={48} anchor="start" spacing={2}>MET FY 2024 GOAL</Txt>
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ the hook: the record with its gaps, whole at frame 0
    case 'record-hook': {
      return svg(
        <g>
          <Grid P={P} />
          {/* the hook's 37 is Texas Tech's own test result, sourced from frame 0 (room round 2, fact note 2, m12) */}
          <g transform={STRIP_T}>{stripRecord(P, t, {scroll: 0, pulse: true})}</g>
          <MissingKey P={P} y={STRIP_BOTTOM + 40} />
          {/* clear of the hook band, which covered it at 0 to 1 s (panel round 1, hard fail), and above the caption box at y 1054 */}
          <Txt P={P} x={150} y={STRIP_BOTTOM + 86} size={48} anchor="start" spacing={1}>FLIGHT DATA · TEXAS TECH</Txt>
        </g>,
      );
    }
    // ------------------------------------------------------------------ the mechanism: goes in, the network lights, 37 of 100 come out
    case 'record-mechanism': {
      const toGrid = decel(clamp01((t - AT.mechGrid) / 0.4));
      const scroll = lerp(24, 0, decel(clamp01(t / 0.5)));
      const g = hundred(P, t, {start: AT.mechGrid, per: 0.012, y0: 670, pitch: 32});
      const net = decel(clamp01((t - AT.mechNet) / 0.4)) * (1 - toGrid);
      const layers = [4, 5, 4];
      const nx = [260, 540, 820];
      const dim = 1 - 0.88 * decel(clamp01((t - AT.mechNet) / 0.4));
      return svg(
        <g>
          <Grid P={P} />
          <g opacity={(1 - toGrid) * dim}>
            <g transform={`translate(0 ${scroll})`}>
              <g transform={STRIP_T}>{stripRecord(P, t, {scroll: 0, pulse: t < AT.mechNet})}</g>
              <MissingKey P={P} y={STRIP_BOTTOM + 52} />
            </g>
          </g>
          {net > 0 && (
            <g opacity={net}>
              {layers.slice(0, -1).map((n, li) => Array.from({length: n}).flatMap((_, a) => Array.from({length: layers[li + 1]}).map((__, c) => {
                const ya = 790 + (a - (n - 1) / 2) * 84;
                const yc = 790 + (c - (layers[li + 1] - 1) / 2) * 84;
                return <path key={`${li}-${a}-${c}`} d={`M${nx[li]} ${ya} L${nx[li + 1]} ${yc}`} stroke={rgba(p.ink, 0.4)} strokeWidth={4} />;
              })))}
              {layers.map((n, li) => Array.from({length: n}).map((_, a) => {
                const y = 790 + (a - (n - 1) / 2) * 84;
                const glow = 0.5 + 0.5 * Math.sin(t * 5 + li * 1.3 + a * 0.9);
                return <circle key={`n${li}-${a}`} cx={nx[li]} cy={y} r={28} fill={mix(p.paper, p.accent, 0.25 + 0.5 * glow)} stroke={p.ink} strokeWidth={4} />;
              }))}
            </g>
          )}
          {t >= AT.mechGrid && <Head P={P} key="c" title="MISSING AND CORRUPTED" t={t - AT.mechGrid} />}
          <g opacity={toGrid}>
            {g.cells}
            <Txt P={P} x={870} y={546} size={48} anchor="end" spacing={2}>IN TESTING</Txt>
            <Txt P={P} x={160} y={640} size={90} anchor="start" spacing={2} fill={p.accent}>{`${g.n}%`}</Txt>
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ the turn: 63 of 100 not restored in testing
    case 'record-left': {
      const g = hundred(P, t, {start: 0, per: 0, all: true, pulse: true, y0: 670, pitch: 32, blueOpacity: 0.35});
      // no rolling count: a fixed 63 OF 100 lands on "wasn't" (room round 3, notes 9, 12, 16)
      return svg(
        <g>
          <Grid P={P} />
          {g.cells}
          <Txt P={P} x={870} y={480} size={48} anchor="end" spacing={2}>IN TESTING</Txt>
          {/* words, not a derived numeral: no quote holds 63 or 100 (panel round 1, hard fail) */}
          {t >= AT.leftLand && <Txt P={P} x={870} y={620} size={64} anchor="end" spacing={2} fill={p.accent2}>MOST NOT RESTORED</Txt>}
        </g>,
      );
    }
    // ------------------------------------------------------------------ e2: the 480-hour phase, predicted
    case 'phase-meter': {
      // No aircraft drawn: the source names no aircraft type for these predictions (room round 2, fact note 5).
      const u = ease(clamp01((t - 0.2) / (AT.phaseFill - 0.2)));   // completes on "480-hour", not early (room round 3, note 21)
      const x0 = 150, x1 = 870;
      const drop = clamp01((t - 0.12) / 0.25);
      const pred = clamp01((t - AT.phasePred) / 0.25);
      return svg(
        <g>
          <Grid P={P} />
          {/* one label, above the bar, so UNPLANNED below never reads as part of it (room round 2) */}
          <Txt P={P} x={x1} y={615} size={72} anchor="end" spacing={2}>480-HOUR PHASE</Txt>
          <rect x={x0} y={640} width={x1 - x0} height={60} fill={mix(p.paper, p.shade, 0.15)} stroke={p.ink} strokeWidth={4} />
          <rect x={x0} y={640} width={(x1 - x0) * u} height={60} fill={mix(p.shade, p.ink, 0.2)} />
          {[0.25, 0.5, 0.75, 1].map((f) => <path key={f} d={`M${x0 + (x1 - x0) * f} 620 L${x0 + (x1 - x0) * f} 660`} stroke={p.ink} strokeWidth={4} />)}
          {drop > 0 && (
            <g opacity={ease(drop)} transform={`scale(${0.8 + 0.2 * pop(drop)})`} style={{transformOrigin: '310px 780px'}}>
              <rect x={150} y={750} width={320} height={60} fill={p.accent2} />
              <Txt P={P} x={310} y={797} size={48} fill={p.paper} spacing={2}>UNPLANNED</Txt>
            </g>
          )}
          {pred > 0 && (
            /* one tab under both kinds: c4 says unplanned and 480-hour phase actions were both predicted (room round 3, fact note) */
            <g opacity={ease(pred)} transform={`rotate(-2 510 870) scale(${0.8 + 0.2 * pop(pred)})`} style={{transformOrigin: '510px 870px'}}>
              <rect x={150} y={840} width={720} height={60} fill={p.accent} />
              <Txt P={P} x={510} y={887} size={48} fill={p.paper} spacing={2}>BOTH PREDICTED</Txt>
            </g>
          )}
        </g>,
      );
    }
    // ------------------------------------------------------------------ g1: one engine's life left, then the two tools provided
    case 'engine-life': {
      if (t >= AT.engineHand) return handoffView(t - AT.engineHand, Math.max(1, L - AT.engineHand));
      const drain = ease(clamp01(t / 1.4));
      const card = clamp01((t - AT.engineCard) / 0.3);
      const fan = t * 3;
      return svg(
        <g>
          <Grid P={P} />
          <Head P={P} title="ONE ENGINE" t={t} />
          {/* a turboshaft on its cradle: output shaft and gearbox at the front, casing, an exhaust duct that turns up at the rear */}
          <g transform="translate(520 640)">
            <path d="M-210 96 L-190 60 L 150 60 L 170 96 Z" fill={mix(p.shade, p.ink, 0.3)} stroke={p.ink} strokeWidth={4} />
            <rect x={-200} y={96} width={34} height={20} fill={p.ink} />
            <rect x={136} y={96} width={34} height={20} fill={p.ink} />
            <rect x={-330} y={-14} width={90} height={28} rx={4} fill={mix(p.shade, p.ink, 0.35)} stroke={p.ink} strokeWidth={4} />
            <rect x={-250} y={-58} width={70} height={116} rx={10} fill={mix(p.shade, p.paper, 0.2)} stroke={p.ink} strokeWidth={4} />
            <path d="M-180 -70 L 140 -64 C 170 -62, 180 -40, 180 -20 L 180 20 C 180 40, 170 58, 140 60 L -180 66 Z"
              fill={mix(p.shade, p.paper, 0.45)} stroke={p.ink} strokeWidth={5} />
            {[-120, -60, 0, 60, 120].map((x, i) => <path key={i} d={`M${x} ${-62 + i} L${x} ${60 - i}`} stroke={rgba(p.ink, 0.35)} strokeWidth={4} />)}
            {Array.from({length: 6}).map((_, i) => {
              const a = fan + (i * Math.PI) / 3;
              return <path key={`f${i}`} d={`M-215 0 L ${-215 + 26 * Math.cos(a)} ${46 * Math.sin(a)}`} stroke={rgba(p.ink, 0.5)} strokeWidth={6} strokeLinecap="round" />;
            })}
            <path d="M180 -30 L 250 -30 C 280 -30, 290 -50, 290 -76 L 290 -100 L 250 -100 L 250 -80 C 250 -70, 244 -66, 232 -66 L 180 -66 Z"
              fill={mix(p.shade, p.ink, 0.4)} stroke={p.ink} strokeWidth={4} />
          </g>
          <Txt P={P} x={155} y={808} size={48} anchor="start" spacing={2}>LIFE LEFT</Txt>
          <rect x={155} y={820} width={710} height={56} fill={mix(p.paper, p.shade, 0.12)} stroke={p.ink} strokeWidth={4} />
          <rect x={155} y={820} width={710 * (1 - 0.68 * drain)} height={56} fill={p.accent} />
          {card > 0 && (
            <g opacity={ease(card)} transform={`translate(510 950) rotate(-2) scale(${0.8 + 0.2 * pop(card)})`}>
              <rect x={-350} y={-48} width={700} height={96} fill={p.paper} stroke={p.accent} strokeWidth={6} />
              <Txt P={P} x={0} y={16} size={48} fill={p.accent} spacing={0}>MAINTENANCE RECOMMENDED</Txt>
            </g>
          )}
        </g>,
      );
    }
    // ------------------------------------------------------------------ the payoff: the leader, faceless, then the opening strip alone
    case 'leader-record': {
      const lift = accel(clamp01((t - AT.leaderLift) / 0.4));   // the card stays through "saving lives" (room round 2)
      const name = 'DY LE';
      const title = 'PRINCIPAL INVESTIGATOR';
      // the name types as the voice says "The project leader": the card is never an empty box (room round 1, P3)
      const typed = Math.max(0, (t - 0.12) * 24);
      const nameN = Math.min(name.length, Math.floor(typed));
      const titleN = Math.min(title.length, Math.max(0, Math.floor(typed - name.length - 2)));
      const outline = decel(clamp01((t - AT.leaderOutline) / 0.6));
      // no glow on the restored cells: nothing ties the restored data to saving lives (room round 3, note 24, fact note 104)
      const glow = 0;
      return svg(
        <g>
          <Grid P={P} />
          <g transform={STRIP_T}>{stripRecord(P, t, {scroll: 0, fill: {start: -10, per: 0, dur: 0.01}, pulse: true, glow})}</g>
          <Txt P={P} x={520} y={STRIP_BOTTOM + 52} size={48} anchor="middle" spacing={1}>IN TESTING · TEXAS TECH</Txt>
          {/* the board's ask types on the final strip as the card lifts (panel round 1) */}
          {t >= AT.leaderLift && (() => {
            // the board's ask takes the card's place above the strip as the card lifts on "interest", clear of the
            // caption box and held 2.3 s to the last frame (panel round 2: the ask under the caption read for under 1 s)
            const k = ease(clamp01((t - AT.leaderLift - 0.42) / 0.25));   // only once the card has gone (panel round 3)
            const lines = ['WOULD YOU TRUST DATA', 'A MODEL HELPED FILL IN?'];
            return (
              <g opacity={k}>
                {lines.map((l, i) => <Txt key={i} P={P} x={540} y={478 + i * 58} size={48} anchor="middle" spacing={2} fill={p.accent2}>{l}</Txt>)}
              </g>
            );
          })()}
          {/* the card now stays through "saving lives", so it sits clear of the plate that lands on "saving": below the
              plate (bottom near y 380, and the film's drift scales the view about 9% by the last frame) and right of
              its leader (which ends near x 250), room round 2 */}
          {lift < 1 && (
            <g opacity={1 - lift} transform={`translate(0 ${-16 * lift})`}>
              <rect x={280} y={426} width={590} height={132} fill={p.paper} stroke={p.ink} strokeWidth={4} />
              <Txt P={P} x={310} y={496} size={64} anchor="start" spacing={3}>{name.slice(0, nameN)}</Txt>
              <Txt P={P} x={310} y={544} size={40} anchor="start" spacing={1}>{title.slice(0, titleN)}</Txt>
              {outline > 0 && <Craft P={P} x={810} y={466} s={0.8} fill="none" draw={outline} />}
            </g>
          )}
        </g>,
      );
    }
    default:
      return null;
  }
};

export default FlightDataFilm;
