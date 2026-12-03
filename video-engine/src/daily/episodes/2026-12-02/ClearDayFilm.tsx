import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {FilmRenderProps} from '../../../modern/types';
import {actionWindows, type DirectedScene} from '../../../lib/direction';
import type {FigureEmotion, FigurePose} from '../../../look/Figure';
import {FigureV3, SKIN_V3, HAIR_V3, figureHandsV3, personFromSpec, type FigureV3Props} from '../../../look3/FigureV3';
import {clamp01, mix, rgba} from '../../../look3/paint';
import {
  BoundJournal, CalendarPage, Desk, FigureBox, JournalPage, Laptop, Monitor, Phone, ResultRows, Room, Shadow, Slip, Speaker,
  Tape, Whiteboard, drive, ease, lerp, pop, usePaint, type TapeLine,
} from './parts';

/**
 * clear-day-1202 (December 2nd, 2026): "The figure called image". At UT Austin, doctoral candidate Jaxsen Day,
 * who has low vision, listens to his papers through a screen reader (c1, c3). Searching the library meant nose to
 * the glass and a top result in Korean by someone else (c8, c9). He trained ChatGPT, in a voice his mother named
 * Joan (c4), to find a paper through the library proxy and hand back a link (c6). His tool then described a figure
 * his screen reader had only ever called "image" (c16). UT is scaling the workflow into ClearDay (c17, c19); the
 * plan is inaccessible PDFs and whiteboard photos in, something a screen reader can use out (c20 to c22). It might
 * unsettle traditionalists (c33); Day wants AI to think with people (c32). A federal deadline lands in April 2027 (c23).
 *
 * LOOK V3. Art: receipt plate, mono type, fluorescent lab light, grain. Lead: the SPEECH TAPE, a thermal strip that
 * prints what the computer says. It has no face. Throughline: the FIGURE BOX in his paper, stamped IMAGE (s1), lit
 * part by part in marigold (s5), sketched dotted in the plan on the whiteboard (s6), lit on his screen with April
 * 2027 pinned beside its whiteboard copy (s8). The source never says what the figure showed, so the figure is generic
 * shapes and the description prints as unreadable marigold dashes.
 *
 * People are illustrative, new role ids for this story. No mobility aid is drawn: the source names none.
 * BANDS: faces between y 450 and 1220, the plate band (top left, y 250 to 400) and caption bar (y 1240 down) clear.
 */
const JAX = personFromSpec('doctoral-candidate-austin', {
  skin: SKIN_V3[2], hair: 'short', hairColor: HAIR_V3[2], top: 'tee', shirt: '#5b7393', pants: '#3b4252', trim: '#d9cfb8',
  face: {facialHair: 'stubble', glasses: 'none', age: 'none'}, body: {build: 'slim', posture: 'upright', height: 1.0},
});
const MGR = personFromSpec('accessibility-manager-ut', {
  skin: SKIN_V3[3], hair: 'long', hairColor: HAIR_V3[0], top: 'jacket', shirt: '#7a3b3b', pants: '#2f3a4a', trim: '#d9cfb8',
  face: {glasses: 'none', age: 'smile', facialHair: 'none'}, body: {build: 'broad', height: 0.96},
});
const FAC = personFromSpec('faculty-member-ut', {
  skin: SKIN_V3[6], hair: 'curly', hairColor: HAIR_V3[1], top: 'blazer', shirt: '#2f3e5c', pants: '#4a4a48', trim: '#e8e4da',
  face: {glasses: 'rect', age: 'greyTemples'}, body: {build: 'average', height: 1.06},
});
const STU = personFromSpec('student-ut', {
  skin: SKIN_V3[1], hair: 'short', hairColor: HAIR_V3[0], top: 'tee', shirt: '#6b6f4a', pants: '#2c3440', trim: '#c8d2da',
  face: {glasses: 'none', facialHair: 'none', age: 'none'}, body: {build: 'slim', height: 0.95},
});
const TRAD = personFromSpec('senior-faculty-traditionalist-ut', {
  skin: SKIN_V3[0], hair: 'short', hairColor: HAIR_V3[6], top: 'blazer', shirt: '#4a4b50', pants: '#3b4252', trim: '#b8a58a',
  face: {facialHair: 'beard', age: 'wrinkles', glasses: 'round'}, body: {build: 'heavy', height: 1.02},
});

const svg = (children: React.ReactNode) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>{children}</svg>
);

export const ClearDayFilm: React.FC<FilmRenderProps> = ({board, shot, time_s, shot_s}) => {
  const frame = useCurrentFrame();
  const P = usePaint();
  const {p, shd, voice} = P;
  const W = actionWindows(board.scenes as DirectedScene[]);
  const since = (id: string) => (W[id] ? time_s - W[id].start : -1e9);
  const beat = (s: number, before: FigurePose, after: FigurePose) =>
    s < 0 ? {pose: before} : {pose: after, fromPose: before, poseBlend: clamp01(s / 0.35)};
  const person = (who: Partial<FigureV3Props>, x: number, y: number, scale: number, pose: object, emotion: FigureEmotion,
    turn: number, extra: Partial<FigureV3Props> = {}, shadow = true) => (
    <g>
      {shadow && <Shadow P={P} x={x} y={y} w={200 * scale} />}
      <FigureV3 frame={frame} x={x} y={y} scale={scale} {...who} {...pose} emotion={emotion} turn={turn} {...extra} />
    </g>
  );

  /** THE SCREEN'S VIEW: we are the monitor. His face at the glass, the speaker and its tape in front of us. */
  const screenView = (o: {lean: number; scale: number; y: number; emotion: FigureEmotion; pose: FigurePose; tapeLines: TapeLine[];
    tapeLen: number; tapeX: number; tapeY: number; tapeRot?: number; glass?: React.ReactNode; win?: boolean; extra?: Partial<FigureV3Props>}) => (
    <g>
      <Room P={P} frame={frame} win={o.win === false ? null : {x: 60, y: 560, w: 260, h: 360}} />
      {person(JAX, 400, o.y, o.scale, {pose: o.pose}, o.emotion, 0.1, o.extra ?? {}, false)}
      <g transform={`translate(${o.tapeX} ${o.tapeY}) rotate(${o.tapeRot ?? 0}) scale(2)`}>
        <Tape P={P} x={0} y={0} len={o.tapeLen} lines={o.tapeLines} w={150} sway={0} frame={frame} curl={0} />
      </g>
      {o.glass}
      <path d="M0 0 L1080 0 L1080 1920 L0 1920 Z M44 44 L44 1876 L1036 1876 L1036 44 Z" fill={mix(p.ink, p.shade, 0.25)} fillRule="evenodd" />
      <rect x={44} y={44} width={992} height={1832} fill="none" stroke={p.ink} strokeWidth={6} />
    </g>
  );

  // THE THROUGHLINE: where the figure box has got to
  const lit = clamp01(since('s5-describe') / 2.2);
  const stampIn = clamp01((since('s1-box') + 0.0) / 0.3);
  // THE LEAD: what the tape has printed so far
  const described = Math.max(0, since('s5-describe'));
  const descLines: TapeLine[] = Array.from({length: Math.min(7, Math.floor(described / 0.3))}, () => ({dash: 1, c: 'new' as const}));

  switch (shot.view) {
    // ------------------------------------------------------------------ s1-a: seen from the screen, his face at the glass
    case 'behind-monitor': {
      const lean = ease(clamp01(shot_s / 3.2));
      const snapT = shot_s - 1.4;
      const snap = snapT > 0 ? Math.min(140, snapT * 420) : 0;
      const len = 170 + 50 * clamp01(shot_s / 1.2);
      return svg(<g>
        <Room P={P} frame={frame} win={null} />
        {/* his face, so close it fills the glass: head and shoulders only */}
        {person(JAX, 470, lerp(4300, 4420, lean), lerp(6.6, 7.2, lean), {pose: 'stand'}, shot_s > 1.0 ? 'worried' : 'thinking', 0.15, {}, false)}
        {/* the glass between us: a faint reflection band and smudge where his nose nearly touches */}
        <path d="M80 300 L260 300 L80 900 Z" fill="#ffffff" opacity={0.08} />
        <ellipse cx={520} cy={lerp(930, 900, lean)} rx={60} ry={30} fill="#ffffff" opacity={0.10 * lean} />
        {/* the IMAGE stub, big, feeding out of the speaker slot at the bottom right and snapping off */}
        <Speaker P={P} x={880} y={1220} s={1.2} talk={shot_s < 1.4 ? 0.5 + 0.5 * Math.sin(frame / 2) : 0} />
        <g transform={`translate(${880 + snap * 0.5} ${990 - len * 2 - snap * 0.6}) rotate(${snapT > 0 ? snapT * 30 : 0})`}>
          <g transform="scale(2)"><Tape P={P} x={0} y={0} len={len} lines={[{t: 'IMAGE', c: 'old'}]} w={150} sway={0} frame={frame} curl={0} /></g>
        </g>
        {snapT > 0 && snapT < 0.5 && [0, 1, 2].map((k) => (
          <path key={k} d={`M${740 + k * 50} ${860 - k * 20} l-30 -40`} stroke={p.ink} strokeWidth={8} strokeLinecap="round" opacity={1 - snapT * 2} />
        ))}
        <path d="M0 0 L1080 0 L1080 1920 L0 1920 Z M44 44 L44 1876 L1036 1876 L1036 44 Z" fill={mix(p.ink, p.shade, 0.25)} fillRule="evenodd" />
        <rect x={44} y={44} width={992} height={1832} fill="none" stroke={p.ink} strokeWidth={6} />
      </g>);
    }
    // ------------------------------------------------------------------ s1-b: the IMAGE stamp thuds onto the figure box
    case 'figure-box': {
      const b = since('s1-box');
      const shake = b > 0 && b < 0.2 ? Math.sin(frame * 3) * 10 : 0;
      return svg(<g>
        <Room P={P} frame={frame} win={null} />
        <g transform={`translate(${shake} 0)`}>
          <Monitor P={P} x={90} y={420} w={900} h={780} stand={false}>
            <JournalPage P={P} w={900} h={780} stamp={b < 0 ? 0 : pop(b, 0.25)} lit={0} />
          </Monitor>
        </g>
        {person(JAX, 960, 2380, 2.5, {pose: 'think'}, b > 0.1 ? 'worried' : 'thinking', -0.75, {}, false)}
      </g>);
    }
    // ------------------------------------------------------------------ s2-a: the lab, he pulls in to the desk
    case 'lab-wide': {
      const n = since('s2-name');
      const pull = ease(clamp01(n / 1.1));
      const tap = n > 1.1 && n < 1.6 ? Math.sin((n - 1.1) * 30) * 4 : 0;
      return svg(<g>
        <Room P={P} frame={frame} win={{x: 620, y: 360, w: 400, h: 500}} />
        {person(JAX, lerp(150, 270, pull), 2050, 2.3, beat(n - 1.0, 'stand', 'reach'), n > 1.2 ? 'happy' : 'neutral', 0.45)}
        <Desk P={P} y={1250} />
        <Monitor P={P} x={420} y={820} w={420} h={290}>
          <JournalPage P={P} w={420} h={290} stamp={1} />
        </Monitor>
        {/* the keyboard he taps awake */}
        <rect x={430} y={1192 + tap} width={300} height={36} rx={6} fill={mix(p.paper, p.shade, 0.35)} stroke={p.ink} strokeWidth={4} />
        <Speaker P={P} x={930} y={1228} s={0.7} talk={n > 1.3 ? 0.5 : 0} />
      </g>);
    }
    // ------------------------------------------------------------------ s2-b: from the doorway, the tape loops across the floor
    case 'doorway-tape': {
      const l = since('s2-listen');
      const run = clamp01((l + 0.4) / 1.6);
      const pts = [[860, 1110], [760, 1420], [520, 1500], [300, 1600], [180, 1760], [420, 1860]];
      const shown = Math.max(2, Math.ceil(run * pts.length));
      const d = pts.slice(0, shown).map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
      return svg(<g>
        <Room P={P} frame={frame} floorY={1380} win={{x: 380, y: 400, w: 320, h: 400}} />
        {/* two rows of lab desks */}
        <rect x={60} y={1150} width={330} height={30} fill={P.wood} stroke={p.ink} strokeWidth={4} />
        <rect x={80} y={1180} width={290} height={200} fill={shd(P.wood, 0.55)} />
        <Monitor P={P} x={120} y={980} w={200} h={140} stand={false}>
          <rect x={0} y={0} width={200} height={140} fill={mix(p.paper, p.shade, 0.2)} />
        </Monitor>
        {person(JAX, 640, 1500, 1.15, {pose: 'think'}, l > 0.2 ? 'thinking' : 'neutral', 0.55)}
        <rect x={560} y={1150} width={480} height={30} fill={P.wood} stroke={p.ink} strokeWidth={4} />
        <rect x={580} y={1180} width={440} height={200} fill={shd(P.wood, 0.55)} />
        <Monitor P={P} x={640} y={940} w={240} h={170} stand={false}>
          <JournalPage P={P} w={240} h={170} stamp={1} />
        </Monitor>
        <Speaker P={P} x={960} y={1146} s={0.5} talk={0.5 + 0.5 * Math.sin(frame / 3)} />
        {/* the tape, slate words, loops off the desk and along the floor */}
        <path d={d} stroke={p.ink} strokeWidth={54} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        <path d={d} stroke={mix(p.paper, '#ffffff', 0.4)} strokeWidth={44} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        <path d={d} stroke={p.accent2} strokeWidth={12} strokeDasharray="30 22" fill="none" strokeDashoffset={-frame * 4} />
        {/* we stand in the doorway: its frame on both edges */}
        <rect x={-10} y={-10} width={70} height={1940} fill={mix(p.paper, p.shade, 0.3)} stroke={p.ink} strokeWidth={6} />
        <rect x={1020} y={-10} width={70} height={1940} fill={shd(mix(p.paper, p.shade, 0.3), 0.3)} stroke={p.ink} strokeWidth={6} />
      </g>);
    }
    // ------------------------------------------------------------------ s3-a: nose to the glass, the rows swap under him
    case 'nose-glass': {
      const s = since('s3-shuffle');
      const lean = ease(clamp01((s + 0.3) / 1.2));
      return svg(<g>
        <Room P={P} frame={frame} win={null} />
        <Monitor P={P} x={30} y={440} w={560} h={760} stand={false}>
          <ResultRows P={P} w={560} h={760} shuffle={s} frame={frame} />
        </Monitor>
        {person(JAX, lerp(960, 880, lean), 3180, 4.6, {pose: 'stand'}, s > 0.6 ? 'worried' : 'thinking', -0.5, {}, false)}
      </g>);
    }
    // ------------------------------------------------------------------ s3-b: the Korean row clicks into first place
    case 'korean-result': {
      const k = since('s3-korean');
      const kk = k < -0.1 ? 0 : ease(clamp01((k + 0.1) / 0.25));
      return svg(<g>
        <Room P={P} frame={frame} win={null} />
        <Monitor P={P} x={60} y={430} w={960} h={800} stand={false}>
          <ResultRows P={P} w={960} h={800} shuffle={1.2 + Math.max(0, since('s3-shuffle'))} korean={kk} frame={frame} />
          {k > 0.2 && <rect x={30} y={800 / 6.4 * 1.1 - 8} width={900} height={800 / 6.4 * 0.82 + 16} fill="none" stroke={p.accent2}
            strokeWidth={8} opacity={clamp01((k - 0.2) * 4)} />}
        </Monitor>
        {person(JAX, 960, 2420, 2.45, {pose: 'crossed'}, k > 0.2 ? 'smug' : 'thinking', -0.4, {}, false)}
      </g>);
    }
    // ------------------------------------------------------------------ s4-a: he speaks to the desk speaker, it prints JOAN
    case 'speaker-profile': {
      const j = since('s4-joan');
      const feed = clamp01((j - 0.6) / 1.2);
      // low on the desk: the speaker big in front, Jaxsen leaning in from the left, a bookshelf behind
      return svg(<g>
        <Room P={P} frame={frame} win={null} />
        {Array.from({length: 4}, (_, r) => (
          <g key={r}>
            <rect x={560} y={300 + r * 190} width={480} height={16} fill={P.wood} stroke={p.ink} strokeWidth={3} />
            {Array.from({length: 9}, (_, k) => <rect key={k} x={580 + k * 50} y={300 + r * 190 - 120 + (k % 3) * 12} width={36} height={120 - (k % 3) * 12}
              fill={[p.accent2, mix(p.paper, p.shade, 0.3), mix(P.wood, p.ink, 0.3)][(k + r) % 3]} stroke={p.ink} strokeWidth={2} />)}
          </g>
        ))}
        {person(JAX, 250, 2050, 2.25, beat(j - 0.3, 'think', 'shrug'), j > 0.8 ? 'happy' : 'thinking', 0.75)}
        <Desk P={P} y={1300} />
        <Speaker P={P} x={760} y={1290} s={1.7} talk={j > 0 && j < 1.6 ? 0.5 + 0.5 * Math.sin(frame / 2) : 0.1} />
        <Tape P={P} x={760} y={930 - 340 * feed} len={30 + 340 * feed} lines={[{t: 'JOAN', c: 'new'}, {dash: 1, c: 'new'}, {dash: 1, c: 'new'}]}
          w={200} sway={0} frame={frame} curl={0} />
      </g>);
    }
    // ------------------------------------------------------------------ s4-b: MECHANISM, how a paper reaches him (wall view)
    case 'mech-proxy': {
      const a = since('s4-ask'), r = since('s4-proxy');
      const slipY = lerp(420, 590, ease(clamp01(a / 0.5)));
      const sortK = clamp01((r + 0.2) / 0.6);
      const gate = r > 0.6 ? pop(r - 0.6, 0.25) : 0;
      const riseY = lerp(1000, 900, ease(clamp01((r - 0.3) / 0.5)));
      const step = (n: number, label: string, y: number, on: number) => (
        <g opacity={0.35 + 0.65 * on}>
          <rect x={60} y={y - 38} width={60} height={60} fill={on > 0.5 ? p.accent : p.paper} stroke={p.ink} strokeWidth={5} />
          <path d={`M76 ${y - 8} l10 12 l20 -24`} stroke={p.ink} strokeWidth={6} fill="none" opacity={on > 0.5 ? 1 : 0} data-step={n} />
          <text x={140} y={y + 6} fontFamily={voice.display} fontWeight={800} fontSize={38} fill={p.ink} letterSpacing={2}>{label}</text>
        </g>
      );
      return svg(<g>
        <text x={60} y={470} textAnchor="start" fontFamily={voice.body} fontWeight={700} fontSize={30} fill={shd(p.ink, 0.2)} letterSpacing={3}>
          FIG. HOW A PAPER REACHES HIM</text>
        {step(1, 'ASK', 560, a > 0 ? 1 : 0)}
        {step(2, 'FINDS AND ROUTES', 800, r > 0 ? 1 : 0)}
        {step(3, 'LINK BACK', 1180, r > 1.4 ? 1 : 0)}
        {/* step 1: the request slip drops into the first tray */}
        <rect x={600} y={630} width={380} height={30} fill={P.wood} stroke={p.ink} strokeWidth={4} />
        {a > 0 && <Slip P={P} x={790} y={slipY} w={340} h={110} rot={-3} lines={['FIND PAPER', 'BY TITLE']} />}
        {/* step 2: the rows sort themselves, the Korean row drops out, the right paper rises */}
        {[0, 1, 2, 3].map((i) => {
          const korean = i === 1;
          const y0 = 860 + [2, 0, 3, 1][i] * 52, y1 = 860 + i * 52;
          const y = korean ? lerp(y0, 1320, sortK) : lerp(y0, y1, sortK);
          return <g key={i} opacity={korean ? 1 - sortK * 0.8 : 1}>
            <rect x={140} y={y} width={380} height={42} fill={korean ? mix(p.accent2, p.paper, 0.5) : mix(p.paper, p.shade, 0.15)} stroke={p.ink} strokeWidth={3} />
            <rect x={160} y={y + 14} width={korean ? 120 : 200 + i * 30} height={14} rx={7} fill={p.accent2} />
          </g>;
        })}
        {/* the right paper rises out of the list toward the proxy gate */}
        {r > 0.3 && <Slip P={P} x={lerp(330, 640, ease(clamp01((r - 0.3) / 0.6)))} y={riseY} w={300} h={100} lines={['THE PAPER']}
          stamp="PROXY" stampOn={gate} />}
        {/* the library proxy gate: two posts and a bar that clamps down */}
        <rect x={800} y={760} width={30} height={260} fill={mix(p.ink, p.shade, 0.3)} stroke={p.ink} strokeWidth={4} />
        <rect x={930} y={760} width={30} height={260} fill={shd(mix(p.ink, p.shade, 0.3), 0.3)} stroke={p.ink} strokeWidth={4} />
        <rect x={790} y={lerp(740, 820, gate > 0 ? Math.min(1, gate) : 0)} width={180} height={34} fill={p.ink} />
        <text x={880} y={1060} textAnchor="middle" fontFamily={voice.body} fontWeight={700} fontSize={26} fill={p.ink}>LIBRARY PROXY</text>
        {/* step 3: the stamped paper drops out of the gate and comes back as a marigold sign-in slip in the last slot */}
        <rect x={600} y={1110} width={380} height={110} fill="none" stroke={p.ink} strokeWidth={4} strokeDasharray="14 10" />
        {r > 1.1 && <Slip P={P} x={790} y={lerp(900, 1165, ease(clamp01((r - 1.1) / 0.45)))} w={360} h={104} rot={lerp(6, -2, ease(clamp01((r - 1.1) / 0.45)))}
          lines={['SIGN IN', '> LINK']} fill={mix(p.accent, p.paper, 0.15)} />}
      </g>);
    }
    // ------------------------------------------------------------------ s4-c: the marigold link slip slides into his hand
    case 'link-slip': {
      const l = since('s4-link');
      const slide = l < 0 ? 0 : ease(clamp01(l / 0.6));
      return svg(<g>
        <Room P={P} frame={frame} win={{x: 640, y: 420, w: 360, h: 360}} />
        {person(JAX, 330, 1960, 2.0, beat(l - 0.4, 'stand', 'reach'), l > 0.5 ? 'excited' : 'happy', 0.5)}
        <Desk P={P} y={1240} />
        <Speaker P={P} x={900} y={1228} s={0.8} talk={l > 0 && l < 0.5 ? 1 : 0} />
        <Slip P={P} x={lerp(880, 560, slide)} y={lerp(1060, 1170, slide)} w={320} h={120} rot={lerp(8, -4, slide)}
          lines={['SIGN IN', '> LINK']} fill={mix(p.accent, p.paper, 0.15)} color={p.ink} />
      </g>);
    }
    // ------------------------------------------------------------------ s5-a: SIGNATURE, the tape runs on in marigold as the figure lights
    case 'tape-runs': {
      const parts = [{x: 0.1, y: 0.18, w: 0.3, h: 0.26}, {x: 0.58, y: 0.14, w: 0.3, h: 0.3},
        {x: 0.12, y: 0.6, w: 0.28, h: 0.28}, {x: 0.56, y: 0.58, w: 0.34, h: 0.3}];
      const fx = 70, fy = 430, fw = 640, fh = 520;
      const tx = 870, ty = 560;
      const named = lit * 4;
      return svg(<g>
        <Room P={P} frame={frame} win={null} />
        <Monitor P={P} x={40} y={400} w={700} h={580} stand={false}>
          <rect x={0} y={0} width={700} height={580} fill={p.paper} />
          <FigureBox P={P} x={fx - 40} y={fy - 400} w={fw} h={fh} stamp={1} lit={lit} />
        </Monitor>
        <Speaker P={P} x={tx} y={ty} s={0.7} talk={0.5 + 0.5 * Math.sin(frame / 2)} />
        <Tape P={P} x={tx} y={ty - 140} len={140 + 4 * 92} lines={[{t: 'IMAGE', c: 'old'}, ...Array.from({length: Math.min(4, Math.ceil(named)) * 2},
          () => ({dash: 1, c: 'new' as const}))]} w={170} sway={0} frame={frame} curl={0} />
        {/* the leader lines: each described line runs to the part it names, which lights as it lands */}
        {parts.map((r, i) => {
          const on = clamp01(named - i);
          if (on <= 0) return null;
          const lx = tx - 85, ly = ty - 140 + 40 + (1 + i * 2) * 46 - 8;
          const bx = 40 + fx - 40 + (r.x + r.w) * fw, by = 400 + fy - 400 + (r.y + r.h / 2) * fh;
          const ex = lerp(lx, bx, ease(on)), ey = lerp(ly, by, ease(on));
          return <g key={i}>
            <path d={`M${lx} ${ly} L${ex} ${ey}`} stroke={p.accent} strokeWidth={6} strokeDasharray="12 8" />
            <circle cx={ex} cy={ey} r={10} fill={p.accent} stroke={p.ink} strokeWidth={3} />
          </g>;
        })}
        {person(JAX, 560, 2380, 2.5, beat(lit - 0.6, 'stand', 'cheer'), lit > 0.6 ? 'excited' : lit > 0.1 ? 'surprised' : 'thinking', -0.15, {}, false)}
      </g>);
    }
    // ------------------------------------------------------------------ s5-b: he sits back from the glass, a slow grin
    case 'sit-back': {
      const s = since('s5-sitback');
      const back = ease(clamp01(s / 0.8));
      const tl: TapeLine[] = [{t: 'IMAGE', c: 'old'}, ...Array.from({length: 8}, () => ({dash: 1, c: 'new' as const}))];
      return svg(screenView({lean: back, scale: lerp(3.9, 3.0, back), y: lerp(2900, 2560, back), emotion: s > 0.25 ? 'excited' : 'surprised',
        pose: 'stand', tapeLines: tl, tapeLen: 520, tapeX: 890, tapeY: 600, tapeRot: -4,
}));
    }
    // ------------------------------------------------------------------ s6-a: from above the studio table, CLEARDAY stamped
    case 'studio-table': {
      const s = since('s6-studio');
      const slap = drive(s - 0.1);
      const stamp = s > 0.9 ? pop(s - 0.9, 0.25) : 0;
      return svg(<g>
        <Room P={P} frame={frame} win={{x: 680, y: 300, w: 300, h: 300}} tubes={2} kind="studio" />
        {person(MGR, 540, 1560, 1.6, s > 0.8 ? beat(s - 0.8, 'reach', 'raise') : beat(s - 0.05, 'stand', 'reach'), stamp > 0.5 ? 'proud' : 'determined', 0.05, {}, false)}
        {/* the table top, seen from high, filling the lower frame */}
        <path d="M-40 1040 L1120 1040 L1120 1960 L-40 1960 Z" fill={P.wood} stroke={p.ink} strokeWidth={6} />
        <path d="M720 1040 L1120 1040 L1120 1960 L800 1960 Z" fill={shd(P.wood, 0.22)} />
        {/* other workflow cards already on the board */}
        <Slip P={P} x={180} y={1160} w={230} h={140} rot={-8} lines={['NOTES']} />
        <Slip P={P} x={920} y={1170} w={230} h={140} rot={7} lines={['DRAFT']} />
        <g transform={`translate(0 ${(1 - slap) * -260})`}>
          <Slip P={P} x={540} y={1150} w={460} h={190} rot={-2} lines={["DAY'S", 'WORKFLOW']} stamp="CLEARDAY" stampOn={stamp} />
        </g>
      </g>);
    }
    // ------------------------------------------------------------------ s6-b: the plan sketched dotted on the whiteboard
    case 'whiteboard-plan': {
      const s = since('s6-in');
      const draw = clamp01(s / 2.4);
      const flash = s > 0.1 && s < 0.35 ? 1 - (s - 0.1) / 0.25 : 0;
      return svg(<g>
        <Room P={P} frame={frame} win={null} kind="studio" />
        <Whiteboard P={P} x={70} y={440} w={940} h={760} crowd={0.45} />
        {/* the plan, in dotted marker: a PDF and a phone photo arrow into a tray, Jaxsen's figure box among them */}
        <g opacity={clamp01(draw * 3)}>
          <rect x={100} y={830} width={140} height={190} fill="none" stroke={p.ink} strokeWidth={6} strokeDasharray="14 12" />
          <text x={170} y={940} textAnchor="middle" fontFamily={voice.display} fontWeight={800} fontSize={40} fill={p.ink}>PDF</text>
        </g>
        <g opacity={clamp01(draw * 3 - 0.6)}><Phone P={P} x={310} y={930} s={0.8} rot={-6} flash={flash} /></g>
        <g opacity={clamp01(draw * 3 - 1.2)}><FigureBox P={P} x={400} y={840} w={180} h={160} dotted /></g>
        <path d={`M595 925 L${lerp(595, 650, clamp01(draw * 2 - 0.8))} 925`} stroke={p.accent} strokeWidth={8} strokeDasharray="16 12" />
        <g opacity={clamp01(draw * 2 - 1)}>
          <rect x={660} y={860} width={160} height={130} fill="none" stroke={p.accent} strokeWidth={7} strokeDasharray="16 12" />
          <text x={740} y={940} textAnchor="middle" fontFamily={voice.display} fontWeight={800} fontSize={30} fill={p.accent}>CLEARDAY</text>
        </g>
        <text x={540} y={1120} textAnchor="middle" fontFamily={voice.body} fontWeight={700} fontSize={34} fill={p.ink} letterSpacing={3}
          opacity={clamp01(draw * 2 - 1.2)}>THE PLAN</text>
        {person(FAC, 990, 1960, 1.95, beat(s, 'stand', 'point'), s > 0.4 ? 'thinking' : 'neutral', -0.55)}
      </g>);
    }
    // ------------------------------------------------------------------ s6-c: a student pulls the dotted marigold mock tape
    case 'student-tape': {
      const o = since('s6-out');
      const pull = ease(clamp01((o + 0.3) / 1.2));
      return svg(<g>
        <Room P={P} frame={frame} win={{x: 80, y: 380, w: 380, h: 420}} kind="studio" />
        {person(STU, 760, 1940, 2.0, beat(o, 'stand', 'reach'), o > 0.4 ? 'surprised' : 'thinking', -0.5)}
        <Desk P={P} y={1240} />
        <Laptop P={P} x={330} y={1220} s={1.0} />
        <g opacity={0.95}>
          <Tape P={P} x={lerp(380, 560, pull)} y={1040} len={lerp(120, 480, pull)} lines={[{dash: 1, c: 'new'}, {dash: 1, c: 'new'}, {dash: 1, c: 'new'},
            {dash: 1, c: 'new'}, {dash: 1, c: 'new'}, {dash: 1, c: 'new'}, {dash: 1, c: 'new'}]} w={160} sway={20} frame={frame} />
        </g>
        <text x={560} y={1010} textAnchor="middle" fontFamily={voice.body} fontWeight={700} fontSize={26} fill={p.accent} opacity={pull}>MOCK UP</text>
      </g>);
    }
    // ------------------------------------------------------------------ s7-a: the journal slaps down on the summary
    case 'traditionalist': {
      const s = since('s7-balk');
      const d = drive(s - 0.15);
      const shake = s > 0.35 && s < 0.55 ? Math.sin(frame * 3) * 6 : 0;
      return svg(<g transform={`translate(0 ${shake})`}>
        <Room P={P} frame={frame} win={null} tubes={2} kind="hall" />
        <Whiteboard P={P} x={600} y={420} w={420} h={420} crowd={1} />
        {person(TRAD, 380, 1960, 2.0, beat(s - 0.1, 'raise', 'reach'), s > 0.3 ? 'angry' : 'smug', 0.45)}
        <Desk P={P} y={1250} />
        <Slip P={P} x={700} y={1190} w={300} h={140} rot={4} lines={['AI SUMMARY', 'SHORT']} />
        <g transform={`translate(${s > 0.8 ? ease(clamp01((s - 0.8) / 0.8)) * 60 : 0} ${(1 - d) * -320})`}><BoundJournal P={P} x={700} y={1170} s={1.2} rot={-3} /></g>
      </g>);
    }
    // ------------------------------------------------------------------ s7-b: he circles THINK WITH on the tape
    case 'think-with': {
      const s = since('s7-with');
      const circ = clamp01((s - 0.4) / 0.8);
      const jx = 230, jy = 2350, js = 2.6, turn = 0.55;
      const hand = figureHandsV3('raise', {body: JAX.body, face: JAX.face, turn, dir: 1}).r;
      const hx = jx + hand.x * js, hy = jy + hand.y * js;
      return svg(<g>
        <Room P={P} frame={frame} win={null} kind="hall" />
        {person(JAX, jx, jy, js, {pose: 'raise'}, s > 0.6 ? 'determined' : 'happy', turn)}
        <g transform={`translate(${hx} ${hy}) rotate(${Math.sin(frame / 14) * 1.5})`}>
          <Tape P={P} x={330} y={-30} len={760} lines={[{t: 'THINK', c: 'ink'}, {t: 'WITH', c: 'ink'}, {t: 'PEOPLE', c: 'ink'}, {dash: 1, c: 'new'},
            {dash: 1, c: 'new'}, {dash: 1, c: 'new'}, {dash: 1, c: 'new'}]} w={240} sway={0} frame={frame} curl={0.6} />
          {/* his fingers pinch the top of the strip */}
          <rect x={0} y={-36} width={220} height={16} rx={8} fill={mix(p.paper, "#ffffff", 0.4)} stroke={p.ink} strokeWidth={4} /><rect x={-20} y={-44} width={44} height={30} rx={12} fill={JAX.skin ?? '#c98c5e'} stroke={p.ink} strokeWidth={4} />
          {circ > 0 && <ellipse cx={340} cy={40} rx={160} ry={84} fill="none" stroke={p.accent} strokeWidth={11} pathLength={100}
            strokeDasharray="100 100" strokeDashoffset={100 - 102 * circ} transform="rotate(-6 340 40)" />}
        </g>
      </g>);
    }
    // ------------------------------------------------------------------ s8-a: April 2027 pinned beside the dotted figure
    case 'deadline-wall': {
      const s = since('s8-deadline');
      const pin = drive(s - 1.6);
      const tap = s > 2.4 && s < 3.4 ? Math.max(0, Math.sin((s - 2.4) * Math.PI * 4)) : 0;
      const push = 1 + 0.06 * ease(clamp01(shot_s / 4));
      return svg(<g transform={`translate(540 900) scale(${push}) translate(-540 -900)`}>
        <rect x={-40} y={-40} width={1160} height={2000} fill={mix(P.wall, p.accent2, 0.14)} />
        <Whiteboard P={P} x={30} y={440} w={1020} h={800} crowd={0} />
        <FigureBox P={P} x={90} y={560} w={480} h={420} dotted />
        <text x={330} y={1050} textAnchor="middle" fontFamily={voice.body} fontWeight={700} fontSize={34} fill={p.ink} letterSpacing={3}>THE PLAN</text>
        <g transform={`translate(${tap * -10 + (1 - clamp01(pin)) * 420} ${(1 - pin) * 120})`}><CalendarPage P={P} x={800} y={600} s={1.5} rot={4 + (1 - clamp01(pin)) * 14} pin={clamp01(pin)} /></g>
        {person(FAC, 930, 2700, 2.9, beat(s - 1.4, 'stand', 'reach'), s > 0.5 ? 'determined' : 'neutral', -0.6, {}, false)}
      </g>);
    }
    // ------------------------------------------------------------------ s8-b: one marigold tape runs from his screen to the board
    case 'tape-across':
    default: {
      const b = since('s8-button');
      const settle = ease(clamp01((b + 0.3) / 1.2));
      const tp = `M0 0 C 40 -60, ${lerp(120, 220, settle)} -40, ${lerp(160, 340, settle)} ${lerp(90, 150, settle)}`;
      // the ending: he sits back, front on, the marigold tape spooling into his lap; the lit screen at the left,
      // the plan and April 2027 on the board behind him
      return svg(<g>
        <Room P={P} frame={frame} win={null} kind="studio" />
        <Whiteboard P={P} x={560} y={430} w={440} h={400} crowd={0} />
        <FigureBox P={P} x={600} y={480} w={200} h={170} dotted />
        <CalendarPage P={P} x={900} y={500} s={0.55} rot={4} />
        {person(JAX, 600, lerp(2130, 2090, settle), 2.2, beat(b, 'think', 'hips'), b > 0.4 ? 'happy' : 'proud', -0.2)}
        <Monitor P={P} x={40} y={700} w={380} h={300} stand={false}>
          <JournalPage P={P} w={380} h={300} stamp={1} lit={1} />
        </Monitor>
        <Desk P={P} y={1580} />
        <Speaker P={P} x={190} y={1570} s={0.75} talk={0.4} />
        <g transform="translate(190 1410)">
          <path d={tp} stroke={p.ink} strokeWidth={46} fill="none" strokeLinecap="round" />
          <path d={tp} stroke={mix(p.accent, p.paper, 0.1)} strokeWidth={36} fill="none" strokeLinecap="round" />
          <path d={tp} stroke={mix(p.accent, p.ink, 0.35)} strokeWidth={8} strokeDasharray="22 18" fill="none" />
        </g>
      </g>);
    }
  }
};
