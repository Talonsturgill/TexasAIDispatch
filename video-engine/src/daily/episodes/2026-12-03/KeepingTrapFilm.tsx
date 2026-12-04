import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import type {FilmRenderProps} from '../../../modern/types';
import {usePlace} from '../../../modern/PlaceStage';
import {actionWindows, type DirectedScene} from '../../../lib/direction';
import {followThrough} from '../../../lib/motion';
import type {FigureEmotion, FigurePose} from '../../../look/Figure';
import {FigureV3, SKIN_V3, HAIR_V3, figureHandsV3, personFromSpec, type FigureV3Props} from '../../../look3/FigureV3';
import {clamp01, hash01, mix, rgba} from '../../../look3/paint';
import {
  CattleLedger, Calf, FencePost, FruitFlyTrap, Insect, KeepTrap, Lab, Mesquite, Scrub, Shadow, Sketch, Stream, Tray, Tweezers,
  drive, ease, lerp, pop, svg, usePaint, type Bug,
} from './parts';

/**
 * keeping-trap-1203 (December 3rd, 2026): "The trap that lets go". USDA fights the flesh-eating New World
 * screwworm (c17, c20) with 100 million sterile flies a week (c11): wild flies mate with them and the eggs
 * don't hatch (c21). So an ordinary trap, which catches everything (c4), means sorting by hand and can trap
 * the program's own flies (c4b). UT Arlington is building the AI for a smart trap on Shouyi Wang's fruit fly
 * trap research (c10, c5) that tells wild from sterile and female from male (c2), frees the sterile flies and
 * other insects and keeps the wild female (c3), which is the early warning (c3b). It doesn't exist yet: a
 * prototype is expected next spring (c6). Screwworm came back to Texas in June in a calf in Zavala County
 * (c19); in 1976 an outbreak hit more than 1.4 million Texas cattle (c16). The old way works: 100+ traps and
 * sterile flies over the case within 24 hours (c14, c13).
 *
 * LOOK V3. Art: tag plate, slab type, dawn light, paper texture, Winter Garden loam. Accent teal is the wild
 * female and the AI's call that keeps her; accent2 violet is the sterile flies that must go free. Lead: THE
 * KEEPING TRAP, a plain weathered box with a hinged exit door and a hold. It has no face, and because it is
 * not built yet it is always drawn in dashed plan ink on the post (ghost), solid only as the cutaway figure.
 * Throughline: the trap's hold. Open and emptying with one teal fly kept (s1), black with everything in an
 * ordinary trap (s5), the planned hold taking the teal female while the violet fly walks out (s6), the door
 * open over the brush and the tag flipped teal, the early warning (s9).
 *
 * People are illustrative new role ids. Wang is drawn as an illustrative figure, not a likeness, labelled by
 * name. BANDS: the plate band (top left, y 250 to 400), the hook band in the first 3.4 s and the caption
 * bar (y 1240 down) are kept clear of faces and drawn type.
 */
const RANCHER = personFromSpec('rancher-zavala-garza', {
  skin: SKIN_V3[4], hair: 'long', hairColor: HAIR_V3[2], hat: 'straw', hatColor: '#d8c28e',
  top: 'snap', shirt: '#9fb0b8', pants: '#3b4252', trim: '#e8e4da',
  face: {age: 'wrinkles', facialHair: 'none', glasses: 'none'}, body: {build: 'broad', posture: 'upright', height: 0.95},
});
const TECH = personFromSpec('trap-tech-villarreal', {
  skin: SKIN_V3[3], hair: 'short', hairColor: HAIR_V3[0], hat: 'cap', hatColor: '#6b6f4a',
  top: 'vest', shirt: '#b59f74', pants: '#55524a', trim: '#d9cfb8',
  face: {facialHair: 'stubble', glasses: 'none', age: 'none'}, body: {build: 'slim', posture: 'upright', height: 1.02},
});
const WANG = personFromSpec('professor-wang-uta', {
  skin: SKIN_V3[1], hair: 'short', hairColor: HAIR_V3[0], hat: 'none',
  top: 'polo', shirt: '#2f3e5c', pants: '#4a4a48', trim: '#e8e4da',
  face: {glasses: 'rect', age: 'smile', facialHair: 'none'}, body: {build: 'average', posture: 'upright', height: 1.0},
});

/** where the stage put the horizon, in frame pixels (mirrors the region stage), so the ground meets it */
const useHorizon = (fallback = 920) => {
  const place = usePlace();
  if (!place || place.mode !== 'exterior') return fallback;
  const {plate, zoom} = place;
  const cy = plate.camera.cy;
  return Math.round(cy - (2208 - 1920) / 2 + zoom * (plate.horizon_y - cy));
};

export const KeepingTrapFilm: React.FC<FilmRenderProps> = ({board, shot, time_s, shot_s}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const P = usePaint();
  const {p, shd, voice} = P;
  const horizon = useHorizon();
  const W = actionWindows(board.scenes as DirectedScene[]);
  const since = (id: string) => (W[id] ? time_s - W[id].start : -1e9);
  const at = (id: string, ds = 0) => (W[id] ? Math.round((W[id].start + ds) * fps) : 1e9);
  const beat = (s: number, before: FigurePose, after: FigurePose) =>
    s < 0 ? {pose: before} : {pose: after, fromPose: before, poseBlend: clamp01(s / 0.35)};
  const person = (who: Partial<FigureV3Props>, x: number, y: number, scale: number, pose: object, emotion: FigureEmotion,
    turn: number, extra: Partial<FigureV3Props> = {}) => (
    <g>
      <Shadow P={P} x={x} y={y} w={200 * scale} />
      <FigureV3 frame={frame} x={x} y={y} scale={scale} {...who} {...pose} emotion={emotion} turn={turn} {...extra} />
    </g>
  );
  /** the ground of an exterior shot: loam in two flat bands with scrub along the far edge */
  const ground = (seed = 0, back = true) => (
    <g>
      {Array.from({length: 16}, (_, i) => (
        <ellipse key={`fb${i}`} cx={-40 + i * 76 + hash01(i * 7 + seed) * 30} cy={horizon - 30} rx={70 + hash01(i + seed) * 30} ry={46 + hash01(i * 3) * 40}
          fill={mix(P.brush, p.sky, 0.45)} />
      ))}
      <rect x={-40} y={horizon - 40} width={1160} height={44} fill={mix(P.brush, p.sky, 0.45)} />
      <rect x={-40} y={horizon} width={1160} height={1100} fill={mix(P.loam, p.sky, 0.25)} />
      <rect x={-40} y={horizon + 120} width={1160} height={1100} fill={P.loam} />
      {back && <Scrub P={P} y={horizon + 30} seed={seed} n={10} />}
    </g>
  );

  switch (shot.view) {
    // ------------------------------------------------------------------ s1-a and s9-a: the planned trap lets go
    // THE SIGNATURE SHOT. The trap is big in frame on its post, in dashed plan ink (it is not built yet).
    // The door swings, a stream of muted flies and a beetle pours out over the brush, the door shuts on
    // one teal fly. In s9 the same picture returns and the hold's tag flips teal: the early warning.
    case 'trap-door': {
      const ending = shot.scene_id === 's9';
      const open = ending ? since('s9-door') : since('s1-door');
      const shut = ending ? -1 : since('s1-shut');
      const door = shut > 0 ? clamp01(1 - shut / 0.35) : clamp01(0.9 + open / 0.5) * (1 + 0.08 * Math.sin(Math.max(0, open) * 9) * Math.exp(-open * 2));
      const flow = clamp01(0.45 + open / 2.4);
      const flip = ending ? clamp01((since('s9-door') - 0.9) / 0.3) : 0;
      const sway = followThrough(frame, fps, ending ? at('s9-door') : at('s1-door'), {amp: 3});
      const tx = 520, ty = 1225;
      return svg(
        <g>
          {ground(3)}
          <Mesquite P={P} x={140} y={horizon + 80} s={1.1} seed={4} />
          <Mesquite P={P} x={1000} y={horizon + 60} s={0.8} seed={9} />
          <FencePost P={P} x={260} y={1700} h={1100} />
          <KeepTrap P={P} x={tx} y={ty} s={1.8} door={door} kept={1} frame={frame} ghost={0} tilt={sway}
            tag={flip > 0.5 ? 'EARLY WARNING' : 'PLANNED'} />
          {flip > 0 && <circle cx={tx - 150 * 1.8 + 90 * 1.8} cy={ty - 190 * 1.8} r={80 * pop(flip * 0.5)} fill="none" stroke={p.accent} strokeWidth={7} />}
          {ending
            ? person(RANCHER, 880, 1830, 1.7, beat(open - 0.3, 'crossed', 'think'), open > 0.6 ? 'happy' : 'thinking', -0.5 + 0.12 * Math.sin(Math.max(0, open) * 6) * Math.exp(-Math.max(0, open)))
            : person(TECH, 880, 1830, 1.75, {pose: 'panic'}, 'surprised', -0.55 - 0.08 * Math.sin(Math.max(0, open) * 3))}
          <Stream P={P} x0={tx + 105 * 1.8} y0={ty - 195 * 1.8} x1={1200} y1={ty - 540} u={Math.max(0, open + 0.6) * 0.55} n={14} frame={frame} seed={ending ? 50 : 0} s={2.5} spread={120} loop />
        </g>,
      );
    }
    // ------------------------------------------------------------------ s1-b: the one it keeps
    case 'hold-close': {
      const s = since('s1-shut');
      const ring = clamp01(s / 0.4);
      return svg(
        <g>
          {ground(5, false)}
          <FencePost P={P} x={-60} y={2000} h={1700} s={1} />
          <KeepTrap P={P} x={520} y={1180} s={2.3} door={clamp01(1 - s / 0.3)} kept={1} frame={frame} ghost={0} tag="" />
          <circle cx={520 - 345 + 90 * 2.3 - 25} cy={1180 - 340 * 2.3 + 150 * 2.3} r={90 * pop(ring)} fill="none" stroke={p.accent} strokeWidth={8} />
          <Stream P={P} x0={880} y0={500} x1={1200} y1={300} u={0.6 + 0.4 * clamp01(shot_s / 1.5)} n={6} frame={frame} seed={11} s={1.2} />
        </g>,
      );
    }
    // ------------------------------------------------------------------ s2-a: the rancher checks the calf's leg
    case 'calf-rancher': {
      const s = since('s2-calf');
      const lift = clamp01(Math.sin(Math.max(0, s) * 2.4) * 0.6 + 0.2);
      return svg(
        <g>
          {ground(7)}
          <Mesquite P={P} x={900} y={horizon + 50} s={0.9} seed={12} />
          {(() => {
            const rs = 1.75, rx = 840, ry = 1760, turn = -0.6, cs = 1.25;
            const h = figureHandsV3('point', {body: RANCHER.body, face: RANCHER.face, turn, dir: -1});
            const hx = rx + h.r.x * rs, hy = ry + h.r.y * rs;
            return (
              <g>
                <Calf P={P} x={hx - 140 * cs} y={hy + 103 * cs} s={cs} lift={lift} frame={frame} scrape />
                {person(RANCHER, rx, ry, rs, beat(s, 'stand', 'point'), s > 0.2 ? 'worried' : 'thinking', turn)}
              </g>
            );
          })()}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s2-b: Zavala County, the fence line
    case 'fence-wide': {
      const s = since('s2-tag');
      return svg(
        <g>
          {ground(9)}
          {[0, 1, 2, 3].map((i) => <FencePost key={i} P={P} x={-80 + i * 380} y={horizon + 260 + i * 6} h={300} s={0.9} />)}
          <Mesquite P={P} x={760} y={horizon + 110} s={1.2} seed={21} />
          <Calf P={P} x={330} y={1210} s={0.85} lift={0.4} frame={frame} />
          {person(RANCHER, 700, 1740, 1.6, beat(s, 'reach', 'hips'), s > 0.2 ? 'determined' : 'worried', 0.4)}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s3-a: the fly finds the scrape
    case 'wound-close': {
      const s = since('s3-fly');
      const land = ease(clamp01(s / 1.1));
      const fx = lerp(1000, 600, land), fy = lerp(480, 920, land) - Math.sin(land * Math.PI) * 140;
      const eggs = clamp01((s - 1.2) / 0.5);
      return svg(
        <g>
          {ground(13, false)}
          {/* the calf's near hind leg and flank, close, filling the frame; the scrape sits mid frame */}
          <Calf P={P} x={560 - 140 * 3.2} y={950 + 103 * 3.2} s={3.2} frame={frame} scrape />
          {Array.from({length: 9}, (_, i) => (
            <ellipse key={i} cx={548 + (i % 5) * 16} cy={942 + Math.floor(i / 5) * 14} rx={7} ry={4.5} fill={p.accent} stroke={p.ink} strokeWidth={2}
              opacity={clamp01(eggs * 9 - i)} />
          ))}
          <Insect P={P} x={fx} y={fy} s={2.4} kind="wild" angle={land < 1 ? 130 : 200} frame={frame} flying={land < 1} />
        </g>,
      );
    }
    // ------------------------------------------------------------------ s3-b: the 1976 ledger
    case 'tally-1976':
      return svg(<CattleLedger P={P} u={clamp01(since('s3-tally') / 2.4)} frame={frame} />);
    // ------------------------------------------------------------------ s4-a: the sterile drift lands on the wire
    // The number made physical: a violet drift settles on the wire, the post and the tech's cap brim, and
    // thickens until it blankets the whole fence line (s4-count).
    case 'drift-wire': {
      const s = since('s4-drop');
      const thick = clamp01(since('s4-count') / 1.4);
      const n = Math.round(Math.max(70 * clamp01(s / 3.6), lerp(18, 80, thick)));
      const pts = Array.from({length: 84}, (_, i) => ({
        x: hash01(i * 3) * 1080, y0: -60 - hash01(i * 5) * 300,
        y1: i % 3 === 0 ? 780 + hash01(i) * 60 : i % 3 === 1 ? 930 + hash01(i * 7) * 50 : 420 + hash01(i * 9) * 300,
      }));
      return svg(
        <g>
          {ground(17)}
          <path d="M-40 800 Q540 840 1120 790 M-40 950 Q540 990 1120 940" stroke={p.ink} strokeWidth={5} fill="none" />
          <FencePost P={P} x={240} y={1500} h={900} />
          {pts.slice(0, n).map((q, i) => {
            const t = clamp01((s - (i / 80) * 3.4) / 1.1);
            const y = lerp(q.y0, q.y1, ease(t));
            return <Insect key={i} P={P} x={q.x + Math.sin(frame * 0.1 + i) * (1 - t) * 30} y={y} s={0.9} kind="sterile" angle={t < 1 ? 70 : 10 * (i % 5)}
              frame={frame} flying={t < 1} seed={i} />;
          })}
          {person(TECH, 760, 1800, 1.85, beat(s - 0.4, 'stand', 'reach'), s > 0.5 ? 'surprised' : 'thinking', -0.4)}
          {Array.from({length: Math.round(6 * clamp01((s - 1) / 1))}, (_, i) => (
            <Insect key={`c${i}`} P={P} x={640 + i * 34} y={780 + (i % 2) * 10} s={0.8} kind="sterile" angle={i * 40} />
          ))}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s4-b: a pair, and eggs that don't hatch
    case 'mate-eggs': {
      const s = since('s4-eggs');
      const meet = ease(clamp01(s / 0.7));
      return svg(
        <g>
          <text x={540} y={520} textAnchor="middle" fontFamily={voice.display} fontWeight={700} fontSize={54} fill={p.ink}>WILD MEETS STERILE</text>
          <Insect P={P} x={lerp(120, 420, meet)} y={730} s={4.6} kind="wild" angle={0} frame={frame} flying={meet < 1} />
          <Insect P={P} x={lerp(960, 660, meet)} y={730} s={4.6} kind="sterile" angle={180} frame={frame} flying={meet < 1} />
          <path d="M150 880 L930 880" stroke={p.ink} strokeWidth={4} strokeDasharray="10 10" />
          {Array.from({length: 8}, (_, i) => {
            const k = clamp01((s - 0.8 - i * 0.12) / 0.25);
            const x = 200 + i * 96, y = 1010;
            return (
              <g key={i} opacity={clamp01((s - 0.6 - i * 0.06) * 4)}>
                <ellipse cx={x} cy={y} rx={36} ry={52} fill={mix(p.paper, P.muted, 0.35 * k)} stroke={p.ink} strokeWidth={5} />
                {k > 0 && <path d={`M${x - 26 * k} ${y - 26 * k} L${x + 26 * k} ${y + 26 * k} M${x + 26 * k} ${y - 26 * k} L${x - 26 * k} ${y + 26 * k}`}
                  stroke={p.ink} strokeWidth={7} strokeLinecap="round" />}
              </g>
            );
          })}
          <text x={540} y={1160} textAnchor="middle" fontFamily={voice.body} fontWeight={700} fontSize={38} fill={p.ink} letterSpacing={3}
            opacity={clamp01((s - 1.6) * 3)}>EGGS THAT DON'T HATCH</text>
        </g>,
      );
    }
    // ------------------------------------------------------------------ s5-a: an ordinary trap fills black
    case 'jar-black': {
      const s = since('s5-jar');
      const full = clamp01(s / 1.6);
      const bulge = full > 0.9 ? Math.sin(frame * 0.6) * 4 : 0;
      return svg(
        <g>
          {ground(19)}
          <FencePost P={P} x={240} y={1700} h={1300} />
          <KeepTrap P={P} x={540} y={1100 + bulge} s={2} ordinary full={full} frame={frame} tag="ORDINARY" door={0} />
          <Stream P={P} x0={1150} y0={300} x1={560} y1={1110} u={clamp01(s / 1.4)} n={14} frame={frame} seed={33} s={1.1}
            kinds={['sterile', 'beetle', 'moth', 'housefly', 'sterile'] as Bug[]} />
        </g>,
      );
    }
    // ------------------------------------------------------------------ s5-b: sorting by hand on the tailgate
    case 'sort-tray': {
      const s = since('s5-sort');
      const own = since('s5-own');
      const sorted = clamp01(s / 3.2) * 0.45;
      const pinch = own > 0 ? clamp01(own / 0.2) : 0.5 + 0.5 * Math.sin(frame * 0.5);
      const tw = own > 0 ? {x: 610, y: 1010 - ease(clamp01(own / 0.6)) * 140} : {x: 420 + Math.sin(frame * 0.11) * 80, y: 1020};
      return svg(
        <g>
          {ground(23)}
          {(() => {
            // CLOSE: the tech bends over the tray on the tailgate, tweezers in his right hand
            const ts = 2.2, tx = 620, ty = 1640, turn = -0.25;
            const h = figureHandsV3('reach', {body: TECH.body, face: TECH.face, turn, dir: -1});
            const rx = tx + h.r.x * ts, ry = ty + h.r.y * ts, lx = tx + h.l.x * ts, ly = ty + h.l.y * ts;
            const dip = own > 0 ? -ease(clamp01(own / 0.6)) * 90 : Math.sin(frame * 0.2) * 14;
            const glove = mix(p.paper, '#3b6f8a', 0.55);
            return (
              <g>
                {person(TECH, tx, ty, ts, beat(s, 'reach', 'reach'), own > 0 ? 'angry' : s > 0.5 ? 'worried' : 'thinking', turn)}
                <rect x={-40} y={Math.max(ry, ly) + 30} width={1160} height={600} fill={mix(p.paper, p.sky, 0.35)} stroke={p.ink} strokeWidth={6} />
                <Tray P={P} x={540} y={Math.max(ry, ly) - 10} s={0.95} sorted={sorted} frame={frame} clock={Math.max(0, s) * 0.6} />
                <ellipse cx={lx} cy={ly + 6} rx={36} ry={28} fill={glove} stroke={p.ink} strokeWidth={5} />
                {own > 0 && <Insect P={P} x={rx - 4} y={ry + dip + 190} s={1.4} kind="sterile" angle={-80} />}
                <Tweezers P={P} x={rx} y={ry + 160 + dip} angle={0} pinch={pinch} arm={false} />
              </g>
            );
          })()}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s6-a: Wang at the bench
    case 'lab-bench': {
      const s = since('s6-wang');
      const slide = ease(clamp01((s - 0.4) / 0.8));
      return svg(
        <g>
          <Lab P={P} benchY={1180} />
          <FruitFlyTrap P={P} x={190} y={1180} s={1.0} />
          {(() => {
            // he walks in holding the drawing, then sets it down on the bench and points at it
            const placed = s > 1.5;
            const walk = ease(clamp01(s / 1.4));
            const ws = 1.75, wx = lerp(900, 760, walk), wy = 1760, turn = -0.4;
            const pose: FigurePose = placed ? 'point' : 'hold';
            const h = figureHandsV3(pose === 'hold' ? 'hold' : 'reach', {body: WANG.body, face: WANG.face, turn, dir: -1});
            const hx = wx + ((h.l.x + h.r.x) / 2) * ws, hy = wy + ((h.l.y + h.r.y) / 2) * ws;
            const set = ease(clamp01((s - 1.5) / 0.5));
            return (
              <g>
                <Sketch P={P} x={lerp(hx - 30, 470, set)} y={lerp(hy - 60, 1150, set)} s={0.8} u={1} />
                {person(WANG, wx, wy, ws, placed ? beat(s - 1.5, 'hold', 'point') : {pose: 'hold'}, s > 1.6 ? 'thinking' : 'neutral', turn)}
              </g>
            );
          })()}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s6-b: MECHANISM, what goes in and the call
    // FIG. THE PLANNED TRAP. A cutaway in the tag plate's lettering: (1) one fly enters at the mouth, (2) the
    // AI's call clicks a tag on each fly, teal wild female, violet sterile. No sensor or camera is drawn.
    case 'mech-gates': {
      // FIG. THE PLANNED TRAP, a big cutaway in the trap's own tin. (1) On "A fly goes in" ONE fly walks up through
      // the cone into the chamber. (2) On "wild from sterile" the AI's call sweeps the chamber and clicks a tag onto
      // each fly: teal WILD FEMALE, violet STERILE. No camera or sensor is drawn: the release names none.
      const sin = since('s6-in');
      const call = since('s6-call');
      const enter = ease(clamp01(sin / 0.8));
      const enter2 = ease(clamp01((call + 0.3) / 0.6));
      const sweep = clamp01(call / 0.7);
      const tag1 = pop(call - 0.25), tag2 = pop(call - 0.75);
      const box = {x: 110, y: 590, w: 860, h: 520};
      const step = call > 0 ? 1 : 0;
      const steps = ['1. ONE FLY GOES IN', '2. THE AI TELLS THEM APART'];
      return svg(
        <g>
          <text x={110} y={505} fontFamily={voice.display} fontWeight={700} fontSize={46} fill={p.ink}>FIG. THE PLANNED TRAP</text>
          <g transform={`translate(110 545) scale(${pop(Math.max(sin, call) < 0 ? 0 : 1)})`}>
            <rect x={0} y={-34} width={step ? 560 : 440} height={50} fill={p.ink} />
            <text x={16} y={2} fontFamily={voice.body} fontWeight={700} fontSize={32} fill={p.paper} letterSpacing={1}>{steps[step]}</text>
          </g>
          <rect x={box.x + 14} y={box.y + 16} width={box.w} height={box.h} fill={rgba(p.ink, 0.18)} />
          <rect x={box.x} y={box.y} width={box.w} height={box.h} fill={P.tin} stroke={p.ink} strokeWidth={7} />
          <rect x={box.x + 40} y={box.y + 40} width={box.w - 80} height={box.h - 170} fill={mix(p.paper, p.sky, 0.3)} stroke={p.ink} strokeWidth={5} />
          {/* the cone the fly walks up through, at the bottom middle */}
          <path d={`M${box.x + 330} ${box.y + box.h} L${box.x + 400} ${box.y + box.h - 130} L${box.x + 460} ${box.y + box.h - 130} L${box.x + 530} ${box.y + box.h}`}
            fill={mix(P.tin, p.shade, 0.3)} stroke={p.ink} strokeWidth={5} />
          {/* the hold on the left, the exit door on the right */}
          <rect x={box.x + 60} y={box.y + 300} width={170} height={150} fill={mix(p.paper, p.accent, 0.1)} stroke={p.ink} strokeWidth={4} />
          <text x={box.x + 145} y={box.y + 290} textAnchor="middle" fontFamily={voice.body} fontWeight={700} fontSize={28} fill={p.ink}>HOLD</text>
          <rect x={box.x + box.w - 60} y={box.y + 120} width={24} height={220} fill={mix(P.tin, p.shade, 0.3)} stroke={p.ink} strokeWidth={4} />
          <text x={box.x + box.w - 70} y={box.y + 380} textAnchor="end" fontFamily={voice.body} fontWeight={700} fontSize={28} fill={p.ink}>DOOR</text>
          {/* the AI's call: a band that sweeps the chamber once, in the accent */}
          {call > 0 && sweep < 1 && <rect x={box.x + 40 + sweep * (box.w - 100)} y={box.y + 40} width={20} height={box.h - 170} fill={p.accent} opacity={0.85} />}
          {/* the flies, big */}
          {sin > 0 && <Insect P={P} x={box.x + 400} y={lerp(box.y + box.h + 40, box.y + 230, enter)} s={3.4} kind="wild" angle={-90} frame={frame} />}
          {call > -0.3 && <Insect P={P} x={box.x + 560} y={lerp(box.y + box.h + 40, box.y + 330, enter2)} s={3.4} kind="sterile" angle={-90} frame={frame} />}
          {person(TECH, 930, 1800, 1.3, beat(call, 'think', 'point'), call > 0.3 ? 'surprised' : 'thinking', -0.5)}
          {call > 0.25 && (
            <g transform={`translate(${box.x + 400} ${box.y + 120}) scale(${tag1})`}>
              <path d="M-110 -30 L90 -30 L112 0 L90 30 L-110 30 Z" fill={p.accent} stroke={p.ink} strokeWidth={4} />
              <text x={-8} y={11} textAnchor="middle" fontFamily={voice.display} fontWeight={700} fontSize={30} fill={p.paper}>WILD FEMALE</text>
            </g>
          )}
          {call > 0.75 && (
            <g transform={`translate(${box.x + 600} ${box.y + 440}) scale(${tag2})`}>
              <path d="M-90 -30 L80 -30 L102 0 L80 30 L-90 30 Z" fill={p.accent2} stroke={p.ink} strokeWidth={4} />
              <text x={-4} y={11} textAnchor="middle" fontFamily={voice.display} fontWeight={700} fontSize={30} fill={p.paper}>STERILE</text>
            </g>
          )}
        </g>,
      );
    }
    case 'mech-out': {
      const s = since('s6-free');
      const out = ease(clamp01(s / 1.2));
      const drop = ease(clamp01((s - 0.2) / 0.6));
      const box = {x: 160, y: 560, w: 760, h: 560};
      return svg(
        <g>
          <text x={160} y={500} fontFamily={voice.display} fontWeight={700} fontSize={46} fill={p.ink}>FIG. THE PLANNED TRAP</text>
          <rect x={box.x + 14} y={box.y + 16} width={box.w} height={box.h} fill={rgba(p.ink, 0.15)} />
          <rect x={box.x} y={box.y} width={box.w} height={box.h} fill={mix(p.paper, '#ffffff', 0.3)} stroke={p.ink} strokeWidth={6} />
          <rect x={box.x + 30} y={box.y + 380} width={160} height={150} fill={mix(p.paper, p.accent, 0.08 + 0.15 * drop)} stroke={p.ink} strokeWidth={4} />
          {/* the door swings open on screen right */}
          <g transform={`translate(${box.x + box.w} ${box.y + 160})`}>
            <rect x={0} y={0} width={20 + 120 * out} height={180} fill={P.tin} stroke={p.ink} strokeWidth={4} transform={`skewY(${-20 * out})`} />
          </g>
          <Insect P={P} x={lerp(box.x + 330, box.x + 110, drop)} y={lerp(box.y + 270, box.y + 470, drop)} s={2.2} kind="wild" angle={lerp(-90, 10, drop)} frame={frame} />
          <Insect P={P} x={lerp(box.x + 450, box.x + box.w - 70, out)} y={box.y + 250} s={2.4} kind="sterile" angle={0} frame={frame} />
          <Insect P={P} x={lerp(box.x + 520, box.x + box.w + 120, ease(clamp01((s - 0.3) / 1)))} y={box.y + 330} s={1.8} kind="moth" angle={0} frame={frame} flying />
          <Insect P={P} x={lerp(box.x + 400, box.x + box.w + 60, ease(clamp01((s - 0.5) / 1)))} y={box.y + 400} s={1.8} kind="beetle" angle={0} frame={frame} />
          <g transform={`translate(${box.x + 110} ${box.y + 380 - 40}) scale(${pop(s - 0.7)})`}>
            <path d="M-60 -24 L60 -24 L76 0 L60 24 L-60 24 Z" fill={p.accent} stroke={p.ink} strokeWidth={4} />
            <text x={0} y={10} textAnchor="middle" fontFamily={voice.display} fontWeight={700} fontSize={28} fill={p.paper}>KEPT</text>
          </g>
          <text x={box.x + box.w - 10} y={box.y + 120} textAnchor="end" fontFamily={voice.display} fontWeight={700} fontSize={34} fill={p.accent2}
            opacity={clamp01((s - 0.6) * 3)}>FLIES FREE</text>
          <g transform="translate(160 545)">
            <rect x={0} y={-34} width={560} height={50} fill={p.ink} />
            <text x={16} y={2} fontFamily={voice.body} fontWeight={700} fontSize={32} fill={p.paper} letterSpacing={1}>3. KEEP ONE, FREE THE REST</text>
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ s7-a: the old way, 100+ traps
    case 'trap-map': {
      const s = since('s7-map');
      const n = Math.round(106 * clamp01(s / 2.2));
      return svg(
        <g>
          <text x={540} y={500} textAnchor="middle" fontFamily={voice.display} fontWeight={700} fontSize={50} fill={p.ink}>SCREWWORM TRAPS USDA WATCHES</text>
          {Array.from({length: n}, (_, i) => {
            const c = i % 10, r = Math.floor(i / 10);
            const k = pop(clamp01(s - i * 0.022) * 1.5);
            return (
              <g key={i} transform={`translate(${150 + c * 87} ${600 + r * 62}) scale(${Math.min(1.1, k) * 0.5})`}>
                <rect x={-40} y={-50} width={80} height={70} fill={P.tin} stroke={p.ink} strokeWidth={5} />
                <path d="M-48 -50 L48 -50 L40 -70 L-40 -70 Z" fill={shd(P.tin, 0.25)} stroke={p.ink} strokeWidth={5} />
                <path d="M-22 20 L22 20 L8 40 L-8 40 Z" fill={shd(P.tin, 0.35)} stroke={p.ink} strokeWidth={4} />
              </g>
            );
          })}
          <text x={540} y={1260} textAnchor="middle" fontFamily={voice.display} fontWeight={700} fontSize={84} fill={p.ink} opacity={0}>{n}</text>
        </g>,
      );
    }
    // ------------------------------------------------------------------ s7-b: the tech checks an ordinary trap, and the drift answers
    case 'post-check': {
      const s = since('s7-24h');
      const drift = clamp01(s / 1.4);
      return svg(
        <g>
          {ground(29)}
          <Mesquite P={P} x={860} y={horizon + 70} s={1.1} seed={31} />
          <FencePost P={P} x={330} y={1560} h={980} />
          <KeepTrap P={P} x={480} y={1000} s={1.2} ordinary full={0.35} frame={frame} tag="CHECKED" />
          {Array.from({length: Math.round(24 * drift)}, (_, i) => (
            <Insect key={i} P={P} x={hash01(i * 3) * 1080} y={lerp(-40, 380 + hash01(i * 7) * 160, ease(clamp01(drift * 1.3 - i / 60)))} s={0.85}
              kind="sterile" angle={80} frame={frame} flying seed={i} />
          ))}
          {person(TECH, 780, 1780, 1.75, beat(s, 'reach', 'hips'), s > 0.3 ? 'proud' : 'determined', -0.45)}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s8-a: not built yet, SPRING pinned to the outline
    case 'spring-pin': {
      const g = since('s8-ghost');
      const pin = drive(since('s8-spring'));
      const tap = g > 0 && g < 0.9 ? Math.max(0, Math.sin(g * Math.PI * 4)) * 6 : 0;
      return svg(
        <g>
          <Lab P={P} benchY={1500} win={false} />
          <KeepTrap P={P} x={430} y={1480} s={2.3} ghost={1} frame={frame} tag="" />
          {(() => {
            const ws = 2.3, wx = 860, wy = 2080, turn = -0.6;
            const h = figureHandsV3('reach', {body: WANG.body, face: WANG.face, turn, dir: -1});
            const hx = wx + h.r.x * ws, hy = wy + h.r.y * ws;
            const tagX = lerp(hx, 330, Math.min(1, Math.max(0, pin))), tagY = lerp(Math.min(hy, 1100), 760, Math.min(1, Math.max(0, pin)));
            return (
              <g>
                {person(WANG, wx, wy, ws, beat(g - 0.3, 'think', 'reach'), g > 0.9 ? 'determined' : 'worried', turn + tap * 0.01)}
                <g transform={`translate(${tagX} ${tagY}) rotate(-6)`} opacity={pin > 0 ? 1 : 0}>
                  <path d="M-90 0 L90 0 L90 70 L-90 70 L-106 35 Z" fill={p.paper} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
                  <text x={4} y={50} textAnchor="middle" fontFamily={voice.display} fontWeight={700} fontSize={36} fill={p.accent}>SPRING</text>
                </g>
              </g>
            );
          })()}
        </g>,
      );
    }
    default:
      return svg(<g>{ground(1)}<FencePost P={P} x={540} y={1500} h={900} /></g>);
  }
};
