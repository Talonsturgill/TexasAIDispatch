import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import type {FilmRenderProps} from '../../../modern/types';
import {actionWindows, type DirectedScene} from '../../../lib/direction';
import {followThrough} from '../../../lib/motion';
import type {FigureEmotion, FigurePose} from '../../../look/Figure';
import {FigureV3, SKIN_V3, HAIR_V3, figureHandsV3, personFromSpec, type FigureV3Props} from '../../../look3/FigureV3';
import {
  CITY_PATH, CityTruck, Cone, Pin, Pothole, Robotaxi, Shadow, Shovel, SignPanel, Slip, Street, Tablet, Tamper, Trace,
  clamp01, drive, ease, hash01, jolt, lerp, mix, pop, rgba, svg, usePaint,
} from './parts';

/**
 * dip-pin-1204 (December 4th, 2026): "The car felt the pothole". In Austin, Waymo robotaxis log the dip
 * when a wheel drops into a pothole (c8, c21, c18) and send a latitude, a longitude and the side of the
 * street (c15, c1) free through Waze for Cities (c11, c22) to city crews, who decide whether it needs a
 * repair (c13). A crew filled one in Hancock (c6). Crews filled more than 1,800 resident-reported potholes
 * in 2025 (c12, c2). By late June the cars had flagged several dozen (c3) and drive 130 of 305 square
 * miles (c9). 311 stays (c14); Austin started folding the data into it (c20) and is still learning to
 * verify it (c17).
 *
 * LOOK V3. Art: sign plate, condensed type, noon light, no texture, a Hancock cottage street. Accent
 * orange is what the CAR reports (the dip, its pin, the car flags). accent2 blue is what RESIDENTS report
 * (311 slips, the caller's phone). Lead: THE DIP PIN, an orange map pin that lifts off the car's roof.
 * The robotaxi has NO FACE: a flat headlight slit, a plain roof drum, and it acts through its wheel.
 * Throughline: the pothole. Open with water (s1), a pin on the crew's map (s4), coned and filled (s6),
 * a flat patch the car rolls over with no dip and no pin (s9).
 *
 * The exterior views draw the street side-on with the cottage row standing in front of the region's
 * horizon, so central Austin keeps its sky and never gets a grain elevator. People are illustrative new
 * role ids. BANDS: plate band (top left, y 250 to 400), the hook band in the first 3.4 s, and the caption
 * bar (y 1240 down) stay clear of faces and drawn type.
 */
const YBARRA = personFromSpec('crew-lead-ybarra', {
  skin: SKIN_V3[4], hair: 'bun', hairColor: HAIR_V3[1], hat: 'cap', hatColor: '#3f6d8c',
  top: 'hivis', shirt: '#d9c43a', pants: '#3b4252', trim: '#e8e4da',
  face: {age: 'smile', facialHair: 'none', glasses: 'none'}, body: {build: 'broad', posture: 'upright', height: 0.95},
});
const DUNN = personFromSpec('crew-hand-dunn', {
  skin: SKIN_V3[1], hair: 'short', hairColor: HAIR_V3[6], hat: 'hardhat', hatColor: '#e8e4da',
  top: 'hivis', shirt: '#d9c43a', pants: '#55524a', trim: '#e8e4da',
  face: {age: 'wrinkles', facialHair: 'stubble', glasses: 'none'}, body: {build: 'slim', posture: 'lean', height: 1.03},
});
const TRAN = personFromSpec('rider-tran', {
  skin: SKIN_V3[2], hair: 'short', hairColor: HAIR_V3[0], hat: 'none',
  top: 'tee', shirt: '#7a3b3b', pants: '#2c3440', trim: '#e8e4da',
  face: {age: 'none', facialHair: 'none', glasses: 'none'}, body: {build: 'slim', posture: 'slouch', height: 0.97},
});
const WHITFIELD = personFromSpec('caller-whitfield', {
  skin: SKIN_V3[6], hair: 'short', hairColor: HAIR_V3[6], hat: 'none',
  top: 'snap', shirt: '#8fa3b8', pants: '#4a4a48', trim: '#e8e4da',
  face: {age: 'greyTemples', facialHair: 'beard', glasses: 'rect'}, body: {build: 'heavy', posture: 'upright', height: 0.98},
});

export const DipPinFilm: React.FC<FilmRenderProps> = ({board, shot, time_s, shot_s}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const P = usePaint();
  const {p, shd, voice} = P;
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
  const phone = (lit = 1) => (
    <g>
      <rect x={-16} y={-34} width={32} height={60} rx={6} fill={mix(p.ink, p.shade, 0.2)} stroke={p.ink} strokeWidth={3} />
      <rect x={-11} y={-28} width={22} height={24} fill={lit ? p.accent2 : mix(p.ink, p.shade, 0.4)} />
    </g>
  );
  const title = (text: string, x: number, y: number, size = 54, color = p.ink, anchor: 'start' | 'middle' = 'middle') => (
    <text x={x} y={y} textAnchor={anchor} fontFamily={voice.display} fontWeight={700} fontSize={size} fill={color} letterSpacing={2}>{text}</text>
  );

  switch (shot.view) {
    // ------------------------------------------------------------------ s1-a: the back seat, the cup jumps
    // Inside the car, looking forward between the front seats: the driver's seat is EMPTY and the wheel turns
    // by itself. The rider slouches at screen right. The iced coffee in the cupholder up front: at the jolt
    // every ice cube leaps. The windshield and side glass are left open so the stage's sky shows through.
    case 'backseat': {
      const s = since('s1-jolt');
      const j = jolt(s - 0.15);
      const hop = Math.max(0, Math.sin(clamp01((s + 0.25) / 0.8) * Math.PI));
      const steer = Math.sin(time_s * 1.3) * 6;
      const cab = mix(p.ink, p.shade, 0.55);
      return svg(
        <g transform={`translate(0 ${j * 26})`}>
          {/* the cabin shell: roof liner, pillars and dash, with the glass open */}
          <path d="M-20 -20 L1100 -20 L1100 230 C900 200 700 190 540 190 C380 190 180 200 -20 230 Z" fill={mix(p.paper, p.shade, 0.25)} stroke={p.ink} strokeWidth={6} />
          <path d="M-20 600 C180 560 380 540 540 540 C700 540 900 560 1100 600 L1100 760 L-20 760 Z" fill="none" stroke={p.ink} strokeWidth={6} />
          <path d="M-20 520 L150 560 L120 1000 L-20 1000 Z M1100 520 L930 560 L960 1000 L1100 1000 Z" fill={cab} stroke={p.ink} strokeWidth={5} />
          <rect x={-20} y={960} width={1120} height={980} fill={mix(p.ink, p.shade, 0.5)} />
          {/* the dash */}
          <path d="M100 900 C300 840 780 840 980 900 L1000 1000 L80 1000 Z" fill={mix(p.ink, p.shade, 0.35)} stroke={p.ink} strokeWidth={5} />
          {/* the empty driver's seat and the wheel turning on its own */}
          <g transform={`translate(360 1000)`}>
            <path d="M-130 0 L-120 -300 C-118 -330 118 -330 120 -300 L130 0 Z" fill={mix(p.accent2, p.ink, 0.55)} stroke={p.ink} strokeWidth={5} />
            <rect x={-60} y={-400} width={120} height={80} rx={22} fill={mix(p.accent2, p.ink, 0.55)} stroke={p.ink} strokeWidth={5} />
          </g>
          <g transform={`translate(340 860) rotate(${steer})`}>
            <circle r={110} fill="none" stroke={p.ink} strokeWidth={22} />
            <path d="M-100 10 L100 10 M0 10 L0 100" stroke={p.ink} strokeWidth={16} />
          </g>
          {/* the passenger seat up front */}
          <g transform="translate(760 1010)">
            <path d="M-120 0 L-110 -290 C-108 -320 108 -320 110 -290 L120 0 Z" fill={mix(p.accent2, p.ink, 0.55)} stroke={p.ink} strokeWidth={5} />
            <rect x={-56} y={-380} width={112} height={76} rx={22} fill={mix(p.accent2, p.ink, 0.55)} stroke={p.ink} strokeWidth={5} />
          </g>
          {/* the rider, slouched at screen right, behind the console */}
          {person(TRAN, 880, 2050, 2.0, {pose: 'stand'}, 'neutral', -0.55)}
          <path d="M640 1380 C760 1340 1000 1340 1100 1370 L1100 1940 L640 1940 Z" fill={mix(p.accent2, p.ink, 0.45)} stroke={p.ink} strokeWidth={6} />
          {/* the console and the cup in its holder, big in the foreground */}
          <path d="M380 1240 L700 1240 L760 1920 L320 1920 Z" fill={mix(p.ink, p.shade, 0.4)} stroke={p.ink} strokeWidth={6} />
          <ellipse cx={540} cy={1180} rx={86} ry={26} fill={mix(p.ink, p.shade, 0.15)} stroke={p.ink} strokeWidth={5} />
          <g transform={`translate(540 1180)`}>
            <path d="M-70 0 L-58 -300 L58 -300 L70 0 Z" fill={mix(p.paper, '#ffffff', 0.4)} fillOpacity={0.85} stroke={p.ink} strokeWidth={5} />
            <path d="M-66 -40 L-60 -230 L60 -230 L66 -40 Z" fill={mix('#9a6a42', p.paper, 0.15)} />
            {[0, 1, 2, 3].map((i) => {
              const up = hop * (90 + i * 30);
              return <rect key={i} x={-44 + i * 24} y={-250 - up - (i % 2) * 20} width={32} height={30} rx={5} fill={mix(p.paper, p.sky, 0.5)}
                stroke={p.ink} strokeWidth={3} transform={`rotate(${hop * (i % 2 ? 30 : -25)} ${-28 + i * 24} ${-235 - up})`} />;
            })}
            <rect x={-64} y={-318} width={128} height={22} rx={6} fill={mix(p.paper, p.shade, 0.25)} stroke={p.ink} strokeWidth={4} />
            <path d={`M20 -318 L40 -420`} stroke={p.accent2} strokeWidth={10} strokeLinecap="round" />
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ s1-b: the wheel drops, the pin lifts (SIGNATURE)
    case 'car-street': {
      const s = since('s1-wheel');
      const roll = clamp01((s + 1.2) / 1.2);
      const cx = lerp(160, 420, ease(roll));
      const sag = s > 0 ? Math.min(1.4, 1.4 * Math.exp(-s * 1.4) * (0.75 + 0.25 * Math.cos(s * 12))) : 0;
      const pinS = since('s1-pin');
      const pinY = 560 - Math.max(0, pinS) * 120;
      const sway = followThrough(frame, fps, at('s1-pin'), {amp: 8});
      return svg(
        <g>
          <Street P={P} curb={820} pan={shot_s * 30} />
          <Pothole P={P} x={cx + 290} y={1180} s={1.7} state={0} splash={s > 0 ? clamp01(s / 0.7) : 0} frame={frame} />
          <Robotaxi P={P} x={cx} y={1210} s={1.55} sag={sag} roll={-time_s * 4 * (1 - clamp01(s))} spin={time_s * 6} />
          {pinS > -0.1 && <g>
            <path d={`M${cx} 640 L${cx} ${pinY + 10}`} stroke={p.accent} strokeWidth={4} strokeDasharray="8 10" opacity={clamp01(pinS * 3)} />
            <Pin P={P} x={cx + sway} y={pinY} s={1.1 * pop(pinS + 0.1)} tilt={sway} />
          </g>}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s2-a: the caller on his porch dials 311
    case 'porch-call': {
      const s = since('s2-call');
      const fly = clamp01((s - 0.5) / 0.8);
      return svg(
        <g>
          {/* porch boards, a post and the screen door behind him */}
          <rect x={-20} y={560} width={1120} height={760} fill={mix('#c9b98f', p.shade, 0.15)} />
          {Array.from({length: 14}, (_, i) => <path key={i} d={`M-20 ${590 + i * 50} L1100 ${590 + i * 50}`} stroke={rgba(p.ink, 0.2)} strokeWidth={3} />)}
          <rect x={560} y={600} width={300} height={640} fill={mix(p.ink, p.shade, 0.5)} stroke={p.ink} strokeWidth={6} />
          {Array.from({length: 10}, (_, i) => <path key={`m${i}`} d={`M${575 + i * 28} 620 L${575 + i * 28} 1220`} stroke={rgba(p.paper, 0.18)} strokeWidth={2} />)}
          <rect x={60} y={480} width={46} height={800} fill={P.wood} stroke={p.ink} strokeWidth={5} />
          <rect x={-20} y={1240} width={1120} height={700} fill={mix(P.wood, p.shade, 0.3)} stroke={p.ink} strokeWidth={5} />
          {person(WHITFIELD, 420, 1900, 2.35, beat(s - 0.1, 'stand', 'think'), s > 0.3 ? 'angry' : 'worried', 0.35)}
          {s > 0 && (() => { const h = figureHandsV3('think', {body: WHITFIELD.body, face: WHITFIELD.face, turn: 0.35}).r;
            return <g transform={`translate(${420 + h.x * 2.35} ${1900 + h.y * 2.35 - 20}) rotate(-15) scale(2)`}>{phone(1)}</g>; })()}
          {fly > 0 && fly < 1 && <Slip P={P} x={lerp(520, 980, ease(fly))} y={lerp(1000, 520, ease(fly))} s={0.9} tilt={lerp(0, 25, fly)} />}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s2-b: the 311 tower grows past the porch
    case 'slip-tower': {
      const t = since('s2-tower');
      const g = clamp01(shot_s / 0.45);
      const n = Math.round(1800 * (1 - Math.pow(1 - g, 2.2)));
      const rows = Math.floor(clamp01((t + 0.5) / 2.0) * 34);
      const slap = since('s2-every');
      return svg(
        <g>
          <Street P={P} curb={1240} />
          <rect x={-20} y={1150} width={1120} height={100} fill={P.lawn} />
          {/* the tower of blue slips, each a little crooked */}
          {Array.from({length: rows}, (_, i) => (
            <Slip key={i} P={P} x={700 + (hash01(i * 3) - 0.5) * 30} y={1150 - i * 26} s={1.1} tilt={(hash01(i) - 0.5) * 10} label="311" />
          ))}
          {slap > 0 && <Slip P={P} x={700} y={lerp(300, 1150 - rows * 26, ease(clamp01(slap / 0.3)))} s={1.1} tilt={4} label="311" />}
          <text x={700} y={1150 - rows * 26 - 120} textAnchor="middle" fontFamily={voice.display} fontWeight={700} fontSize={110} fill={p.accent2}>
            {n.toLocaleString('en-US')}</text>
          {person(WHITFIELD, 260, 1700, 1.9, slap > 0 ? beat(slap - 0.3, 'reach', 'crossed') : {pose: 'stand'}, slap > 0.3 ? 'smug' : 'surprised', 0.45)}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s3-a MECHANISM step 1: the wheel drops, the dip is logged
    case 'mech-dip': {
      const s = Math.max(0, since('s3-drop'));
      const log = since('s3-log');
      const wx = lerp(380, 640, ease(clamp01(s / 1.4)));
      const inHole = wx > 520 ? clamp01((wx - 520) / 80) : 0;
      return svg(
        <g>
          {title('HOW THE CAR REPORTS IT', 540, 490, 60)}
          <path d="M80 515 L1000 515" stroke={p.ink} strokeWidth={3} />
          <g transform="translate(0 -110)">
          {/* the road in section with the hole cut into it */}
          <path d="M60 1000 L520 1000 C540 1090 740 1090 760 1000 L1020 1000 L1020 1070 L60 1070 Z" fill={P.asphalt} stroke={p.ink} strokeWidth={5} />
          <path d="M520 1000 C540 1090 740 1090 760 1000 Z" fill={mix(p.ink, P.asphalt, 0.45)} />
          {/* the wheel, its spring and the body corner */}
          <g transform={`translate(${wx} ${895 + inHole * 62 * (1 + 0.2 * Math.sin(s * 12) * Math.exp(-s))}) scale(1.5)`}>
            <circle r={70} fill={mix(p.ink, p.shade, 0.15)} stroke={p.ink} strokeWidth={6} />
            <circle r={30} fill={P.concrete} stroke={p.ink} strokeWidth={4} />
            <path d={`M0 -70 ${Array.from({length: 5}, (_, i) => `L${i % 2 ? 22 : -22} ${-76 - i * (13 - inHole * 4)}`).join(' ')} L0 ${-128 + inHole * 16}`} stroke={p.ink} strokeWidth={6} fill="none" />
            <rect x={-120} y={-162 + inHole * 16} width={240} height={36} rx={8} fill={P.carBody} stroke={p.ink} strokeWidth={4} />
            <text x={0} y={-136 + inHole * 16} textAnchor="middle" fontFamily={voice.display} fontWeight={700} fontSize={22} fill={p.ink} letterSpacing={2}>CAR BODY</text>
          </g>
          {/* the sensor strip under it, the trace runs and jags where the wheel dropped */}
          <rect x={80} y={1110} width={920} height={120} fill={mix(p.paper, '#ffffff', 0.4)} stroke={p.ink} strokeWidth={5} />
          {log > -2 && <Trace P={P} x={100} y={1170} w={880} run={clamp01(s / 1.5)} jag={clamp01((s - 1.1) / 0.3)} jagAt={0.6} />}
          {log > 0 && <circle cx={100 + 880 * 0.62} cy={1210} r={60 * pop(log)} fill="none" stroke={p.accent} strokeWidth={6} />}
          {title('THE DIP', 100 + 880 * 0.62 + 150, 1222, 34, p.accent)}
          </g>
          {/* the inset: inside the car at the same moment, the rider's ice jumps */}
          <g>
            <clipPath id="inset-clip"><rect x={70} y={630} width={330} height={250} rx={18} /></clipPath>
            <rect x={70} y={630} width={330} height={250} rx={18} fill={mix(p.paper, p.shade, 0.3)} />
            <g clipPath="url(#inset-clip)">
              <FigureV3 frame={frame} x={180} y={1230} scale={1.05} {...TRAN} pose="stand" emotion={log > 0 ? 'surprised' : 'neutral'} turn={0.4} />
              <g transform="translate(340 870)">
                <path d="M-34 0 L-28 -150 L28 -150 L34 0 Z" fill={mix(p.paper, '#ffffff', 0.4)} stroke={p.ink} strokeWidth={4} />
                {[0, 1, 2].map((i) => {
                  const hop = log > 0 ? Math.max(0, Math.sin(clamp01(log / 0.5) * Math.PI)) : 0;
                  return <rect key={i} x={-24 + i * 16} y={-140 - hop * (50 + i * 20)} width={18} height={18} rx={3} fill={mix(p.paper, p.sky, 0.5)} stroke={p.ink} strokeWidth={2.5} />;
                })}
              </g>
            </g>
            <rect x={70} y={630} width={330} height={250} rx={18} fill="none" stroke={p.ink} strokeWidth={6} />
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ s3-b MECHANISM step 2: the dip becomes a point
    case 'mech-point': {
      const fold = clamp01(since('s3-point') / 0.6);
      const lat = since('s3-lat');
      const side = since('s3-side');
      return svg(
        <g>
          {title('THE DIP BECOMES A POINT', 540, 560, 58)}
          <path d="M80 590 L1000 590" stroke={p.ink} strokeWidth={3} />
          <g opacity={1 - fold}><Trace P={P} x={100} y={760} w={880} run={1} jag={1} jagAt={0.45} /></g>
          <Pin P={P} x={540} y={lerp(800, 860, fold)} s={2.1 * pop(fold)} />
          <SignPanel P={P} x={540} y={960} w={560} text="LATITUDE" on={clamp01(lat / 0.3)} />
          <SignPanel P={P} x={540} y={1060} w={560} text="LONGITUDE" on={clamp01((lat - 0.5) / 0.3)} />
          <SignPanel P={P} x={540} y={1160} w={560} text="SIDE OF STREET" on={clamp01(side / 0.3)} accent />
        </g>,
      );
    }
    // ------------------------------------------------------------------ s4-a MECHANISM step 3: free through Waze for Cities
    case 'mech-route': {
      const s = Math.max(0, since('s4-route'));
      const u = ease(clamp01(s / 1.5));
      const path = (t: number) => ({x: lerp(220, 860, t), y: 1000 - Math.sin(t * Math.PI) * 320});
      const pt = path(u);
      return svg(
        <g>
          {title('FREE TO THE CITY', 540, 560, 60)}
          <path d="M80 590 L1000 590" stroke={p.ink} strokeWidth={3} />
          {/* the car on the left, the crew yard on the right */}
          <Robotaxi P={P} x={230} y={1180} s={0.55} rider={false} spin={time_s * 6} />
          {person(YBARRA, 860, 1230, 1.05, {pose: 'hold'}, u > 0.95 ? 'surprised' : 'neutral', -0.4,
            {holding: <rect x={-60} y={-40} width={120} height={80} rx={8} fill={mix(p.ink, p.shade, 0.25)} stroke={p.ink} strokeWidth={4} />})}
          <path d={`M220 1000 Q540 ${1000 - 640} 860 1000`} stroke={p.ink} strokeWidth={5} strokeDasharray="14 14" fill="none" />
          <rect x={350} y={860} width={380} height={70} rx={8} fill={p.paper} stroke={p.ink} strokeWidth={5} />
          {title('WAZE FOR CITIES', 540, 910, 36)}
          <Pin P={P} x={pt.x} y={pt.y} s={1.1} tilt={(u - 0.5) * 30} />
          {u > 0.95 && <SignPanel P={P} x={600} y={780} w={220} text="FREE" on={clamp01((s - 1.4) / 0.3)} accent size={52} />}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s4-b: the pin lands on the crew lead's tablet
    case 'crew-tablet': {
      const land = since('s4-land');
      const b = drive(land);
      return svg(
        <g>
          <Street P={P} curb={1000} pan={20} seed={3} />
          <CityTruck P={P} x={880} y={1280} s={0.9} light={0} frame={frame} />
          {person(YBARRA, 300, 2050, 2.6, {pose: 'hold'}, land > 0.3 ? 'surprised' : 'neutral', 0.25)}
          <Tablet P={P} x={560} y={1060} s={0.95} tilt={-4} pin={land > 0 ? clamp01(b) : 0} />
        </g>,
      );
    }
    // ------------------------------------------------------------------ s5-a: she zooms in on the pin
    case 'crew-review': {
      const s = since('s5-review');
      return svg(
        <g>
          {/* over her shoulder: the tablet big, her face in profile at left */}
          <Street P={P} curb={1000} pan={140} seed={6} />
          <Tablet P={P} x={600} y={820} s={1.45} zoom={clamp01(s / 0.7)} pin={1} />
          {person(YBARRA, 170, 2100, 2.7, {pose: 'think'}, 'thinking', 0.6)}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s5-b: REPAIR, the beacon starts turning
    case 'crew-truck': {
      const s = since('s5-decide');
      return svg(
        <g>
          <Street P={P} curb={1000} pan={60} seed={2} />
          <CityTruck P={P} x={720} y={1230} s={1.05} light={s > 0.3 ? 1 : 0} frame={frame} />
          {person(YBARRA, 260, 1820, 1.9, beat(s, 'hold', 'point'), s > 0.2 ? 'determined' : 'thinking', 0.4)}
          {s > 0 && <SignPanel P={P} x={330} y={760} w={260} text="REPAIR" on={clamp01(s / 0.3)} accent size={50} />}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s6-a: cones, hot mix, the crew at work
    case 'crew-fill': {
      const cones = since('s6-cones');
      const fill = since('s6-fill');
      const scoop = fill > 0 ? Math.sin(clamp01(fill / 0.9) * Math.PI) : 0;
      return svg(
        <g>
          <Street P={P} curb={820} pan={0} seed={4} />
          <Pothole P={P} x={560} y={1150} s={1.9} state={fill > 0.6 ? 2 : 0} frame={frame} />
          {[0, 1].map((i) => {
            const c = cones - i * 0.25;
            return c > 0 ? <Cone key={i} P={P} x={i ? 860 : 260} y={1190 - (1 - clamp01(c / 0.3)) * 200} s={0.9} tilt={i ? 4 : -3} /> : null;
          })}
          {person(YBARRA, 870, 1230, 1.32, beat(cones, 'stand', 'point'), fill > 0 ? 'happy' : 'determined', -0.5)}
          {person(DUNN, 250, 1235, 1.36, {pose: 'reach'}, 'determined', 0.4)}
          <Shovel P={P} x={420} y={1080 - scoop * 60} s={1} tilt={40 - scoop * 20} load={fill > 0 && fill < 0.6 ? 1 : 0} />
        </g>,
      );
    }
    // ------------------------------------------------------------------ s6-b: the tamper slams the patch flat
    case 'patch-close': {
      const s = since('s6-tamp');
      const k = Math.max(0, s);
      const hit = Math.abs(Math.sin(Math.min(k, 1.2) * Math.PI * 2.5));
      return svg(
        <g>
          <Street P={P} curb={700} seed={4} />
          <Cone P={P} x={170} y={1180} s={1} tilt={-4} />
          <Cone P={P} x={930} y={1200} s={1} tilt={5} />
          {person(YBARRA, 880, 1060, 0.9, beat(k - 0.9, 'hips', 'cheer'), k > 0.9 ? 'happy' : 'proud', -0.5)}
          <Pothole P={P} x={540} y={1120} s={3} state={k > 0.9 ? 3 : 2} frame={frame} />
          
          {hit < 0.15 && k > 0 && Array.from({length: 6}, (_, i) => (
            <path key={i} d={`M${560 + Math.cos(i) * 120} ${1110} l${Math.cos(i) * 50} ${-30 - (i % 3) * 10}`} stroke={p.ink} strokeWidth={5} strokeLinecap="round" />
          ))}
          <Shadow P={P} x={560} y={1090} w={230} />
          <FigureV3 frame={frame} x={560} y={1090 - hit * 50} scale={1.1} {...DUNN} pose="hold" emotion="determined" turn={-0.2}
            holding={<Tamper P={P} x={0} y={331 + hit * 38} s={0.92} />} />
        </g>,
      );
    }
    // ------------------------------------------------------------------ s7-a: the small orange stack beside the blue tower
    case 'orange-stack': {
      const s = since('s7-stack');
      const drop = clamp01(s / 0.5);
      return svg(
        <g>
          <Street P={P} curb={1000} pan={300} seed={2} />
          {/* the blue tower runs out the top of the frame */}
          {Array.from({length: 40}, (_, i) => <Slip key={i} P={P} x={320 + (hash01(i) - 0.5) * 24} y={1120 - i * 30} s={1.5} tilt={(hash01(i * 7) - 0.5) * 8} />)}
          {/* the orange stack: a few pins in a short pile */}
          {/* at the tower's own scale, several dozen car reports are ONE slip at its foot */}
          <Slip P={P} x={600} y={lerp(300, 1150, ease(clamp01(s / 0.5)))} s={1.5} tilt={6} car label="CAR" />
          <rect x={150} y={540} width={340} height={130} rx={10} fill={p.paper} stroke={p.ink} strokeWidth={5} />
          {title('1,800+', 320, 640, 96, p.accent2)}
          {s > 0.6 && <g><rect x={480} y={980} width={250} height={70} rx={8} fill={p.paper} stroke={p.ink} strokeWidth={4} />
            {title('DOZENS', 605, 1030, 48, p.accent)}</g>}
          {person(WHITFIELD, 960, 1660, 1.15, beat(s - 2.0, 'think', 'shrug'), s > 2.0 ? 'surprised' : 'thinking', -0.5)}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s7-b: 130 of 305 square miles
    case 'coverage-map': {
      const s = since('s7-map');
      const g = clamp01(s / 1.0);
      const k = Math.sqrt(130 / 305) * ease(g);
      return svg(
        <g>
          {title('WHERE THE CARS DRIVE', 540, 560, 58)}
          <g transform="translate(540 880) scale(0.68)">
            <path d={CITY_PATH} fill={mix(p.paper, p.shade, 0.18)} stroke={p.ink} strokeWidth={6} />
            <g transform={`translate(-20 -30) scale(${k})`}><path d={CITY_PATH} fill={rgba(p.accent, 0.55)} stroke={p.accent} strokeWidth={8} /></g>
            {Array.from({length: 26}, (_, i) => {
              const x = -300 + hash01(i * 11) * 600, y = -400 + hash01(i * 5 + 3) * 800;
              const born = 1.0 + i * 0.12;
              return s > born ? <circle key={i} cx={x} cy={y} r={16 * pop(s - born)} fill={p.accent2} stroke={p.ink} strokeWidth={3} /> : null;
            })}
            {g > 0.5 && (() => {
              const a = time_s * 1.6;
              return <Pin P={P} x={-20 + Math.cos(a) * 110 * k / 0.65} y={-30 + Math.sin(a) * 150 * k / 0.65} s={0.9} />;
            })()}
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ s8-a: both reports land in one tray
    case 'inbox': {
      const keep = since('s8-keep');
      const merge = since('s8-merge');
      return svg(
        <g>
          {person(YBARRA, 290, 1830, 2.3, merge > 0 ? beat(merge, 'reach', 'think') : beat(keep - 0.2, 'stand', 'reach'),
            merge > 0.6 ? 'thinking' : keep > 0.3 ? 'determined' : 'neutral', 0.2)}
          <rect x={-20} y={930} width={1120} height={1070} fill={mix(P.wood, p.shade, 0.2)} stroke={p.ink} strokeWidth={5} />
          {/* the tray */}
          <path d="M440 950 L900 950 L940 1050 L400 1050 Z" fill={mix(P.concrete, p.ink, 0.2)} stroke={p.ink} strokeWidth={5} />
          {keep > 0 && <Shadow P={P} x={670} y={1035} w={300} />}
          {keep > 0 && <Slip P={P} x={670} y={lerp(400, 980, ease(clamp01(keep / 0.4)))} s={2} tilt={-3} label="311" />}
          {merge > 0 && (() => {
            const sx = lerp(1200, 690, ease(clamp01(merge / 0.5)));
            return <g>
              <Slip P={P} x={sx} y={960} s={2} tilt={4} car label="CAR REPORT" />
              {/* her sleeve and hand pushing the car report in from the right */}
              <path d={`M${sx + 150} 980 L1200 1080 L1200 1160 L${sx + 140} 1040 Z`} fill={P.hivis} stroke={p.ink} strokeWidth={5} />
              <ellipse cx={sx + 130} cy={1010} rx={44} ry={30} fill={SKIN_V3[4]} stroke={p.ink} strokeWidth={4} />
            </g>;
          })()}
          
        </g>,
      );
    }
    // ------------------------------------------------------------------ s8-b: the empty VERIFIED box
    case 'verify-close': {
      const s = Math.max(0, since('s8-verify'));
      const wob = Math.sin(s * 6) * 6;
      return svg(
        <g>
          <rect x={-20} y={560} width={1120} height={1400} fill={mix(P.wood, p.shade, 0.2)} stroke={p.ink} strokeWidth={5} />
          <g transform="translate(540 900) rotate(-3)">
            <rect x={-380} y={-260} width={760} height={520} fill={mix(p.paper, p.accent, 0.12)} stroke={p.ink} strokeWidth={6} />
            <rect x={-380} y={-260} width={760} height={90} fill={p.accent} />
            {title('CAR REPORT', 0, -196, 60, p.paper)}
            {title('LATITUDE   LONGITUDE', 0, -80, 44)}
            {title('SIDE OF STREET', 0, 0, 44)}
            <rect x={-300} y={90} width={90} height={90} fill={p.paper} stroke={p.ink} strokeWidth={6} />
            {title('VERIFIED', -180, 160, 60, p.ink, 'start')}
          </g>
          {/* a pen held over the empty box */}
          <g transform={`translate(${290 + wob} ${1150 - 40 * Math.sin(s * 2)}) rotate(30)`}>
            <rect x={-12} y={-260} width={24} height={240} fill={p.accent2} stroke={p.ink} strokeWidth={4} />
            <path d="M-12 -20 L0 20 L12 -20 Z" fill={p.ink} />
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ s9-a: wheel height across the flat patch
    case 'patch-wheel': {
      // A STILL wide: the car is already parked with its front wheel square on the flat dark patch, creeping a few
      // pixels. An inset shows the rider's coffee sitting still: no dip, no pin.
      const s = Math.max(0, since('s9-roll'));
      const creep = 18 * ease(clamp01(s / 2));
      const fx = 600;
      return svg(
        <g>
          <Street P={P} curb={820} seed={4} />
          <Pothole P={P} x={fx} y={1180} s={1.7} state={3} frame={frame} />
          <Robotaxi P={P} x={fx - 180 * 1.45 + creep} y={1220} s={1.45} sag={0} roll={-creep / 40} spin={time_s * 6} />
          <g>
            <clipPath id="still-clip"><rect x={620} y={430} width={380} height={300} rx={18} /></clipPath>
            <rect x={620} y={430} width={380} height={300} rx={18} fill={mix(p.paper, p.shade, 0.3)} />
            <g clipPath="url(#still-clip)">
              <FigureV3 frame={frame} x={730} y={1090} scale={1.15} {...TRAN} pose="stand" emotion="happy" turn={0.4} />
              <g transform="translate(920 720)">
                <path d="M-40 0 L-32 -180 L32 -180 L40 0 Z" fill={mix(p.paper, '#ffffff', 0.4)} stroke={p.ink} strokeWidth={4} />
                <path d="M-36 -20 L-32 -140 L32 -140 L36 -20 Z" fill={mix('#9a6a42', p.paper, 0.15)} />
                {[0, 1, 2].map((k) => <rect key={k} x={-26 + k * 18} y={-158} width={20} height={20} rx={3} fill={mix(p.paper, p.sky, 0.5)} stroke={p.ink} strokeWidth={2.5} />)}
              </g>
            </g>
            <rect x={620} y={430} width={380} height={300} rx={18} fill="none" stroke={p.ink} strokeWidth={6} />
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ s9-b: the car passes, he raises his phone
    case 'porch-pass':
    default: {
      const s = since('s9-cup');
      const x = lerp(520, 1350, clamp01((shot_s) / 2.2));
      return svg(
        <g>
          <Street P={P} curb={820} pan={shot_s * 20} seed={1} />
          <Pothole P={P} x={760} y={1060} s={1.3} state={3} frame={frame} />
          <Robotaxi P={P} x={x} y={1080} s={1.15} roll={-time_s * 6} spin={time_s * 6} />
          <Pothole P={P} x={930} y={900} s={0.7} state={0} frame={frame} />
          {person(WHITFIELD, 300, 1240, 1.42, beat(s, 'stand', 'think'), s > 0.3 ? 'happy' : 'neutral', 0.4)}
          {(() => { const h = figureHandsV3('think', {body: WHITFIELD.body, face: WHITFIELD.face, turn: 0.4}).r;
            return <g transform={`translate(${300 + h.x * 1.42} ${1240 + h.y * 1.42 - 10 - 30 * ease(clamp01(s / 0.4))}) rotate(20) scale(1.4)`}>{phone(1)}</g>; })()}
        </g>,
      );
    }
  }
};
