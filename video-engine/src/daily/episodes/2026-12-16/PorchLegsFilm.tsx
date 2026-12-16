import React from 'react';
import type {FilmRenderProps} from '../../../modern/types';
import {Txt, clamp01, ease, hash01, lerp, mix, pop, rgba, jolt, usePaint, type Paint} from '../2026-12-07/parts';
import {Arm, Driver, Package, RobotFront, RobotSide, gait, wheelSpin, win} from './robot';

/**
 * porch-legs-1216 (December 16th, 2026): "Who climbs your steps". Amazon is testing Rivr's wheeled-legged
 * delivery robots in Austin: a boxy body on four jointed legs, each ending in a wheel, that rolls on flat
 * ground and steps up curbs and stairs, so the robot carries a box to the door while the driver stays in the
 * van sorting the next stop. The stage acts the people (engineer-patel as the customer at his kitchen table,
 * lineworker-cole as a Safety Ambassador at the city's edge). This file draws the coded shots: the doorbell
 * feed (porch, doormat), the leg diagram (legs), the van's cargo bay (bay), the split frame (split), the
 * simulator (sim) and the crowded van (crowded).
 * Colour jobs: accent blue is the robot; accent2 kraft is the one package. Night navy and stencil board.
 * No machine has a face. Content sits between y 430 and 1230, clear of the chip band and the captions.
 */

type Word = {word: string; start: number; end: number};
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, '');

/** Shot-relative second at which a phrase of the voice begins (searched near the shot), or a fallback. */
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

const B = 140;
const svg = (children: React.ReactNode) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

/** Night sky and grain dots, past the frame on every side. */
const Night: React.FC<{P: Paint}> = ({P}) => {
  const {p} = P;
  return (
    <g>
      <rect x={-B} y={-B} width={1080 + 2 * B} height={1920 + 2 * B} fill={p.sky} />
      {Array.from({length: 70}).map((_, i) => (
        <circle key={i} cx={hash01(i * 7.1) * 1080} cy={hash01(i * 3.3 + 1) * 1920} r={1.6 + hash01(i) * 1.6}
          fill={rgba(p.paper, 0.06 + 0.05 * hash01(i * 2.2))} />
      ))}
    </g>
  );
};

/** Stencil board stock with a faint grid, for the diagrams. */
const Board: React.FC<{P: Paint}> = ({P}) => {
  const {p} = P;
  return (
    <g>
      <rect x={-B} y={-B} width={1080 + 2 * B} height={1920 + 2 * B} fill={p.paper} />
      {Array.from({length: 30}).map((_, i) => (
        <path key={`v${i}`} d={`M${i * 60 - 60} ${-B} L${i * 60 - 60} ${1920 + B}`} stroke={rgba(p.shade, 0.08)} strokeWidth={2} />
      ))}
      {Array.from({length: 40}).map((_, i) => (
        <path key={`h${i}`} d={`M${-B} ${i * 60 - 60} L${1080 + B} ${i * 60 - 60}`} stroke={rgba(p.shade, 0.08)} strokeWidth={2} />
      ))}
    </g>
  );
};

/** A stencil heading: block letters on board, with the stencil bridges hinted by gaps. */
const Stencil: React.FC<{P: Paint; x: number; y: number; children: React.ReactNode; fill?: string; size?: number; o?: number}> =
  ({P, x, y, children, fill, size = 56, o = 1}) => (
    <Txt P={P} x={x} y={y} size={size} spacing={6} fill={fill ?? P.p.ink} opacity={o}>{children}</Txt>
  );

/** The doorbell feed's frame: a rounded screen with a live dot and a corner bracket at each corner. */
const Feed: React.FC<{P: Paint; t: number; children: React.ReactNode}> = ({P, t, children}) => {
  const {p} = P;
  const x0 = 24;
  const y0 = 430;
  const w = 1032;
  const h = 1340;
  return (
    <g>
      <defs>
        <clipPath id="feedclip"><rect x={x0} y={y0} width={w} height={h} rx={40} /></clipPath>
      </defs>
      <g clipPath="url(#feedclip)">{children}</g>
      <rect x={x0} y={y0} width={w} height={h} rx={40} fill="none" stroke={p.ink} strokeWidth={14} />
      <rect x={x0 + 7} y={y0 + 7} width={w - 14} height={h - 14} rx={34} fill="none" stroke={rgba(p.paper, 0.25)} strokeWidth={3} />
      {[[x0 + 40, y0 + 40, 1, 1], [x0 + w - 40, y0 + 40, -1, 1], [x0 + 40, y0 + h - 40, 1, -1], [x0 + w - 40, y0 + h - 40, -1, -1]].map(([x, y, sx, sy], i) => (
        <path key={i} d={`M${x} ${y + 50 * sy} L${x} ${y} L${x + 50 * sx} ${y}`} fill="none" stroke={rgba(p.paper, 0.7)} strokeWidth={6} />
      ))}
      <circle cx={x0 + 90} cy={y0 + 98} r={13} fill={mix('#d8463a', p.shade, 0.1)} opacity={0.55 + 0.45 * Math.sin(t * 6)} />
      <Txt P={P} x={x0 + 116} y={y0 + 114} size={48} anchor="start" spacing={4} fill={p.paper}>FRONT DOOR</Txt>
    </g>
  );
};

/**
 * The porch seen from the doorbell, looking down the steps to the street. Step j = 0 is the porch landing at
 * the bottom of the feed (nearest the camera); larger j are lower steps, higher up the picture and smaller.
 */
const STEPS = 4;
const stepY = (j: number) => lerp(1040, 600, Math.pow(j / STEPS, 0.85));
const stepS = (j: number) => lerp(1.0, 0.45, j / STEPS);
const Porch: React.FC<{P: Paint; light: number; mat?: boolean}> = ({P, light, mat = true}) => {
  const {p} = P;
  const lime = mix('#cbbd9b', p.shade, 0.35);
  const limeTop = mix('#ddd0b0', p.shade, 0.15);
  const warm = mix('#f2c46a', p.paper, 0.3);
  return (
    <g>
      <rect x={-B} y={-B} width={1080 + 2 * B} height={700} fill={p.sky} />
      {/* the street and the far curb, a live oak and the house across, under one streetlight */}
      <rect x={-B} y={480} width={1080 + 2 * B} height={200} fill={mix(p.ground, p.shade, 0.55)} />
      <path d={`M${-B} 560 L${1080 + B} 560`} stroke={rgba(p.paper, 0.25)} strokeWidth={6} strokeDasharray="40 30" />
      <rect x={680} y={400} width={260} height={100} fill={mix(p.shade, p.ink, 0.35)} stroke={p.ink} strokeWidth={4} />
      <path d="M660 405 L810 350 L960 405 Z" fill={mix(p.shade, p.ink, 0.5)} stroke={p.ink} strokeWidth={4} />
      <rect x={730} y={430} width={44} height={36} fill={rgba(warm, 0.85)} />
      <g transform="translate(220 560) scale(1.6)">
        <path d="M-12 0 L-6 -110 L8 -110 L14 0 Z" fill={mix(p.ink, p.shade, 0.3)} />
        <path d="M-180 -120 C -200 -200, -90 -250, -20 -210 C 30 -260, 150 -230, 150 -160 C 210 -140, 190 -80, 120 -90 C 60 -60, -40 -70, -80 -95 C -150 -70, -220 -90, -180 -120 Z"
          fill={mix(p.shade, p.ink, 0.45)} stroke={p.ink} strokeWidth={4} />
      </g>
      {/* the steps, far to near */}
      {Array.from({length: STEPS}).map((_, k) => {
        const j = STEPS - k;
        const yTop = stepY(j);
        const yNext = stepY(j - 1);
        const s = stepS(j);
        const half = 470 * s;
        const rise = (yNext - yTop) * 0.42;
        return (
          <g key={j}>
            <path d={`M${540 - half} ${yTop} L${540 + half} ${yTop} L${540 + half * 1.08} ${yNext - rise} L${540 - half * 1.08} ${yNext - rise} Z`} fill={limeTop} stroke={p.ink} strokeWidth={4} />
            <path d={`M${540 - half * 1.08} ${yNext - rise} L${540 + half * 1.08} ${yNext - rise} L${540 + half * 1.08} ${yNext} L${540 - half * 1.08} ${yNext} Z`} fill={lime} stroke={p.ink} strokeWidth={4} />
            <path d={`M${540 + half * 0.6} ${yNext - rise + 6} l 14 22`} stroke={rgba(p.ink, 0.35)} strokeWidth={3} />
          </g>
        );
      })}
      {/* the landing, nearest, with the doormat */}
      <rect x={-B} y={1040} width={1080 + 2 * B} height={900} fill={mix(limeTop, p.shade, 0.1)} />
      <rect x={-B} y={1040} width={1080 + 2 * B} height={14} fill={mix(limeTop, p.ink, 0.25)} />
      {mat && <path d="M300 1330 L780 1330 L830 1640 L250 1640 Z" fill={mix('#6b4a36', p.shade, 0.3)} stroke={p.ink} strokeWidth={5} />}
      {/* limestone porch walls each side, a porch light on the right post */}
      <path d="M-140 1040 L 90 1040 L 150 760 L -140 760 Z" fill={mix('#d8cba6', p.shade, 0.3)} stroke={p.ink} strokeWidth={5} />
      <path d="M1220 1040 L 990 1040 L 930 760 L 1220 760 Z" fill={mix('#d8cba6', p.shade, 0.38)} stroke={p.ink} strokeWidth={5} />
      {[800, 860, 920, 980].map((yy) => <path key={yy} d={`M-140 ${yy} L ${90 + (1040 - yy) * 0.2} ${yy} M1220 ${yy} L ${990 - (1040 - yy) * 0.2} ${yy}`} stroke={rgba(p.ink, 0.25)} strokeWidth={3} />)}
      <rect x={1000} y={700} width={40} height={60} rx={8} fill={mix('#f2c46a', p.paper, 0.3)} stroke={p.ink} strokeWidth={4} />
      {/* the porch light's pool, lamplit, flat */}
      <ellipse cx={540} cy={1350} rx={640} ry={420} fill={rgba(warm, 0.14 * light)} />
      <rect x={-B} y={-B} width={1080 + 2 * B} height={1920 + 2 * B} fill={rgba(p.sky, 0.12)} />
    </g>
  );
};

/** Where the robot stands on the steps at climb position c (0 = landing, STEPS = street). */
const onSteps = (c: number) => {
  const j = Math.max(0, Math.min(STEPS, c));
  const y = lerp(stepY(Math.floor(j)), stepY(Math.ceil(j)), j - Math.floor(j));
  const s = lerp(stepS(Math.floor(j)), stepS(Math.ceil(j)), j - Math.floor(j));
  return {y: y + 20 * s, s: s * 1.45};
};

/** Climbing gait: in the middle of each step the front wheels lift in turn, then the body rises. */
const climbPose = (c: number) => {
  const f = c - Math.floor(c);
  const u = 1 - f;            // climbing means c falls, so u rises through each step
  const l = Math.sin(clamp01((u - 0.05) / 0.35) * Math.PI);
  const r = Math.sin(clamp01((u - 0.3) / 0.35) * Math.PI);
  const rear = Math.sin(clamp01((u - 0.6) / 0.35) * Math.PI);
  return {lift: [l, r] as [number, number], rear, rise: 30 * Math.sin(clamp01(u) * Math.PI)};
};

export const PorchLegsFilm: React.FC<FilmRenderProps> = ({board, shot, shot_s}) => {
  const P = usePaint();
  const {p} = P;
  const t = shot_s;
  const L = Math.max(0.8, Number(shot.duration_s) || 2.5);
  const id = String(shot.id || '');
  switch (shot.view) {
    // ------------------------------------------------------------ the doorbell feed: the climb, and the signature step
    case 'porch': {
      if (id.startsWith('s1')) {
        // already mid climb at frame 0; it climbs two steps toward the camera as the line names the legs
        const c = lerp(1.15, 0.35, ease(clamp01(t / (L + 0.3))));
        const pos0 = onSteps(c);
        const pos = {y: Math.min(1040, pos0.y + 60), s: pos0.s * 1.05};
        const slam = t < 0.35 ? 1 - ease(t / 0.35) : -0.12 * Math.exp(-(t - 0.35) * 8) * Math.cos((t - 0.35) * 18);
        const pose = climbPose(c);
        return svg(
          <g>
            <Night P={P} />
            <Feed P={P} t={t}>
              <Porch P={P} light={1} />
              <RobotFront P={P} x={540} y={pos.y} s={pos.s} lift={[Math.max(pose.lift[0], 0.9 * slam), pose.lift[1]]} rearLift={pose.rear} rise={pose.rise}
                box={3 * Math.sin(pose.rise * 0.1) - 6 * jolt(t - 0.35)} />
            </Feed>
          </g>,
        );
      }
      // the signature: crouch at the top stair, one leg folds, its wheel lifts onto the porch, the box tilts and settles
      const tS = at(board, shot, 'stair', 0.1);
      const tU = at(board, shot, 'up', 0.7);
      const crouch = ease(clamp01((t - tS + 0.2) / 0.5)) * (1 - ease(clamp01((t - tU + 0.1) / 0.4)));
      const lift = Math.sin(clamp01((t - tS - 0.2) / 0.9) * Math.PI * 0.5) * (1 - ease(clamp01((t - tU - 0.1) / 0.4)));
      const lift2 = Math.sin(clamp01((t - tU) / 0.6) * Math.PI);
      const c = lerp(1.0, 0.0, ease(clamp01((t - tU + 0.2) / 0.8)));
      const pos = onSteps(c);
      const tilt = 3 * lift - 4 * jolt(t - tU - 0.6);
      return svg(
        <g>
          <Night P={P} />
          <Feed P={P} t={t}>
            <Porch P={P} light={1} />
            <RobotFront P={P} x={540} y={pos.y} s={pos.s * (1 + 0.05 * crouch)} crouch={crouch} lift={[lift, lift2]}
              rearLift={lift2 * 0.6} rise={40 * lift2} box={tilt} />
          </Feed>
        </g>,
      );
    }
    // ------------------------------------------------------------ the button: the box alone on the mat, a wheel leaving
    case 'doormat': {
      // the robot on the landing with the box on its back; it crouches and sets the box on the mat on
      // 'driver', then rolls away down the steps on 'alone', speeding up until it leaves the frame
      const tD = at(board, shot, 'driver', 0.4);
      const tA = at(board, shot, 'alone', 0.6);
      const crouch = Math.sin(clamp01((t - tD + 0.35) / 0.8) * Math.PI);
      const put = ease(clamp01((t - tD + 0.42) / 0.42));
      const u = clamp01((t - tA + 0.15) / 0.55);
      const c = 4.6 * u * u;
      const base = onSteps(Math.min(STEPS, c));
      const y = c > STEPS ? stepY(STEPS) - (c - STEPS) * 260 : base.y;
      const sc = c > STEPS ? base.s * (1 - 0.3 * (c - STEPS)) : base.s;
      const settle = jolt(t - tD);
      const b0 = onSteps(0);
      const boxY = lerp(b0.y - (240 - 50 * crouch) * b0.s, 1560, put);
      const boxX = lerp(540, 540, put);
      return svg(
        <g>
          <Night P={P} />
          <Feed P={P} t={t}>
            <Porch P={P} light={1} />
            <RobotFront P={P} x={540} y={y} s={sc} crouch={crouch} box={null} lift={climbPose(c).lift} />
            {t > L - 0.75 && (
              <g opacity={ease(clamp01((t - (L - 0.75)) / 0.2))}>
                <rect x={150} y={640} width={780} height={170} rx={10} fill={p.paper} stroke={p.ink} strokeWidth={6} />
                {['WOULD YOU LET A ROBOT', 'CLIMB YOUR PORCH STEPS?'].map((ln, i) => (
                  <Txt key={ln} P={P} x={540} y={710 + i * 66} size={52} spacing={3} fill={p.ink}>{ln}</Txt>
                ))}
              </g>
            )}
            <Package P={P} w={lerp(200 * b0.s, 320, put)} h={lerp(130 * b0.s, 200, put)} x={boxX} y={boxY} tilt={-3 * settle} />
          </Feed>
        </g>,
      );
    }
    // ------------------------------------------------------------ the body plan: four jointed legs, a wheel on each
    case 'legs': {
      const tW = at(board, shot, 'wheel', 0.1);
            const tR = at(board, shot, 'rolls', 0.85);
      const tO = at(board, shot, 'On', 0.5);
      const roll = Math.max(0, t - tO);
      const dist = 560 * ease(clamp01(roll / Math.max(0.6, tR - tO + 0.15)));
      const x = 300 + dist * 0.85;
      const ticks = [0, 1, 2, 3].map((i) => pop(clamp01((t - tW - 0.15 - i * 0.28) / 0.35)));
      const order = [[x + 150, 1020], [x - 160, 1020], [x + 172, 1000], [x - 138, 1000]];
      return svg(
        <g>
          <Board P={P} />
          <Stencil P={P} x={540} y={1440}>FOUR JOINTED LEGS</Stencil>
          <path d={`M60 1020 L1020 1020`} stroke={p.ink} strokeWidth={6} />
          <RobotSide P={P} x={x} y={1020} s={1.15} spin={wheelSpin(dist)} box={-4 * jolt(t - tO - 0.1)} feet={gait(dist)} />
          {ticks.map((k, i) => k > 0 && (
            <g key={i} transform={`translate(${order[i][0]} ${order[i][1] - 42}) scale(${k})`}>
              <circle r={64} fill="none" stroke={p.accent} strokeWidth={7} />
            </g>
          ))}
        </g>,
      );
    }
    // ------------------------------------------------------------ the cargo bay: hands load the box, the robot rolls out
    case 'bay': {
      const tD = at(board, shot, 'door', 0.7);
      const load = ease(clamp01((t + 0.22) / 0.3));
      const go = clamp01((t - tD + 1.0) / 1.2);
      const dist = 520 * ease(go);
      const drop = clamp01((go - 0.45) / 0.3);
      const rx = 560 - dist;
      const ry = 1020 + 140 * ease(drop);
      return svg(
        <g>
          <Night P={P} />
          <VanBay P={P} t={t} crowded={0} />
          <RobotSide P={P} x={rx} y={ry} s={0.95} dir={-1} spin={-wheelSpin(dist)} feet={go > 0 ? gait(dist) : [0, 0, 0, 0]}
            box={load >= 1 ? 3 * jolt(t - 0.08) : null} />
          {load < 1 && <Package P={P} w={180} h={115} x={lerp(860, rx - 10, load)} y={lerp(760, ry - 168, load)} />}
          <Driver P={P} shoulder={[900, 700]} s={1} breathe={Math.sin(t * 2.2)} turn={load < 1 ? 1 : 0.4} />
          <Arm P={P} from={[900, 700]} hand={load < 1 ? [lerp(900, rx + 60, load), lerp(720, ry - 220, load)] : [lerp(rx + 60, 860, ease(clamp01((t - 0.45) / 0.6))), lerp(ry - 220, 700, ease(clamp01((t - 0.45) / 0.6)))]} grip={load < 1 ? 1 : 0} />
        </g>,
      );
    }
    // ------------------------------------------------------------ the split: robot at this door, hands on the next stop
    case 'split': {
      const tN = at(board, shot, 'next stop', 0.55);
      const tSo = at(board, shot, 'sorts', 0.3);
      const arrive = 1;
      const dist = 300 + 40 * t;
      const set = pop(clamp01((t - tN + 0.05) / 0.35));
      const sortK = clamp01((t - tSo + 0.1) / 1.2);
      return svg(
        <g>
          <Night P={P} />
          {/* left: this stop's door */}
          <g>
            <rect x={-B} y={420} width={540 + B} height={1500} fill={mix(p.shade, p.sky, 0.4)} />
            <rect x={130} y={500} width={260} height={560} fill={mix('#6e4a34', p.shade, 0.35)} stroke={p.ink} strokeWidth={6} />
            <circle cx={350} cy={800} r={12} fill={mix('#d8b13a', p.shade, 0.2)} />
            <rect x={-B} y={1060} width={540 + B} height={900} fill={mix('#ddd0b0', p.shade, 0.2)} stroke={p.ink} strokeWidth={4} />
            <ellipse cx={260} cy={560} rx={240} ry={140} fill={rgba(mix('#f2c46a', p.paper, 0.3), 0.18)} />
            <RobotSide P={P} x={lerp(-120, 230, arrive) - 30 * (1 - set)} y={1060} s={0.6} spin={wheelSpin(dist)} crouch={0.5 * Math.sin(clamp01((t - tN + 0.4) / 0.8) * Math.PI)} box={set > 0 ? null : 0} />
            {set > 0 && <Package P={P} w={110} h={72} x={330} y={1060 - (1 - Math.min(1, set)) * 60} />}
            <Stencil P={P} x={270} y={1420} size={56} fill={p.ink}>THIS STOP</Stencil>
          </g>
          {/* right: the next stop's shelf in the van */}
          <g>
            <rect x={540} y={420} width={540 + B} height={1500} fill={mix(p.shade, p.ink, 0.3)} />
            <rect x={540} y={1100} width={540 + B} height={900} fill={mix('#a9b0b4', p.ink, 0.45)} />
            {[620, 820].map((y) => <rect key={y} x={570} y={y} width={500} height={16} fill={mix('#a9b0b4', p.shade, 0.35)} stroke={p.ink} strokeWidth={3} />)}
            {[0, 1, 2, 3].map((i) => {
              const moved = clamp01(sortK * 4 - i);
              const x0 = 600 + i * 110;
              const x = lerp(x0, 620 + i * 105, ease(moved));
              const y = lerp(1100, 818, ease(moved)) - 30 * Math.sin(moved * Math.PI);
              return <Package key={i} P={P} w={96} h={70 + (i % 2) * 14} x={x + 48} y={y} />;
            })}
            {[0, 1, 2].map((i) => <Package key={`t${i}`} P={P} w={100} h={80} x={640 + i * 120} y={618} />)}
            <Driver P={P} shoulder={[860, 830]} s={0.8} breathe={Math.sin(t * 2.2)} turn={0.6} />
            <Arm P={P} from={[860, 830]} hand={[lerp(960, 700, ease(sortK)), lerp(1000, 820, ease(sortK)) - 60 * Math.sin(sortK * Math.PI)]} grip={1} />
            <Stencil P={P} x={810} y={1420} size={56} fill={p.paper}>NEXT STOP</Stencil>
          </g>
          <path d="M540 420 L540 1920" stroke={p.paper} strokeWidth={12} />
        </g>,
      );
    }
    // ------------------------------------------------------------ the mechanism: trial and error in a physics simulator
    case 'sim': {
      const tT = at(board, shot, 'trial', 0.05);
      const tE = at(board, shot, 'error', 0.4);
      const cells = Array.from({length: 9}).map((_, i) => ({x: 210 + (i % 3) * 330, y: [640, 860, 1080][Math.floor(i / 3)]})).slice(0, 6);
      const good = ease(clamp01((t - tE - 0.6) / 0.6));
      const tR = at(board, shot, 'real', 0.75);
      const real = clamp01((t - tR + 0.35) / 0.4);
      return svg(
        <g>
          <Board P={P} />
          <g transform={`translate(540 860) scale(${1 + 0.3 * ease(clamp01((t - tE - 0.4) / 1.0)) * (1 - ease(real))}) translate(-540 -860)`}>
          {cells.filter((_, i) => i < 6 || real <= 0).map((c, i) => {
            const start = tT - 0.3 + hash01(i * 3.7) * 1.1;
            const cyc = 1.25 + hash01(i * 1.9) * 0.5;
            const u = t < start ? 0 : ((t - start) % cyc) / cyc;
            const fall = ease(clamp01((u - 0.35) / 0.4));
            const ok = i === 4 && good > 0;
            const climb = ok ? good : ease(clamp01(u / 0.35));
            const rot = ok ? 0 : 70 * ease(fall) * (i % 2 ? 1 : -1);
            const dx = ok ? 0 : 50 * fall * (i % 2 ? 1 : -1);
            const dy = ok ? -10 * good : -14 * climb + 70 * fall * fall;
            const ink = ok ? p.accent : mix(p.shade, p.paper, 0.15);
            return (
              <g key={i} transform={`translate(${c.x} ${c.y})`}>
                <rect x={-150} y={-90} width={300} height={190} fill="none" stroke={rgba(p.shade, 0.4)} strokeWidth={3} />
                <path d="M-150 80 Q-90 60 -40 78 Q10 96 60 66 Q110 40 150 72" fill="none" stroke={ok ? p.ink : mix(p.shade, p.paper, 0.3)} strokeWidth={5} />
                <g transform={`translate(${-60 + dx + (ok ? 120 * good : 50 * climb)} ${70 + dy}) rotate(${rot}) scale(1.6)`} opacity={ok ? 1 : 0.9 - 0.4 * fall}>
                  <rect x={-40} y={-56} width={80} height={36} rx={6} fill={ok ? p.accent : 'none'} stroke={ink} strokeWidth={4} />
                  {[-28, 28].map((lx) => <path key={lx} d={`M${lx} -20 L${lx + (lx > 0 ? -10 : 10)} -6 L${lx} 8`} fill="none" stroke={ink} strokeWidth={4} />)}
                  {[-28, 28].map((lx) => <circle key={`w${lx}`} cx={lx} cy={10} r={9} fill={ok ? p.ink : 'none'} stroke={ink} strokeWidth={3} />)}
                </g>
                {!ok && fall > 0.6 && <Txt P={P} x={110} y={-60} size={48} fill={p.shade} opacity={fall}>X</Txt>}
              </g>
            );
          })}
          </g>
          {/* phase two: a real porch delivery feeds back into the grid of tries */}
          {real > 0 && (
            <g opacity={ease(real)} transform={`translate(0 ${40 * (1 - ease(real))})`}>
              <rect x={150} y={1290} width={780} height={420} rx={18} fill={mix(p.sky, p.shade, 0.15)} stroke={p.ink} strokeWidth={6} />
              <path d="M150 1610 L930 1610" fill="none" stroke={mix('#ddd0b0', p.shade, 0.2)} strokeWidth={10} />
              <path d="M720 1610 L870 1610 L880 1580 L710 1580 Z" fill={mix('#6b4a36', p.shade, 0.2)} stroke={p.ink} strokeWidth={3} />
              <RobotSide P={P} x={lerp(330, 640, ease(clamp01((t - tR) / 1.2)))} y={1610} s={0.42}
                feet={gait(300 * (t - tR))} spin={wheelSpin(300 * (t - tR))} box={0} />
              <Txt P={P} x={540} y={1365} size={52} spacing={6} fill={p.paper}>REAL DELIVERIES</Txt>
              <path d={`M540 1290 C 540 1200, 540 1150, 540 ${lerp(1290, 990, ease(clamp01((t - tR - 0.3) / 0.6)))}`} fill="none" stroke={p.accent} strokeWidth={10} strokeLinecap="round" />
              <path d={`M510 ${lerp(1320, 1020, ease(clamp01((t - tR - 0.3) / 0.6)))} l 30 -40 l 30 40`} fill="none" stroke={p.accent} strokeWidth={10} strokeLinejoin="round" />
            </g>
          )}
        </g>,
      );
    }
    // ------------------------------------------------------------ the test: the parked robot takes a shelf, boxes pile up
    case 'crowded': {
      const tS = at(board, shot, 'space', 0.55);
      const push = ease(clamp01((t - 0.05) / 0.55));
      const spill = clamp01((t - tS + 0.4) / 0.8);
      return svg(
        <g>
          <Night P={P} />
          <VanBay P={P} t={t} crowded={0} spill={0} squeeze={push} />
          <RobotSide P={P} x={lerp(260, 400, push)} y={1020} s={0.95} dir={1} crouch={0.6} box={null}
            spin={wheelSpin(140 * push)} />
        </g>,
      );
    }
    default:
      return svg(<g><Night P={P} /><RobotSide P={P} x={540} y={1100} s={1.2} /></g>);
  }
};

/** The van's cargo bay in cutaway: a shelf of boxes, the open rear door and its step down to the curb. */
const VanBay: React.FC<{P: Paint; t: number; crowded: number; spill?: number; squeeze?: number}> = ({P, t, crowded, spill = 0, squeeze = 0}) => {
  const {p} = P;
  const wall = mix(p.shade, p.paper, 0.12);
  const steel = mix('#a9b0b4', p.shade, 0.3);
  return (
    <g>
      {/* the street at night through the rear door, left */}
      <rect x={-B} y={420} width={260 + B} height={860} fill={mix(p.sky, p.shade, 0.2)} />
      <rect x={-B} y={1160} width={260 + B} height={800} fill={mix(p.ground, p.shade, 0.5)} />
      {/* the bay */}
      <rect x={120} y={420} width={1000} height={600} fill={wall} stroke={p.ink} strokeWidth={6} />
      <rect x={120} y={1020} width={1000} height={900} fill={mix(steel, p.ink, 0.25)} stroke={p.ink} strokeWidth={6} />
      {[1300, 1500, 1700].map((y) => <path key={y} d={`M120 ${y} L1120 ${y}`} stroke={rgba(p.ink, 0.25)} strokeWidth={4} />)}
      <rect x={60} y={1020} width={80} height={36} fill={steel} stroke={p.ink} strokeWidth={4} />
      <rect x={110} y={420} width={30} height={600} fill={mix(steel, p.ink, 0.2)} stroke={p.ink} strokeWidth={4} />
      {[560, 760].map((y) => <rect key={y} x={640} y={y} width={480} height={16} fill={steel} stroke={p.ink} strokeWidth={3} />)}
      {[0, 1, 2, 3].map((i) => <Package key={`a${i}`} P={P} w={100} h={84 + (i % 2) * 16} x={700 + i * 110} y={558} />)}
      {[0, 1, 2].map((i) => <Package key={`b${i}`} P={P} w={120} h={90} x={720 + i * 130} y={758} />)}
      {/* the floor stack; when the robot parks (squeeze) the row is packed tight toward the back wall */}
      {[0, 1, 2, 3, 4].map((i) => {
        const base = lerp(520 + i * 104, 640 + i * 96, squeeze);
        const shove = crowded * (i < 3 ? 130 + i * 20 : 40);
        const fall = clamp01(spill * 1.4 - i * 0.12);
        const x = base + shove + 40 * fall * (i % 2 ? 1 : -1);
        const y = 1020 - (i > 2 ? 0 : 0) - 90 * Math.sin(fall * Math.PI) * (i % 2) + (i === 2 ? -100 * crowded * (1 - fall) : 0);
        const tilt = 25 * fall * (i % 2 ? 1 : -1);
        return <Package key={`f${i}`} P={P} w={100} h={84} x={x} y={y} tilt={tilt} />;
      })}
      {squeeze > 0 && <g opacity={squeeze}><rect x={lerp(520 + 2 * 104, 640 + 2 * 96, squeeze) - 62} y={924} width={124} height={104} fill="none" stroke={p.paper} strokeWidth={10} /><rect x={lerp(520 + 2 * 104, 640 + 2 * 96, squeeze) - 62} y={924} width={124} height={104} fill="none" stroke={p.accent2} strokeWidth={6} /></g>}
      <path d={`M120 420 L1120 420`} stroke={rgba(p.paper, 0.4)} strokeWidth={4} />
      <rect x={380} y={436} width={300} height={10} rx={5} fill={rgba(mix('#f2e3b0', p.paper, 0.4), 0.7 + 0.05 * Math.sin(t * 2))} />
    </g>
  );
};

export default PorchLegsFilm;
