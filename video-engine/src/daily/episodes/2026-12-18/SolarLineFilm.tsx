import React from 'react';
import type {FilmRenderProps} from '../../../modern/types';
import {Txt, clamp01, ease, hash01, lerp, mix, pop, rgba, usePaint, type Paint} from '../2026-12-07/parts';

/**
 * solar-line-1218 (December 18th, 2026): "The last step is human". Near Barry in Navarro County, Matrix
 * Renewables builds part of its 457 MW Tormes Solar project with Terabase's Terafab V2: steel torque tubes
 * enter a field assembly line, robot arms mount glass modules on them, an AI-assisted inspection checks each
 * finished table, a digital twin of the site tracks it, robots load it on a rover, and the crew unloads it
 * and sets it on its tracker supports. The stage acts the people (lineworker-cole, rancher-hale). This file
 * draws the coded shots: open, line, inspect, twin, rover, cycle, forecast, next, row.
 * Colour jobs: accent yellow is the machine's judgement only (the bracket, its tick, the twin's lit slot,
 * the rover's path). accent2 hi-vis orange is the human step (the gloves, the sleeve cuff, the hands).
 * Flat v3: one fill and one shade per form, lit from screen left, ink line work. No machine has a face.
 * The place is Blackland Prairie: flat black clay, a grey December dawn, bare hedgerows, power lines.
 * Content sits between y 430 and 1300, clear of the chip band and the captions.
 */

type Word = {word: string; start: number; end: number};
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, '');

/** Shot-relative second at which a phrase of the voice begins (searched near the shot), or a fallback share. */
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

const B = 420;
/** Every coded drawing sits 200 px higher than it is laid out, so its subject clears the caption band (y 1080 and below). */
const svg = (children: React.ReactNode, dy = -200) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
    <g transform={`translate(0 ${dy})`}>{children}</g>
  </svg>
);

// ================================================================================== palette for this world
const usePal = (P: Paint) => {
  const p = P.p;
  return {
    p,
    clay: p.ground,
    clayLt: mix(p.ground, p.sky, 0.22),
    clayDk: mix(p.ground, p.ink, 0.35),
    mist: mix(p.sky, p.paper, 0.45),
    steel: mix('#a7adb0', p.shade, 0.22),
    steelDk: mix('#6d7377', p.shade, 0.3),
    glass: mix('#283444', p.shade, 0.18),
    glassLt: mix('#45566b', p.shade, 0.15),
    rover: mix('#8d949a', p.shade, 0.2),
    roverDk: mix('#555b61', p.shade, 0.25),
    tent: mix('#d9d6cc', p.shade, 0.15),
    tentDk: mix('#a9a69c', p.shade, 0.3),
    navy: mix('#2c3a55', p.shade, 0.12),
  };
};
type Pal = ReturnType<typeof usePal>;

// ================================================================================== the prairie at dawn
/** Flat Blackland farmland: a grey dawn sky, mist on the horizon, bare hedgerows, power lines, black clay furrows. */
const Prairie: React.FC<{C: Pal; t: number; horizon?: number; vx?: number; furrows?: boolean}> = ({C, t, horizon = 720, vx = 540, furrows = true}) => {
  const p = C.p;
  const H = horizon;
  return (
    <g>
      <rect x={-B} y={-B} width={1080 + 2 * B} height={H + B} fill={p.sky} />
      {/* the low dawn sun behind cloud, a flat disc, screen left */}
      <circle cx={250} cy={H - 150} r={70} fill={mix(p.sky, p.paper, 0.6)} />
      <rect x={-B} y={H - 120} width={1080 + 2 * B} height={70} fill={mix(p.sky, p.paper, 0.25)} />
      {/* power line towers on the horizon */}
      {[90, 470, 860].map((x, i) => (
        <g key={i} transform={`translate(${x} ${H})`}>
          <path d="M-22 0 L-6 -150 L6 -150 L22 0 M-30 -120 L30 -120 M-24 -96 L24 -96" stroke={mix(p.ink, p.sky, 0.45)} strokeWidth={4} fill="none" />
        </g>
      ))}
      <path d={`M${-B} ${H - 116} Q 280 ${H - 96} 470 ${H - 118} T 860 ${H - 116} T ${1080 + B} ${H - 108}`} stroke={mix(p.ink, p.sky, 0.5)} strokeWidth={2} fill="none" />
      {/* bare hedgerow along the field edge */}
      {Array.from({length: 26}).map((_, i) => {
        const x = -B + i * 55 + hash01(i * 3.1) * 20;
        const h = 26 + hash01(i * 7.7) * 40;
        return <ellipse key={i} cx={x} cy={H - h * 0.4} rx={30 + hash01(i) * 14} ry={h * 0.55} fill={mix(p.shade, p.sky, 0.35)} />;
      })}
      <rect x={-B} y={H} width={1080 + 2 * B} height={1920 - H + B} fill={C.clay} />
      {furrows && Array.from({length: 34}).map((_, i) => {
        const fx = -900 + i * 90;
        return <path key={i} d={`M${vx + (fx - vx) * 0.02} ${H} L${fx} ${1920 + B}`} stroke={i % 2 ? C.clayDk : C.clayLt} strokeWidth={i % 2 ? 6 : 3} opacity={0.6} />;
      })}
      {/* drifting mist bands */}
      {[0, 1, 2].map((i) => (
        <rect key={i} x={-B - 300 + ((t * (14 + i * 6) + i * 260) % 600)} y={H - 70 + i * 40} width={1500} height={36 - i * 8} rx={18}
          fill={C.mist} opacity={0.5 - i * 0.12} />
      ))}
    </g>
  );
};

// ================================================================================== the table, the rover
/** One solar table: a row of dark glass modules across a steel torque tube, seen at a slant. w is its width. */
const Table: React.FC<{C: Pal; x: number; y: number; w: number; panels?: number; shown?: number; tilt?: number}> =
  ({C, x, y, w, panels = 6, shown = 6, tilt = 0.32}) => {
    const p = C.p;
    const h = w * tilt;
    const pw = w / panels;
    return (
      <g transform={`translate(${x} ${y})`}>
        {/* the torque tube */}
        <rect x={-w / 2 - 14} y={-8} width={w + 28} height={16} rx={8} fill={C.steel} stroke={p.ink} strokeWidth={3} />
        {Array.from({length: panels}).map((_, i) => {
          if (i >= shown) return null;
          const x0 = -w / 2 + i * pw;
          return (
            <g key={i}>
              <path d={`M${x0 + 3} ${-h / 2} L${x0 + pw - 3} ${-h / 2} L${x0 + pw - 3 - h * 0.18} ${h / 2} L${x0 + 3 - h * 0.18} ${h / 2} Z`}
                fill={i % 2 ? C.glass : mix(C.glass, C.glassLt, 0.4)} stroke={p.ink} strokeWidth={3} />
              <path d={`M${x0 + pw * 0.3} ${-h / 2 + 4} L${x0 + pw * 0.3 - h * 0.18} ${h / 2 - 4}`} stroke={C.glassLt} strokeWidth={2} opacity={0.7} />
            </g>
          );
        })}
      </g>
    );
  };

/** The rover: a low flat steel carrier on four wheels with a bed on top. No face; it acts by rolling and stopping. */
const Rover: React.FC<{C: Pal; x: number; y: number; s: number; spin: number; children?: React.ReactNode; sink?: number}> =
  ({C, x, y, s, spin, children, sink = 0}) => {
    const p = C.p;
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <ellipse cx={10} cy={6} rx={250} ry={22} fill={rgba(p.ink, 0.28)} />
        {[-170, -60, 60, 170].map((wx, i) => (
          <g key={i} transform={`translate(${wx} ${-30 + (i < 2 ? sink : 0)})`}>
            <circle r={38} fill={mix(p.ink, p.shade, 0.25)} stroke={p.ink} strokeWidth={4} />
            <circle r={15} fill={C.steelDk} />
            <path d={`M0 0 L${Math.cos(spin + i) * 30} ${Math.sin(spin + i) * 30}`} stroke={C.steel} strokeWidth={6} />
          </g>
        ))}
        <rect x={-230} y={-120} width={460} height={70} rx={10} fill={C.rover} stroke={p.ink} strokeWidth={5} />
        <rect x={-230} y={-80} width={460} height={30} fill={C.roverDk} />
        <rect x={150} y={-150} width={60} height={30} rx={6} fill={C.roverDk} stroke={p.ink} strokeWidth={4} />
        <circle cx={180} cy={-135} r={7} fill={p.accent} />
        <g transform="translate(0 -128)">{children}</g>
      </g>
    );
  };

/** The yellow bracket: four corner marks that close in on a box and turn into a tick. k in 0..1 closes, tick 0..1 draws. */
const Bracket: React.FC<{C: Pal; x: number; y: number; w: number; h: number; k: number; tick: number}> = ({C, x, y, w, h, k, tick}) => {
  const p = C.p;
  const g = lerp(90, 0, ease(k));
  const L = 54;
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  return (
    <g opacity={clamp01(k * 3)}>
      {c.map(([sx, sy], i) => {
        const cx = x + sx * (w / 2 + g);
        const cy = y + sy * (h / 2 + g);
        return <path key={i} d={`M${cx} ${cy - sy * L} L${cx} ${cy} L${cx - sx * L} ${cy}`} stroke={p.accent} strokeWidth={14}
          fill="none" strokeLinecap="square" />;
      })}
      {tick > 0 && (
        <g transform={`translate(${x + w / 2 + 10} ${y - h / 2 - 30}) scale(${0.8 + 0.25 * pop(tick * 0.6, 0.3)})`}>
          <circle r={58} fill={p.accent} stroke={p.ink} strokeWidth={5} />
          <path d="M-26 2 L-8 22 L28 -20" stroke={p.ink} strokeWidth={12} fill="none" strokeLinecap="round" strokeLinejoin="round"
            strokeDasharray={90} strokeDashoffset={90 * (1 - clamp01(tick * 2))} />
        </g>
      )}
    </g>
  );
};

// ================================================================================== the line enclosure
const Enclosure: React.FC<{C: Pal; x: number; y: number; s: number}> = ({C, x, y, s}) => {
  const p = C.p;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={20} cy={4} rx={520} ry={26} fill={rgba(p.ink, 0.25)} />
      <path d="M-480 0 L-480 -170 L-300 -250 L300 -250 L480 -170 L480 0 Z" fill={C.tent} stroke={p.ink} strokeWidth={6} />
      <path d="M-480 -170 L-300 -250 L-300 0 L-480 0 Z" fill={C.tentDk} />
      {[-200, -60, 80, 220, 360].map((rx) => <path key={rx} d={`M${rx} -250 L${rx} 0`} stroke={C.tentDk} strokeWidth={4} />)}
      <rect x={60} y={-150} width={260} height={150} fill={mix(p.ink, p.shade, 0.3)} stroke={p.ink} strokeWidth={5} />
    </g>
  );
};

/**
 * A crew member seen from behind, flat: work boots, navy trousers and shirt, the hi-vis orange vest (accent2, the
 * human step), a white hard hat. Seen from behind, so no face is drawn. `reach` 0..1 raises both arms to `armY`
 * (a table edge above the shoulders); the hands are orange gloves joined to the sleeves.
 */
const Crew: React.FC<{C: Pal; x: number; y: number; s: number; reach?: number; armY?: number; sway?: number; skin?: string}> =
  ({C, x, y, s, reach = 0, armY = -230, sway = 0, skin = '#8a5a3c'}) => {
    const p = C.p;
    const hy = lerp(-120, armY, ease(reach));
    return (
      <g transform={`translate(${x} ${y}) scale(${s}) rotate(${sway})`}>
        <ellipse cx={8} cy={2} rx={70} ry={12} fill={rgba(p.ink, 0.3)} />
        <path d="M-34 0 L-30 -110 L-2 -110 L-6 0 Z M6 0 L2 -110 L30 -110 L34 0 Z" fill={C.navy} stroke={p.ink} strokeWidth={4} />
        <rect x={-40} y={-10} width={34} height={14} rx={5} fill={mix('#5a4030', p.shade, 0.2)} stroke={p.ink} strokeWidth={3} />
        <rect x={6} y={-10} width={34} height={14} rx={5} fill={mix('#5a4030', p.shade, 0.2)} stroke={p.ink} strokeWidth={3} />
        {[-1, 1].map((sd) => (
          <g key={sd}>
            <path d={`M${sd * 34} -190 L${sd * 52} ${(-190 + hy) / 2 - 10} L${sd * 44} ${hy}`} stroke={p.ink} strokeWidth={30} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path d={`M${sd * 34} -190 L${sd * 52} ${(-190 + hy) / 2 - 10} L${sd * 44} ${hy}`} stroke={C.navy} strokeWidth={22} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={sd * 44} cy={hy} r={15} fill={p.accent2} stroke={p.ink} strokeWidth={4} />
          </g>
        ))}
        <path d="M-42 -112 L-46 -200 Q 0 -214 46 -200 L42 -112 Z" fill={C.navy} stroke={p.ink} strokeWidth={4} />
        <path d="M-40 -116 L-44 -196 Q -20 -204 -6 -204 L-6 -116 Z M40 -116 L44 -196 Q 20 -204 6 -204 L6 -116 Z" fill={p.accent2} stroke={p.ink} strokeWidth={3} />
        <rect x={-42} y={-150} width={84} height={10} fill={mix('#dfe3e6', p.shade, 0.1)} />
        <rect x={-10} y={-226} width={20} height={20} fill={skin} />
        <path d="M-30 -232 Q -30 -268 0 -268 Q 30 -268 30 -232 Z" fill={mix('#f2f0ea', p.shade, 0.08)} stroke={p.ink} strokeWidth={4} />
        <rect x={-38} y={-236} width={76} height={9} rx={4} fill={mix('#f2f0ea', p.shade, 0.15)} stroke={p.ink} strokeWidth={3} />
      </g>
    );
  };

// ================================================================================== the film
export const SolarLineFilm: React.FC<FilmRenderProps> = ({board, shot, shot_s}) => {
  const P = usePaint();
  const C = usePal(P);
  const p = C.p;
  const t = shot_s;
  const L = shot.duration_s;
  const id = String(shot.id ?? '');

  switch (shot.view) {
    // ------------------------------------------------------------ the cold open: the rover out of the mist, gloves take the table
    case 'open': {
      const tStop = Math.min(1.25, L * 0.55);
      const u = ease(clamp01(t / tStop));
      const s = lerp(1.0, 1.75, u);
      const ry = lerp(980, 1330, u);
      const bob = t > tStop ? 6 * Math.exp(-(t - tStop) * 5) * Math.sin((t - tStop) * 18) : 0;
      const grab = clamp01((t - tStop + 0.1) / 0.45);
      const lift = grab * 0;
      const tw = 620;
      return svg(
        <g>
          <Prairie C={C} t={t} horizon={720} />
          {/* the empty posts where this table goes, and the two of the crew waiting at them */}
          {[700, 900].map((x) => <rect key={x} x={x} y={1060} width={14} height={150} fill={C.steelDk} stroke={p.ink} strokeWidth={3} />)}
          <Crew C={C} x={800} y={1290} s={1.6} sway={1.5 * Math.sin(t * 2.2)} reach={clamp01((t - tStop) / 0.6)} armY={-260} />
          <Crew C={C} x={1010} y={1270} s={1.5} sway={1.2 * Math.sin(t * 2.0 + 1)} skin="#c99a78" reach={clamp01((t - tStop - 0.15) / 0.6)} armY={-250} />
          {/* a finished row running off to the horizon on the left */}
          {Array.from({length: 7}).map((_, i) => (
            <Table key={i} C={C} x={260 - i * 26} y={760 + i * 0} w={140 - i * 14} />
          ))}
          <Rover C={C} x={lerp(420, 420, u)} y={ry + bob} s={s} spin={-t * 6 * (1 - u * 0.0)}>
            <g transform={`translate(0 ${-lift / s})`}>
              <Table C={C} x={0} y={0} w={tw / 1.55} />
            </g>
          </Rover>
        </g>,
      );
    }

    // ------------------------------------------------------------ the line: tube in, arms lay glass
    case 'line': {
      const tArms = at(board, shot, 'robot arms', 0.45);
      const tubeU = ease(clamp01(t / Math.max(0.6, tArms - 0.2)));
      const tubeX = lerp(-500, 540, tubeU);
      const n = Math.floor(clamp01((t - tArms) / Math.max(0.8, L - tArms - 0.3)) * 6.99);
      const arm = (t - tArms) % 0.55;
      return svg(
        <g>
          <rect x={-B} y={-B} width={1080 + 2 * B} height={2900} fill={mix(C.tent, p.sky, 0.3)} />
          {/* the enclosure's ribs and the open side onto the field */}
          {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${-100 + i * 260} 300 L${-60 + i * 260} 1400`} stroke={C.tentDk} strokeWidth={10} />)}
          <rect x={-B} y={1080} width={1080 + 2 * B} height={1400} fill={C.clayDk} />
          <rect x={-B} y={1060} width={1080 + 2 * B} height={40} fill={C.steelDk} stroke={p.ink} strokeWidth={5} />
          {/* rollers */}
          {Array.from({length: 12}).map((_, i) => (
            <circle key={i} cx={-60 + i * 110} cy={1040} r={20} fill={C.steel} stroke={p.ink} strokeWidth={4} />
          ))}
          <g transform={`translate(${tubeX} 1000)`}>
            <Table C={C} x={0} y={0} w={820} shown={n} tilt={0.42} />
          </g>
          {/* the stack of glass waiting */}
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={830} y={560 - i * 22} width={190} height={20} fill={i % 2 ? C.glass : C.glassLt} stroke={p.ink} strokeWidth={3} />
          ))}
          {/* the robot arm: a base, two links and a suction head that swings from the stack to the tube */}
          {(() => {
            const go = t < tArms ? 0 : Math.sin(Math.PI * clamp01(arm / 0.55));
            const targetX = tubeX - 410 + (Math.min(n, 5) + 0.5) * (820 / 6);
            const hx = lerp(920, targetX, go);
            const hy = lerp(540, 930, go);
            const bx = 700;
            const by = 360;
            const ex = (bx + hx) / 2 + 80;
            const ey = Math.min(by, hy) - 120 + go * 140;
            return (
              <g>
                <rect x={bx - 60} y={by - 60} width={120} height={70} fill={C.steelDk} stroke={p.ink} strokeWidth={5} />
                <path d={`M${bx} ${by} L${ex} ${ey} L${hx} ${hy - 40}`} stroke={p.ink} strokeWidth={46} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <path d={`M${bx} ${by} L${ex} ${ey} L${hx} ${hy - 40}`} stroke={mix('#d5d2c8', p.shade, 0.15)} strokeWidth={34} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx={ex} cy={ey} r={26} fill={C.steelDk} stroke={p.ink} strokeWidth={4} />
                <rect x={hx - 70} y={hy - 40} width={140} height={24} fill={C.steelDk} stroke={p.ink} strokeWidth={4} />
                {go > 0.05 && <rect x={hx - 80} y={hy - 18} width={160} height={18} fill={C.glass} stroke={p.ink} strokeWidth={3} />}
              </g>
            );
          })()}
        </g>,
      );
    }

    // ------------------------------------------------------------ the inspection: the bracket closes and ticks
    case 'inspect': {
      const k = clamp01((t - 0.2) / 0.9);
      const tick = clamp01((t - 1.2) / 0.6);
      const glide = lerp(-40, 40, clamp01(t / L));
      return svg(
        <g>
          <rect x={-B} y={-B} width={1080 + 2 * B} height={2900} fill={mix(C.tent, p.sky, 0.3)} />
          <rect x={-B} y={1150} width={1080 + 2 * B} height={1400} fill={C.clayDk} />
          <rect x={-B} y={1120} width={1080 + 2 * B} height={40} fill={C.steelDk} stroke={p.ink} strokeWidth={5} />
          {/* the camera gantry over the line: two posts and a beam with a lens box that slides */}
          <rect x={60} y={420} width={36} height={720} fill={C.steelDk} stroke={p.ink} strokeWidth={4} />
          <rect x={984} y={420} width={36} height={720} fill={C.steelDk} stroke={p.ink} strokeWidth={4} />
          <rect x={40} y={400} width={1000} height={46} fill={C.steel} stroke={p.ink} strokeWidth={5} />
          <g transform={`translate(${540 + 220 * Math.sin(t * 2.2)} 446)`}>
            <rect x={-50} y={0} width={100} height={70} fill={C.roverDk} stroke={p.ink} strokeWidth={4} />
            <circle cx={0} cy={70} r={22} fill={p.ink} />
            <path d={`M-14 92 L${-260} 760 L260 760 L14 92 Z`} fill={rgba(p.paper, 0.12)} />
          </g>
          <g transform={`translate(${540 + glide} 960)`}>
            <Table C={C} x={0} y={0} w={760} tilt={0.42} />
          </g>
          <Bracket C={C} x={540 + glide} y={960} w={800} h={340} k={k} tick={tick} />
        </g>,
      );
    }

    // ------------------------------------------------------------ the twin: a blueprint grid of rows, slots lighting in turn
    case 'twin': {
      const plan = id.startsWith('s2');
      const rows = 9;
      const cols = 7;
      const lit = plan ? 0 : Math.floor(clamp01(t / (L * 0.85)) * rows * cols * 0.55);
      const fill = plan ? ease(clamp01((t - 0.6) / 1.4)) : 0;
      const ox = 150;
      const oy = 470;
      const cw = 110;
      const ch = 64;
      return svg(
        <g>
          <rect x={-B} y={-B} width={1080 + 2 * B} height={2900} fill={mix('#23406a', p.ink, 0.25)} />
          {Array.from({length: 30}).map((_, i) => (
            <path key={i} d={`M${-B + i * 50} ${-B} L${-B + i * 50} 2100`} stroke={rgba(p.paper, 0.08)} strokeWidth={2} />
          ))}
          <rect x={ox - 30} y={oy - 30} width={cols * cw + 60} height={rows * ch + 60} fill="none" stroke={rgba(p.paper, 0.7)} strokeWidth={4} />
          {plan && (
            <rect x={ox - 30} y={oy - 30} width={(cols * cw + 60) * 0.38} height={(rows * ch + 60) * fill} fill={rgba(p.accent, 0.85)} />
          )}
          {Array.from({length: rows}).map((_, r) => Array.from({length: cols}).map((__, c) => {
            const i = r * cols + c;
            const on = !plan && i < lit;
            const fresh = !plan && i === lit - 1;
            return (
              <rect key={`${r}-${c}`} x={ox + c * cw + 8} y={oy + r * ch + 10} width={cw - 16} height={ch - 28}
                fill={on ? p.accent : 'none'} stroke={on ? p.ink : rgba(p.paper, 0.6)} strokeWidth={fresh ? 6 : 3}
                transform={fresh ? `translate(0 ${-6 * Math.sin(t * 20)})` : undefined} />
            );
          }))}
          <Txt P={P} x={540} y={oy + rows * ch + 90} size={46} fill={p.paper} spacing={6}>{plan ? 'TORMES SOLAR · PART OF IT' : 'SITE TWIN'}</Txt>
        </g>, 0,
      );
    }

    // ------------------------------------------------------------ the rover: loaded, then away along the yellow path
    case 'rover': {
      if (id === 's7-o') {
        const u = ease(clamp01(t / Math.max(0.6, L * 0.7)));
        const bob = u >= 1 ? 0 : 0;
        return svg(
          <g>
            <Prairie C={C} t={t} horizon={700} vx={900} />
            {Array.from({length: 6}).map((_, i) => {
              const k = Math.pow(0.8, i + 2);
              const x = lerp(900, 420, k);
              const y = lerp(720, 1230, k);
              return (
                <g key={i}>
                  <rect x={x - 6 * k} y={y} width={12 * k + 2} height={110 * k} fill={C.steelDk} />
                  {i > 1 && <Table C={C} x={x} y={y} w={600 * k} />}
                </g>
              );
            })}
            {(() => {
              // the rover pulls in, then the two of the crew take the table off its bed by its edges and
              // carry it left onto the empty posts: hands on the frame, the table travelling between them
              const lift = ease(clamp01((t - L * 0.45) / 0.35));
              const carry = ease(clamp01((t - L * 0.7) / 0.3));
              const rx = lerp(1300, 640, u);
              const tx = lerp(rx, 380, carry);
              const ty = lerp(1250 - 128, 1050, lift) + 20 * carry;
              return (
                <g>
                  {[300, 460].map((x) => <rect key={x} x={x - 8} y={1080} width={16} height={190} fill={C.steelDk} stroke={p.ink} strokeWidth={3} />)}
                  <Rover C={C} x={rx} y={1250 + bob} s={1.0} spin={-t * 7 * (1 - u)}>{lift <= 0 && <Table C={C} x={0} y={0} w={400} />}</Rover>
                  <Crew C={C} x={tx - 230} y={1400} s={1.3} reach={u >= 1 ? 1 : 0.2} armY={-(1400 - ty) / 1.3 + 8} sway={1.2 * Math.sin(t * 2)} />
                  {lift > 0 && <Table C={C} x={tx} y={ty} w={400} />}
                  <Crew C={C} x={tx + 230} y={1400} s={1.3} skin="#c99a78" reach={u >= 1 ? 1 : 0.2} armY={-(1400 - ty) / 1.3 + 8} sway={1.2 * Math.sin(t * 2 + 1)} />
                </g>
              );
            })()}
          </g>,
        );
      }
      const tGo = at(board, shot, 'carries', 0.5);
      const load = ease(clamp01((t - 0.1) / 0.8));
      const go = ease(clamp01((t - Math.min(tGo, L * 0.55)) / 1.6));
      const rx = lerp(560, 260, go);
      const ry = lerp(1180, 860, go);
      const s = lerp(1.25, 0.55, go);
      return svg(
        <g>
          <Prairie C={C} t={t} horizon={700} vx={200} />
          <path d={`M600 1300 Q 420 1000 160 760`} stroke={p.accent} strokeWidth={12} strokeDasharray="30 22"
            strokeDashoffset={-t * 80} fill="none" opacity={clamp01(go * 3 + 0.3)} />
          <Enclosure C={C} x={880} y={1060} s={0.85} />
          <Rover C={C} x={rx} y={ry} s={s} spin={-t * 7 * go}>
            <g transform={`translate(0 ${lerp(-260, 0, load)})`}>
              <Table C={C} x={0} y={0} w={400} />
              <circle cx={230} cy={-90} r={28} fill={p.accent} stroke={p.ink} strokeWidth={4} />
              <path d="M218 -90 L226 -80 L242 -100" stroke={p.ink} strokeWidth={6} fill="none" />
            </g>
          </Rover>
          {/* the loader's arm letting go */}
          <path d={`M900 760 L800 ${lerp(840, 760, load)} L${lerp(620, 680, load)} ${lerp(820, 720, load)}`} stroke={p.ink} strokeWidth={40} fill="none" strokeLinecap="round" />
          <path d={`M900 760 L800 ${lerp(840, 760, load)} L${lerp(620, 680, load)} ${lerp(820, 720, load)}`} stroke={mix('#d5d2c8', p.shade, 0.15)} strokeWidth={28} fill="none" strokeLinecap="round" />
        </g>,
      );
    }

    // ------------------------------------------------------------ the cycle: two minutes swept while a table joins the row
    case 'cycle': {
      const sweep = clamp01(t / Math.max(1.5, L - 0.4));
      const n = 3 + Math.floor(sweep * 3.99);
      const drop = (sweep * 3.99) % 1;
      const cx = 540;
      const cy = 800;
      return svg(
        <g>
          <Prairie C={C} t={t} horizon={980} />
          {Array.from({length: n}).map((_, i) => {
            const last = i === n - 1;
            const y = 1180 - (last ? lerp(160, 0, ease(clamp01(drop * 2))) : 0);
            return (
              <g key={i}>
                <rect x={150 + i * 130 - 4} y={1190} width={8} height={70} fill={C.steelDk} />
                <Table C={C} x={150 + i * 130} y={y} w={120} panels={3} />
              </g>
            );
          })}
          {/* the stopwatch: a flat disc, ticks, one hand that sweeps two full minutes' worth */}
          <g transform={`translate(${cx} ${cy})`}>
            <rect x={-26} y={-250} width={52} height={40} rx={8} fill={C.steelDk} stroke={p.ink} strokeWidth={5} />
            <circle r={215} fill={p.paper} stroke={p.ink} strokeWidth={10} />
            {Array.from({length: 12}).map((_, i) => {
              const a = (i / 12) * Math.PI * 2;
              return <path key={i} d={`M${Math.sin(a) * 175} ${-Math.cos(a) * 175} L${Math.sin(a) * 195} ${-Math.cos(a) * 195}`} stroke={p.ink} strokeWidth={8} />;
            })}
            <path d={`M0 0 L0 -185 A185 185 0 ${sweep * 2 % 1 > 0.5 ? 1 : 0} 1 ${Math.sin(sweep * 2 * Math.PI * 2) * 185} ${-Math.cos(sweep * 2 * Math.PI * 2) * 185} Z`}
              fill={rgba(p.accent, 0.35)} />
            <path d={`M0 0 L${Math.sin(sweep * 2 * Math.PI * 2) * 165} ${-Math.cos(sweep * 2 * Math.PI * 2) * 165}`} stroke={p.ink} strokeWidth={12} strokeLinecap="round" />
            <circle r={18} fill={p.ink} />
            
          </g>
        </g>,
      );
    }

    // ------------------------------------------------------------ the fair worry: an industry forecast, not this site
    case 'forecast': {
      const t75 = at(board, shot, '45', 0.45);
      const v = t < t75 ? lerp(0, 45, ease(clamp01(t / Math.max(0.5, t75)))) : lerp(45, 75, ease(clamp01((t - t75) / 0.9)));
      const x0 = 160;
      const w = 760;
      return svg(
        <g>
          <rect x={-B} y={-B} width={1080 + 2 * B} height={2900} fill={p.paper} />
          <rect x={100} y={430} width={880} height={640} fill={mix(p.paper, p.sky, 0.35)} stroke={p.ink} strokeWidth={6} />
          <Txt P={P} x={540} y={510} size={44} spacing={4}>SOLAR INDUSTRY FORECAST</Txt>
          <Txt P={P} x={540} y={580} size={46} body weight={600} fill={p.ink}>Not this site</Txt>
          <rect x={x0} y={630} width={w} height={120} fill={p.paper} stroke={p.ink} strokeWidth={6} />
          <rect x={x0} y={630} width={w * (v / 100)} height={120} fill={p.shade} />
          <rect x={x0 + w * 0.45} y={630} width={w * Math.max(0, (v - 45) / 100)} height={120} fill={mix(p.shade, p.ink, 0.35)} />
          <path d={`M${x0 + w * 0.45} 610 L${x0 + w * 0.45} 770`} stroke={p.ink} strokeWidth={5} strokeDasharray="12 8" opacity={v >= 45 ? 1 : 0} />
          <path d={`M${x0 + w * 0.75} 610 L${x0 + w * 0.75} 770`} stroke={p.ink} strokeWidth={5} strokeDasharray="12 8" opacity={v >= 74 ? 1 : 0} />
          <Txt P={P} x={x0 + w * 0.45} y={820} size={52} opacity={v >= 45 ? 1 : 0}>45%</Txt>
          <Txt P={P} x={x0 + w * 0.75} y={820} size={52} opacity={v >= 74 ? 1 : 0}>75%</Txt>
          <Txt P={P} x={540} y={920} size={64} spacing={6}>AUTOMATED BY 2030</Txt>
        </g>, 0,
      );
    }

    // ------------------------------------------------------------ the next step: a dashed arm over her hands, then the wheel in the clay
    case 'next': {
      // the step still open: a table on its posts, and where the crew's hands hold it an empty dashed outline draws itself
      const draw = ease(clamp01((t - 0.2) / 1.2));
      const breathe = 1 + 0.02 * Math.sin(t * 4);
      return svg(
        <g>
          <Prairie C={C} t={t} horizon={640} />
          {[300, 780].map((x) => <rect key={x} x={x - 12} y={1000} width={24} height={240} fill={C.steelDk} stroke={p.ink} strokeWidth={4} />)}
          <g transform="translate(540 1000)">
            <Table C={C} x={0} y={0} w={760} tilt={0.42} />
          </g>
          <ellipse cx={540} cy={1245} rx={360} ry={24} fill={rgba(p.ink, 0.3)} />
          <g transform={`translate(540 1150) scale(${breathe})`}>
            <rect x={-330} y={-70} width={660} height={140} rx={20} fill={rgba(p.paper, 0.06)} stroke={p.paper} strokeWidth={7}
              strokeDasharray="2200" strokeDashoffset={2200 * (1 - draw)} />
            <rect x={-330} y={-70} width={660} height={140} rx={20} fill="none" stroke={p.ink} strokeWidth={3} strokeDasharray="18 14" opacity={draw} />
            <Txt P={P} x={0} y={18} size={52} spacing={8} fill={p.paper} opacity={draw}>NEXT VERSION</Txt>
          </g>
        </g>,
      );
    }

    // ------------------------------------------------------------ the button: the finished row to the horizon
    case 'row':
    default: {
      const set = ease(clamp01((t - 0.1) / 0.9));
      const out = ease(clamp01((t - 1.1) / 1.2));
      const push = 1 + 0.12 * ease(clamp01(t / L));
      return svg(
        <g transform={`translate(540 1100) scale(${push}) translate(-540 -1100)`}>
          <Prairie C={C} t={t} horizon={700} vx={760} />
          {Array.from({length: 11}).map((_, i) => {
            const k = Math.pow(0.78, i);
            const x = lerp(760, 380, k);
            const y = lerp(720, 1230, k);
            const w = 600 * k;
            const isNew = i === 0;
            return (
              <g key={i}>
                <rect x={x - 6 * k} y={y} width={12 * k + 2} height={110 * k} fill={C.steelDk} />
                <g transform={`translate(0 ${isNew ? lerp(-200, 0, set) : 0})`}>
                  <Table C={C} x={x} y={y} w={w} />
                </g>
              </g>
            );
          })}
          <Crew C={C} x={250} y={1420} s={1.4} reach={1 - out} armY={-250} sway={1.2 * Math.sin(t * 2)} />
          <Crew C={C} x={600} y={1410} s={1.35} skin="#c99a78" reach={1 - out} armY={-250} sway={1.2 * Math.sin(t * 2 + 1)} />
          {/* the next rover, coming out of the mist down the row: the first frame again */}
          <Rover C={C} x={lerp(830, 700, ease(clamp01(t / L)))} y={lerp(760, 900, ease(clamp01(t / L)))} s={lerp(0.25, 0.55, ease(clamp01(t / L)))} spin={-t * 6}>
            <Table C={C} x={0} y={0} w={400} />
          </Rover>
        </g>,
      );
    }
  }
};

export default SolarLineFilm;
