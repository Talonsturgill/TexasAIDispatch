import React from 'react';
import type {FilmRenderProps} from '../../../modern/types';
import {Txt, clamp01, ease, hash01, lerp, mix, pop, rgba, svg, usePaint, type Paint} from '../2026-12-07/parts';

/**
 * flight-data-1209 (December 9th, 2026): "The missing hours". In Lubbock, a Texas Tech team with more than 18
 * students built neural networks for the Army that restored 37% of missing and corrupted flight data in testing and
 * predicted maintenance. The stage acts the people (engineer-patel as the researcher, student-nguyen as the student)
 * on the classroom set. This file draws only the coded shots: the flight record strip, the readiness fleet, the
 * mechanism, the phase meter, the engine life meter with the handoff, what is still open and the leader card.
 * Colour jobs: accent (blueprint blue) is what the network restores, accent2 (scarlet) is what is missing or failing.
 * Everything else is blueprint paper and ink. No machine has a face. Content sits between y 440 and 1180.
 * The 100 cell grids stand for 100 missing or corrupted data points: 37 are restored in testing, 63 are not.
 */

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

/** A fixed-wing transport in side view, flat, for the Air Force share of the fleet. */
const Plane: React.FC<{P: Paint; x: number; y: number; s: number; fill: string}> = ({P, x, y, s, fill}) => {
  const {p} = P;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={0} cy={30} rx={48} ry={6} fill={rgba(p.ink, 0.18)} />
      <path d="M-50 -4 C -50 -14, 40 -16, 52 -6 L 54 4 C 30 8, -40 8, -50 4 Z" fill={fill} stroke={p.ink} strokeWidth={3} />
      <path d="M-44 -6 L -56 -26 L -42 -26 L -30 -6 Z" fill={fill} stroke={p.ink} strokeWidth={3} />
      <path d="M-6 0 L 14 0 L -6 22 L -18 22 Z" fill={mix(fill, p.ink, 0.25)} stroke={p.ink} strokeWidth={3} />
      <path d="M36 -10 L 46 -10 L 46 -4 L 36 -4 Z" fill={mix(p.sky, p.paper, 0.4)} stroke={p.ink} strokeWidth={2} />
    </g>
  );
};


/** A flat figure in the card style: a maintainer or pilot in a flight suit, no face detail, one arm free. */
const Figure: React.FC<{P: Paint; x: number; y: number; s: number; suit: string; skin: string; cap?: boolean; arm: number; tablet?: boolean}> = ({P, x, y, s, suit, skin, cap, arm, tablet}) => {
  const {p} = P;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={0} cy={4} rx={60} ry={9} fill={rgba(p.ink, 0.18)} />
      <path d="M-26 0 L-22 -120 L-4 -120 L-6 0 Z M6 0 L4 -120 L22 -120 L26 0 Z" fill={mix(suit, p.ink, 0.15)} stroke={p.ink} strokeWidth={3} />
      <path d="M-34 -118 C -36 -190, -30 -220, 0 -224 C 30 -220, 36 -190, 34 -118 Z" fill={suit} stroke={p.ink} strokeWidth={3} />
      <path d="M-10 -168 L 14 -170" stroke={rgba(p.ink, 0.4)} strokeWidth={3} />
      <path d={`M-30 -206 C -48 -170, -46 -140, -40 -118`} fill="none" stroke={suit} strokeWidth={16} strokeLinecap="round" />
      <path d={`M30 -206 L ${30 + 44 * Math.cos(arm)} ${-206 + 44 * Math.sin(arm)} L ${30 + 44 * Math.cos(arm) + 36} ${-206 + 44 * Math.sin(arm) - 10}`} fill="none" stroke={suit} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />
      {tablet && <rect x={30 + 44 * Math.cos(arm) + 26} y={-206 + 44 * Math.sin(arm) - 46} width={44} height={60} rx={4} fill={p.ink} transform={`rotate(-8 ${30 + 44 * Math.cos(arm) + 48} ${-206 + 44 * Math.sin(arm) - 16})`} />}
      <rect x={-8} y={-238} width={16} height={16} fill={skin} />
      <ellipse cx={0} cy={-262} rx={24} ry={28} fill={skin} stroke={p.ink} strokeWidth={3} />
      {cap ? <path d="M-26 -270 C -24 -296, 24 -296, 26 -270 L 40 -266 L 26 -262 Z" fill={mix(suit, p.ink, 0.3)} stroke={p.ink} strokeWidth={3} />
        : <path d="M-24 -268 C -26 -292, 20 -296, 25 -272 C 10 -282, -8 -280, -24 -268 Z" fill={mix(p.ink, p.shade, 0.2)} />}
    </g>
  );
};

const Head: React.FC<{P: Paint; title: string; t: number}> = ({P, title, t}) => (
  <g opacity={ease(clamp01(t / 0.3))}>
    <Txt P={P} x={1010} y={480} size={40} anchor="end" spacing={3}>{title}</Txt>
    <path d={`M1010 504 L${lerp(1010, 300, ease(clamp01(t / 0.5)))} 504`} stroke={P.p.ink} strokeWidth={4} />
  </g>
);

/** Blueprint paper: a light grid. */
const Grid: React.FC<{P: Paint}> = ({P}) => (
  <g>
    <rect x={-20} y={-20} width={1120} height={1960} fill={P.p.paper} />
    {Array.from({length: 23}).map((_, i) => <path key={`v${i}`} d={`M${i * 50} 0 L${i * 50} 1920`} stroke={rgba(P.p.shade, 0.12)} strokeWidth={2} />)}
    {Array.from({length: 39}).map((_, i) => <path key={`h${i}`} d={`M0 ${i * 50} L1080 ${i * 50}`} stroke={rgba(P.p.shade, 0.12)} strokeWidth={2} />)}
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
const stripRecord = (P: Paint, t: number, o: {scroll: number; threads?: number; fill?: {start: number; per: number; dur: number}; pulse?: boolean}) => {
  const {p} = P;
  const labels = ['ALT', 'RPM', 'TEMP', 'FUEL', 'VIB'];
  return (
    <g>
      {labels.map((l, c) => <Txt key={l} P={P} x={230 + c * 160} y={610} size={28} spacing={2}>{l}</Txt>)}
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
              {fu > 0 && <rect x={x} y={y} width={w * ease(fu)} height={20} fill={p.accent} transform={`scale(1 ${0.6 + 0.4 * pop(fu)})`} style={{transformOrigin: `${x}px ${y + 10}px`}} />}
            </g>
          );
        })}
      </g>
    </g>
  );
};

/** 100 missing or corrupted cells in a 10 by 10 grid: restored ones inked blue, the rest ringed scarlet. */
const hundred = (P: Paint, t: number, o: {start: number; per: number; all?: boolean; pulse?: boolean}) => {
  const {p} = P;
  let n = 0;
  const cells = Array.from({length: 100}).map((_, i) => {
    const col = i % 10;
    const row = Math.floor(i / 10);
    const x = 140 + col * 80;
    const y = 600 + row * 46;
    const blue = BLUE100.has(i);
    const k = blue ? FILL_ORDER.indexOf(i) : -1;
    const fu = blue ? (o.all ? 1 : clamp01((t - o.start - k * o.per) / 0.16)) : 0;
    if (fu >= 1) n += 1;
    const blink = o.pulse ? 0.6 + 0.4 * Math.abs(Math.sin(t * 4 + i * 0.7)) : 1;
    return (
      <g key={i}>
        {fu < 1 && (
          <g opacity={blink}>
            <rect x={x} y={y} width={68} height={32} fill="none" stroke={p.accent2} strokeWidth={3} strokeDasharray="8 6" />
            <path d={`M${x + 22} ${y + 8} l24 16 m0 -16 l-24 16`} stroke={p.accent2} strokeWidth={2.5} />
          </g>
        )}
        {fu > 0 && <rect x={x} y={y} width={68} height={32} fill={p.accent} stroke={p.ink} strokeWidth={2} transform={`scale(${0.7 + 0.3 * pop(fu)})`} style={{transformOrigin: `${x + 34}px ${y + 16}px`}} />}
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
      const slide = ease(clamp01((t - 0.9) / Math.max(0.6, L - 1.2)));
      const stamp = clamp01((t - 0.35) / 0.35);
      const door = ease(clamp01((t - 0.9) / 1.0));
      const gap = 90 * door;
      return svg(
        <g>
          <Grid P={P} />
          <Head P={P} title="BOTH TOOLS, PROVIDED TO THE ARMY" t={t} />
          {/* an Army hangar: arched roof, two ribbed doors that part, a helicopter nose inside, one rust drip */}
          <g>
            <path d="M530 600 Q 750 470 990 600 L990 1130 L530 1130 Z" fill={mix(p.shade, p.paper, 0.25)} stroke={p.ink} strokeWidth={5} />
            <rect x={570} y={650} width={380} height={480} fill={mix(p.ink, p.shade, 0.3)} />
            <g transform="translate(760 1010)"><Heli P={P} x={0} y={0} s={2.4} fill={mix(p.shade, p.paper, 0.2)} spin={0.6} /></g>
            {[0, 1].map((k) => {
              const x = k === 0 ? 570 - gap : 760 + gap;
              return (
                <g key={k}>
                  <rect x={x} y={650} width={190} height={480} fill={mix(p.shade, p.ink, 0.12)} stroke={p.ink} strokeWidth={4} />
                  {Array.from({length: 7}).map((_, i) => <path key={i} d={`M${x + 14 + i * 26} 660 L${x + 14 + i * 26} 1120`} stroke={rgba(p.ink, 0.25)} strokeWidth={3} />)}
                </g>
              );
            })}
            <path d="M630 700 q 4 40 -2 90" stroke={rgba('#8a4a24', 0.55)} strokeWidth={6} fill="none" />
            <rect x={620} y={560} width={280} height={56} fill={p.ink} />
            <Txt P={P} x={760} y={600} size={32} fill={p.paper} spacing={4}>U.S. ARMY</Txt>
          </g>
          {/* the case, carrying the two tools and a record that is still part open */}
          <g transform={`translate(${lerp(280, 640, slide)} 900) scale(${lerp(1, 0.7, slide)})`}>
            <ellipse cx={0} cy={150} rx={240} ry={16} fill={rgba(p.ink, 0.2)} />
            <rect x={-220} y={-130} width={440} height={270} rx={14} fill={mix(p.ground, p.ink, 0.2)} stroke={p.ink} strokeWidth={6} />
            <rect x={-60} y={-160} width={120} height={36} rx={10} fill="none" stroke={p.ink} strokeWidth={8} />
            <rect x={-180} y={-100} width={170} height={56} fill={p.paper} stroke={p.ink} strokeWidth={3} />
            <Txt P={P} x={-95} y={-60} size={32} spacing={2}>FSUI</Txt>
            <rect x={10} y={-100} width={170} height={56} fill={p.paper} stroke={p.ink} strokeWidth={3} />
            <Txt P={P} x={95} y={-60} size={32} spacing={2}>PSV</Txt>
            {Array.from({length: 10}).map((_, i) => ([1, 4, 6, 9].includes(i) ? <rect key={i} x={-180 + i * 36} y={-24} width={30} height={30} fill={p.accent} stroke={p.ink} strokeWidth={2} /> : <rect key={i} x={-180 + i * 36} y={-24} width={30} height={30} fill="none" stroke={p.accent2} strokeWidth={3} strokeDasharray="6 4" />))}
            {stamp > 0 && (
              <g transform={`translate(0 76) rotate(-6) scale(${lerp(1.6, 1, ease(stamp))})`} opacity={ease(stamp)}>
                <rect x={-200} y={-40} width={400} height={80} fill={p.paper} stroke={p.accent} strokeWidth={8} />
                <Txt P={P} x={0} y={14} size={34} fill={p.accent} spacing={3}>PROVIDED</Txt>
              </g>
            )}
          </g>
        </g>,
      );
  };

  switch (shot.view) {
    // ------------------------------------------------------------------ a1: the hook, a crew chief at a grounded helicopter
    case 'hangar': {
      const rows = 6;
      const k = (i: number) => clamp01((t - 0.2 - i * 0.16) / 0.14);
      return svg(
        <g>
          <rect x={-20} y={-20} width={1120} height={1960} fill={mix(p.paper, p.shade, 0.18)} />
          <path d="M-20 420 Q 540 300 1100 420 L1100 1180 L-20 1180 Z" fill={mix(p.paper, p.shade, 0.32)} />
          {Array.from({length: 9}).map((_, i) => <path key={i} d={`M${-20 + i * 140} 400 L${-20 + i * 140} 1180`} stroke={rgba(p.ink, 0.08)} strokeWidth={4} />)}
          <rect x={-20} y={1100} width={1120} height={900} fill={mix(p.ground, p.paper, 0.35)} />
          <path d="M-20 1100 L1100 1100" stroke={rgba(p.ink, 0.3)} strokeWidth={4} />
          <Heli P={P} x={720} y={1110} s={3.2} fill={mix(p.shade, p.paper, 0.15)} spin={0.4} />
          <g transform="translate(740 1125) rotate(-6)">
            <rect x={-70} y={-30} width={140} height={60} fill={p.accent2} stroke={p.ink} strokeWidth={3} />
            <Txt P={P} x={0} y={12} size={28} fill={p.paper} spacing={2}>GAPS</Txt>
          </g>
          {/* the aircraft's flight record, close up in front of it: holes snapping teal */}
          <g transform="translate(70 450) scale(2.2)">
            <rect x={0} y={0} width={420} height={rows * 36 + 24} fill={p.paper} stroke={p.ink} strokeWidth={4} />
            {Array.from({length: rows * 4}).map((_, i) => {
              const r = Math.floor(i / 4), c = i % 4;
              const hole = [1, 6, 11, 13, 18, 22].indexOf(i);
              const x = 16 + c * 100, y = 16 + r * 36;
              if (hole < 0) return <rect key={i} x={x} y={y} width={70} height={16} fill={rgba(p.ink, 0.5)} />;
              const u = k(hole);
              return u >= 1 ? <rect key={i} x={x} y={y} width={70} height={16} fill={p.accent} />
                : <rect key={i} x={x} y={y} width={80} height={16} fill="none" stroke={p.accent2} strokeWidth={3} strokeDasharray="6 5" />;
            })}
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ f1: a weak part flagged on the aircraft, then the repair on the calendar
    case 'weak-part': {
      const scan = clamp01(t / 0.45);
      const flag = clamp01((t - 0.45) / 0.2);
      const sched = clamp01((t - L * 0.7) / 0.3);
      const parts = [[-120, -40], [40, -150], [210, -20], [330, -60]];
      return svg(
        <g>
          <Grid P={P} />
          <Head P={P} title="ONE AIRCRAFT, CHECKED" t={t} />
          <g transform="translate(470 820)">
            <Heli P={P} x={0} y={0} s={6} fill={mix(p.shade, p.paper, 0.35)} spin={0.3} />
            {parts.map(([x, y], i) => {
              const seen = scan * parts.length > i;
              const weak = i === 2;
              const c = weak && flag > 0 ? p.accent2 : p.accent;
              return seen ? (
                <g key={i}>
                  <circle cx={x} cy={y} r={weak ? 30 + 10 * pop(flag) : 22} fill="none" stroke={c} strokeWidth={8} />
                  <circle cx={x} cy={y} r={8} fill={c} />
                </g>
              ) : null;
            })}
            {scan < 1 && <path d={`M${-200 + 560 * scan} -260 L${-200 + 560 * scan} 160`} stroke={rgba(p.accent, 0.5)} strokeWidth={6} />}
          </g>
          {flag > 0 && (
            <g opacity={ease(flag)} transform="translate(680 1060)">
              <path d="M0 -40 L0 -230" stroke={p.accent2} strokeWidth={4} />
              <rect x={-200} y={-40} width={400} height={74} fill={p.accent2} />
              <Txt P={P} x={0} y={12} size={34} fill={p.paper} spacing={3}>WEAK PART</Txt>
            </g>
          )}
          {sched > 0 && (
            <g opacity={ease(sched)} transform={`translate(260 ${lerp(1120, 1060, ease(sched))})`}>
              <rect x={-180} y={-40} width={360} height={74} fill={p.accent} />
              <Txt P={P} x={0} y={12} size={32} fill={p.paper} spacing={2}>REPAIR EARLY</Txt>
            </g>
          )}
        </g>,
      );
    }
    // ------------------------------------------------------------------ b1: 25 of 27 aircraft missed readiness goals
    case 'readiness': {
      const n = 27;
      const order = Array.from({length: n}, (_, i) => i).sort((a, b) => hash01(a * 3 + 1) - hash01(b * 3 + 1));
      const keep = new Set([order[5], order[19]]);
      return svg(
        <g>
          <Grid P={P} />
          <Head P={P} title="ARMY AND AIR FORCE FLEETS" t={t} />
          {Array.from({length: n}).map((_, i) => {
            const k = order.indexOf(i);
            const turn = keep.has(i) ? 0 : clamp01((t - 0.15 - k * (Math.min(2.2, L - 1.4) / n)) / 0.15);
            const col = i % 5;
            const row = Math.floor(i / 5);
            const base = mix(p.shade, p.paper, 0.15);
            const fill = mix(base, p.accent2, ease(turn));
            const fill2 = turn >= 1 ? p.accent2 : turn <= 0 ? base : fill;
            const y = 560 + row * 82 + 3 * Math.sin(t * 2 + i);
            return i % 3 === 2
              ? <Plane key={i} P={P} x={150 + col * 190} y={y} s={1.2} fill={fill2} />
              : <Heli key={i} P={P} x={150 + col * 190} y={y} s={1.25} fill={fill2} spin={t * 18 + i} />;
          })}
          <g opacity={ease(clamp01((t - 2.5) / 0.25))}>
            <rect x={300} y={1030} width={480} height={74} fill={p.ink} />
            <Txt P={P} x={540} y={1082} size={44} fill={p.paper} spacing={4}>25 OF 27 MISSED</Txt>
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ the hook: the record with gaps, some fill in blue
    case 'record-hook': {
      return svg(
        <g>
          <Grid P={P} />
          {stripRecord(P, t, {scroll: 0, fill: {start: 0.15, per: 0.12, dur: 0.2}, pulse: true})}
        </g>,
      );
    }
    // ------------------------------------------------------------------ the mechanism: goes in, the network learns, 37 of 100 come out
    case 'record-mechanism': {
      const toGrid = ease(clamp01((t - 4.3) / 0.4));
      const scroll = lerp(240, 0, ease(clamp01(t / 1.8)));
      const g = hundred(P, t, {start: 4.6, per: 0.045});
      return svg(
        <g>
          <Grid P={P} />
          {t < 2.8 && <Head P={P} key="a" title="FLIGHT RECORD · WHAT GOES IN" t={t} />}
          {t >= 2.8 && t < 4.5 && <Head P={P} key="b" title="THE NETWORK LEARNS THE PATTERNS" t={t - 2.8} />}
          {t >= 4.5 && <Head P={P} key="c" title="100 MISSING OR CORRUPTED CELLS" t={t - 4.5} />}
          <g opacity={1 - toGrid}>{stripRecord(P, t, {scroll, threads: clamp01((t - 2.9) / 1.4), pulse: t < 2.8})}</g>
          <g opacity={toGrid}>
            {g.cells}
            <Txt P={P} x={140} y={1105} size={52} anchor="start" spacing={3} fill={p.accent}>{`${g.n} OF 100 RESTORED`}</Txt>
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ the turn: 63 of 100 still open
    case 'record-left': {
      const g = hundred(P, t, {start: 0, per: 0, all: true, pulse: true});
      return svg(
        <g>
          <Grid P={P} />
          <Head P={P} title="WHAT IS STILL MISSING" t={t} />
          {g.cells}
          <g opacity={ease(clamp01((t - 0.3) / 0.4))}>
            <Txt P={P} x={140} y={1105} size={52} anchor="start" spacing={3} fill={p.accent2}>63 OF 100 STILL OPEN</Txt>
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ e2: the 480-hour phase, predicted
    case 'phase-meter': {
      const u = ease(clamp01((t - 0.2) / Math.max(0.8, L * 0.75)));
      const flag = clamp01((t - 0.5) / 0.4);
      const x0 = 120, x1 = 960;
      const fx = lerp(x0, x1, 0.86);
      return svg(
        <g>
          <Grid P={P} />
          <Head P={P} title="THE SAME RECORD, LOOKING AHEAD" t={t} />
          {/* the record under the hours, as restored in testing: 37 of every 100 missing cells blue, the rest still open */}
          <g>
            {Array.from({length: 100}).map((_, i) => (
              <rect key={i} x={x0 + i * 8.4} y={600} width={6.4} height={60} fill={BLUE100.has(i) ? (i < 100 * u ? p.accent : mix(p.paper, p.shade, 0.18)) : rgba(p.accent2, 0.35)} />
            ))}
            <rect x={x0 - 4} y={596} width={x1 - x0 + 8} height={68} fill="none" stroke={p.ink} strokeWidth={3} />
            {[0.38, 0.62].map((q, k) => {
              const fu = clamp01((t - 0.6 - k * 0.5) / 0.3);
              return fu > 0 ? <path key={k} d={`M${lerp(x0, x1, q)} 596 L${lerp(x0, x1, q)} ${596 - 60 * ease(fu)} L${lerp(x0, x1, q) + 36} ${596 - 50 * ease(fu)} L${lerp(x0, x1, q)} ${596 - 40 * ease(fu)}`} fill={p.accent} stroke={p.ink} strokeWidth={3} /> : null;
            })}
          </g>
          <Heli P={P} x={lerp(x0 + 40, x1 - 60, u)} y={770} s={2.2} fill={p.shade} spin={t * 20} />
          <rect x={x0} y={860} width={x1 - x0} height={60} fill={mix(p.paper, p.shade, 0.15)} stroke={p.ink} strokeWidth={4} />
          <rect x={x0} y={860} width={(x1 - x0) * u} height={60} fill={mix(p.shade, p.ink, 0.2)} />
          <path d={`M${x1} 830 L${x1} 950`} stroke={p.ink} strokeWidth={6} />
          <Txt P={P} x={x1} y={990} size={34} anchor="end" spacing={2}>480-HOUR PHASE</Txt>
          {flag > 0 && (
            <g transform={`translate(${fx} ${lerp(760, 860, ease(flag))})`}>
              <path d="M0 0 L0 -90" stroke={p.ink} strokeWidth={5} />
              <path d="M0 -90 L70 -72 L0 -54 Z" fill={p.accent} stroke={p.ink} strokeWidth={3} />
            </g>
          )}
          <g opacity={ease(clamp01((t - 0.35) / 0.2))}>
            <rect x={x0} y={1050} width={560} height={70} fill={p.accent} />
            <Txt P={P} x={x0 + 280} y={1098} size={38} fill={p.paper} spacing={3}>REPAIR PREDICTED</Txt>
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ g1: engine life left, a bar
    case 'engine-life': {
      if (t >= 2.7) return handoffView(t - 2.7, Math.max(1, L - 2.7));
      const drain = ease(clamp01(t / Math.max(1, L * 0.5)));
      const card = clamp01((t - L * 0.65) / 0.4);
      const fan = t * 3;
      return svg(
        <g>
          <Grid P={P} />
          <Head P={P} title="ONE ENGINE" t={t} />
          {/* a turboshaft seen three quarters: the intake face as a fan disc, the casing, the exhaust */}
          <g transform="translate(500 760) scale(1.15)">
            <ellipse cx={20} cy={124} rx={330} ry={16} fill={rgba(p.ink, 0.2)} />
            <path d="M-120 118 L-140 124 M160 110 L180 124" stroke={p.ink} strokeWidth={8} />
            <path d="M-200 -120 L 230 -96 C 290 -90, 330 -60, 330 -30 L 330 30 C 330 60, 290 90, 230 96 L -200 120 Z" fill={mix(p.shade, p.paper, 0.4)} stroke={p.ink} strokeWidth={5} />
            {[-120, -40, 40, 120, 190].map((x, i) => <path key={i} d={`M${x} ${-112 + i * 3} L${x} ${112 - i * 3}`} stroke={rgba(p.ink, 0.4)} strokeWidth={4} />)}
            <rect x={-60} y={-150} width={90} height={34} rx={6} fill={mix(p.shade, p.ink, 0.2)} stroke={p.ink} strokeWidth={3} />
            <path d="M120 -96 L 140 -118 L 176 -118" fill="none" stroke={p.ink} strokeWidth={6} />
            <ellipse cx={-200} cy={0} rx={70} ry={122} fill={mix(p.shade, p.ink, 0.35)} stroke={p.ink} strokeWidth={5} />
            {Array.from({length: 14}).map((_, i) => {
              const a = fan + (i * Math.PI * 2) / 14;
              return <path key={i} d={`M-200 0 L ${-200 + 60 * Math.cos(a)} ${108 * Math.sin(a)}`} stroke={mix(p.paper, p.shade, 0.3)} strokeWidth={9} strokeLinecap="round" />;
            })}
            <circle cx={-200} cy={0} r={18} fill={p.ink} />
            <path d="M330 -24 L 380 -40 L 380 40 L 330 24 Z" fill={mix(p.shade, p.ink, 0.45)} stroke={p.ink} strokeWidth={4} />
          </g>
          <rect x={120} y={930} width={840} height={64} fill={mix(p.paper, p.shade, 0.12)} stroke={p.ink} strokeWidth={4} />
          <rect x={120} y={930} width={840 * (1 - 0.68 * drain)} height={64} fill={p.accent} />
          <Txt P={P} x={120} y={1042} size={30} anchor="start" spacing={2}>LIFE LEFT</Txt>
          {card > 0 && (
            <g transform={`translate(${lerp(1200, 640, ease(card))} 1070) rotate(-2)`}>
              <rect x={-300} y={-50} width={600} height={100} fill={p.paper} stroke={p.accent} strokeWidth={6} />
              <Txt P={P} x={0} y={14} size={36} fill={p.accent} spacing={3}>MAINTENANCE RECOMMENDED</Txt>
            </g>
          )}
        </g>,
      );
    }
    // ------------------------------------------------------------------ i1: the project leader, a pilot once
    case 'liftoff': {
      return svg(
        <g>
          <rect x={-20} y={-20} width={1120} height={1960} fill={mix(p.sky, p.paper, 0.2)} />
          <rect x={-20} y={1100} width={1120} height={900} fill={mix(p.ground, p.paper, 0.15)} />
          {Array.from({length: 14}).map((_, i) => <path key={i} d={`M-20 ${1140 + i * 46} L1100 ${1130 + i * 46 + (i % 3) * 4}`} stroke={rgba(p.ink, 0.12)} strokeWidth={3} />)}
          {[100, 980].map((x, i) => (
            <g key={i} transform={`translate(${x} 1100)`}>
              <path d="M0 0 L0 -190" stroke={mix(p.paper, p.shade, 0.3)} strokeWidth={8} />
              {[0, 1, 2].map((k) => {
                const a = t * 1.4 + i + (k * Math.PI * 2) / 3;
                return <path key={k} d={`M0 -190 L${70 * Math.cos(a)} ${-190 + 70 * Math.sin(a)}`} stroke={mix(p.paper, p.shade, 0.3)} strokeWidth={5} />;
              })}
            </g>
          ))}
          {[[200, 0], [380, 0.12], [560, 0.24], [740, 0.36], [900, 0.48]].map(([x, d], i) => {
            const up = ease(clamp01((t - d) / Math.max(0.6, L * 0.3)));
            const y = lerp(1080, 600 + (i % 2) * 90 + i * 20, up);
            return (
              <g key={i}>
                <ellipse cx={x + 10 + 120 * up} cy={1112} rx={lerp(90, 30, up)} ry={10} fill={rgba(p.ink, lerp(0.22, 0.06, up))} />
                <Heli P={P} x={x} y={y} s={1.8} fill={p.accent} spin={t * 24 + i} />
              </g>
            );
          })}
        </g>,
      );
    }
    case 'leader-record': {
      const up = ease(clamp01((t - 0.2) / Math.max(1, L * 0.6)));
      const y = lerp(930, 810, up);
      const zoom = lerp(1, 1.12, ease(clamp01(t / Math.max(1, L))));
      return svg(
        <g>
        <g transform={`translate(540 900) scale(${zoom}) translate(-540 -900)`}>
          <rect x={-20} y={-20} width={1120} height={1960} fill={mix(p.sky, p.paper, 0.2)} />
          <rect x={-20} y={1000} width={1120} height={1000} fill={mix(p.ground, p.paper, 0.2)} />
          {Array.from({length: 14}).map((_, i) => <path key={i} d={`M-20 ${1090 + i * 46} L1100 ${1080 + i * 46 + (i % 3) * 4}`} stroke={rgba(p.ink, 0.12)} strokeWidth={3} />)}
          {[90, 990].map((x, i) => (
            <g key={i} transform={`translate(${x} 1000)`}>
              <path d="M0 0 L0 -170" stroke={mix(p.paper, p.shade, 0.3)} strokeWidth={8} />
              {[0, 1, 2].map((k) => {
                const a = t * 1.4 + i + (k * Math.PI * 2) / 3;
                return <path key={k} d={`M0 -170 L${60 * Math.cos(a)} ${-170 + 60 * Math.sin(a)}`} stroke={mix(p.paper, p.shade, 0.3)} strokeWidth={5} />;
              })}
            </g>
          ))}
          <ellipse cx={540 + 160 * up} cy={1000} rx={lerp(170, 60, up)} ry={12} fill={rgba(p.ink, lerp(0.2, 0.05, up))} />
          {up > 0.02 && [0, 1, 2, 3].map((k) => {
            const ph = (t * 1.6 + k / 4) % 1;
            return <ellipse key={`d${k}`} cx={540 + (k % 2 ? 1 : -1) * (60 + 220 * ph)} cy={995 - 20 * ph} rx={40 + 50 * ph} ry={10 + 8 * ph} fill={rgba(p.ground, 0.5 * (1 - ph))} />;
          })}
          <ellipse cx={516} cy={y - 124} rx={190} ry={14} fill={rgba(p.ink, 0.12)} />
          <Heli P={P} x={540} y={y} s={4} fill={mix(p.shade, p.paper, 0.2)} spin={t * 22} air={up > 0.05} />
          {/* the record, at its honest share (37 of every 100 missing cells restored), laid on the ground the aircraft lifts from */}
          <g transform="translate(240 1040)">
            {Array.from({length: 100}).map((_, i) => BLUE100.has(i)
              ? <rect key={i} x={(i % 25) * 24} y={Math.floor(i / 25) * 24} width={20} height={20} fill={p.accent} stroke={p.ink} strokeWidth={2} />
              : <rect key={i} x={(i % 25) * 24} y={Math.floor(i / 25) * 24} width={20} height={20} fill={p.paper} stroke={p.accent2} strokeWidth={2} strokeDasharray="5 3" />)}
          </g>
          </g>
          <g opacity={ease(clamp01((t - 0.2) / 0.4))}>
            <Txt P={P} x={1010} y={480} size={40} anchor="end" spacing={3}>THE PROJECT LEADER</Txt>
            <Txt P={P} x={1010} y={530} size={28} anchor="end" spacing={2} fill={p.shade}>PRINCIPAL INVESTIGATOR</Txt>
            <Txt P={P} x={1010} y={572} size={28} anchor="end" spacing={2} fill={p.shade}>A FORMER VIETNAMESE AIR FORCE PILOT</Txt>
          </g>
        </g>,
      );
    }
    default:
      return null;
  }
};

export default FlightDataFilm;
