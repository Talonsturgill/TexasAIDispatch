import React from 'react';
import type {FilmRenderProps} from '../../../modern/types';
import {PovHands} from '../../pov';
import {Txt, clamp01, ease, hash01, lerp, mix, pop, rgba, usePaint, type Paint} from '../2026-12-07/parts';

/**
 * report-lie-1224 (December 24th, 2026): "The lie in the report". Eight Hays County sheriff's deputies tried
 * Axon's Draft One for three months: plug in the body camera, the AI transcribes the audio, asks a few
 * questions and writes a draft report. A planted absurd sentence (a victim who gained superpowers, a
 * suspicious wizard) makes sure the deputy reads it. After the district attorney's office raised concerns,
 * Draft One was dropped. The stage acts the people (commissioner-pham, rep-wright) in the commissioners court.
 * This file draws the coded shots: car, draft, lie, sign, clock, dropped, blank.
 * Colour jobs: accent pink is the planted lie and nothing else. accent2 cyan is the machine's draft (the laptop
 * glow, the waveform, the transcript, the report text pouring in). The deputy's own words are paper and ink.
 * Flat v3: one fill and one shade per form, lit from screen left, ink line work. No machine has a face.
 * The deputy is seen only as her own gloved hands at the laptop (PovHands). Content sits between y 430 and 1250.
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
const svg = (children: React.ReactNode) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
    {children}
  </svg>
);

const usePal = (P: Paint) => {
  const p = P.p;
  return {
    p,
    night: p.sky,
    hill: mix(p.sky, p.ink, 0.45),
    hillFar: mix(p.sky, p.shade, 0.5),
    oak: mix(p.ink, p.sky, 0.25),
    road: mix(p.ground, p.ink, 0.2),
    dash: mix(p.ink, p.shade, 0.35),
    dashLt: mix(p.ink, p.shade, 0.6),
    screen: mix(p.sky, p.shade, 0.35),
    glow: p.accent2,
    glowDim: mix(p.accent2, p.sky, 0.45),
    glove: mix('#15171c', p.shade, 0.15),
    gloveLt: mix('#33363f', p.shade, 0.2),
    sleeve: mix('#26324a', p.shade, 0.2),
    sleeveDk: mix('#18202f', p.shade, 0.2),
    paper: p.paper,
    paperDk: mix(p.paper, p.shade, 0.18),
    note: mix('#efd77a', p.shade, 0.12),
  };
};
type Pal = ReturnType<typeof usePal>;

// ================================================================================== the night outside
/** Hays County Hill Country at night through the windshield: low limestone hills, live oaks, a two-lane road. */
const NightOut: React.FC<{C: Pal; t: number; horizon?: number; speed?: number; lights?: number}> = ({C, t, horizon = 560, speed = 0, lights = 0}) => {
  const p = C.p;
  const H = horizon;
  return (
    <g>
      <rect x={-B} y={-B} width={1080 + 2 * B} height={H + B + 40} fill={C.night} />
      {Array.from({length: 24}).map((_, i) => (
        <circle key={i} cx={hash01(i * 3.3) * 1080} cy={40 + hash01(i * 7.1) * (H - 200)} r={1.5 + hash01(i) * 2}
          fill={p.paper} opacity={0.35 + 0.3 * Math.sin(t * 2 + i)} />
      ))}
      <circle cx={820} cy={150} r={34} fill={mix(p.paper, p.sky, 0.2)} />
      <path d={`M${-B} ${H - 60} Q 200 ${H - 150} 420 ${H - 90} T 840 ${H - 120} T ${1080 + B} ${H - 70} L ${1080 + B} ${H + 40} L ${-B} ${H + 40} Z`} fill={C.hillFar} />
      <path d={`M${-B} ${H - 10} Q 160 ${H - 70} 360 ${H - 30} T 760 ${H - 50} T ${1080 + B} ${H - 20} L ${1080 + B} ${H + 40} L ${-B} ${H + 40} Z`} fill={C.hill} />
      {/* a limestone road cut either side of the lane, pale ledges stepping down */}
      {[-1, 1].map((sd) => (
        <g key={sd}>
          <path d={`M${540 + sd * 70} ${H - 12} L${540 + sd * 330} ${H - 40} L${540 + sd * 420} ${H + 30} L${540 + sd * 120} ${H + 10} Z`} fill={mix('#c9b994', C.night, 0.55)} />
          <path d={`M${540 + sd * 110} ${H - 4} L${540 + sd * 360} ${H - 22}`} stroke={mix('#e2d6b5', C.night, 0.5)} strokeWidth={4} />
          <path d={`M${540 + sd * 130} ${H + 6} L${540 + sd * 390} ${H - 2}`} stroke={mix('#e2d6b5', C.night, 0.6)} strokeWidth={3} />
        </g>
      ))}
      {/* live oaks: short leaning trunks under wide, low, lopsided crowns */}
      {[[50, 1.1, -6], [235, 0.8, 4], [870, 1.0, 5], [1010, 0.85, -4]].map(([x, k, lean], i) => (
        <g key={i} transform={`translate(${x} ${H - 18}) scale(${k})`}>
          <path d={`M-6 0 L${-3 + lean} -30 L${lean + 18} -46 M${lean - 2} -30 L${lean - 26} -44`} stroke={C.oak} strokeWidth={9} fill="none" strokeLinecap="round" />
          {[[-52, -50, 30, 16], [-20, -60, 36, 20], [18, -58, 40, 18], [50, -48, 30, 14], [0, -44, 62, 14]].map(([cx, cy, rx, ry], j) => (
            <ellipse key={j} cx={cx + lean} cy={cy} rx={rx} ry={ry} fill={C.oak} />
          ))}
        </g>
      ))}
      {/* junipers between them, dark narrow cones */}
      {[140, 300, 790, 950].map((x, i) => (
        <path key={i} d={`M${x} ${H - 22} l-14 0 l14 -${46 + (i % 2) * 14} l12 ${46 + (i % 2) * 14} Z`} fill={mix(C.oak, C.night, 0.3)} />
      ))}
      <path d={`M540 ${H - 10} L 300 ${H + 400} L 780 ${H + 400} Z`} fill={C.road} />
      {Array.from({length: 6}).map((_, i) => {
        const k = ((i / 6 + t * speed) % 1);
        const y = H + Math.pow(k, 2) * 400;
        return <rect key={i} x={540 - 2 - k * 6} y={y} width={4 + k * 12} height={8 + k * 40} fill={mix(p.paper, p.sky, 0.3)} opacity={0.8} />;
      })}
      {lights > 0 && <path d={`M540 ${H - 10} L 200 ${H + 400} L 880 ${H + 400} Z`} fill={rgba(p.paper, 0.18 * lights)} />}
    </g>
  );
};

/** The dashboard: the windshield's lower frame and the dash top. */
const Dash: React.FC<{C: Pal; top?: number}> = ({C, top = 1040}) => {
  const p = C.p;
  return (
    <g>
      <path d={`M${-B} ${top + 30} Q 540 ${top - 40} ${1080 + B} ${top + 30} L ${1080 + B} ${1920 + B} L ${-B} ${1920 + B} Z`} fill={C.dash} stroke={p.ink} strokeWidth={6} />
      <path d={`M${-B} ${top + 70} Q 540 ${top} ${1080 + B} ${top + 70}`} stroke={C.dashLt} strokeWidth={10} fill="none" />
    </g>
  );
};

// ================================================================================== the laptop and the page
type Line = {text: string; kind?: 'machine' | 'lie' | 'blank' | 'hand'; strike?: number; flare?: number; fill?: string};

/** A dash laptop on its mount. The screen shows `lines`, each typed up to `shown` lines (fractional = typing). */
const Laptop: React.FC<{C: Pal; P: Paint; x: number; y: number; w: number; h: number; lines: Line[]; shown: number;
  title?: string; page?: 'machine' | 'paper'; size?: number}> = ({C, P, x, y, w, h, lines, shown, title = 'INCIDENT REPORT', page = 'machine', size = 34}) => {
  const p = C.p;
  const bg = page === 'paper' ? C.paper : C.screen;
  const head = page === 'paper' ? p.ink : C.glow;
  const lh = size * 1.55;
  return (
    <g transform={`translate(${x} ${y})`}>
      {/* mount */}
      <rect x={-18} y={h / 2 + 60} width={36} height={260} fill={C.dashLt} stroke={p.ink} strokeWidth={5} />
      {/* keyboard deck */}
      <path d={`M${-w / 2 - 20} ${h / 2 + 14} L ${w / 2 + 20} ${h / 2 + 14} L ${w / 2 + 60} ${h / 2 + 90} L ${-w / 2 - 60} ${h / 2 + 90} Z`}
        fill={mix(p.ink, p.shade, 0.5)} stroke={p.ink} strokeWidth={5} />
      {Array.from({length: 3}).map((_, r) => (
        <path key={r} d={`M${-w / 2 + 10 - r * 14} ${h / 2 + 34 + r * 18} L ${w / 2 - 10 + r * 14} ${h / 2 + 34 + r * 18}`}
          stroke={mix(p.ink, p.shade, 0.75)} strokeWidth={8} strokeDasharray="30 8" />
      ))}
      {/* lid */}
      <rect x={-w / 2 - 22} y={-h / 2 - 22} width={w + 44} height={h + 44} rx={16} fill={mix(p.ink, p.shade, 0.3)} stroke={p.ink} strokeWidth={6} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={bg} />
      <rect x={-w / 2} y={-h / 2} width={w} height={64} fill={page === 'paper' ? C.paperDk : mix(C.screen, p.ink, 0.3)} />
      <Txt P={P} x={-w / 2 + 26} y={-h / 2 + 44} size={30} anchor="start" fill={head} spacing={4}>{title}</Txt>
      {lines.map((ln, i) => {
        const k = clamp01(shown - i);
        if (k <= 0) return null;
        const ly = -h / 2 + 64 + 36 + i * lh + size * 0.4;
        const lx = -w / 2 + 26;
        if (ln.kind === 'blank') {
          const filled = ln.fill ?? '';
          return (
            <g key={i}>
              <Txt P={P} x={lx} y={ly} size={size} anchor="start" body fill={page === 'paper' ? p.ink : C.glow} weight={500}>{ln.text}</Txt>
              <rect x={lx + ln.text.length * size * 0.5 + 10} y={ly - size * 0.85} width={w * 0.34} height={size * 1.1} rx={4}
                fill={filled ? rgba(p.paper, 0.9) : 'none'} stroke={page === 'paper' ? p.ink : C.glow} strokeWidth={3} strokeDasharray={filled ? undefined : '10 7'} />
              {filled && <Txt P={P} x={lx + ln.text.length * size * 0.5 + 22} y={ly} size={size} anchor="start" body fill={p.ink} weight={600}>{filled}</Txt>}
            </g>
          );
        }
        const n = Math.ceil(ln.text.length * k);
        const lie = ln.kind === 'lie';
        const flare = lie ? clamp01(ln.flare ?? 1) : 0;
        const col = lie ? mix(C.glow, p.accent, flare) : ln.kind === 'hand' ? p.ink : page === 'paper' ? p.ink : C.glow;
        const wpx = ln.text.length * size * 0.52;
        return (
          <g key={i}>
            {lie && flare > 0 && <rect x={lx - 10} y={ly - size * 0.95} width={wpx + 20} height={size * 1.35} rx={6} fill={rgba(p.accent, 0.22 * flare)} stroke={p.accent} strokeWidth={4 * flare} />}
            <Txt P={P} x={lx} y={ly} size={size} anchor="start" body fill={col} weight={lie ? 700 : 500}>{ln.text.slice(0, n)}</Txt>
            {(ln.strike ?? 0) > 0 && <path d={`M${lx - 8} ${ly - size * 0.32} L ${lx - 8 + (wpx + 16) * clamp01(ln.strike ?? 0)} ${ly - size * 0.32}`} stroke={p.ink} strokeWidth={8} strokeLinecap="round" />}
          </g>
        );
      })}
    </g>
  );
};

// ================================================================================== the deputy's gloved hands
/** The deputy's own hands at the laptop, from her seat: daily/pov.tsx draws the sleeves and gloves. */
const Gloves: React.FC<{C: Pal; left: number; right: number; top: number; bottom: number; tap?: number}> =
  ({C, left, right, top, bottom, tap = 0}) => (
    <PovHands grip={{left, right, top, bottom}} skin={C.glove} sleeve={C.sleeve} ink={C.p.ink} tap={tap} id="dep" />
  );

/** The body camera: a small black box with a round lens and a red standby light, docked or held. */
const BodyCam: React.FC<{C: Pal; x: number; y: number; s?: number; on?: number}> = ({C, x, y, s = 1, on = 0}) => {
  const p = C.p;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-52} y={-70} width={104} height={140} rx={14} fill={mix('#1b1d22', p.shade, 0.1)} stroke={p.ink} strokeWidth={5} />
      <circle cx={0} cy={-18} r={30} fill={mix(p.ink, p.shade, 0.5)} stroke={p.ink} strokeWidth={5} />
      <circle cx={-8} cy={-26} r={9} fill={mix(p.paper, p.shade, 0.5)} opacity={0.5} />
      <rect x={-30} y={30} width={60} height={14} rx={5} fill={mix(p.ink, C.glow, on * 0.8)} />
    </g>
  );
};

/** The body camera's dash dock: a cradle with a status strip that lights cyan when the camera clicks in. */
const Dock: React.FC<{C: Pal; x: number; y: number; on: number}> = ({C, x, y, on}) => {
  const p = C.p;
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={8} cy={92} rx={110} ry={14} fill={rgba(p.ink, 0.4)} />
      <path d="M-90 90 L-80 -10 L80 -10 L90 90 Z" fill={mix(p.ink, p.shade, 0.45)} stroke={p.ink} strokeWidth={5} />
      <rect x={-60} y={50} width={120} height={16} rx={6} fill={mix(p.ink, C.glow, on)} />
    </g>
  );
};

/** The patrol car's center console under the dash: a radio head with lit buttons and a light-bar switch panel. */
const Console: React.FC<{C: Pal; t: number}> = ({C, t}) => {
  const p = C.p;
  return (
    <g>
      <rect x={560} y={1300} width={420} height={330} rx={14} fill={mix(p.ink, p.shade, 0.5)} stroke={p.ink} strokeWidth={6} />
      <rect x={590} y={1330} width={360} height={80} rx={8} fill={mix(p.ink, p.sky, 0.3)} stroke={p.ink} strokeWidth={4} />
      <rect x={610} y={1350} width={160} height={40} rx={4} fill={rgba(C.glow, 0.5 + 0.2 * Math.sin(t * 3))} />
      {Array.from({length: 8}).map((_, i) => (
        <rect key={i} x={600 + (i % 4) * 88} y={1440 + Math.floor(i / 4) * 80} width={70} height={56} rx={8}
          fill={i === 2 ? mix('#b33a3a', p.shade, 0.3) : i === 5 ? mix('#3a62c4', p.shade, 0.3) : mix(p.ink, p.shade, 0.7)} stroke={p.ink} strokeWidth={4} />
      ))}
    </g>
  );
};

const REPORT: Line[] = [
  {text: 'Deputy arrived on scene.'},
  {text: 'Spoke with the victim.'},
  {text: 'Took a statement.'},
  {text: 'The victim gained superpowers', kind: 'lie'},
  {text: 'and was trying to find a suspicious wizard.', kind: 'lie'},
  {text: 'Location', kind: 'blank'},
];

// ================================================================================== the film
export const ReportLieFilm: React.FC<FilmRenderProps> = ({board, shot, shot_s}) => {
  const P = usePaint();
  const C = usePal(P);
  const p = C.p;
  const t = shot_s;
  const L = shot.duration_s;

  switch (shot.view) {
    // ------------------------------------------------------------ the cold open: a glove docks the camera, the draft pours, one line flares
    case 'car': {
      const click = 0.43;
      const camIn = ease(clamp01(t / click));
      const tLie = at(board, shot, 'lie', 0.42);
      // the planted rows slam onto the screen in the first half second and flare again on 'lie'
      const flare = Math.max(pop(clamp01((t - 0.1) / 0.35)) * clamp01(1.4 - t), clamp01((t - tLie + 0.15) / 0.35));
      // three plain rows are on the screen from frame 0, so the hook opens on a report, never an empty laptop
      const shown = lerp(3, 5, clamp01((t - 0.1) / 0.3));
      const push = 1 + 0.06 * ease(clamp01(t / L));
      const tip = clamp01((t - tLie - 0.9) / 0.6);
      const lines = REPORT.slice(0, 5).map((l, i) => (l.kind === 'lie' ? {...l, flare, text: i === 3 ? '? ? ? ? ? ? ? ? ? ? ? ?' : '? ? ? ? ? ? ? ? ? ? ? ? ? ? ?'} : l));
      return svg(
        <g transform={`translate(560 760) scale(${push}) translate(-560 -760)`}>
          <NightOut C={C} t={t} horizon={520} />
          {/* the lie reflected in the windshield, faint and pink */}
          <g opacity={0.35 * flare}>
            <rect x={160} y={150} width={760} height={60} rx={8} fill={rgba(p.accent, 0.3)} />
          </g>
          <Dash C={C} top={1040} />
          <Console C={C} t={t} />
          <Laptop C={C} P={P} x={540} y={860} w={880} h={500} lines={lines} shown={shown} size={37} title="HAYS COUNTY SHERIFF · INCIDENT REPORT" />
          <Dock C={C} x={300} y={1440} on={clamp01((t - click) / 0.2)} />
          <g transform={`translate(0 ${lerp(-300, 0, camIn)})`}>
            <BodyCam C={C} x={300} y={1400} s={1.25} on={clamp01((t - click) / 0.2)} />
          </g>
          <Gloves C={C} left={100} right={980} top={610} bottom={1190} tap={tip} />
        </g>,
      );
    }

    // ------------------------------------------------------------ the mechanism: audio in, the AI asks, a draft out
    case 'draft': {
      const dPush = lerp(1.1, 1.0, ease(clamp01(t / Math.max(0.5, at(board, shot, 'writes', 0.78)))));
      const tT = at(board, shot, 'transcribes', 0.25);
      const tQ = at(board, shot, 'asks', 0.5);
      const tW = at(board, shot, 'writes', 0.78);
      const s1 = clamp01(t / 0.35);
      const s2 = clamp01((t - tT) / 0.35);
      const s3 = clamp01((t - tW) / 0.35);
      const qs = ['INCIDENT TYPE', 'SEVERITY', 'ARREST MADE?'];
      const panel = (y: number, k: number, label: string, child: React.ReactNode) => (
        <g transform={`translate(0 ${lerp(60, 0, ease(k))})`} opacity={clamp01(k * 2)}>
          <rect x={90} y={y} width={900} height={250} rx={10} fill={C.paper} stroke={p.ink} strokeWidth={6} />
          <rect x={90} y={y} width={150} height={250} rx={10} fill={C.paperDk} stroke={p.ink} strokeWidth={6} />
          <Txt P={P} x={165} y={y + 140} size={34} spacing={3}>{label}</Txt>
          {child}
        </g>
      );
      return svg(
        <g transform={`translate(540 860) scale(${dPush}) translate(-540 -860)`}>
          <rect x={-B} y={-B} width={1080 + 2 * B} height={1920 + 2 * B} fill={mix(p.sky, p.ink, 0.2)} />
          <Txt P={P} x={540} y={470} size={40} fill={p.paper} spacing={5}>FIG. HOW A DRAFT GETS WRITTEN</Txt>
          {/* "Plug in the body camera": the camera drops into its dock below the figure, then the figure takes over */}
          <g opacity={1 - clamp01((t - tW + 0.2) / 0.3)}>
            <Dock C={C} x={540} y={1500} on={clamp01((t - 0.5) / 0.2)} />
            <g transform={`translate(0 ${lerp(-260, 0, ease(clamp01(t / 0.5)))})`}>
              <BodyCam C={C} x={540} y={1460} s={1.3} on={clamp01((t - 0.5) / 0.2)} />
            </g>
          </g>
          {panel(470, s1, 'IN', (
            <g>
              <BodyCam C={C} x={330} y={595} s={0.95} on={s1} />
              {Array.from({length: 26}).map((_, i) => {
                const a = 18 + 70 * Math.abs(Math.sin(i * 1.7 + t * 9)) * clamp01((t - 0.15) / 0.3);
                return <rect key={i} x={420 + i * 20} y={595 - a / 2} width={12} height={a} rx={6} fill={C.glow} />;
              })}
              <Txt P={P} x={680} y={700} size={30} body weight={600}>body camera audio</Txt>
            </g>
          ))}
          {panel(740, s2, 'AI', (
            <g>
              {[0, 1, 2].map((i) => (
                <rect key={i} x={290} y={780 + i * 34} width={lerp(0, 300 - i * 60, clamp01((t - tT - i * 0.12) / 0.4))} height={16} rx={8} fill={C.glowDim} />
              ))}
              {qs.map((q, i) => {
                const k = clamp01((t - tQ - i * 0.22) / 0.25);
                const tap = clamp01((t - tQ - i * 0.22 - 0.3) / 0.15);
                return (
                  <g key={q} transform={`translate(${640} ${790 + i * 64}) scale(${pop(k * 0.35)})`}>
                    <rect x={-20} y={-30} width={330} height={52} rx={6} fill={tap > 0 ? C.glow : C.paper} stroke={p.ink} strokeWidth={4} />
                    <Txt P={P} x={145} y={6} size={26} spacing={2}>{q}</Txt>
                  </g>
                );
              })}
            </g>
          ))}
          {panel(1260, s3, 'OUT', (
            <g>
              {[0, 1, 2, 3].map((i) => (
                <rect key={i} x={290} y={1300 + i * 40} width={lerp(0, [560, 500, 600, 220][i], clamp01((t - tW - i * 0.1) / 0.35))} height={18} rx={9}
                  fill={i === 3 ? 'none' : C.glow} stroke={i === 3 ? p.ink : 'none'} strokeWidth={3} strokeDasharray={i === 3 ? '10 7' : undefined} />
              ))}
              <Txt P={P} x={760} y={1480} size={28} body weight={600} opacity={s3}>a draft, with blanks</Txt>
            </g>
          ))}
        </g>,
      );
    }

    // ------------------------------------------------------------ the signature shot: from outside, the pink line on the glass, a fingertip lands
    case 'lie': {
      const land = clamp01((t - 0.35) / 0.5);
      const pulse = 0.85 + 0.15 * Math.sin(t * 10);
      return svg(
        <g>
          <rect x={-B} y={-B} width={1080 + 2 * B} height={1920 + 2 * B} fill={C.night} />
          {/* the patrol car seen from the hood: roof edge, windshield, light bar */}
          <rect x={60} y={300} width={960} height={70} rx={20} fill={mix(p.ink, p.shade, 0.4)} stroke={p.ink} strokeWidth={6} />
          <rect x={300} y={250} width={480} height={56} rx={12} fill={mix(p.ink, p.shade, 0.55)} stroke={p.ink} strokeWidth={5} />
          <rect x={320} y={262} width={200} height={32} rx={6} fill={mix('#3a62c4', p.shade, 0.35)} />
          <rect x={560} y={262} width={200} height={32} rx={6} fill={mix('#b33a3a', p.shade, 0.35)} />
          <path d="M80 370 L1000 370 L1060 1250 L20 1250 Z" fill={mix(C.screen, p.ink, 0.25)} stroke={p.ink} strokeWidth={8} />
          {/* inside: the glowing laptop and the deputy's dark shape */}
          <ellipse cx={330} cy={980} rx={150} ry={210} fill={mix(p.ink, p.sky, 0.08)} opacity={0.5} />
          <ellipse cx={330} cy={740} rx={80} ry={92} fill={mix(p.ink, p.sky, 0.15)} />
          <circle cx={300} cy={680} r={32} fill={mix(p.ink, p.sky, 0.15)} />
          <rect x={500} y={860} width={420} height={260} rx={10} fill={rgba(C.glow, 0.35)} />
          <rect x={-B} y={1250} width={1080 + 2 * B} height={10} fill={p.ink} />
          {/* the line, big on the glass */}
          <g transform={`translate(540 760) scale(${pulse * 1.12})`}>
            <rect x={-470} y={-90} width={940} height={180} rx={14} fill={p.paper} stroke={p.accent} strokeWidth={8} />
            <Txt P={P} x={0} y={-12} size={54} body fill={p.accent} weight={700}>trying to find a</Txt>
            <Txt P={P} x={0} y={62} size={66} body fill={p.accent} weight={800}>suspicious wizard</Txt>
          </g>
          <rect x={-B} y={1250} width={1080 + 2 * B} height={700} fill={mix(p.paper, p.shade, 0.55)} stroke={p.ink} strokeWidth={6} />
          <path d="M-40 1250 Q540 1330 1120 1250" fill="none" stroke={rgba(p.paper, 0.5)} strokeWidth={6} />
          <Txt P={P} x={540} y={1560} size={120} fill={p.ink} weight={800}>SHERIFF</Txt>
          <rect x={300} y={1610} width={480} height={14} rx={7} fill={p.ink} />
          {land >= 1 && <circle cx={700} cy={690} r={20 + 40 * clamp01((t - 0.85) / 0.4)} fill="none" stroke={p.accent} strokeWidth={5} opacity={1 - clamp01((t - 0.85) / 0.4)} />}
        </g>,
      );
    }

    // ------------------------------------------------------------ the human steps: strike the lie, fill the blank, sign
    case 'sign': {
      const tCut = at(board, shot, 'cut', 0.05);
      const tFill = at(board, shot, 'fill', 0.35);
      const tSign = at(board, shot, 'sign', 0.75);
      const strike = clamp01((t - tCut) / 0.45);
      const filled = t > tFill + 0.2;
      const sig = clamp01((t - tSign) / 0.6);
      const lines: Line[] = REPORT.map((l) => (l.kind === 'lie' ? {...l, flare: 1 - strike * 0.6, strike} : l.kind === 'blank' ? {...l, fill: filled ? 'Hays County' : ''} : l));
      return svg(
        <g>
          <rect x={-B} y={-B} width={1080 + 2 * B} height={1920 + 2 * B} fill={C.dash} />
          <Laptop C={C} P={P} x={540} y={720} w={880} h={560} lines={lines} shown={6} size={36} />
          {/* the signature line under the screen */}
          <rect x={140} y={1300} width={800} height={160} rx={8} fill={C.paper} stroke={p.ink} strokeWidth={5} />
          <Txt P={P} x={540} y={1345} size={30} spacing={3}>DEPUTY SIGNATURE</Txt>
          <path transform="translate(0 210)" d="M200 1205 C 260 1160 300 1230 350 1190 S 430 1170 470 1210 S 560 1180 600 1200 S 680 1190 720 1196"
            stroke={p.ink} strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray={900} strokeDashoffset={900 * (1 - sig)} />
          <Gloves C={C} left={100} right={980} top={440} bottom={1090} tap={strike > 0 && strike < 1 ? 1 : sig > 0 && sig < 1 ? 0.6 : 0} />
        </g>,
      );
    }

    // ------------------------------------------------------------ the number made physical: a wedge off the dash clock, then the road
    case 'clock': {
      const peel = ease(clamp01((t - 0.15) / 0.9));
      const go = clamp01((t - 1.3) / 1.2);
      const a0 = -Math.PI / 2;
      // the range, never a midpoint: 20 minutes solid, the slot drawn dashed out to 30 (c10)
      const a1 = a0 + Math.PI * 2 * (20 / 60);
      const a2 = a0 + Math.PI * 2 * (30 / 60);
      const r = 200;
      const wedge = `M0 0 L${Math.cos(a0) * r} ${Math.sin(a0) * r} A${r} ${r} 0 0 1 ${Math.cos(a1) * r} ${Math.sin(a1) * r} Z`;
      const slot = `M0 0 L${Math.cos(a0) * r} ${Math.sin(a0) * r} A${r} ${r} 0 0 1 ${Math.cos(a2) * r} ${Math.sin(a2) * r} Z`;
      return svg(
        <g>
          <NightOut C={C} t={t} horizon={520} speed={go * 1.4} lights={clamp01((t - 1.1) / 0.3)} />
          <Dash C={C} top={820} />
          <g transform="translate(540 1040)">
            <circle r={r + 30} fill={mix(p.ink, p.shade, 0.5)} stroke={p.ink} strokeWidth={8} />
            <circle r={r} fill={C.paper} stroke={p.ink} strokeWidth={6} />
            {Array.from({length: 12}).map((_, i) => {
              const a = (i / 12) * Math.PI * 2;
              return <path key={i} d={`M${Math.sin(a) * (r - 30)} ${-Math.cos(a) * (r - 30)} L${Math.sin(a) * (r - 8)} ${-Math.cos(a) * (r - 8)}`} stroke={p.ink} strokeWidth={8} />;
            })}
            {/* the wedge of time lifts off the face and flies toward the windshield */}
            <g transform={`translate(${peel * 120} ${-peel * 420}) rotate(${peel * 18}) scale(${1 - 0.35 * go})`}>
              <path d={wedge} fill={C.glow} stroke={p.ink} strokeWidth={6} />
            </g>
            <path d={slot} fill={rgba(C.glow, 0.45)} stroke={p.ink} strokeWidth={7} strokeDasharray="16 10" opacity={peel} />
            <path d={`M0 0 L0 ${-r + 50}`} stroke={p.ink} strokeWidth={12} strokeLinecap="round" />
            <path d={`M0 0 L${r - 80} 0`} stroke={p.ink} strokeWidth={14} strokeLinecap="round" transform={`rotate(${-90 + t * 12})`} />
            <circle r={16} fill={p.ink} />
          </g>
          {/* the wheel rim, lower left */}
          <path d="M-60 1700 A 520 520 0 0 1 420 1300" stroke={mix(p.ink, p.shade, 0.25)} strokeWidth={60} fill="none" />
        </g>,
      );
    }

    // ------------------------------------------------------------ the turn: DROPPED across the Draft One card
    case 'dropped': {
      const tD = at(board, shot, 'dropped', 0.55);
      const slam = clamp01((t - tD + 0.12) / 0.18);
      const shake = slam >= 1 ? 8 * Math.exp(-(t - tD) * 7) * Math.sin((t - tD) * 40) : 0;
      return svg(
        <g transform={`translate(${shake} 0)`}>
          <rect x={-B} y={-B} width={1080 + 2 * B} height={1920 + 2 * B} fill={mix(p.ground, p.shade, 0.3)} />
          <rect x={-B} y={420} width={1080 + 2 * B} height={1200} fill={mix('#6b4a32', p.shade, 0.35)} />
          {/* below: a plain notepad and pen, the way a report gets written by hand */}
          <g transform="translate(540 1400) rotate(3)">
            <rect x={-300} y={-120} width={600} height={260} rx={8} fill={C.paper} stroke={p.ink} strokeWidth={5} />
            {[0, 1, 2, 3].map((i) => <line key={i} x1={-260} x2={260} y1={-60 + i * 50} y2={-60 + i * 50} stroke={rgba(p.shade, 0.5)} strokeWidth={3} />)}
            <path d={`M-240 ${-72} q30 -18 60 0 t60 0 t60 0`} fill="none" stroke={p.ink} strokeWidth={4} strokeDasharray={`${260 * clamp01((t - tD) / 0.8)} 400`} />
            <rect x={120} y={-150} width={26} height={250} rx={8} fill={mix(p.ink, p.shade, 0.3)} transform="rotate(28 133 -25)" />
          </g>
          <g transform="translate(540 720) rotate(-2)">
            <ellipse cx={14} cy={170} rx={360} ry={20} fill={rgba(p.ink, 0.35)} />
            <rect x={-360} y={-160} width={720} height={320} rx={10} fill={C.paper} stroke={p.ink} strokeWidth={6} />
            <Txt P={P} x={0} y={-60} size={36} spacing={4} fill={mix(p.ink, p.shade, 0.3)}>AXON</Txt>
            <Txt P={P} x={0} y={20} size={72} spacing={2}>DRAFT ONE</Txt>
            <Txt P={P} x={0} y={90} size={30} body weight={600} fill={mix(p.ink, p.shade, 0.3)}>AI report writer</Txt>
            <g transform={`translate(0 ${lerp(-520, 150, slam)}) rotate(-8) scale(${(slam >= 1 ? 1 : 1.2) * 0.9})`} opacity={clamp01(slam * 3)}>
              <rect x={-330} y={-80} width={660} height={160} rx={10} fill={rgba(C.paper, 0.92)} stroke={p.ink} strokeWidth={14} />
              <Txt P={P} x={0} y={34} size={104} spacing={10}>DROPPED</Txt>
            </g>
          </g>
        </g>,
      );
    }

    // ------------------------------------------------------------ the button: a blank page, typed by hand, pull back to the wizard doodle
    case 'blank':
    default: {
      // a slow push toward the line she types, the whole page inside the frame for the whole move
      const sc = lerp(1.0, 1.05, ease(clamp01(t / L)));
      const ask = clamp01((t - Math.max(0.6, L - 1.5)) / 0.35);
      const typed = clamp01((t - 0.2) / 1.6);
      const tap = Math.sin(t * 26) > 0.4 ? 1 : 0;
      const hand: Line[] = [{text: 'Deputy narrative', kind: 'hand'}, {text: 'Arrived on scene at', kind: 'hand'}];
      return svg(
        <g transform={`translate(540 800) scale(${sc}) translate(-540 -800)`}>
          <NightOut C={C} t={t} horizon={520} />
          <Dash C={C} top={1040} />
          <Console C={C} t={t} />
          <Laptop C={C} P={P} x={540} y={770} w={860} h={500} lines={hand} shown={1 + typed} page="paper" title="INCIDENT REPORT" size={40} />
          <Dock C={C} x={250} y={1450} on={0} />
          {/* the sticky note on the dash with a pencil wizard: a pointed hat with a star and a stick figure */}
          <g transform={`translate(430 1390) rotate(-5) scale(${lerp(1.4, 1.75, ask)})`}>
            <rect x={-90} y={-90} width={180} height={180} fill={C.note} stroke={p.ink} strokeWidth={4} />
            <path d="M-22 10 L0 -62 L22 10 Z" fill="none" stroke={p.accent} strokeWidth={6} strokeLinejoin="round" />
            <path d="M-4 -34 l4 -8 l4 8 l-8 -5 l8 0 Z" fill={p.accent} />
            <circle cx={0} cy={24} r={13} fill="none" stroke={p.accent} strokeWidth={5} />
            <path d="M0 37 L0 66 M0 46 L-20 34 M0 46 L22 30 M0 66 L-14 84 M0 66 L14 84" stroke={p.accent} strokeWidth={5} strokeLinecap="round" />
          </g>
          <Gloves C={C} left={110} right={970} top={520} bottom={1110} tap={tap} />
          {/* the question the film leaves with the viewer */}
          <g opacity={ask} transform={`translate(540 ${lerp(470, 450, ask)})`}>
            <rect x={-430} y={-52} width={860} height={92} rx={46} fill={C.paper} stroke={p.ink} strokeWidth={5} />
            <Txt P={P} x={0} y={14} size={50} body weight={800} fill={p.ink}>Who writes the first draft?</Txt>
          </g>
        </g>,
      );
    }
  }
};

export default ReportLieFilm;
