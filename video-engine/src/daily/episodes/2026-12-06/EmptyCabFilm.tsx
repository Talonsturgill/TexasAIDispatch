import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import type {FilmRenderProps} from '../../../modern/types';
import {actionWindows, type DirectedScene} from '../../../lib/direction';
import type {FigureEmotion, FigurePose} from '../../../look/Figure';
import {FigureV3, SKIN_V3, HAIR_V3, figureHandsV3, personFromSpec, type FigureV3Props} from '../../../look3/FigureV3';
import {
  Chute, Excavator, Jackrabbit, Monitor, Mesquite, Pumpjack, ReadyBoard, SandHills, SandTruck, Shadow, Shield, Shinnery,
  brakeTo, clamp01, drive, ease, hash01, jolt, lerp, mix, pop, rgba, svg, useHorizon, usePaint,
} from './parts';

/**
 * empty-cab-1206 (December 6th, 2026): "Nobody in the cab". In the Permian, Kodiak trucks with no one in
 * the cab haul frac sand for Atlas (c6, c4) from its 42 mile Dune Express conveyor out of Kermit (c19, c16)
 * on lease roads below 25 mph (c6). Construction equipment blocks a road, something its AI has rarely seen
 * (c20). Camera, radar and lidar feed one model that builds one picture (c11). A second AI watches for
 * dust devils (c15), about 650 signals are watched for faults (c5), and on a fault it slows or makes a
 * controlled stop (c12). Stuck, it pings an operator in Dallas who reviews the cameras and helps guide it
 * (c20). Kodiak won't launch driverless on I-45 until its safety case is complete (c2, c10), a case it put
 * at 99 percent at the end of October by its own measure (c3). On I-45 a safety observer still rides (c8).
 *
 * LOOK V3. Art: stencil plate, mono type, golden light, grain, caliche and pale sand hills. Accent cobalt is
 * the AI's picture and its call. accent2 is frac sand. Lead: THE SENSOR PODS, plain boxes on the mirror post
 * and a lidar drum on the roof. The truck has NO FACE: side on, it acts through wheels, brake lamp and drum.
 * Throughline: the driver's seat, empty (s1, s7, s10) and then filled by the observer beside it (s11).
 * People are illustrative new role ids. BANDS: plate band (top left, y 250 to 400), the hook band in the
 * first 3.4 s, and the caption bar (y 1240 down) stay clear of faces and drawn type.
 */
const PRUITT = personFromSpec('excavator-op-pruitt', {
  skin: SKIN_V3[1], hair: 'short', hairColor: HAIR_V3[4], hat: 'hardhat', hatColor: '#e8e4da',
  top: 'coveralls', shirt: '#6b6f4a', pants: '#55524a', trim: '#cfc23a',
  face: {age: 'wrinkles', facialHair: 'stubble', glasses: 'none'}, body: {build: 'slim', posture: 'lean', height: 1.04},
});
const CASTILLO = personFromSpec('loadout-hand-castillo', {
  skin: SKIN_V3[3], hair: 'bun', hairColor: HAIR_V3[1], hat: 'hardhat', hatColor: '#f2ede2',
  top: 'coveralls', shirt: '#3f5d82', pants: '#3f5d82', trim: '#cfc23a',
  face: {age: 'none', facialHair: 'none', glasses: 'rect'}, body: {build: 'average', posture: 'upright', height: 0.94},
});
const ADEYEMI = personFromSpec('remote-op-adeyemi', {
  skin: SKIN_V3[6], hair: 'curly', hairColor: HAIR_V3[0], hat: 'none',
  top: 'polo', shirt: '#7a3b3b', pants: '#2c3440', trim: '#c39550',
  face: {age: 'smile', facialHair: 'none', glasses: 'none'}, body: {build: 'average', posture: 'upright', height: 0.98},
});
const RANGEL = personFromSpec('observer-rangel', {
  skin: SKIN_V3[3], hair: 'short', hairColor: HAIR_V3[6], hat: 'cap', hatColor: '#4a4b50',
  top: 'hivis', shirt: '#cfc23a', pants: '#3b4252', trim: '#e8e4da',
  face: {age: 'greyTemples', facialHair: 'mustache', glasses: 'none'}, body: {build: 'heavy', posture: 'upright', height: 0.97},
});

export const EmptyCabFilm: React.FC<FilmRenderProps> = ({board, shot, time_s, shot_s}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const P = usePaint();
  const {p, shd, voice} = P;
  const H = useHorizon();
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
  const mono = (text: string, x: number, y: number, size = 40, color = p.ink, anchor: 'start' | 'middle' | 'end' = 'middle', weight = 700) => (
    <text x={x} y={y} textAnchor={anchor} fontFamily={voice.display} fontWeight={weight} fontSize={size} fill={color} letterSpacing={2}>{text}</text>
  );
  /** the operations room around a seated or standing operator: wall, a window open to the stage, ceiling strip */
  const room = (win = true) => (
    <g>
      <path d={`M-20 -20 L1100 -20 L1100 1940 L-20 1940 Z ${win ? 'M700 200 L1040 200 L1040 520 L700 520 Z' : ''}`} fill={P.room} fillRule="evenodd" />
      {win && <g>
        <rect x={700} y={200} width={340} height={320} fill={mix(p.sky, p.shade, 0.15)} />
        {[[700, 380, 70], [780, 330, 60], [850, 410, 90], [950, 360, 60], [1000, 300, 40]].map(([x, y, w], i) => <rect key={i} x={x} y={y} width={w} height={520 - y} fill={mix(p.ink, p.shade, 0.6 - i * 0.05)} />)}
        <path d="M700 200 L1040 200 L1040 520 L700 520 Z M870 200 L870 520" fill="none" stroke={p.ink} strokeWidth={8} />
      </g>}
      <rect x={-20} y={1300} width={1120} height={700} fill={mix(P.room, p.ink, 0.4)} />
    </g>
  );
  const wheelTurn = (deg: number, x: number, y: number, r = 120) => (
    <g transform={`translate(${x} ${y}) rotate(${deg})`}>
      <circle r={r} fill="none" stroke={p.ink} strokeWidth={r * 0.18} />
      <path d={`M${-r * 0.9} 6 L${r * 0.9} 6 M0 6 L0 ${r * 0.9}`} stroke={p.ink} strokeWidth={r * 0.14} />
    </g>
  );
  const seatShape = (x: number, y: number, s: number, lit = 0) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-120 0 L-110 -300 C-108 -330 108 -330 110 -300 L120 0 Z" fill={mix(mix(p.ink, p.shade, 0.5), p.accent2, lit * 0.35)} stroke={p.ink} strokeWidth={5} />
      <rect x={-60} y={-400} width={120} height={80} rx={22} fill={mix(mix(p.ink, p.shade, 0.5), p.accent2, lit * 0.35)} stroke={p.ink} strokeWidth={5} />
      <path d="M-100 -280 L90 -20" stroke={mix(p.ink, p.shade, 0.2)} strokeWidth={14} />
      <rect x={70} y={-40} width={36} height={22} fill={P.steel} stroke={p.ink} strokeWidth={3} />
    </g>
  );

  switch (shot.view) {
    // ------------------------------------------------------------------ s1-a: the truck rolls, the rabbit passes it, Pruitt waves
    case 'road-open': {
      const s = since('s1-roll');
      const tx = lerp(330, 640, ease(clamp01((s + 0.2) / 3.2)));
      const rab = lerp(-120, 1180, clamp01((s + 0.1) / 2.4));
      const wave = since('s1-wave');
      return svg(
        <g>
          <SandHills P={P} H={H} pan={shot_s * 30} road={1210} t={time_s} />
          <Excavator P={P} x={1010} y={1120} s={0.62} arm={0} />
          <SandTruck P={P} x={tx + 60} y={1230} s={1.35} roll={time_s * 90} spin={time_s * 9} tick={(frame % 20) < 10 ? 1 : 0} />
          {person(PRUITT, 905, 1360, 1.05, wave > 0.5 ? beat(wave - 0.5, 'wave', 'shrug') : {pose: 'wave'}, wave > 0.5 ? 'surprised' : 'happy', -0.5)}
          <Jackrabbit P={P} x={rab} y={1380} s={1.6} phase={time_s * 3.2} look={rab > tx - 300 && rab < tx + 200 ? 1 : 0} />
        </g>,
      );
    }
    // ------------------------------------------------------------------ s1-b: Pruitt waves at the cab, nobody waves back
    case 'wave-cab': {
      const tx = lerp(720, 640, ease(clamp01(shot_s / 3.0)));
      const rab = lerp(-160, 1200, clamp01((shot_s - 0.6) / 1.8));
      return svg(
        <g>
          <SandHills P={P} H={H} pan={shot_s * 50} road={1720} t={time_s} jack={false} />
          <SandTruck P={P} x={tx} y={1700} s={3.2} roll={time_s * 120} spin={time_s * 9} tick={(frame % 20) < 10 ? 1 : 0} />
          {person(PRUITT, 190, 1760, 1.8, {pose: 'wave'}, shot_s > 1.6 ? 'surprised' : 'happy', 0.6)}
          {(() => {
            const u = ease(clamp01((shot_s - 0.5) / 1.6));
            const dx = tx - 64 + u * 170, dy = 1700 - 3.2 * 330 - 70 - u * 60;
            return u > 0 && <g>
              {[1, 2, 3].map((k) => <path key={k} d={`M${tx - 64 - 26 * k} ${1700 - 3.2 * 330 - 30 - 18 * k} A${32 * k} ${32 * k} 0 0 1 ${tx - 64 + 26 * k} ${1700 - 3.2 * 330 - 30 - 18 * k}`}
                fill="none" stroke={p.accent} strokeWidth={7} opacity={clamp01(1.2 - ((shot_s * 2 + k * 0.3) % 1.2))} />)}
              <g transform={`translate(${dx} ${dy}) scale(${pop(shot_s - 0.5)})`}>
                <rect x={-110} y={-44} width={220} height={88} fill={p.accent} stroke={p.ink} strokeWidth={5} />
                {mono('DALLAS', 0, 14, 40, p.paper)}
              </g>
            </g>;
          })()}
          <Jackrabbit P={P} x={rab} y={1560} s={1.9} phase={time_s * 3.2} look={rab > 300 && rab < 800 ? 1 : 0} />
        </g>,
      );
    }
    // ------------------------------------------------------------------ s2-a: sand pours off the chute, Castillo walks the truck
    case 'loadout-chute': {
      const s = since('s2-pour');
      const pour = clamp01((s + 0.4) / 0.5);
      const load = clamp01((s + 0.2) / 2.2);
      const walkT = clamp01(shot_s / 2.0);
      return svg(
        <g>
          <SandHills P={P} H={H} pan={0} road={1200} t={time_s} />
          <Chute P={P} x={560} y={1180} s={1.0} pour={pour} t={time_s} />
          <SandTruck P={P} x={1110} y={1200} s={1.0} load={load} roll={0} spin={time_s * 4} />
          {person(CASTILLO, lerp(150, 330, ease(walkT)), 1400, 1.15, walkT < 1 ? {pose: 'stand'} : beat(shot_s - 2.0, 'stand', 'point'),
            load > 0.8 ? 'happy' : 'determined', 0.4, walkT < 1 ? {walk: shot_s} : {})}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s2-b: the needle settles under 25 as the rabbit wins again
    case 'crawl-road': {
      const s = since('s2-crawl');
      const tx = lerp(250, 520, clamp01(shot_s / 3.0));
      const rab = lerp(-150, 1200, clamp01((s + 0.2) / 2.0));
      const needle = lerp(0, 22, ease(clamp01((s + 0.3) / 0.8))) + Math.sin(time_s * 9) * 0.6 * clamp01(s);
      const ang = -120 + needle * 6;
      return svg(
        <g>
          <SandHills P={P} H={H} pan={shot_s * 25} road={1220} t={time_s} jack={false} />
          <Pumpjack P={P} x={760} y={1150} s={1.3} t={time_s} />
          <g transform="translate(1080 0) scale(-1 1)">
            <SandTruck P={P} x={tx + 80} y={1250} s={1.2} roll={time_s * 60} spin={time_s * 9} />
            <Jackrabbit P={P} x={rab} y={1360} s={1.5} phase={time_s * 3.4} />
          </g>
          {/* the speedometer, big, in the open sky */}
          <g transform="translate(790 620)">
            <circle r={190} fill={mix(p.paper, p.shade, 0.08)} stroke={p.ink} strokeWidth={10} />
            {Array.from({length: 9}, (_, i) => {
              const a = (-120 + i * 30) * Math.PI / 180;
              return <path key={i} d={`M${Math.sin(a) * 150} ${-Math.cos(a) * 150} L${Math.sin(a) * 175} ${-Math.cos(a) * 175}`} stroke={p.ink} strokeWidth={i === 5 ? 0 : 6} />;
            })}
            {(() => { const a = (-120 + 25 * 6) * Math.PI / 180; return <path d={`M${Math.sin(a) * 135} ${-Math.cos(a) * 135} L${Math.sin(a) * 182} ${-Math.cos(a) * 182}`} stroke={p.accent} strokeWidth={12} />; })()}
            {mono('25', Math.sin((30) * Math.PI / 180) * 105, -Math.cos(30 * Math.PI / 180) * 105 + 14, 44, p.accent)}
            {mono('MPH', 0, 110, 34)}
            <g transform={`rotate(${ang})`}><path d="M-8 20 L0 -150 L8 20 Z" fill={p.ink} /></g>
            <circle r={18} fill={p.ink} />
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ s3-a: the arm swings in, the truck brakes (SIGNATURE)
    case 'road-block': {
      const sArm = since('s3-arm');
      const sStop = since('s3-stop');
      const arm = ease(clamp01((sArm + 0.1) / 0.9));
      const approach = lerp(60, 330, ease(clamp01(shot_s / 1.6)));
      const tx = sStop > -0.6 ? lerp(330, 400, brakeTo(sStop + 0.6, 1.2)) : approach;
      const rock = jolt(sStop - 0.3) * 6;
      const outline = clamp01((sStop + 0.3) / 0.3);
      return svg(
        <g>
          <SandHills P={P} H={H} pan={0} road={1200} t={time_s} />
          <Excavator P={P} x={900} y={1170} s={1.15} arm={arm} />
          {outline > 0 && <rect x={560} y={870} width={300} height={300} fill="none" stroke={p.accent} strokeWidth={7} strokeDasharray="22 12" opacity={outline}
            transform={`translate(${(1 - pop(sStop + 0.3)) * 30} 0)`} />}
          <g transform={`rotate(${rock} ${tx} 1210)`}>
            <SandTruck P={P} x={tx} y={1230} s={1.12} roll={tx * 0.8} spin={time_s * lerp(9, 2, clamp01(sStop))} brake={clamp01((sStop + 0.6) / 0.2)} sift={sStop > 0 ? sStop : 0} />
          </g>
          {person(PRUITT, 1010, 1370, 1.0, beat(sArm - 0.3, 'stand', 'raise'), sArm > 0.3 ? 'surprised' : 'neutral', -0.6)}
          <Jackrabbit P={P} x={lerp(-80, 1180, clamp01((sStop + 0.1) / 1.8))} y={1390} s={1.4} phase={time_s * 3.4} />
        </g>,
      );
    }
    // ------------------------------------------------------------------ s3-b: the pods up close, the lidar drum slows
    case 'pod-close': {
      const s = since('s3-stop');
      const spinRate = lerp(9, 1.5, clamp01((s + 0.3) / 0.8));
      const spin = time_s * spinRate;
      const beam = (k: number) => (
        <path d={`M${560 + k * 10} ${760 + k * 30} L1100 ${600 + k * 160}`} stroke={p.accent} strokeWidth={5} strokeDasharray="26 18"
          strokeDashoffset={-time_s * 140} opacity={0.75} />
      );
      return svg(
        <g>
          <SandHills P={P} H={H} pan={shot_s * 6} road={1700} t={time_s} jack={false} />
          <g transform="translate(1010 860) scale(1.5) rotate(-15)">
            <path d="M-120 -260 L-20 -40" stroke={P.yellow} strokeWidth={34} strokeLinecap="round" />
            <path d="M-60 -40 L40 -80 L70 20 L-30 60 Z" fill={mix(p.ink, p.shade, 0.35)} stroke={p.ink} strokeWidth={4} />
            {[0, 1, 2].map((i) => <path key={i} d={`M${-36 + i * 8} ${54 - i * 2} l-6 22`} stroke={p.ink} strokeWidth={5} />)}
          </g>
          {beam(0)} {beam(1)} {beam(2)}
          <rect x={820} y={640} width={250} height={330} fill="none" stroke={p.accent} strokeWidth={8} strokeDasharray="22 12" opacity={clamp01((s + 0.2) / 0.3)} />
          {s > -0.2 && mono('NEW THING', 945, 620, 30, p.accent)}
          <SandTruck P={P} x={250} y={1640} s={3.1} spin={spin} roll={0} tick={(frame % 16) < 8 ? 1 : 0} brake={1} />
          {mono('LIDAR', 175, 590, 34, p.accent, 'middle')}
          {mono('CAMERA', 665, 770, 34, p.accent, 'start')}
          {mono('RADAR', 630, 1040, 34, p.accent, 'start')}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s4-a: STEP 1, three sensors into one box (wall)
    case 'mech-in': {
      const s = since('s4-in');
      const rows = [['CAMERA', 0], ['RADAR', 0.3], ['LIDAR', 0.6]] as const;
      return svg(
        <g>
          {mono('FIG. 1  HOW IT SEES', 540, 520, 46)}
          <path d="M140 548 L940 548" stroke={p.ink} strokeWidth={4} />
          {rows.map(([name, d], i) => {
            const k = clamp01((s - d) / 0.45);
            const y = 680 + i * 190;
            return (
              <g key={name}>
                <g transform={`translate(200 ${y}) scale(${1 + 0.12 * pop(s - d) * (1 - clamp01(s - d - 0.5))})`}>
                  <rect x={-70} y={-50} width={140} height={100} fill={mix('#e9e6dd', p.shade, 0.05)} stroke={p.ink} strokeWidth={6} />
                  {i === 0 && <circle r={26} fill={mix(p.ink, p.shade, 0.3)} stroke={p.ink} strokeWidth={4} />}
                  {i === 1 && [14, 28, 42].map((r) => <path key={r} d={`M-10 ${-r} A${r} ${r} 0 0 1 -10 ${r}`} fill="none" stroke={p.ink} strokeWidth={5} />)}
                  {i === 2 && <rect x={-30} y={-34} width={60} height={68} rx={8} fill={mix(p.ink, p.shade, 0.3)} stroke={p.ink} strokeWidth={4} />}
                </g>
                {mono(name, 200, y + 100, 34)}
                <path d={`M280 ${y} C450 ${y} 520 900 660 930`} fill="none" stroke={k > 0 ? p.accent : rgba(p.ink, 0.25)} strokeWidth={k > 0 ? 9 : 4}
                  strokeDasharray={k > 0 ? '30 16' : '10 14'} strokeDashoffset={-time_s * 160} opacity={0.4 + 0.6 * k} />
              </g>
            );
          })}
          <g transform="translate(800 930)">
            <rect x={-150} y={-170} width={300} height={340} fill={mix(p.ink, p.shade, 0.25)} stroke={p.ink} strokeWidth={8} />
            {mono('ONE', 0, -20, 52, p.paper)}
            {mono('MODEL', 0, 46, 52, p.paper)}
            {[0, 1, 2].map((i) => <rect key={i} x={-110 + i * 80} y={110} width={60} height={22} fill={clamp01(s - i * 0.3) > 0 ? p.accent : mix(p.ink, p.shade, 0.4)} />)}
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ s4-b: STEP 2 one picture, STEP 3 out onto the road (wall)
    case 'mech-picture': {
      const sF = since('s4-fuse');
      const sO = since('s4-out');
      const fuse = clamp01((sF + 0.1) / 0.5);
      const out = ease(clamp01((sO + 0.1) / 0.7));
      const pic = (o = 1) => (
        <g opacity={o} stroke={p.accent} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M-170 70 L170 70 M-170 70 L-60 -40 M170 70 L60 -40" />
          <path d="M40 -60 L110 -110 L150 -50 L120 10" />
          <path d="M-120 40 C-110 20 -90 20 -86 34 M-104 26 l-6 -26 M-96 26 l4 -26" />
        </g>
      );
      return svg(
        <g>
          {mono('FIG. 2  ONE PICTURE', 540, 520, 46)}
          <path d="M140 548 L940 548" stroke={p.ink} strokeWidth={4} />
          {[0, 1, 2].map((i) => <path key={i} d={`M${120 + i * 40} ${560 + i * 30} C300 ${640 + i * 40} 360 720 430 760`} stroke={p.accent} strokeWidth={8} strokeDasharray="28 14" strokeDashoffset={-time_s * 160} fill="none" opacity={1 - fuse * 0.6} />)}
          <g transform="translate(540 790)">
            <rect x={-220} y={-160} width={440} height={300} fill={mix(p.ink, p.shade, 0.25)} stroke={p.ink} strokeWidth={8} />
            {mono('ONE MODEL', 0, -110, 34, p.paper)}
            <g transform={`translate(0 10) scale(${0.9 + 0.1 * pop(sF)})`}>{pic(fuse)}</g>
            {out > 0 && <g transform={`translate(0 ${10 + out * 340})`}>{pic(out)}</g>}
            {out > 0 && <path d={`M0 150 L0 ${150 + 110 * out}`} stroke={p.accent} strokeWidth={8} strokeDasharray="14 10" />}
          </g>
          {/* the road below: a small truck, the arm, and the picture laid over it */}
          <g transform="translate(540 1170)">
            <path d="M-420 60 L420 60" stroke={p.ink} strokeWidth={5} />
            <g transform="translate(-60 60) scale(0.42)"><SandTruck P={P} x={0} y={0} brake={clamp01((sO - 0.4) / 0.2)} roll={0} spin={time_s * 6} /></g>
            <g transform="translate(250 60) scale(0.38)"><Excavator P={P} x={0} y={0} arm={1} /></g>
          </g>
          {out > 0.6 && mono('BRAKE', 300, 1140, 34, p.accent)}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s5-a: the camera view, a dust devil boxed, 650 ticks
    case 'monitor-devil': {
      const s = since('s5-devil');
      const sS = since('s5-signals');
      const grow = ease(clamp01((s + 0.2) / 0.8));
      const box = pop(s - 0.4);
      const ticks = 65;
      const lit = Math.round(ticks * ease(clamp01((sS + 0.1) / 1.0)));
      const dx = 520 + Math.sin(time_s * 1.3) * 60;
      return svg(
        <g>
          <SandHills P={P} H={H} pan={shot_s * 18} road={1260} t={time_s} jack={false} />
          {/* the dust devil: a leaning funnel of sand strokes */}
          <g transform={`translate(${dx} 1180)`} opacity={grow}>
            {Array.from({length: 12}, (_, i) => {
              const y = -i * 42 * grow;
              const w = 30 + i * 14;
              const ph = time_s * 6 + i * 0.7;
              return <ellipse key={i} cx={Math.sin(ph) * 8 + i * 4} cy={y} rx={w} ry={9} fill="none" stroke={mix(p.accent2, p.paper, 0.2)} strokeWidth={6} opacity={0.85} />;
            })}
          </g>
          {box > 0 && <g transform={`translate(${dx + 20} ${1180 - 260})`}>
            <rect x={-200 * box} y={-300 * box} width={400 * box} height={560 * box} fill="none" stroke={p.accent} strokeWidth={8} />
            {mono('DUST DEVIL', 0, -300 * box - 20, 34, p.accent)}
          </g>}
          {/* the camera view's corner brackets */}
          {[[60, 470, 1, 1], [1020, 470, -1, 1], [60, 1230, 1, -1], [1020, 1230, -1, -1]].map(([x, y, a, b], i) => (
            <path key={i} d={`M${x} ${y + 70 * b} L${x} ${y} L${x + 70 * a} ${y}`} fill="none" stroke={p.ink} strokeWidth={7} />
          ))}
          {/* the tick column on the truck's side panel */}
          <g transform="translate(980 1180)">
            {Array.from({length: ticks}, (_, i) => <rect key={i} x={-24} y={-i * 10} width={48} height={6} fill={i < lit ? p.accent : rgba(p.ink, 0.25)} />)}
            {lit >= ticks && mono('650', 0, -ticks * 10 - 24, 44, p.accent)}
          </g>
          {person(PRUITT, 170, 1400, 0.95, beat(s - 0.5, 'stand', 'think'), s > 0.5 ? 'worried' : 'neutral', 0.5)}
        </g>,
      );
    }
    case 'tick-panel': {
      const sS = since('s5-signals');
      const ticks = 26;
      const lit = Math.round(ticks * ease(clamp01((sS + 0.1) / 1.0)));
      return svg(
        <g>
          <rect x={-20} y={-20} width={1120} height={1960} fill={mix(P.cab, p.shade, 0.15)} />
          {Array.from({length: 6}, (_, i) => <path key={i} d={`M-20 ${300 + i * 260} L1100 ${300 + i * 260}`} stroke={rgba(p.ink, 0.12)} strokeWidth={4} />)}
          <rect x={250} y={440} width={580} height={780} rx={10} fill={mix(p.ink, p.shade, 0.4)} stroke={p.ink} strokeWidth={8} />
          {Array.from({length: ticks}, (_, i) => {
            const c = i % 2, r = Math.floor(i / 2);
            return <rect key={i} x={300 + c * 260} y={1160 - r * 54} width={220} height={34} fill={i < lit ? p.accent : rgba(p.paper, 0.15)} />;
          })}
          {lit >= ticks && mono('650', 540, 520, 64, p.paper)}
          {mono('FAULT MONITOR', 540, 1300, 40)}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s6-a: the needle sweeps down, the wheel slows
    case 'gauge-stop': {
      const s = since('s6-slow');
      const slow = ease(clamp01((s + 0.1) / 1.4));
      const v = lerp(22, 4, slow);
      const ang = -120 + v * 6;
      const tx = 300 + 160 * (1 - Math.pow(1 - clamp01(shot_s / 3.2), 2));
      return svg(
        <g>
          <SandHills P={P} H={H} pan={shot_s * lerp(40, 6, slow)} road={1330} t={time_s} jack={false} />
          <g transform={`rotate(${slow * 2.5 + jolt(s - 1.2) * 2} 700 1700)`}>
            <SandTruck P={P} x={tx + 260} y={1720} s={3.0} roll={time_s * lerp(120, 15, slow)} spin={time_s * 6} brake={s > 0.2 ? 1 : 0} />
          </g>
          <g transform="translate(830 540)">
            <circle r={180} fill={mix(p.paper, p.shade, 0.06)} stroke={p.ink} strokeWidth={10} />
            {Array.from({length: 9}, (_, i) => {
              const a = (-120 + i * 30) * Math.PI / 180;
              return <path key={i} d={`M${Math.sin(a) * 140} ${-Math.cos(a) * 140} L${Math.sin(a) * 165} ${-Math.cos(a) * 165}`} stroke={p.ink} strokeWidth={6} />;
            })}
            {mono('0', Math.sin(-120 * Math.PI / 180) * 110, -Math.cos(-120 * Math.PI / 180) * 110 + 12, 36)}
            {mono('25', Math.sin(30 * Math.PI / 180) * 110, -Math.cos(30 * Math.PI / 180) * 110 + 12, 36, p.accent)}
            {mono('MPH', 0, 100, 32)}
            <g transform={`rotate(${ang})`}><path d="M-9 20 L0 -150 L9 20 Z" fill={p.accent} stroke={p.ink} strokeWidth={3} /></g>
            <circle r={20} fill={p.ink} />
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ s6-b: a controlled stop on the shoulder, Pruitt watches
    case 'shoulder-stop': {
      const s = since('s6-stop');
      const tx = lerp(180, 560, brakeTo(shot_s + 0.6, 1.6 + Math.max(0, -s)));
      const rock = jolt(s - 0.2) * 5;
      return svg(
        <g>
          <SandHills P={P} H={H} pan={0} road={1160} t={time_s} />
          <Excavator P={P} x={150} y={1060} s={0.55} arm={0} flip />
          <g transform={`rotate(${rock} ${tx} 1250)`}>
            <SandTruck P={P} x={tx + 60} y={1260} s={1.2} roll={tx * 0.9} spin={time_s * 3} brake={s > -0.5 ? 1 : 0} sift={s > 0 ? s : 0} />
          </g>
          {person(PRUITT, 920, 1400, 1.15, beat(s - 0.2, 'stand', 'crossed'), s > 0.2 ? 'thinking' : 'neutral', -0.5)}
          <Shinnery P={P} x={980} y={1470} s={1.2} seed={3} />
        </g>,
      );
    }
    // ------------------------------------------------------------------ s7-a: Dallas, a tile flashes, the operator sits up
    case 'ops-desk': {
      const s = since('s7-ping');
      const flash = s > 0 ? (Math.floor(s * 6) % 2 === 0 ? 1 : 0.4) * clamp01(1.4 - s) + clamp01(s - 1.2) * 0.6 : 0;
      const slide = ease(clamp01((s - 0.4) / 0.6));
      return svg(
        <g>
          {room(true)}
          {/* the tile wall of truck feeds */}
          {Array.from({length: 8}, (_, i) => {
            const c = i % 4, r = Math.floor(i / 4);
            const x = 60 + c * 155, y = 540 + r * 120;
            const hot = i === 5;
            return <g key={i}>
              <rect x={x} y={y} width={140} height={100} fill={hot ? mix(mix(p.ink, p.shade, 0.5), p.accent, flash) : mix(p.ink, p.shade, 0.55)} stroke={p.ink} strokeWidth={4} />
              <path d={`M${x + 10} ${y + 80} L${x + 130} ${y + 80} M${x + 40} ${y + 80} L${x + 70} ${y + 40}`} stroke={rgba(p.paper, 0.35)} strokeWidth={3} />
            </g>;
          })}
          {/* the operator, seated behind the desk */}
          {person(ADEYEMI, 540, 1560 + (s > 1.0 ? 20 * ease(clamp01((s - 1.0) / 0.4)) : 0), 1.72, beat(s - 0.2, 'stand', 'reach'), s > 1.1 ? 'determined' : s > 0.2 ? 'surprised' : 'neutral', s > 1.1 ? 0.45 : 0.1)}
          <rect x={-20} y={1150} width={1120} height={60} fill={P.desk} stroke={p.ink} strokeWidth={6} />
          <rect x={-20} y={1210} width={1120} height={300} fill={shd(P.desk, 0.3)} />
          <Monitor P={P} x={130} y={880} w={240} h={180}>
            <path d="M10 150 L230 150" stroke={rgba(p.paper, 0.3)} strokeWidth={4} />
          </Monitor>
          <Monitor P={P} x={710} y={880} w={240} h={180}>
            <rect x={20} y={20} width={200} height={140} fill={mix(mix(p.ink, p.shade, 0.5), p.accent, slide * flash)} />
            {slide > 0.5 && <text x={120} y={100} textAnchor="middle" fontFamily={voice.display} fontWeight={700} fontSize={26} fill={p.paper}>HELP</text>}
          </Monitor>
          {/* the headset on her desk side, the mug */}
          <rect x={430} y={1112} width={50} height={40} rx={6} fill={mix(p.paper, p.accent2, 0.3)} stroke={p.ink} strokeWidth={4} />
        </g>,
      );
    }
    // ------------------------------------------------------------------ s7-b: over her shoulder, the cobalt path, the empty seat tile
    case 'feed-path': {
      const s = since('s7-guide');
      const trace = ease(clamp01((s + 0.2) / 0.9));
      const creep = ease(clamp01((s - 0.5) / 1.4));
      const path = 'M120 420 C200 380 260 280 360 260 C460 240 520 300 560 360';
      const pt = (u: number) => {
        // sample the cubic pieces roughly for the truck position
        const a = u < 0.5 ? u * 2 : (u - 0.5) * 2;
        const P0 = u < 0.5 ? [120, 420] : [360, 260], P1 = u < 0.5 ? [200, 380] : [460, 240], P2 = u < 0.5 ? [260, 280] : [520, 300], P3 = u < 0.5 ? [360, 260] : [560, 360];
        const b = (i: number) => (1 - a) ** 3 * P0[i] + 3 * (1 - a) ** 2 * a * P1[i] + 3 * (1 - a) * a * a * P2[i] + a ** 3 * P3[i];
        return [b(0), b(1)];
      };
      const [px, py] = pt(creep);
      return svg(
        <g>
          {room(false)}
          <Monitor P={P} x={330} y={440} w={700} h={540}>
            {/* the truck's front camera seen from above: the lease road, the excavator, the path */}
            <rect width={720} height={560} fill={mix(P.caliche, p.shade, 0.25)} />
            <rect x={0} y={0} width={720} height={160} fill={mix(P.dune, p.shade, 0.3)} />
            <rect x={0} y={460} width={720} height={100} fill={mix(P.dune, p.shade, 0.3)} />
            <g transform="translate(420 330) scale(0.55)"><Excavator P={P} x={0} y={0} arm={1} /></g>
            <path d={path} fill="none" stroke={p.accent} strokeWidth={16} strokeLinecap="round" pathLength={1} strokeDasharray={`${trace} 1`} />
            <g transform={`translate(${px} ${py}) rotate(${lerp(-25, 30, creep)})`}>
              <rect x={-120} y={-26} width={150} height={52} fill={P.sand} stroke={p.ink} strokeWidth={3} />
              <rect x={34} y={-24} width={62} height={48} rx={6} fill={mix('#d9d6cc', p.shade, 0.1)} stroke={p.ink} strokeWidth={3} />
              <rect x={60} y={-10} width={14} height={20} fill={p.accent} />
            </g>
            {/* the in-cab tile: the empty seat */}
            <rect x={440} y={14} width={250} height={200} fill={mix(p.ink, p.shade, 0.45)} stroke={p.paper} strokeWidth={4} />
            <g transform="translate(565 205) scale(0.42)">{seatShape(0, 0, 1)}</g>
            <text x={565} y={44} textAnchor="middle" fontFamily={voice.display} fontSize={18} fontWeight={700} fill={p.paper}>CAB</text>
          </Monitor>
          <rect x={-20} y={1190} width={1120} height={60} fill={P.desk} stroke={p.ink} strokeWidth={6} />
          <rect x={-20} y={1250} width={1120} height={700} fill={shd(P.desk, 0.3)} />
          {/* her shoulder and head in the foreground, and her arm reaching to the mouse */}
          {person(ADEYEMI, 120, 2380, 3.0, beat(s + 0.4, 'stand', 'reach'), s > 1.2 ? 'happy' : 'determined', 0.75)}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s8-a: the I-45 shield drops on the map, she looks up
    case 'map-reverse': {
      const s = since('s8-shield');
      const drop = drive(s + 0.1);
      const line = ease(clamp01((s - 0.3) / 0.9));
      return svg(
        <g>
          {room(false)}
          <rect x={60} y={460} width={620} height={760} fill={mix(p.paper, p.shade, 0.1)} stroke={p.ink} strokeWidth={8} />
          {/* a plain locator of east Texas: Dallas at top, Houston at bottom, the interstate between */}
          <path d="M150 520 C260 560 420 520 560 600 C600 760 640 900 600 1120 C480 1160 300 1140 200 1100 C160 900 120 700 150 520 Z" fill={mix(p.ground, p.paper, 0.4)} stroke={rgba(p.ink, 0.6)} strokeWidth={4} />
          <circle cx={310} cy={620} r={16} fill={p.ink} />
          {mono('DALLAS', 310, 590, 28)}
          <circle cx={470} cy={1040} r={16} fill={p.ink} />
          {mono('HOUSTON', 470, 1090, 28)}
          <path d="M310 620 C330 760 420 880 470 1040" fill="none" stroke={p.ink} strokeWidth={10} pathLength={1} strokeDasharray={`${line} 1`} strokeLinecap="round" />
          <Shield P={P} x={480} y={lerp(380, 820, drop)} s={0.9} />
          {person(ADEYEMI, 860, 1600, 1.9, beat(s - 0.4, 'stand', 'point'), s > 0.4 ? 'determined' : 'neutral', -0.55)}
          {line > 0.9 && mono('219 MI', 140, 940, 36, p.accent, 'start')}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s8-b: the report lands, open to its line
    case 'report-desk': {
      const s = since('s8-report');
      const land = drive(shot_s + 0.05);
      const open = ease(clamp01((s - 0.6) / 0.4));
      const lineHi = clamp01((s - 1.0) / 0.6);
      const quote = ['will not commence our', 'driverless highway launch', 'until the safety case', 'is complete.'];
      return svg(
        <g>
          <rect x={-20} y={-20} width={1120} height={1960} fill={P.desk} />
          {Array.from({length: 8}, (_, i) => <path key={i} d={`M-20 ${200 + i * 220} L1100 ${230 + i * 220}`} stroke={rgba(p.ink, 0.2)} strokeWidth={3} />)}
          <g transform={`translate(540 ${lerp(-300, 860, land)}) rotate(${lerp(-12, -3, land)})`}>
            <rect x={-360} y={-400} width={720} height={860} fill={rgba(p.ink, 0.25)} transform="translate(16 18)" />
            <rect x={-360} y={-400} width={720} height={860} fill={p.paper} stroke={p.ink} strokeWidth={6} />
            {open < 0.5 ? <g opacity={1 - open * 2}>
              {mono('2026 VOLUNTARY', 0, -150, 50)}
              {mono('SAFETY', 0, -80, 50)}
              {mono('SELF-ASSESSMENT', 0, -10, 50)}
              {mono('KODIAK AI', 0, 120, 40, p.accent)}
            </g> : <g opacity={(open - 0.5) * 2}>
              {Array.from({length: 4}, (_, i) => <rect key={i} x={-300} y={-330 + i * 60} width={600 - (i % 2) * 120} height={18} fill={rgba(p.ink, 0.2)} />)}
              <rect x={-320} y={-60} width={640 * lineHi} height={260} fill={mix(p.paper, p.accent, 0.18)} />
              {quote.map((q, i) => <text key={i} x={-300} y={-10 + i * 58} fontFamily={voice.display} fontWeight={700} fontSize={40} fill={p.ink}>{q}</text>)}
              {Array.from({length: 3}, (_, i) => <rect key={`b${i}`} x={-300} y={260 + i * 60} width={560 - (i % 2) * 160} height={18} fill={rgba(p.ink, 0.2)} />)}
            </g>}
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ s9-a: 99 cells fill with sand, one stays empty
    case 'ready-grid': {
      const s = since('s9-fill');
      const filled = 99 * ease(clamp01((s + 0.1) / 1.9));
      return svg(
        <g>
          {room(false)}
          {/* the hopper pouring along the top of the board */}
          <g transform={`translate(${220 + (filled % 10) * 62} 420)`}>
            <path d="M-40 -60 L40 -60 L16 0 L-16 0 Z" fill={P.steel} stroke={p.ink} strokeWidth={4} />
            {filled < 99 && <rect x={-8} y={0} width={16} height={70} fill={P.sand} />}
          </g>
          <ReadyBoard P={P} x={230} y={450} cell={56} filled={filled} lastGlow={filled >= 98.5 ? 0.5 + 0.5 * Math.sin(time_s * 5) : 0} label={false} />
          {filled >= 98.9 && mono('99%', 860, 1150, 70, mix(P.sand, p.ink, 0.25))}
          {person(ADEYEMI, 170, 1720, 1.9, beat(s - 1.5, 'stand', 'hips'), s > 1.5 ? 'worried' : 'neutral', 0.55)}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s9-b: her finger taps the one empty cell, a dashed box with no stamp
    case 'grid-cell': {
      const s = since('s9-own');
      const tap = s > 0 ? Math.max(0, Math.sin(clamp01(s / 0.4) * Math.PI)) : 0;
      const dash = ease(clamp01((s + 0.2) / 0.6));
      const cell = 120, gap = 14;
      const fx = 230, fy = 1980, fs = 2.4;
      const pose = beat(s + 0.5, 'stand', 'point');
      const h = figureHandsV3('point', {body: ADEYEMI.body, face: ADEYEMI.face, turn: 0.6}).r;
      const hx = fx + h.x * fs + 40 + tap * 14, hy = fy + h.y * fs;
      const ox = hx - (3 * (cell + gap) + cell / 2), oy = hy - (2 * (cell + gap) + cell / 2);
      return svg(
        <g>
          {room(false)}
          <rect x={ox - 30} y={oy - 30} width={4 * (cell + gap) + 46} height={3 * (cell + gap) + 46} fill={mix(p.paper, p.shade, 0.12)} stroke={p.ink} strokeWidth={6} />
          {Array.from({length: 12}, (_, i) => {
            const c = i % 4, r = Math.floor(i / 4);
            const x = ox + c * (cell + gap), y = oy + r * (cell + gap);
            const last = i === 11;
            return <g key={i}>
              <rect x={x} y={y} width={cell} height={cell} fill={last ? mix(p.paper, p.accent, 0.15 + 0.25 * tap) : mix(p.paper, p.shade, 0.05)} stroke={last ? p.accent : rgba(p.ink, 0.55)} strokeWidth={last ? 9 : 4} />
              {!last && <rect x={x + 6} y={y + 6} width={cell - 12} height={cell - 12} fill={P.sand} />}
            </g>;
          })}
          {/* a dashed empty box where an outside stamp would sit */}
          <g opacity={dash} transform={`rotate(${-6 * dash} ${Math.min(ox + 4 * (cell + gap) + 115, 960)} ${oy + 85})`}>
            <rect x={Math.min(ox + 4 * (cell + gap) + 30, 875)} y={oy} width={170} height={170} fill="none" stroke={p.ink} strokeWidth={6} strokeDasharray="20 12" />
            {mono('VOLUNTARY', Math.min(ox + 4 * (cell + gap) + 115, 960), oy + 210, 26, p.ink)}
          </g>
          {person(ADEYEMI, fx, fy, fs, pose, s > 0.3 ? 'thinking' : 'neutral', 0.6)}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s10-a: still empty, rolling toward the low sun, the rabbit naps
    case 'dusk-pass': {
      const s = since('s10-empty');
      const drift = lerp(40, -40, clamp01(shot_s / 3.0));
      const bob = Math.sin(time_s * 7) * 3;
      return svg(
        <g>
          <SandHills P={P} H={H} pan={shot_s * 90} road={1500} t={time_s} jack={false} />
          <g transform={`translate(${drift} ${bob})`}>
            {/* the cab side, huge: the door and the window */}
            <path d="M-20 420 L860 420 L1000 700 L1000 1600 L-20 1600 Z" fill={P.cab} stroke={p.ink} strokeWidth={10} />
            <path d="M-20 1150 L1000 1150 L1000 1600 L-20 1600 Z" fill={shd(P.cab, 0.22)} />
            <path d="M60 480 L820 480 L930 720 L930 1080 L60 1080 Z" fill={mix(p.accent2, p.paper, 0.4)} stroke={p.ink} strokeWidth={10} />
            <circle cx={700} cy={640} r={90} fill={mix(p.accent2, p.paper, 0.7)} />
            <path d="M60 940 C300 900 600 920 930 960 L930 1080 L60 1080 Z" fill={P.dune} opacity={0.8} />
            {/* the empty seat, lit gold */}
            <g transform="translate(380 1080) scale(1.5)">
              <path d="M-120 0 L-110 -300 C-108 -330 108 -330 110 -300 L120 0 Z" fill={mix(mix(p.ink, p.shade, 0.45), p.accent2, 0.35)} stroke={p.ink} strokeWidth={5} />
              <rect x={-60} y={-400} width={120} height={80} rx={22} fill={mix(mix(p.ink, p.shade, 0.45), p.accent2, 0.35)} stroke={p.ink} strokeWidth={5} />
              <path d={`M90 -280 L${-60 + Math.sin(time_s * 3) * 10} -40`} stroke={mix(p.ink, p.shade, 0.2)} strokeWidth={14} />
            </g>
            <rect x={780} y={1180} width={120} height={30} rx={8} fill={P.steel} stroke={p.ink} strokeWidth={4} />
          </g>
          {s > 0.4 && <Jackrabbit P={P} x={170} y={1470} s={1.5} sleep />}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s11-a: I-45, the observer's hands in his lap, the wheel turns itself
    case 'observer-cab': {
      const s = since('s11-observer');
      const steer = Math.sin(time_s * 1.1) * 8;
      const signY = lerp(300, 900, clamp01(shot_s / 2.4));
      return svg(
        <g>
          {/* the highway ahead through the open windshield */}
          <path d="M440 900 L640 900 L1100 1500 L-20 1500 Z" fill={mix(p.ink, p.shade, 0.55)} />
          {[0, 1, 2, 3].map((i) => { const u = ((shot_s * 0.8 + i * 0.25) % 1); return <path key={i} d={`M${540 - 6 + u * 0} ${900 + u * 600} l0 ${30 + u * 70}`} stroke={p.paper} strokeWidth={6 + u * 10} />; })}
          <rect x={-20} y={800} width={1120} height={110} fill={mix(mix('#7f8f52', p.shade, 0.2), p.ground, 0.3)} />
          {[60, 230, 380, 760, 930, 1040].map((x, i) => <ellipse key={i} cx={x} cy={800} rx={44 + (i % 3) * 14} ry={26 + (i % 2) * 8} fill={mix(P.mesquite, p.shade, 0.15)} stroke={rgba(p.ink, 0.5)} strokeWidth={2} />)}
          <path d="M440 900 L640 900 L1100 1500 L-20 1500 Z" fill={mix(p.ink, p.shade, 0.55)} />
          <g transform={`translate(${780 + (signY - 300) * 0.4} ${signY}) scale(${0.5 + (signY - 300) / 900})`}><Shield P={P} x={0} y={0} s={1} /></g>
          {/* the cab frame */}
          <path d="M-20 -20 L1100 -20 L1100 340 C820 300 260 300 -20 340 Z" fill={mix(P.cab, p.shade, 0.35)} stroke={p.ink} strokeWidth={6} />
          <path d="M-20 900 L180 960 L140 1940 L-20 1940 Z" fill={mix(P.cab, p.shade, 0.45)} stroke={p.ink} strokeWidth={6} />
          {/* the observer in the driver's seat, hands in his lap */}
          {seatShape(560, 1500, 1.5)}
          {person(RANGEL, 560, 1900, 2.4, {pose: 'stand'}, s > 0.6 ? 'neutral' : 'thinking', -0.35)}
          <rect x={-20} y={1500} width={1120} height={460} fill={mix(p.ink, p.shade, 0.45)} />
          <path d="M-20 1500 L1100 1500" stroke={p.ink} strokeWidth={6} />
          <path d="M560 1400 L600 1500" stroke={p.ink} strokeWidth={26} />
          <path d="M40 1260 C140 1220 300 1220 420 1260 L440 1340 L20 1340 Z" fill={mix(p.ink, p.shade, 0.35)} stroke={p.ink} strokeWidth={6} />
          {wheelTurn(steer, 560, 1400, 150)}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s11-b: the split, the empty seat beside the filled one (BUTTON)
    case 'split-seats':
    default: {
      const s = since('s11-split');
      const slide = ease(clamp01((s + 0.3) / 0.6));
      const glance = s > 0.8;
      return svg(
        <g>
          {/* right half: I-45, the observer */}
          <rect x={540} y={-20} width={580} height={1960} fill={mix(P.cab, p.shade, 0.35)} />
          <rect x={560} y={420} width={520} height={360} fill={mix(p.sky, p.shade, 0.2)} stroke={p.ink} strokeWidth={6} />
          <rect x={560} y={640} width={520} height={140} fill={mix(mix('#7f8f52', p.shade, 0.2), p.ground, 0.3)} />
          {[620, 720, 980].map((x, i) => <ellipse key={i} cx={x} cy={640} rx={40} ry={22} fill={mix(P.mesquite, p.shade, 0.15)} stroke={rgba(p.ink, 0.5)} strokeWidth={2} />)}
          <path d="M760 780 L800 640 L840 640 L960 780 Z" fill={mix(p.ink, p.shade, 0.55)} />
          {seatShape(810, 1400, 1.25)}
          {person(RANGEL, 810, 1900, 2.0, glance ? beat(s - 0.8, 'stand', 'hold') : {pose: 'stand'}, glance ? 'thinking' : 'neutral', -0.2)}
          <rect x={540} y={1440} width={580} height={520} fill={mix(P.cab, p.shade, 0.55)} stroke={p.ink} strokeWidth={6} />
          {/* left half slides in: the Permian, the empty seat in gold light */}
          <g transform={`translate(${lerp(-560, 0, slide)} 0)`}>
            <rect x={-20} y={-20} width={560} height={1960} fill={mix(P.cab, p.accent2, 0.25)} />
            <rect x={20} y={420} width={500} height={360} fill={mix(p.accent2, p.paper, 0.45)} stroke={p.ink} strokeWidth={6} />
            <path d="M20 700 C140 640 300 660 520 700 L520 780 L20 780 Z" fill={P.dune} />
            {seatShape(270, 1400, 1.25, 1)}
            <rect x={-20} y={1440} width={560} height={520} fill={mix(P.cab, p.shade, 0.45)} stroke={p.ink} strokeWidth={6} />
          </g>
          <path d="M540 -20 L540 1940" stroke={p.ink} strokeWidth={10} />
          {/* the one empty cell between them */}
          <g transform={`translate(540 1080) scale(${pop(s - 0.4)})`}>
            <rect x={-70} y={-70} width={140} height={140} fill={p.paper} stroke={p.accent} strokeWidth={10} />
            <rect x={-40} y={-40} width={80} height={80} fill={mix(p.paper, p.accent, 0.2 + 0.2 * Math.sin(time_s * 4))} />
          </g>
        </g>,
      );
    }
  }
};

// keep tree-shaken helpers referenced for future passes
void hash01;
