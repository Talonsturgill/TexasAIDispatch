import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {FilmRenderProps} from '../../../modern/types';
import {actionWindows, type DirectedScene} from '../../../lib/direction';
import type {FigureEmotion, FigurePose} from '../../../look/Figure';
import {FigureV3, SKIN_V3, HAIR_V3, figureHandsV3, personFromSpec, type FigureV3Props} from '../../../look3/FigureV3';
import {
  Building, Calendar, Clipboard, Lift, PalletJack, PalletLoad, RackFace, ScanMast, Shadow, Tablet, Tag, Txt, type Paint,
  clamp01, drive, ease, hash01, jolt, lerp, mix, platformY, pop, rgba, svg, usePaint,
} from './parts';

/**
 * rack-count-1207 (December 7th, 2026): "Twenty-five times what". Expeditors runs a warehouse in Dallas (c2,
 * c17) where Dane's AiR robot reads racks up to 38 feet (c7). Dane calls hand counts slow and inconsistent
 * (c14) and pitches a daily count (c5). The robot is listed at 14.1 ft (c13) and steers around people (c15).
 * Camera, lidar and RFID feed an onboard AI that checks each slot against the warehouse system (c6, c3) and
 * flags exceptions for operator review (c8). Dane's release says Expeditors got 25x more efficient at
 * reconciliation (c4), with no baseline or method given (c20).
 *
 * LOOK V3. Art: tag plate, grotesk type, fluorescent light, paper texture. Accent crimson is the robot's call,
 * a slot flagged for review. accent2 teal is "known". Lead: THE SCAN MAST, a plain column with readers stepped
 * up one side and a light bar that climbs; it has no face. Throughline: the paper tag on slot 4C, pencil (s1),
 * teal (s4), crimson EMPTY BIN (s5), teal again when the lead fills the bin (s8). People are illustrative new
 * role ids. BANDS: plate band (top left, y 250 to 400), hook band in the first 3.4 s, caption bar (y 1240 down).
 */
const OKORO = personFromSpec('inventory-lead-okoro', {
  skin: SKIN_V3[6], hair: 'afro', hairColor: HAIR_V3[0], hat: 'cap', hatColor: '#3b4a5c',
  top: 'hivis', shirt: '#cfd23e', pants: '#2f3a4a', trim: '#e8e4da',
  face: {age: 'smile', facialHair: 'none', glasses: 'none'}, body: {build: 'broad', posture: 'upright', height: 0.97},
});
const VILLARREAL = personFromSpec('picker-villarreal', {
  skin: SKIN_V3[3], hair: 'short', hairColor: HAIR_V3[1], hat: 'cap', hatColor: '#7a3b3b',
  top: 'hivis', shirt: '#d8a03a', pants: '#3b4252', trim: '#e8e4da',
  face: {age: 'none', facialHair: 'stubble', glasses: 'none'}, body: {build: 'slim', posture: 'lean', height: 1.03},
});
const NGUYEN = personFromSpec('receiving-clerk-nguyen', {
  skin: SKIN_V3[1], hair: 'short', hairColor: HAIR_V3[6], hat: 'none',
  top: 'hivis', shirt: '#cfd23e', pants: '#55524a', trim: '#8a5a6a',
  face: {age: 'wrinkles', facialHair: 'none', glasses: 'round'}, body: {build: 'average', posture: 'upright', height: 0.9},
});

/** an aisle seen down its length: rack sides as receding faces, beams converging on the vanishing point */
const Aisle: React.FC<{P: Paint; vx?: number; vy?: number; levels?: number}> = ({P, vx = 540, vy = 820, levels = 6}) => {
  const {p, shd, upright, beam, kraft} = P;
  const side = (dir: 1 | -1) => {
    const xNear = dir < 0 ? -40 : 1120, xFar = vx + dir * 90;
    const bays = 7;
    return <g>
      {Array.from({length: bays}, (_, i) => {
        const t0 = Math.pow(i / bays, 0.7), t1 = Math.pow((i + 1) / bays, 0.7);
        const xa = lerp(xNear, xFar, t0), xb = lerp(xNear, xFar, t1);
        const top = (t: number) => lerp(-200, vy - 260, t), bot = (t: number) => lerp(1960, vy + 40, t);
        return <g key={i}>
          {Array.from({length: levels}, (_, L) => {
            const ya0 = lerp(bot(t0), top(t0), (L + 1) / levels), ya1 = lerp(bot(t0), top(t0), L / levels);
            const yb0 = lerp(bot(t1), top(t1), (L + 1) / levels), yb1 = lerp(bot(t1), top(t1), L / levels);
            const k = hash01(i * 17 + L * 5 + (dir > 0 ? 3 : 0));
            return <g key={L}>
              <path d={`M${xa} ${ya0 + (ya1 - ya0) * 0.25} L${xb} ${yb0 + (yb1 - yb0) * 0.25} L${xb} ${yb1} L${xa} ${ya1} Z`}
                fill={k < 0.12 ? shd(P.wall, 0.5) : k < 0.5 ? kraft : shd(kraft, 0.25)} stroke={p.ink} strokeWidth={1.5 + 2 * (1 - t0)} />
              <path d={`M${xa} ${ya1} L${xb} ${yb1}`} stroke={beam} strokeWidth={4 + 14 * (1 - t0)} />
            </g>;
          })}
          <path d={`M${xa} ${top(t0)} L${xa} ${bot(t0)}`} stroke={upright} strokeWidth={6 + 20 * (1 - t0)} />
        </g>;
      })}
    </g>;
  };
  return <g>{side(-1)}{side(1)}</g>;
};

export const RackCountFilm: React.FC<FilmRenderProps> = ({board, shot, time_s, shot_s}) => {
  const frame = useCurrentFrame();
  const P = usePaint();
  const {p, shd} = P;
  const W = actionWindows(board.scenes as DirectedScene[]);
  const since = (id: string) => (W[id] ? time_s - W[id].start : -1e9);
  const beat = (s: number, before: FigurePose, after: FigurePose) =>
    s < 0 ? {pose: before} : {pose: after, fromPose: before, poseBlend: clamp01(s / 0.35)};
  const person = (who: Partial<FigureV3Props>, x: number, y: number, scale: number, pose: object, emotion: FigureEmotion,
    turn: number, extra: Partial<FigureV3Props> = {}) => (
    <g>
      <Shadow P={P} x={x} y={y} w={200 * scale} />
      <FigureV3 frame={frame} x={x} y={y} scale={scale} {...who} {...pose} emotion={emotion} turn={turn} {...extra} />
    </g>
  );
  const fig = (title: string) => (
    <g>
      <Txt P={P} x={70} y={470} size={44} anchor="start" spacing={3}>{title}</Txt>
      <path d="M70 492 L1010 492" stroke={p.ink} strokeWidth={4} />
    </g>
  );
  const stepTag = (n: string, text: string, x: number, y: number, s: number, on: number) => on > 0 && (
    <g transform={`translate(${x} ${y}) scale(${pop(s)})`}>
      <rect x={-12} y={-46} width={text.length * 22 + (n ? 90 : 40)} height={66} fill={p.paper} stroke={p.ink} strokeWidth={4} />
      {n && <circle cx={22} cy={-13} r={22} fill={p.ink} />}
      {n && <Txt P={P} x={22} y={-3} size={28} fill={p.paper}>{n}</Txt>}
      <Txt P={P} x={n ? 58 : 14} y={-1} size={32} anchor="start">{text}</Txt>
    </g>
  );

  switch (shot.view) {
    // ------------------------------------------------------------------ s1-b: the pencil on the tag, the beam sweeping above
    case 'tag-close': {
      const s = since('s1-reach');
      const sweep = clamp01((shot_s - 0.3) / 1.6);
      const strokes = Math.min(6, Math.floor(Math.max(0, s) / 0.25));
      return svg(
        <g>
          <Building P={P} door={[760, 300, 200, 230]} lamps={false} horizon={1500} />
          <rect x={-20} y={560} width={1120} height={40} fill={P.beam} stroke={p.ink} strokeWidth={5} />
          <rect x={-20} y={590} width={1120} height={14} fill={shd(P.beam, 0.4)} />
          <PalletLoad P={P} x={20} y={560} w={480} h={420} seed={9} />
          <PalletLoad P={P} x={540} y={560} w={480} h={420} seed={12} />
          <rect x={0} y={1100} width={1080} height={40} fill={P.beam} stroke={p.ink} strokeWidth={5} />
          <PalletLoad P={P} x={20} y={1100} w={480} h={460} seed={3} />
          {/* the read beam sweeps along the shelf above her tag: it passes, the tag stays paper */}
          <path d={`M${lerp(-200, 1200, sweep)} 140 L${lerp(-200, 1200, sweep) + 160} 140 L${lerp(-200, 1200, sweep) + 220} 560 L${lerp(-200, 1200, sweep) - 60} 560 Z`}
            fill={rgba(p.accent2, 0.2)} stroke={rgba(p.accent2, 0.6)} strokeWidth={3} />
          <Tag P={P} x={330} y={640} s={2.6} state="blank" swing={Math.sin(time_s * 2.2) * 2 + jolt(s) * 6} />
          {/* her pencil tally, stroke by stroke */}
          {Array.from({length: strokes}, (_, k) => k === 4
            ? <path key={k} d="M290 880 L470 840" stroke={mix(p.ink, p.shade, 0.3)} strokeWidth={9} strokeLinecap="round" />
            : <path key={k} d={`M${300 + k * 34} 820 l8 70`} stroke={mix(p.ink, p.shade, 0.3)} strokeWidth={9} strokeLinecap="round" />)}
          {(() => {
            const k = Math.min(5, strokes);
            const hx = 330 + k * 34 + Math.sin(time_s * 30) * (s > 0 && strokes < 6 ? 4 : 0), hy = 900;
            return <g>
              <path d={`M${hx + 40} ${hy + 40} L1180 ${hy + 520}`} stroke={mix(P.hivis, p.ink, 0.06)} strokeWidth={150} strokeLinecap="round" />
              <path d={`M${hx + 120} ${hy + 120} L1180 ${hy + 560}`} stroke={rgba(p.ink, 0.25)} strokeWidth={10} />
              <ellipse cx={hx + 40} cy={hy + 30} rx={62} ry={50} fill={SKIN_V3[6]} stroke={p.ink} strokeWidth={5} />
              <path d={`M${hx - 30} ${hy - 26} L${hx + 70} ${hy + 30}`} stroke={P.beam} strokeWidth={16} strokeLinecap="round" />
              <path d={`M${hx - 30} ${hy - 26} L${hx - 44} ${hy - 34}`} stroke={p.ink} strokeWidth={10} strokeLinecap="round" />
            </g>;
          })()}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s2-a: the clipboard fills, a row is crossed out
    case 'clipboard': {
      const s = Math.max(0, since('s2-clip'));
      return svg(
        <g>
          <Building P={P} door={[640, 520, 180, 220]} horizon={1150} />
          <RackFace P={P} x={-60} y={1150} bays={2} levels={3} bayW={300} levelH={260} seed={21} slot={(L, b) => ({tag: 'blank', code: `4${'ABCDEF'[L * 2 + b]}`})} />
          {person(OKORO, 560, 1650, 2.25, s > 2.7 ? beat(s - 2.7, 'hold', 'reach') : {pose: 'hold'}, s > 2.6 ? 'worried' : 'thinking', 0.15, {holding: <g transform="translate(-66 -84)"><ellipse cx={-4} cy={96} rx={14} ry={17} fill={SKIN_V3[6]} stroke={p.ink} strokeWidth={2.5} /><ellipse cx={136} cy={96} rx={14} ry={17} fill={SKIN_V3[6]} stroke={p.ink} strokeWidth={2.5} /><Clipboard P={P} x={0} y={0} w={132} rows={s * 3.2} cross={clamp01((s - 2.6) / 0.5)} rot={-3 + Math.sin(time_s * 1.6) * 1.2} /></g>})}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s2-b: two lonely COUNT days, then a tick on every day
    case 'calendar': {
      const s = since('s2-cal');
      const lonely = [3, 24];
      return svg(
        <g>
          <Building P={P} door={null} horizon={1400} lamps={false} />
          <Calendar P={P} x={80} y={440} w={720} title="DECEMBER"
            marks={(d) => (lonely.includes(d) ? 'count' : s > 0 && d < 31 ? 'tick' : null)}
            pop={(d) => (lonely.includes(d) ? 1 : pop(s - d * 0.035, 0.3))} />
          {person(OKORO, 900, 2030, 2.0, s > 0 ? beat(s, 'crossed', 'point') : {pose: 'crossed'}, s > 0.3 ? 'surprised' : 'neutral', -0.7)}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s3-a: flat down the aisle, person, mast and rack side by side
    case 'scale-flat': {
      const s = Math.max(0, since('s3-tall'));
      const mx = lerp(820, 640, ease(s / 1.0));
      const rule = ease(clamp01((s - 0.9) / 1.0));
      const mastH = 1000, floorY = 1230, mastTop = floorY - 120 * 1.06 - mastH * 0.86;
      return svg(
        <g>
          <Building P={P} door={[60, 700, 200, 240]} horizon={1000} />
          <RackFace P={P} x={-30} y={floorY} bays={4} levels={7} bayW={280} levelH={250} seed={31}
            slot={(L, b) => ({tag: L < 5 ? 'blank' : undefined, code: `4${'ABCDE'[L] ?? ''}`})} />
          {person(OKORO, 300, floorY + 10, 0.76, beat(s - 1.2, 'stand', 'hips'), s > 1.2 ? 'surprised' : 'neutral', 0.6)}
          <ScanMast P={P} x={mx} y={floorY + 20} h={mastH} bar={clamp01(s / 1.6)} spin={-mx / 40} dir={-1} />
          {/* the height rule beside the mast, ticking up to its top */}
          <g>
            <path d={`M${mx + 190} ${floorY + 20} L${mx + 190} ${lerp(floorY + 20, mastTop, rule)}`} stroke={p.ink} strokeWidth={6} />
            {Array.from({length: 15}, (_, k) => {
              const y = floorY + 20 - k * ((floorY + 20 - mastTop) / 14);
              return y >= lerp(floorY + 20, mastTop, rule) - 1 && <path key={k} d={`M${mx + 172} ${y} L${mx + 208} ${y}`} stroke={p.ink} strokeWidth={k % 5 ? 3 : 6} />;
            })}
            {rule > 0.95 && <g transform={`translate(${mx + 190} ${mastTop - 10}) scale(${pop(s - 1.9)})`}>
              <rect x={-90} y={-58} width={180} height={52} fill={p.paper} stroke={p.ink} strokeWidth={4} />
              <Txt P={P} x={0} y={-20} size={34}>14.1 FT</Txt>
            </g>}
          </g>
          {/* the rack keeps going above the frame */}
          <g transform={`translate(${90} ${560 + Math.sin(time_s * 3) * 6})`}>
            <path d="M0 40 L0 -60 M-26 -30 L0 -60 L26 -30" fill="none" stroke={p.ink} strokeWidth={8} strokeLinecap="round" />
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ s3-b: the mast curves around a picker with a pallet jack
    case 'aisle-dodge': {
      const s = Math.max(0, since('s3-dodge') + 0.3);
      const u = ease(clamp01(s / 1.6));
      const mx = lerp(260, 420, u) - Math.sin(u * Math.PI) * 150;
      const my = lerp(1260, 1640, u);
      const px = lerp(1200, 820, clamp01(shot_s / 1.6));
      return svg(
        <g>
          <Building P={P} door={[470, 700, 140, 150]} horizon={850} lamps />
          <Aisle P={P} />
          <ScanMast P={P} x={mx} y={my} h={lerp(560, 860, u)} bar={0.4 + 0.3 * Math.sin(time_s * 2)} spin={time_s * 6} lamp={u > 0.2 && u < 0.8 ? 'crimson' : 'teal'} />
          <PalletJack P={P} x={px} y={1700} s={0.9} />
          {person(VILLARREAL, px - 440, 1720, 1.35, u > 0.3 ? beat(u - 0.3, 'hold', 'wave') : {pose: 'hold'}, u > 0.4 ? 'happy' : 'neutral', -0.5,
            {walk: u > 0.3 ? undefined : time_s})}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s4-a: MECHANISM 1, what goes in (wall view)
    case 'mech-in': {
      const s = since('s4-read');
      const rd = (k: number) => clamp01((s - k * 0.55) / 0.5);
      const known = s > 1.9;
      return svg(
        <g>
          {fig('FIG. HOW A SLOT GETS COUNTED')}
          <ScanMast P={P} x={200} y={1220} h={680} bar={0.55} beam={0} />
          {/* the slot, big */}
          <rect x={470} y={600} width={540} height={420} fill={mix(P.wall, p.shade, 0.15)} stroke={p.ink} strokeWidth={5} />
          <PalletLoad P={P} x={500} y={1000} w={480} h={360} seed={5} empty />
          <rect x={460} y={1010} width={560} height={30} fill={P.beam} stroke={p.ink} strokeWidth={4} />
          <Tag P={P} x={740} y={1070} s={1.1} state={known ? 'known' : 'pencil'} />
          {/* three reads from the bar: camera frame, lidar dots, rfid rings */}
          {rd(0) > 0 && <g opacity={rd(0)}>
            <path d="M260 800 L470 640 L470 1000 Z" fill={rgba(p.accent2, 0.15)} stroke={p.accent2} strokeWidth={4} />
            <rect x={490} y={620} width={500} height={380} fill="none" stroke={p.accent2} strokeWidth={6} strokeDasharray="30 14" />
          </g>}
          {rd(1) > 0 && Array.from({length: 40}, (_, k) => {
            const tx = 520 + (k % 8) * 60, ty = 660 + Math.floor(k / 8) * 70;
            const q = clamp01(rd(1) * 2 - (k % 8) * 0.08);
            return q > 0 && <circle key={k} cx={lerp(270, tx, q)} cy={lerp(800, ty, q)} r={7} fill={p.accent2} />;
          })}
          {rd(2) > 0 && [1, 2, 3].map((k) => <path key={k} d={`M${300 + k * 60 * rd(2)} ${760 - k * 40} A${k * 70} ${k * 70} 0 0 1 ${300 + k * 60 * rd(2)} ${840 + k * 40}`}
            fill="none" stroke={p.accent2} strokeWidth={6} opacity={1 - k * 0.2} />)}
          {stepTag('', 'CAMERA', 440, 572, s, rd(0))}
          {stepTag('', 'LIDAR', 668, 572, s - 0.55, rd(1))}
          {stepTag('', 'RFID', 872, 572, s - 1.1, rd(2))}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s4-b: MECHANISM 2, the slot against the record, on her tablet
    case 'mech-compare': {
      const s = since('s4-check');
      const slide = ease(clamp01(s / 0.6));
      const checks = [{t: 'EMPTY', ok: false}, {t: 'DAMAGE OK', ok: true}, {t: 'LABEL OK', ok: true}];
      return svg(
        <g>
          <Building P={P} door={[820, 520, 180, 200]} horizon={1300} lamps={false} />
          <rect x={60} y={430} width={960} height={700} rx={28} fill={P.robotDark} stroke={p.ink} strokeWidth={6} />
          <rect x={90} y={460} width={900} height={640} rx={10} fill={mix(p.paper, p.shade, 0.06)} />
          <Txt P={P} x={120} y={520} size={36} anchor="start">2 · SLOT 4C VS RECORD</Txt>
          {/* what the camera saw: an empty bay */}
          <g transform={`translate(${lerp(-400, 0, slide)} 0)`}>
            <rect x={120} y={560} width={400} height={300} fill={mix(P.wall, p.shade, 0.2)} stroke={p.ink} strokeWidth={4} />
            <PalletLoad P={P} x={150} y={850} w={340} h={260} empty seed={2} />
            <Txt P={P} x={320} y={900} size={28} body>WHAT IT SAW</Txt>
          </g>
          {/* the record line */}
          <g transform={`translate(${lerp(400, 0, slide)} 0)`}>
            <rect x={560} y={560} width={400} height={300} fill={p.paper} stroke={p.ink} strokeWidth={4} />
            {['SLOT 4C', '1 PALLET', 'STATUS  IN'].map((t, i) => <Txt key={i} P={P} x={590} y={640 + i * 70} size={38} anchor="start" body>{t}</Txt>)}
            <Txt P={P} x={760} y={900} size={28} body>THE RECORD</Txt>
          </g>
          {checks.map((c, i) => {
            const on = s - 0.8 - i * 0.4;
            return on > 0 && <g key={c.t} transform={`translate(${150 + i * 300} 975) scale(${pop(on)})`}>
              <rect x={-20} y={-44} width={260} height={68} fill={c.ok ? p.paper : p.accent} stroke={p.ink} strokeWidth={4} />
              <Txt P={P} x={110} y={2} size={30} fill={c.ok ? p.ink : p.paper}>{c.t}</Txt>
            </g>;
          })}
          {person(OKORO, 200, 2120, 2.0, beat(s - 1.6, 'hold', 'point'), s > 1.6 ? 'determined' : 'thinking', 0.5)}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s4-c: MECHANISM 3, a flag drops into the review tray (wall view)
    case 'mech-out': {
      const s = since('s4-flag');
      const fall = ease(clamp01((s - 0.2) / 0.7));
      return svg(
        <g>
          {fig('FIG. WHAT COMES OUT')}
          <rect x={300} y={560} width={480} height={240} fill={P.robotBody} stroke={p.ink} strokeWidth={6} />
          <rect x={300} y={560} width={480} height={50} fill={p.ink} />
          <Txt P={P} x={540} y={596} size={32} fill={p.paper}>ONBOARD AI</Txt>
          {[0, 1, 2].map((k) => <rect key={k} x={340 + k * 140} y={650} width={110} height={110} fill={k === 1 && s > 0 ? p.accent : p.accent2} stroke={p.ink} strokeWidth={3} />)}
          <rect x={500} y={800} width={80} height={60} fill={P.robotDark} />
          <path d="M260 990 L300 1080 L780 1080 L820 990" fill={mix(P.wall, p.shade, 0.3)} stroke={p.ink} strokeWidth={6} />
          <Txt P={P} x={540} y={1062} size={30} fill={p.paper}>FOR REVIEW</Txt>
          {s > 0 && <g transform={`translate(540 ${lerp(860, 950, fall)}) rotate(${(1 - fall) * -12 + jolt(s - 0.9) * 4})`}>
            <rect x={-170} y={-60} width={340} height={120} fill={p.accent} stroke={p.ink} strokeWidth={5} />
            <Txt P={P} x={0} y={-8} size={38} fill={p.paper}>EMPTY BIN</Txt>
            <Txt P={P} x={0} y={36} size={28} fill={p.paper} body>SLOT 4C</Txt>
          </g>}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s5-a: the 4C tag flips crimson as the mast rolls past
    case 'rack-flag': {
      const s = Math.max(0, since('s5-rack'));
      const mx = lerp(-120, 340, ease(s / 2.2));
      const flipped = s > 0.2;
      return svg(
        <g>
          <Building P={P} door={[780, 420, 200, 230]} horizon={1300} />
          <RackFace P={P} x={-30} y={1500} bays={3} levels={4} bayW={370} levelH={320} seed={51}
            slot={(L, b) => (L === 2 && b === 1 ? {tag: flipped ? 'flag' : 'known', empty: true, code: '4C', label: 'EMPTY BIN'}
              : {tag: 'known', code: `4${'ABDEFGHJKLMNP'[L * 3 + b]}`, damaged: L === 1 && b === 2})} tagScale={1.3} />
          <ScanMast P={P} x={mx} y={1560} h={1000} bar={0.15 + 0.1 * Math.sin(time_s * 3)} beam={0.6} spin={mx / 30} />
          {person(OKORO, 860, 1820, 1.25, beat(s - 1.0, 'stand', 'point'), s > 1.0 ? 'surprised' : 'thinking', -0.6)}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s5-b: her tablet twin fills, three flags pop
    case 'tablet-twin': {
      const s = since('s5-list');
      const fill = Math.floor(clamp01((shot_s) / 3.2) * 40);
      return svg(
        <g>
          <Building P={P} door={[60, 380, 160, 200]} horizon={1350} lamps={false} />
          <g transform={`rotate(${-3 + 2 * Math.sin(Math.max(0, s) * 7) * Math.exp(-Math.max(0, s))} 540 760)`}>
            <Tablet P={P} x={60} y={440} w={760} filled={fill} flags={[2, 17, 30]} flagPop={(i) => pop(s - i * 0.45)} hi={2} />
          </g>
          {['DAMAGED PALLET', 'EMPTY BIN', 'BAD LABEL'].map((t, i) => s - i * 0.45 > 0 && (
            <g key={t} transform={`translate(${60 + i * 262} 1070) scale(${pop(s - i * 0.45)})`}>
              <rect x={0} y={-44} width={250} height={60} fill={p.accent} stroke={p.ink} strokeWidth={4} />
              <Txt P={P} x={125} y={-3} size={25} fill={p.paper}>{t}</Txt>
            </g>
          ))}
          {(() => {
            const k = Math.max(0, Math.min(2, Math.floor((s + 0.1) / 0.45)));
            const tap = s > 0 ? Math.max(0, Math.sin(((s - k * 0.45) / 0.45) * Math.PI)) : 0;
            return person(OKORO, 955, 2200, 1.8, s > 0 ? {pose: 'point', fromPose: 'hold', poseBlend: 0.55 + 0.45 * tap} : {pose: 'hold'},
              s > 1.2 ? 'determined' : s > 0 ? 'surprised' : 'thinking', -0.7);
          })()}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s6-a: the release in her hands, 25X stamps down
    case 'stamp-close': {
      const st = since('s6-stamp');
      const d = drive(st, 0.16, 0.2);
      const hit = jolt(st - 0.36);
      const lower = ease(clamp01((st - 1.7) / 0.6)) * 340;
      const sy = 20 * hit + lower;
      return svg(
        <g>
          <Building P={P} door={[820, 240, 170, 190]} horizon={1350} lamps={false} />
          {/* she is behind the sheet; when she lowers it her face is there, eyebrows up */}
          {person(OKORO, 540, 1740, 2.6, {pose: 'hold'}, st > 1.9 ? 'surprised' : 'thinking', 0.05)}
          <g transform={`translate(0 ${sy}) rotate(${-1.5 + hit * 1.2} 540 500)`}>
            <rect x={98} y={162} width={884} height={660} fill={rgba(p.ink, 0.2)} />
            <rect x={90} y={150} width={884} height={660} fill={mix(p.paper, '#ffffff', 0.5)} stroke={p.ink} strokeWidth={6} />
            <Txt P={P} x={140} y={230} size={34} anchor="start">DANE TECHNOLOGIES · RELEASE</Txt>
            <Txt P={P} x={140} y={276} size={26} anchor="start" body>MINNEAPOLIS, DEC. 2</Txt>
            {Array.from({length: 9}, (_, k) => <rect key={k} x={140} y={320 + k * 52} width={hash01(k * 5) * 260 + 480} height={16} fill={mix(p.paper, p.shade, 0.35)} />)}
            {st > 0.3 && <g transform={`translate(540 540) rotate(-8) scale(${1.15 + 0.08 * hit})`}>
              <rect x={-260} y={-135} width={520} height={250} fill="none" stroke={p.accent} strokeWidth={16} />
              <Txt P={P} x={0} y={74} size={220} fill={p.accent} spacing={4}>25X</Txt>
            </g>}
            {/* her two hands on the side edges, fingers over the front, sleeves running down behind the sheet */}
            {[[96, 640, -1], [968, 640, 1]].map(([hx, hy, side], i) => (
              <g key={i} transform={`translate(${hx + side * 6 * hit} ${hy})`}>
                <rect x={-34} y={-40} width={68} height={92} rx={30} fill={SKIN_V3[6]} stroke={p.ink} strokeWidth={5} />
                {[0, 1, 2].map((k) => <path key={k} d={`M${-side * 30} ${-18 + k * 24} L${side * 8} ${-18 + k * 24}`} stroke={p.ink} strokeWidth={3} />)}
              </g>
            ))}
          </g>
          {/* the stamp, wound up then driven */}
          {st > -0.2 && st < 1.1 && <g transform={`translate(540 ${lerp(-260, 430 + sy, d)}) rotate(-8)`} opacity={st > 0.75 ? 1 - (st - 0.75) / 0.35 : 1}>
            <rect x={-70} y={-300} width={140} height={230} rx={24} fill={P.wood} stroke={p.ink} strokeWidth={6} />
            <rect x={-260} y={-80} width={520} height={80} fill={P.robotDark} stroke={p.ink} strokeWidth={6} />
          </g>}
        </g>,
      );
    }
    case 'release-25x': {
      const sh = since('s6-sheet'), st = since('s6-stamp');
      const raise = ease(clamp01((sh + 0.2) / 0.7));
      const d = drive(st, 0.16, 0.2);
      const shake = jolt(st - 0.36) * 12;
      // she holds the release out to her side and reads it; after the stamp she pulls it closer and tilts it
      const sc = 2.0, turn = -0.45, px = 900, feet = 1780;
      const hr = figureHandsV3('point', {body: OKORO.body, face: OKORO.face, turn});
      const hL = hr.l.x < hr.r.x ? hr.l : hr.r;
      const after = ease(clamp01((st - 1.0) / 1.6));
      const gx = px + hL.x * sc + 14, gy = 1170 + shake - 30 * after;
      const W = 560, Hs = 660;
      const rot = -3 + 4 * after;
      return svg(
        <g>
          <Building P={P} door={[860, 300, 160, 190]} horizon={1300} lamps={false} />
          {person(OKORO, px, feet, sc, {pose: 'point'}, st > 0.4 ? 'surprised' : 'thinking', turn)}
          <g transform={`translate(${gx} ${gy}) rotate(${rot - 12 * (1 - raise)}) scale(${0.6 + 0.4 * raise})`}>
            <rect x={-W + 10} y={-Hs + 14} width={W} height={Hs} fill={rgba(p.ink, 0.18)} />
            <rect x={-W} y={-Hs} width={W} height={Hs} fill={mix(p.paper, '#ffffff', 0.5)} stroke={p.ink} strokeWidth={5} />
            <Txt P={P} x={-W + 34} y={-Hs + 60} size={26} anchor="start">DANE TECHNOLOGIES · RELEASE</Txt>
            <Txt P={P} x={-W + 34} y={-Hs + 96} size={22} anchor="start" body>MINNEAPOLIS, DEC. 2</Txt>
            {Array.from({length: 10}, (_, k) => <rect key={k} x={-W + 34} y={-Hs + 130 + k * 50} width={hash01(k * 7) * 180 + 340} height={14} fill={mix(p.paper, p.shade, 0.35)} />)}
            {st > 0.3 && <g transform={`translate(${-W / 2} ${-Hs / 2 + 20}) rotate(-8) scale(${0.8 + 0.05 * jolt(st - 0.36)})`}>
              <rect x={-250} y={-130} width={500} height={240} fill="none" stroke={p.accent} strokeWidth={14} />
              <Txt P={P} x={0} y={70} size={210} fill={p.accent} spacing={4}>25X</Txt>
            </g>}
            {/* her near hand gripping the edge, joined to the arm the figure already draws */}
            <ellipse cx={-6} cy={-235} rx={30} ry={26} fill={SKIN_V3[6]} stroke={p.ink} strokeWidth={4} />
          </g>
          {/* the stamp itself, wound up then driven onto the sheet */}
          {st > -0.2 && st < 1.2 && <g transform={`translate(${gx - W / 2} ${lerp(-200, gy - Hs / 2 - 60, d)}) rotate(-8)`} opacity={st > 0.8 ? 1 - (st - 0.8) / 0.4 : 1}>
            <rect x={-60} y={-260} width={120} height={200} rx={20} fill={P.wood} stroke={p.ink} strokeWidth={5} />
            <rect x={-200} y={-70} width={400} height={70} fill={P.robotDark} stroke={p.ink} strokeWidth={5} />
          </g>}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s7-a: the empty BASELINE box
    case 'baseline-box': {
      const s = Math.max(0, since('s7-empty'));
      const drop = drive(s - 0.3, 0.12, 0.25);
      return svg(
        <g>
          <Building P={P} door={[860, 980, 160, 190]} horizon={1560} lamps />
          <g transform="translate(90 560) rotate(-6)">
            <rect x={0} y={0} width={400} height={220} fill="none" stroke={p.accent} strokeWidth={12} />
            <Txt P={P} x={200} y={175} size={170} fill={p.accent}>25X</Txt>
          </g>
          <Txt P={P} x={540} y={720} size={90}>÷</Txt>
          <g transform={`translate(600 ${lerp(-300, 520, drop)})`}>
            <rect x={0} y={0} width={400} height={280} fill={rgba(p.paper, 0.6)} stroke={p.ink} strokeWidth={7} strokeDasharray="28 18" />
            <path d="M150 110 C150 50 250 50 250 110 C250 150 200 150 200 190 M200 225 L200 232" fill="none" stroke={mix(p.ink, p.shade, 0.3)} strokeWidth={14}
              strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ease(clamp01((s - 1.2) / 0.9))} />
            <rect x={60} y={300} width={280} height={60} fill={p.ink} />
            <Txt P={P} x={200} y={343} size={32} fill={p.paper}>BASELINE</Txt>
          </g>
          {person(OKORO, 300, 2230, 2.4, beat(s - 0.6, 'crossed', 'raise'), s > 0.6 ? (s > 2.2 ? 'smug' : 'surprised') : 'thinking', 0.4)}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s7-b: the mast docks by the open dock door, today's list comes off the stack
    case 'dock-charger': {
      const s = Math.max(0, since('s7-lists'));
      const mx = lerp(1000, 820, ease(s / 1.0));
      const lift = ease(clamp01((s - 0.3) / 0.7));
      return svg(
        <g>
          <Building P={P} door={[300, 640, 380, 480]} horizon={1200} />
          <rect x={860} y={1060} width={130} height={160} fill={P.robotDark} stroke={p.ink} strokeWidth={4} />
          <ScanMast P={P} x={mx} y={1500} h={900} bar={0.05} lamp={s > 0.9 ? 'off' : 'teal'} spin={mx / 25} />
          {/* the stack of daily lists on the receiving desk */}
          <rect x={60} y={1260} width={420} height={40} fill={P.wood} stroke={p.ink} strokeWidth={4} />
          {Array.from({length: 7}, (_, k) => <rect key={k} x={130 + (k % 2) * 6} y={1250 - k * 12} width={240} height={12} fill={p.paper} stroke={p.ink} strokeWidth={2} />)}
          <g transform={`translate(${lerp(140, 430, lift)} ${lerp(1150, 560, lift)}) rotate(${-4 + 4 * lift}) scale(${lerp(0.6, 1, lift)})`}>
            <rect x={8} y={10} width={420} height={470} fill={rgba(p.ink, 0.2)} />
            <rect x={0} y={0} width={420} height={470} fill={p.paper} stroke={p.ink} strokeWidth={5} />
            <rect x={0} y={0} width={420} height={70} fill={p.ink} />
            <Txt P={P} x={210} y={48} size={32} fill={p.paper}>DAILY LIST · AISLE 4</Txt>
            {['4C  EMPTY BIN', '4G  DAMAGED', '4K  LABEL'].map((r, k) => <g key={r}>
              <rect x={24} y={100 + k * 74} width={372} height={56} fill={p.accent} />
              <Txt P={P} x={42} y={140 + k * 74} size={30} anchor="start" fill={p.paper}>{r}</Txt>
            </g>)}
            {Array.from({length: 4}, (_, k) => <g key={k}>
              <rect x={24} y={330 + k * 34} width={372} height={22} fill={rgba(p.accent2, 0.35)} />
            </g>)}
            {[0, 1].map((k) => <ellipse key={k} cx={k ? 418 : 2} cy={300} rx={26} ry={34} fill={SKIN_V3[1]} stroke={p.ink} strokeWidth={4} />)}
          </g>
          {person(NGUYEN, 640, 1700, 1.5, beat(s - 0.2, 'stand', 'reach'), s > 0.6 ? 'thinking' : 'neutral', -0.2)}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s8-a: she rolls a pallet into the empty 4C bay, the tablet slot turns teal
    case 'floor-fill': {
      const s = Math.max(0, since('s8-fill'));
      const push = ease(clamp01(s / 1.05));
      const filled = s > 1.1;
      const jx = lerp(520, 1010, push) + (filled ? jolt(s - 1.1) * 8 : 0);
      const bayX = 470, bayW = 560, floorY = 1150, lvl = 330;
      return svg(
        <g transform="translate(760 1000) scale(1.35) translate(-760 -1000)">
          <Building P={P} door={[110, 420, 180, 210]} horizon={floorY} />
          <RackFace P={P} x={-90} y={floorY} bays={2} levels={3} bayW={bayW} levelH={lvl} seed={61}
            slot={(L, b) => (L === 0 && b === 1 ? {empty: true} : {tag: 'known', code: ''})} tagScale={0.95} />
          {!filled && <rect x={bayX + 6} y={floorY - lvl * 0.86} width={bayW - 40} height={lvl * 0.8} fill="none" stroke={p.accent} strokeWidth={7} strokeDasharray="24 12" />}
          <PalletJack P={P} x={jx} y={floorY - 4} s={1.1} />
          {person(OKORO, jx - 560, floorY + 30, 1.05, filled ? beat(s - 1.1, 'reach', 'cheer') : {pose: 'reach'}, filled ? 'happy' : 'determined', 0.55,
            {walk: filled ? undefined : time_s * 1.4})}
          {/* the 4C tag hangs from the beam above the bay, over the load, and flips when the pallet lands */}
          <Tag P={P} x={bayX + bayW / 2 - 30} y={floorY - lvl * 0.92 + 40} s={1.15} state={filled ? 'known' : 'flag'} label="EMPTY BIN" swing={filled ? jolt(s - 1.1) * 10 : 0} />
        </g>,
      );
    }
    // ------------------------------------------------------------------ s8-b: pull back down the aisle, the lift parked empty up high
    case 'aisle-pull': {
      const s = Math.max(0, since('s8-park'));
      const z = lerp(1.25, 1, ease(clamp01(shot_s / 1.6)));
      return svg(
        <g transform={`translate(540 960) scale(${z}) translate(-540 -960)`}>
          <Building P={P} door={[475, 640, 130, 170]} horizon={830} />
          <Aisle P={P} />
          <Lift P={P} x={250} y={1640} lift={620} s={0.9} />
          {person(OKORO, lerp(700, 640, clamp01(shot_s / 1.6)), lerp(1560, 1470, clamp01(shot_s / 1.6)), 0.8, {pose: 'hold'}, 'happy', 0.2, {walk: time_s})}
          <ScanMast P={P} x={lerp(560, 600, s / 1.4)} y={lerp(1400, 1280, s / 1.4)} h={lerp(640, 520, s / 1.4)} bar={0.5 + 0.4 * Math.sin(time_s * 2.5)} beam={0.4} spin={time_s * 5} />
        </g>,
      );
    }
    // ------------------------------------------------------------------ s1-a: the cold open, the lead on the lift, the mast climbs past her
    case 'lift-high':
    default: {
      const s = Math.max(0, since('s1-mast'));
      const mx = lerp(-40, 200, ease(clamp01(s / 1.4)));
      const bar = ease(clamp01((s - 0.3) / 1.8));
      const liftBase = 1900, lift = 500, sc = 1.15, turn = 0.55;
      const feet = platformY(liftBase, lift) + 18;
      // PUT THE TAG WHERE THE HAND IS: her pencil hand, from the rig, so the pencil lands on 4C
      const hr = figureHandsV3('point', {body: OKORO.body, face: OKORO.face, turn});
      const hand = hr.r.x > hr.l.x ? hr.r : hr.l;
      const hx = 700 + hand.x * sc, hy = feet + hand.y * sc;
      const scratch = s > 1.4 ? Math.sin(s * 22) * 5 : 0;
      return svg(
        <g>
          <Building P={P} door={[110, 560, 170, 210]} horizon={1500} />
          <RackFace P={P} x={600} y={1900} bays={2} levels={7} bayW={300} levelH={290} seed={11}
            slot={(L) => ({tag: L > 0 && L < 7 ? 'blank' : undefined, code: ''})} tagScale={0.6} />
          {/* the 38 FT rule up the rack's edge, running off the top of frame */}
          <path d="M1050 1900 L1050 -20" stroke={p.ink} strokeWidth={6} />
          {Array.from({length: 20}, (_, k) => <path key={k} d={`M1032 ${1900 - k * 100} L1068 ${1900 - k * 100}`} stroke={p.ink} strokeWidth={k % 5 ? 3 : 6} />)}
          <g transform={`translate(1000 ${620 - 8 * Math.sin(time_s * 2)})`}>
            <rect x={-170} y={-50} width={190} height={62} fill={p.paper} stroke={p.ink} strokeWidth={4} />
            <Txt P={P} x={-75} y={-6} size={32}>38 FT ↑</Txt>
          </g>
          <Lift P={P} x={700} y={liftBase} lift={lift}>
            {person(OKORO, 700, feet, sc, {pose: 'point'}, s > 0.9 ? 'surprised' : 'thinking', turn)}
          </Lift>
          <Tag P={P} x={hx + 60} y={hy - 20} s={0.95} state="pencil" swing={jolt(s - 1.4) * 4} />
          {/* her pencil on the tag */}
          <path d={`M${hx - 6} ${hy + 4 + scratch} L${hx + 52} ${hy + 30 + scratch}`} stroke={P.beam} strokeWidth={12} strokeLinecap="round" />
          <path d={`M${hx + 46} ${hy + 27 + scratch} L${hx + 60} ${hy + 34 + scratch}`} stroke={p.ink} strokeWidth={8} strokeLinecap="round" />
          <ScanMast P={P} x={mx} y={1920} h={1300} bar={bar} beam={bar > 0.1 ? 0.9 : 0} spin={mx / 30} />
        </g>,
      );
    }
  }
};
