import React from 'react';
import type {FilmRenderProps} from '../../../modern/types';
import {Txt, clamp01, ease, hash01, lerp, mix, pop, rgba, svg, usePaint, type Paint} from '../2026-12-07/parts';

/**
 * flight-data-1209 (December 9th, 2026): "The missing hours". In Lubbock, a Texas Tech team with more than 18
 * students built neural networks for the Army that restored 37% of missing and corrupted flight data and predicted
 * maintenance. The stage acts the people (student-nguyen as the student, engineer-patel as the researcher) on the
 * wind-farm, classroom and datacenter-aisle sets. This file draws only the coded shots: the readiness grid, the
 * flight record strip, the phase meter, the engine life bar and the handoff.
 * Colour jobs: accent teal is what the network restores, accent2 scarlet is what is missing or failing. Everything
 * else is blueprint paper and ink. No machine has a face. Content sits between y 440 and 1180.
 */

const len = (shot: unknown) => Math.max(0.8, Number((shot as {duration_s?: number}).duration_s) || 2.5);

/** A helicopter in plan view from the side, flat: body, tail boom, rotor line, skids. */
const Heli: React.FC<{P: Paint; x: number; y: number; s: number; fill: string; spin: number}> = ({P, x, y, s, fill, spin}) => {
  const {p} = P;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={4} cy={30} rx={46} ry={6} fill={rgba(p.ink, 0.18)} />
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

const Head: React.FC<{P: Paint; title: string; t: number}> = ({P, title, t}) => (
  <g opacity={ease(clamp01(t / 0.3))}>
    <Txt P={P} x={70} y={480} size={40} anchor="start" spacing={3}>{title}</Txt>
    <path d={`M70 504 L${lerp(70, 1010, ease(clamp01(t / 0.5)))} 504`} stroke={P.p.ink} strokeWidth={4} />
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

const ROWS = 12;
const COLS = 5;
/** which cells of the record are missing (scarlet), fixed by hash; 16 of them */
const HOLES = (() => {
  const out: number[] = [];
  for (let i = 0; i < ROWS * COLS && out.length < 16; i++) if (hash01(i * 7 + 11) < 0.3) out.push(i);
  return out;
})();
const FILLED = HOLES.filter((_, k) => k % 8 === 1 || k % 8 === 4 || k % 8 === 6);   // 6 of 16, 37.5%

export const FlightDataFilm: React.FC<FilmRenderProps> = ({shot, shot_s}) => {
  const P = usePaint();
  const {p} = P;
  const t = shot_s;
  const L = len(shot);

  switch (shot.view) {
    // ------------------------------------------------------------------ b1: 25 of 27 aircraft missed readiness goals
    case 'readiness': {
      const n = 27;
      const order = Array.from({length: n}, (_, i) => i).sort((a, b) => hash01(a * 3 + 1) - hash01(b * 3 + 1));
      const keep = new Set([order[5], order[19]]);
      return svg(
        <g>
          <Grid P={P} />
          <Head P={P} title="READINESS GOALS · FY 2024" t={t} />
          {Array.from({length: n}).map((_, i) => {
            const k = order.indexOf(i);
            const turn = keep.has(i) ? 0 : clamp01((t - 0.3 - k * ((L - 1.2) / n)) / 0.25);
            const col = i % 5;
            const row = Math.floor(i / 5);
            const fill = mix(p.accent, p.accent2, ease(turn));
            return <Heli key={i} P={P} x={150 + col * 190} y={560 + row * 92 + 3 * Math.sin(t * 2 + i)} s={1.25} fill={fill} spin={t * 18 + i} />;
          })}
          <g opacity={ease(clamp01((t - L + 0.9) / 0.3))}>
            <rect x={300} y={1050} width={480} height={74} fill={p.ink} />
            <Txt P={P} x={540} y={1102} size={44} fill={p.paper} spacing={4}>25 OF 27 MISSED</Txt>
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ d1 and d3: the flight record strip
    case 'record-fill': {
      const filling = shot.id === 'd3';
      const scroll = filling ? 0 : lerp(240, 0, ease(clamp01(t / Math.max(0.8, L * 0.7))));
      const per = filling ? Math.max(0.18, (L - 0.9) / FILLED.length) : 1;
      const labels = ['ALT', 'RPM', 'TEMP', 'FUEL', 'VIB'];
      return svg(
        <g>
          <Grid P={P} />
          <Head P={P} title={filling ? 'THE NETWORK FILLS THE HOLES' : 'FLIGHT RECORD · WHAT GOES IN'} t={t} />
          {labels.map((l, c) => <Txt key={l} P={P} x={230 + c * 160} y={560} size={28} spacing={2}>{l}</Txt>)}
          <g transform={`translate(0 ${scroll})`}>
            <rect x={130} y={585} width={820} height={ROWS * 46 + 20} fill={mix(p.paper, '#ffffff', 0.5)} stroke={p.ink} strokeWidth={4} />
            {Array.from({length: ROWS * COLS}).map((_, i) => {
              const r = Math.floor(i / COLS);
              const c = i % COLS;
              const x = 160 + c * 160;
              const y = 600 + r * 46;
              const hole = HOLES.includes(i);
              const fk = FILLED.indexOf(i);
              const fu = filling && fk >= 0 ? clamp01((t - 0.3 - fk * per) / 0.3) : 0;
              const w = 70 + 50 * hash01(i * 5 + 2);
              if (!hole) return <rect key={i} x={x} y={y} width={w} height={20} fill={rgba(p.ink, 0.55)} />;
              const blink = filling ? 1 : 0.55 + 0.45 * Math.abs(Math.sin(t * 5 + i));
              return (
                <g key={i}>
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
          {filling && (
            <g opacity={ease(clamp01((t - 0.3 - FILLED.length * per) / 0.3))}>
              <rect x={290} y={1130} width={500} height={70} fill={p.accent} />
              <Txt P={P} x={540} y={1178} size={42} fill={p.paper} spacing={4}>37% RESTORED</Txt>
            </g>
          )}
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
          <Head P={P} title="HOURS FLOWN TOWARD THE PHASE" t={t} />
          <Heli P={P} x={lerp(x0 + 40, x1 - 60, u)} y={700} s={2.2} fill={p.shade} spin={t * 20} />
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
          <g opacity={ease(clamp01((t - 0.9) / 0.3))}>
            <rect x={x0} y={1050} width={560} height={70} fill={p.accent} />
            <Txt P={P} x={x0 + 280} y={1098} size={38} fill={p.paper} spacing={3}>REPAIR PREDICTED</Txt>
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ g1: engine life left, a bar
    case 'engine-life': {
      const drain = ease(clamp01((t - 0.2) / Math.max(1, L * 0.6)));
      const card = clamp01((t - L * 0.65) / 0.4);
      const fan = t * 14;
      return svg(
        <g>
          <Grid P={P} />
          <Head P={P} title="ENGINE · LIFE LEFT" t={t} />
          {/* a turbine engine in side section: casing, a spinning fan face drawn as blades */}
          <g transform="translate(540 700)">
            <ellipse cx={4} cy={150} rx={330} ry={20} fill={rgba(p.ink, 0.16)} />
            <path d="M-320 -90 L 250 -70 L 320 -30 L 320 30 L 250 70 L -320 90 Z" fill={mix(p.shade, p.paper, 0.35)} stroke={p.ink} strokeWidth={5} />
            {Array.from({length: 9}).map((_, i) => {
              const a = fan + (i * Math.PI * 2) / 9;
              return <path key={i} d={`M-300 0 L ${-300 + 0} ${80 * Math.sin(a)}`} stroke={p.ink} strokeWidth={8} opacity={0.35 + 0.65 * Math.abs(Math.cos(a))} />;
            })}
            {Array.from({length: 6}).map((_, i) => <path key={`r${i}`} d={`M${-200 + i * 80} -80 L${-200 + i * 80} 80`} stroke={rgba(p.ink, 0.35)} strokeWidth={4} />)}
          </g>
          <rect x={120} y={900} width={840} height={64} fill={mix(p.paper, p.shade, 0.12)} stroke={p.ink} strokeWidth={4} />
          <rect x={120} y={900} width={840 * (1 - 0.68 * drain)} height={64} fill={drain > 0.85 ? p.accent2 : p.accent} />
          <Txt P={P} x={120} y={1000} size={30} anchor="start" spacing={2}>HOURS FLOWN</Txt>
          {card > 0 && (
            <g transform={`translate(${lerp(1200, 640, ease(card))} 1080) rotate(-2)`}>
              <rect x={-300} y={-50} width={600} height={100} fill={p.paper} stroke={p.accent} strokeWidth={6} />
              <Txt P={P} x={0} y={14} size={36} fill={p.accent} spacing={3}>MAINTENANCE RECOMMENDED</Txt>
            </g>
          )}
        </g>,
      );
    }
    // ------------------------------------------------------------------ h1: handed to the Army
    case 'handoff': {
      const slide = ease(clamp01((t - 0.9) / Math.max(0.6, L - 1.2)));
      const stamp = clamp01((t - 0.35) / 0.35);
      const door = clamp01((t - 1.0) / 0.8);
      return svg(
        <g>
          <Grid P={P} />
          <Head P={P} title="FSUI AND PSV" t={t} />
          {/* the hangar door, ribbed, opening a crack */}
          <rect x={720} y={560} width={300} height={560} fill={mix(p.shade, p.ink, 0.25)} stroke={p.ink} strokeWidth={5} />
          {Array.from({length: 9}).map((_, i) => <path key={i} d={`M720 ${600 + i * 60} L1020 ${600 + i * 60}`} stroke={rgba(p.paper, 0.18)} strokeWidth={4} />)}
          <rect x={720} y={560} width={300 * (1 - 0.35 * door)} height={560} fill={mix(p.shade, p.ink, 0.35)} stroke={p.ink} strokeWidth={5} />
          <Txt P={P} x={870} y={1160} size={30} spacing={3}>U.S. ARMY</Txt>
          {/* the case */}
          <g transform={`translate(${lerp(330, 760, slide)} 860)`}>
            <ellipse cx={0} cy={150} rx={240} ry={16} fill={rgba(p.ink, 0.2)} />
            <rect x={-220} y={-130} width={440} height={270} rx={14} fill={mix(p.ground, p.ink, 0.2)} stroke={p.ink} strokeWidth={6} />
            <rect x={-60} y={-160} width={120} height={36} rx={10} fill="none" stroke={p.ink} strokeWidth={8} />
            <rect x={-180} y={-90} width={170} height={60} fill={p.paper} stroke={p.ink} strokeWidth={3} />
            <Txt P={P} x={-95} y={-48} size={32} spacing={2}>FSUI</Txt>
            <rect x={10} y={-90} width={170} height={60} fill={p.paper} stroke={p.ink} strokeWidth={3} />
            <Txt P={P} x={95} y={-48} size={32} spacing={2}>PSV</Txt>
            {stamp > 0 && (
              <g transform={`translate(0 70) rotate(-6) scale(${lerp(1.6, 1, ease(stamp))})`} opacity={ease(stamp)}>
                <rect x={-200} y={-40} width={400} height={80} fill={p.paper} stroke={p.accent} strokeWidth={8} />
                <Txt P={P} x={0} y={14} size={34} fill={p.accent} spacing={3}>PROVIDED</Txt>
              </g>
            )}
          </g>
        </g>,
      );
    }
    default:
      return null;
  }
};

export default FlightDataFilm;
