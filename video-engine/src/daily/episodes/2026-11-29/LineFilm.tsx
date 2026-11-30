import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {FilmRenderProps} from '../../../modern/types';
import {actionWindows, type DirectedScene} from '../../../lib/direction';
import {Figure, castV2, type FigureEmotion, type FigurePose, type FigureProps} from '../../../look/Figure';
import {Burst, ContactShadow, Glow, clamp01, ease, lerp} from '../../../look/Kit';
import {light, line, mix} from '../../../look/color';
import {Oak} from '../../../look/regions';
import {FONT} from '../../../lib/type';
import {
  AMBER, BoomBox, Bubble, Calendar, CallCard, Chair, Cord, Desk, DispatchRoom, GOLDG, Handset, Headset, Hourglass, INK, Ink, LampRow,
  type LampState, MINT, Monitor, PAPER, Panel, PhoneSmall, Porch, PriceTag, RED, Scroll, Sedan, Sieve, Speaker, Sticky, Tower, Word,
  WordPill, after, pop,
} from './parts';

/**
 * line-listens-1129 (November 29th, 2026): "The line that listens". The Brazos County 911 District's dispatch center in
 * Bryan (Brazos County, post oak savannah) began testing an AI assistant from Prepared, an Axon company, on its
 * non-emergency line on November 18th, 2025. It answers several callers at once in English or Spanish, takes the same
 * details a dispatcher would, turns long stories into notes, and a human always listens in and takes over when emergency
 * words are flagged. Every fact is in claims.json.
 *
 * Hero: the call assistant, a round speaker with a face. Throughline: the dispatcher's row of five line lamps. Four amber
 * lamps around one red one; the amber slide into the speaker and the red is answered; one call turns red and jumps back;
 * at the end only that red lamp is on her row, under her finger. Every person is illustrative from the v2 cast. No real
 * person's likeness, no agency badge or company logo, and the room is not drawn as documentary.
 *
 * STAGING. The narration captions sit at y 1145 to 1400 and the label chip at the top left, so every face and every
 * point of action lives between y 450 and 1130. In the room the console's top edge is at DESK and people stand behind it,
 * so their heads land near y 850. Props sit at the computed hand positions of the pose (figure space, feet at 0).
 */
const DISP: Partial<FigureProps> = {...castV2('technician'), hair: 'bun', hairColor: '#20140e', skin: '#9a6440', shirt: '#2f6fd6', trim: '#ffb23e',
  pants: '#2a2b66'};
const COWORKER: Partial<FigureProps> = {...castV2('dctech')};
const NURSE: Partial<FigureProps> = {...castV2('nurse'), top: 'polo', shirt: '#7a5fd0', pants: '#2a2b66'};
const DIRECTOR: Partial<FigureProps> = {...castV2('executive'), skin: '#e8b48a', hair: 'short', hairColor: '#7a7a7a', top: 'blazer', shirt: '#3b4a9a'};
const NEIGHBOR: Partial<FigureProps> = {...castV2('farmer')};
const BOOMNEIGH: Partial<FigureProps> = {...castV2('coder')};
const RULECALLER: Partial<FigureProps> = {...castV2('resident')};
const PORCHRES: Partial<FigureProps> = {...castV2('teacher'), hair: 'curly', skin: '#f6d3b3', hairColor: '#7a5a3a', shirt: '#d64560'};
const CALLER: Partial<FigureProps> = {...castV2('resident'), skin: '#c98a5a', glasses: false, shirt: '#1fa5a0'};

const DESK = 1130;         // the console's top edge in every room shot
const FEET = 1520;         // where people behind the console stand
const SC = 1.55;           // their scale, so the head sits near y 850
/** hand positions in figure space (feet at 0, scale 1), from look/Figure.tsx */
const HAND = {pointR: [242, -327], thinkR: [83, -320], hold: [0, -200]};

/** THE STATUS WALL: a big rounded screen across the back wall with the county drawn in dots and call pings blinking */
const StatusWall: React.FC<{frame: number; y?: number; h?: number}> = ({frame, y = 150, h = 520}) => (
  <g>
    <rect x={60} y={y + 10} width={960} height={h} rx={44} fill="#141640" opacity={0.6} />
    <rect x={60} y={y} width={960} height={h} rx={44} fill="#1c1f58" stroke="#5a64b8" strokeWidth={8} />
    <path d={`M260 ${y + 80} L700 ${y + 50} L860 ${y + 230} L820 ${y + h - 80} L420 ${y + h - 60} L240 ${y + h - 160} Z`} fill="#2a3a8a" stroke="#6f86e0" strokeWidth={6} strokeLinejoin="round" />
    {Array.from({length: 14}, (_, i) => {
      const px = 300 + ((i * 137) % 500), py = y + 110 + ((i * 89) % (h - 200));
      const on = 0.5 + 0.5 * Math.sin(frame / 7 + i * 1.9);
      const c = i % 5 === 2 ? RED : AMBER;
      return <g key={i}><circle cx={px} cy={py} r={10 + on * 14} fill={c} opacity={0.25 * on} /><circle cx={px} cy={py} r={8} fill={c} /></g>;
    })}
    {[0, 1, 2].map((i) => <rect key={i} x={120} y={y + 70 + i * 60} width={90} height={22} rx={11} fill="#3a7fd6" opacity={0.7} />)}
  </g>
);

const move = (t: number, at: number, before: FigurePose, after2: FigurePose) => (
  t < at ? {pose: before} : {pose: after2, fromPose: before, poseBlend: clamp01((t - at) / 0.35)}
);

export const LineFilm: React.FC<FilmRenderProps> = ({board, shot, time_s, shot_s}) => {
  const frame = useCurrentFrame();
  const W = actionWindows(board.scenes as DirectedScene[]);
  const since = (id: string) => (W[id] ? time_s - W[id].start : -1);
  const t = shot_s;
  const svg = (children: React.ReactNode) => (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>{children}</svg>
  );
  const person = (who: Partial<FigureProps>, x: number, y: number, scale: number, pose: object, emotion: FigureEmotion, turn = 0, seed = 3,
    headset = false, extra: Partial<FigureProps> = {}) => (
    <g>
      <ContactShadow x={x} y={y + 4} w={210 * scale} opacity={0.38} />
      <Figure frame={frame} x={x} y={y} scale={scale} {...who} {...pose} emotion={emotion} turn={turn} seed={seed} {...extra} />
      {headset && <Headset x={x} y={y} scale={scale} turn={turn} />}
    </g>
  );
  /** a phone held at the ear by a figure in pose 'think' at (x, y, scale) */
  const earPhone = (x: number, y: number, scale: number, buzz = 0) => (
    <PhoneSmall x={x + (HAND.thinkR[0] + 10) * scale} y={y + (HAND.thinkR[1] - 60) * scale} s={0.24 * scale} rot={-18} buzz={buzz} frame={frame} />
  );

  /** THE THROUGHLINE: the state of her five lamps at this moment of the film */
  const lampsNow = (): {row: LampState[]; slide: number; jump: number} => {
    const slide = clamp01(since('s6-slide') / 1.0);
    const jump = clamp01((since('s11-take') - 0.3) / 0.8);
    if (since('s11-take') >= 0.3) return {row: ['off', 'off', 'red', 'off', 'off'], slide: 1, jump};
    if (since('s6-slide') >= 0) return {row: slide < 0.6 ? ['amber', 'amber', 'red', 'amber', 'amber'] : ['off', 'off', 'off', 'off', 'off'], slide, jump: 0};
    return {row: ['amber', 'amber', 'red', 'amber', 'amber'], slide: 0, jump: 0};
  };
  /** small amber lamps riding on the speaker's base once they have moved there */
  const speakerLamps = (x: number, y: number, s: number, n = 4, redAt = -1) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {Array.from({length: n}, (_, i) => {
        const c = i === redAt ? RED : AMBER;
        return <g key={i}><circle cx={-90 + i * 60} cy={0} r={34} fill={c} opacity={0.25 + 0.15 * Math.sin(frame / 5 + i)} />
          <circle cx={-90 + i * 60} cy={0} r={20} fill={c} stroke={line(c)} strokeWidth={5} /></g>;
      })}
    </g>
  );

  switch (shot.view) {
    // ------------------------------------------------------------------ s1 / s14 the console, five lamps, her finger on the red one
    case 'console-lamps': {
      const end = shot.scene_id === 's14';
      const a = end ? since('s14-red') : since('s1-lamps');
      const L = lampsNow();
      const fx = 250;
      const press = end ? since('s14-pick') : a - 0.7;
      const hx = fx + HAND.pointR[0] * SC, hy = FEET + HAND.pointR[1] * SC;
      const flare = end ? 0.5 + 0.5 * Math.sin(frame / 3) : clamp01(since('s1-red') / 0.4);
      return svg(<g>
        <DispatchRoom frame={frame} floor={1000} win={{x: 140, y: 170, w: 820, h: 420}} />
        <Monitor x={860} y={890} s={0.62}>
          {Array.from({length: 5}, (_, i) => <rect key={i} x={20} y={20 + i * 34} width={180 + ((i * 53) % 90)} height={18} rx={9} fill="#9fd0ff" opacity={0.7} />)}
        </Monitor>
        {person(DISP, fx, FEET, SC, move(press, 0, 'think', 'point'), end ? 'happy' : (a > 0.2 ? 'worried' : 'thinking'), 0.5, 4, true)}
        <Desk y={DESK} />
        {end ? <g>{speakerLamps(900, 1110, 0.5)}<Speaker x={900} y={990} s={0.5} frame={frame} mood="happy" awake={1} brow={since('s14-pick') > 0 ? -6 : 0} /></g>
          : <Speaker x={930} y={1020} s={0.4} frame={frame} mood="sleep" awake={0} />}
        <LampRow x={hx} y={hy + 36} s={0.78} frame={frame} lamps={end ? L.row : ['amber', 'amber', 'red', 'amber', 'amber']} big={2} swell={end ? 0.25 : flare * 0.6} />
        <Burst x={hx} y={hy + 36} p={end ? since('s14-pick') / 0.6 : since('s1-red') / 0.6} color={RED} />
      </g>);
    }
    // ------------------------------------------------------------------ s1 the five lamps, close
    case 'lamps-detail': {
      const r = since('s1-red');
      const sw = clamp01(r / 0.5);
      return svg(<g>
        <DispatchRoom frame={frame} floor={1400} back={false} win={{x: 3000, y: 170, w: 400, h: 300}} wall="#33408a" />
        <StatusWall frame={frame} y={140} h={360} />
        <Desk y={1060} props={false} />
        {[0, 1, 3, 4].map((i) => <CallCard key={i} x={170 + i * 185} y={600 + Math.sin(frame / 8 + i) * 8} s={0.62} c={AMBER} rot={(i - 2) * 6} op={1 - sw * 0.6} />)}
        <g transform={`translate(540 ${lerp(640, 560, sw)}) scale(${0.7 + sw * 0.35})`}><CallCard x={0} y={0} s={1} c={RED} t="911" /></g>
        <LampRow x={540} y={900} s={1.6} frame={frame} lamps={['amber', 'amber', 'red', 'amber', 'amber']} big={2} swell={sw * 0.9}
          offsets={[{dx: 0, dy: 0, sc: 1 - sw * 0.25}, {dx: 0, dy: 0, sc: 1 - sw * 0.25}, {dx: 0, dy: 0}, {dx: 0, dy: 0, sc: 1 - sw * 0.25}, {dx: 0, dy: 0, sc: 1 - sw * 0.25}]} />
        <Burst x={540} y={900} p={r / 0.6} color={RED} />
      </g>);
    }
    // ------------------------------------------------------------------ s2 the room, wide: three consoles light up
    case 'room-wide': {
      const a = since('s2-room');
      const on = (i: number) => clamp01((a - i * 0.3) / 0.3);
      return svg(<g>
        <DispatchRoom frame={frame} floor={1000} win={{x: 140, y: 180, w: 800, h: 380}} />
        {[0, 1, 2].map((i) => {
          const x = 200 + i * 340, lit = on(i);
          const who = [DISP, COWORKER, NURSE][i];
          return <g key={i}>
            {person(who, x, 1330, 1.05, move(a, i * 0.3, 'stand', i === 1 ? 'point' : 'think'), lit > 0.5 ? (i === 0 ? 'determined' : 'thinking') : 'neutral', i === 0 ? 0.3 : -0.2, 4 + i, true)}
            <rect x={x - 150} y={1080} width={300} height={700} rx={24} fill="#2a2b66" stroke={line('#6f78c8')} strokeWidth={6} />
            <rect x={x - 150} y={1072} width={300} height={22} rx={10} fill="#6f78c8" />
            <Monitor x={x + (i === 1 ? -150 : 150)} y={960} s={0.4} glow={mix('#20245a', '#3a7fd6', lit)}>
              {lit > 0.5 && Array.from({length: 4}, (_, k) => <rect key={k} x={20} y={24 + k * 40} width={140 + ((k * 41) % 100)} height={20} rx={10} fill="#bfe3ff" />)}
            </Monitor>
            <circle cx={x} cy={1120} r={16} fill={i === 1 ? RED : AMBER} opacity={lit * (0.6 + 0.4 * Math.sin(frame / 5 + i))} />
          </g>;
        })}
      </g>);
    }
    // ------------------------------------------------------------------ s2 the county, three streams into one room (wall)
    case 'county-calls': {
      const f = since('s2-funnel');
      const src = [{x: 230, y: 520, c: '#3b6fd1', k: 'police'}, {x: 860, y: 560, c: RED, k: 'fire'}, {x: 260, y: 1000, c: '#1fa5a0', k: 'ems'}];
      const hub = {x: 620, y: 860};
      return svg(<g>
        <path d="M130 420 L760 330 L960 640 L900 1080 L380 1120 L150 960 Z" fill={light(GOLDG, 0.35)} stroke={line(GOLDG)} strokeWidth={8} strokeLinejoin="round" />
        <Word x={760} y={1060} t="Brazos County" size={46} c={PAPER} />
        {src.map((s, i) => {
          const p = clamp01((f - i * 0.25) / 0.9);
          return <g key={i}>
            <path d={`M${s.x} ${s.y} Q${(s.x + hub.x) / 2 + 60} ${(s.y + hub.y) / 2 - 80} ${hub.x} ${hub.y}`} stroke={s.c} strokeWidth={18} fill="none" strokeLinecap="round"
              strokeDasharray="1200" strokeDashoffset={1200 * (1 - p)} />
            {p > 0 && p < 1 && <circle cx={lerp(s.x, hub.x, p)} cy={lerp(s.y, hub.y, p) - Math.sin(p * Math.PI) * 60} r={20} fill={light(s.c, 0.3)} />}
            {p >= 1 && [0, 1, 2].map((k) => {
              const u = ((f * 0.7 + k / 3 + i * 0.13) % 1);
              const qx = (s.x + hub.x) / 2 + 60, qy = (s.y + hub.y) / 2 - 80;
              const bx = (1 - u) * (1 - u) * s.x + 2 * (1 - u) * u * qx + u * u * hub.x;
              const by = (1 - u) * (1 - u) * s.y + 2 * (1 - u) * u * qy + u * u * hub.y;
              return <g key={k}><circle cx={bx} cy={by} r={22} fill={light(s.c, 0.4)} stroke={line(s.c)} strokeWidth={4} />
                <path d={`M${bx - 8} ${by - 4} q8 -10 16 0`} stroke="#fff6e6" strokeWidth={4} fill="none" strokeLinecap="round" /></g>;
            })}
            <g transform={`translate(${s.x} ${s.y}) scale(${pop(f - i * 0.25, 0.4) || 0.001})`}>
              <circle r={70} fill={s.c} stroke={line(s.c)} strokeWidth={7} />
              {s.k === 'police' && <path d="M0 -40 L34 -26 L30 14 Q22 36 0 44 Q-22 36 -30 14 L-34 -26 Z" fill="#fff6e6" />}
              {s.k === 'fire' && <path d="M0 -44 Q30 -10 22 18 Q14 40 0 40 Q-14 40 -22 18 Q-28 -4 -6 -20 Q-6 0 6 4 Q10 -20 0 -44 Z" fill="#fff6e6" />}
              {s.k === 'ems' && <path d="M-12 -40 L12 -40 L12 -12 L40 -12 L40 12 L12 12 L12 40 L-12 40 L-12 12 L-40 12 L-40 -12 L-12 -12 Z" fill="#fff6e6" />}
            </g>
          </g>;
        })}
        {since('s2-one') > 0 && <Glow x={hub.x} y={hub.y} r={260 + 40 * Math.sin(frame / 5)} color="#ffe7a0" opacity={0.5 * clamp01(since('s2-one') / 0.3)} />}
        <g transform={`translate(${hub.x} ${hub.y}) scale(${1 + 0.08 * Math.sin(clamp01(f - 0.9) * Math.PI * 3) + 0.15 * Math.exp(-Math.max(0, since('s2-one')) * 4) * (since('s2-one') > 0 ? 1 : 0)})`}>
          <ContactShadow x={0} y={70} w={260} />
          <rect x={-120} y={-80} width={240} height={150} rx={26} fill="#5a64b8" stroke={line('#5a64b8')} strokeWidth={7} />
          {[-70, 0, 70].map((dx) => <rect key={dx} x={dx - 24} y={-50} width={48} height={40} rx={10} fill={f > 1 ? '#ffe7a0' : '#9fb2ff'} />)}
          <rect x={-30} y={10} width={60} height={60} rx={12} fill="#3a3f7a" />
          <Word x={0} y={-110} t="One room in Bryan" size={44} c={PAPER} />
        </g>
      </g>);
    }
    // ------------------------------------------------------------------ s3 the two towers
    case 'towers': {
      const r = since('s3-red'), a = since('s3-amber');
      const base = 1120;
      const y = since('s3-year'), al = since('s3-also');
      const redH = 220 * ease(r / 2.6), ambH = 880 * (al > 0 ? ease(al / 1.1) : 0);
      const redPop = pop(r, 0.4, 2);
      const ambPop = pop(a, 0.4, 2);
      const stamp = pop(y, 0.35, 2.4);
      const pose = a > 0 ? move(a, 0, 'raise', 'shrug') : al > 0 ? move(al, 0, 'point', 'raise') : move(y, 0, 'stand', 'point');
      return svg(<g>
        <DispatchRoom frame={frame} floor={base} back={false} win={{x: 3000, y: 170, w: 400, h: 300}} wall="#4a3f9a" />
        <Tower x={620} y={base} w={190} h={Math.max(26, redH)} c={RED} frame={frame} />
        <Tower x={880} y={base} w={190} h={Math.max(26, ambH)} c={AMBER} frame={frame} />
        {al > 0 && <path d={`M785 ${base - ambH} L525 ${base - ambH * 0.5} L525 ${base} L785 ${base} Z`} fill="#1a1236" opacity={0.2 * ease(al / 1.1)} />}
        <g transform={`translate(620 ${base - Math.max(26, redH) - 30}) scale(${Math.max(0.001, redPop) * (1 + 0.25 * Math.exp(-Math.max(0, since('s3-land')) * 6) * (since('s3-land') > 0 ? 1 : 0))})`}><Word x={0} y={0} t="49,917" size={56} c="#ffd0d4" /></g>
        {y > 0 && <g transform={`translate(620 ${base - Math.max(26, redH) / 2}) rotate(-10) scale(${Math.max(0.001, 2.2 - 1.2 * Math.min(1, stamp))})`} opacity={clamp01(y / 0.15)}>
          <rect x={-86} y={-36} width={172} height={72} rx={20} fill="none" stroke="#fff6e6" strokeWidth={8} />
          <text x={0} y={18} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={50} fill="#fff6e6">2024</text>
        </g>}

        {a > 0 && <g transform={`translate(760 ${Math.max(440, base - ambH - 30)}) scale(${Math.max(0.001, ambPop)})`}><rect x={-200} y={-52} width={400} height={72} rx={36} fill="#1c1f58" opacity={0.85} /><Word x={0} y={0} t="nearly 200,000" size={50} c="#ffe3a8" /></g>}
        {al > 0 && <Burst x={880} y={base - ambH} p={(al - 1.0) / 0.6} color={AMBER} />}
        {person(DISP, 250, 1460, 1.4, pose, a > 0 ? 'surprised' : al > 0 ? 'thinking' : 'determined', al > 0 ? 0.9 : 0.6, 4, true)}
      </g>);
    }
    // ------------------------------------------------------------------ s3 four to one
    case 'tower-low': {
      // LOW ANGLE: the amber stack rises past her head and keeps going out of frame, the red stack small beside her
      const al = since('s3-also'), a = since('s3-amber');
      const rise = ease(al / 1.1);
      return svg(<g>
        <DispatchRoom frame={frame} floor={1160} back={false} win={{x: 3000, y: 170, w: 400, h: 300}} wall="#4a3f9a" />
        <Tower x={480} y={1160} w={150} h={Math.max(26, 300 * ease(al / 1.1) + 26)} c={RED} frame={frame} />
        <Tower x={810} y={1160} w={300} h={Math.max(26, 1200 * rise)} c={AMBER} frame={frame} />
        <path d={`M650 ${1160 - 1200 * rise} L180 ${1160 - 560 * rise} L180 1160 L600 1160 Z`} fill="#1a1236" opacity={0.18 * rise} />
        <Word x={480} y={Math.min(1100, 1110 - 300 * rise)} t="49,917" size={46} c="#ffd0d4" />
        {a > 0 && <g transform={`translate(760 520) scale(${Math.max(0.001, pop(a, 0.4, 2))})`}><rect x={-260} y={-64} width={520} height={90} rx={45} fill="#1c1f58" opacity={0.85} /><Word x={0} y={0} t="nearly 200,000" size={66} c="#fff1c4" /></g>}
        {person(DISP, 170, 1700, 1.5, move(al, 0.2, 'point', 'raise'), al > 0.6 ? 'surprised' : 'thinking', 0.8, 4, true)}
        <Burst x={760} y={600} p={(a - 0.1) / 0.6} color={AMBER} />
      </g>);
    }
    case 'phone-buzz': {
      // CLOSE: the caller's phone buzzes in her hands as the dispatcher's text arrives
      const tx = since('s9-text');
      const buzz = clamp01(1 - Math.abs(tx - 0.2) * 1.2);
      return svg(<g>
        <rect x={-240} y={-240} width={1560} height={2400} fill="#f0d9b0" />
        <Porch x={600} y={1300} s={0.7} frame={frame} />
        {person(CALLER, 540, 2050, 2.3, {pose: 'hold'}, tx > 0.5 ? 'happy' : 'surprised', 0, 8, false,
          {holding: <PhoneSmall x={0} y={-30} s={0.6} buzz={buzz} frame={frame}>
            {tx > 0.3 && <g><rect x={14} y={90} width={128} height={70} rx={20} fill={MINT} /><rect x={26} y={112} width={100} height={12} rx={6} fill="#ffffff" />
              <rect x={26} y={134} width={70} height={12} rx={6} fill="#ffffff" /></g>}
          </PhoneSmall>})}
        <Burst x={540} y={1050} p={(tx - 0.2) / 0.6} color={MINT} />
      </g>);
    }
    case 'headset-row': {
      // CLOSE: about eight or nine people's worth of calls, eight figures and a ninth in dashes, popping in on the desk
      const n = since('s12-nine');
      return svg(<g>
        <DispatchRoom frame={frame} floor={1000} back={false} wall="#6e3a2c" win={{x: 3000, y: 170, w: 400, h: 300}} />
        <rect x={-240} y={1000} width={1560} height={1000} fill="#5a3426" />
        <rect x={-240} y={980} width={1560} height={36} rx={16} fill="#c98a5a" />
        {Array.from({length: 9}, (_, i) => {
          const p = pop(t + 0.3 - i * 0.1, 0.35);
          if (p <= 0) return null;
          const dash = i === 8;
          const px = 150 + (i % 5) * 195, py = i < 5 ? 700 : 950;
          return <g key={i} transform={`translate(${px + (i >= 5 ? 97 : 0)} ${py}) scale(${1.9 * p})`} opacity={dash ? 0.85 : 1}>
            <ContactShadow x={0} y={22} w={80} opacity={dash ? 0 : 0.4} />
            <path d="M-34 0 Q-34 -40 0 -40 Q34 -40 34 0 L34 20 L-34 20 Z" fill={dash ? 'none' : ['#2f6fd6', '#1fa5a0', '#7a5fd0', '#d64560'][i % 4]} stroke="#fff1c4" strokeWidth={dash ? 4 : 2} strokeDasharray={dash ? '7 6' : undefined} />
            <circle cx={0} cy={-62} r={24} fill={dash ? 'none' : ['#9a6440', '#e8b48a', '#c98a5a', '#6e4428'][i % 4]} stroke="#fff1c4" strokeWidth={dash ? 4 : 2} strokeDasharray={dash ? '7 6' : undefined} />
            <path d="M-26 -66 Q0 -104 26 -66" stroke="#2d2f66" strokeWidth={6} fill="none" strokeLinecap="round" />
          </g>;
        })}
        <Word x={540} y={520} t="eight or nine" size={70} c="#fff1c4" op={after(n, 0.3)} />
      </g>);
    }
    case 'hourglass-close': {
      // CLOSE: the hourglass turns and runs, the clock sweeps one lap: about an hour of live calls; she watches it
      const h = since('s13-hour');
      return svg(<g>
        <rect x={-240} y={-240} width={1560} height={2400} fill="#2c3478" />
        <path d="M-240 1120 L1320 1120 L1320 2160 L-240 2160 Z" fill="#4a52a8" />
        <Hourglass x={720} y={860} s={1.2} turn={ease(h / 0.4)} p={clamp01((h - 0.4) / 1.4)} />
        <g transform="translate(720 420)">
          <circle r={110} fill={PAPER} stroke={line(PAPER)} strokeWidth={8} />
          <path d={`M0 0 L${Math.sin(clamp01(h / 1.8) * Math.PI * 2) * 80} ${-Math.cos(clamp01(h / 1.8) * Math.PI * 2) * 80}`} stroke={INK} strokeWidth={11} strokeLinecap="round" />
          <circle r={12} fill={INK} />
        </g>
        <Word x={720} y={1080} t="about an hour" size={60} c={PAPER} />
        {person(DISP, 220, 1560, 1.5, {pose: 'think'}, h > 1 ? 'surprised' : 'thinking', 0.7, 4, true)}
      </g>);
    }
    case 'director-close': {
      // CLOSE: the director in his office, pointing at the speaker on his name
      const nm = since('s12-name');
      return svg(<g>
        <DispatchRoom frame={frame} floor={1000} back={false} wall="#6e3a2c" win={{x: 600, y: 160, w: 380, h: 380}} />
        {person(DIRECTOR, 380, 2000, 2.4, nm > 0 ? move(nm, 0, 'stand', 'point') : {pose: 'stand'}, nm > 0 ? 'proud' : 'happy', 0.4, 11)}
        <Speaker x={880} y={900} s={0.7} frame={frame} mood="happy" awake={1} look={-0.6} />
        <Burst x={880} y={900} p={(nm - 0.2) / 0.6} color={MINT} />
      </g>);
    }
    case 'red-close': {
      // CLOSE: the red stack with its counter and the 2024 stamp, her face beside it
      const l = since('s3-land');
      return svg(<g>
        <DispatchRoom frame={frame} floor={1120} back={false} win={{x: 3000, y: 170, w: 400, h: 300}} wall="#4a3f9a" />
        <Tower x={640} y={1120} w={300} h={440} c={RED} frame={frame} />
        <g transform={`translate(640 590) scale(${1 + 0.25 * Math.exp(-Math.max(0, l) * 6) * (l > 0 ? 1 : 0)})`}>
          <rect x={-180} y={-62} width={360} height={84} rx={42} fill="#1c1f58" opacity={0.85} />
          <Word x={0} y={0} t="49,917" size={72} c="#ffd0d4" />
        </g>
        <g transform="translate(640 900) rotate(-10)">
          <rect x={-120} y={-50} width={240} height={100} rx={26} fill="none" stroke="#fff6e6" strokeWidth={10} />
          <text x={0} y={26} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={70} fill="#fff6e6">2024</text>
        </g>
        {person(DISP, 200, 1600, 1.6, {pose: 'point'}, 'determined', 0.7, 4, true)}
      </g>);
    }
    case 'trial-sign': {
      // DETAIL: the TRIAL sign swings close, the speaker's worried eyes under it
      const tr = since('s13-trial');
      return svg(<g>
        <rect x={-240} y={-240} width={1560} height={2400} fill="#2c3478" />
        <g transform={`translate(540 560) rotate(${Math.sin(tr * 3) * 9 * Math.exp(-tr * 0.6)})`}>
          <path d="M-160 -330 L0 -110 L160 -330" stroke="#e8e0c8" strokeWidth={8} fill="none" />
          <Panel x={-340} y={-130} w={680} h={250} r={60} c={AMBER} />
          <text x={0} y={40} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={150} fill={INK}>TRIAL</text>
        </g>
        <Speaker x={540} y={1060} s={1.3} frame={frame} mood="worried" awake={1} look={0} />
      </g>);
    }
    case 'reports-stop': {
      // the news pages run out: three pages stack up, then a dashed empty page; she shrugs
      const st = since('s13-stop');
      return svg(<g>
        <DispatchRoom frame={frame} floor={1000} back={false} win={{x: 3000, y: 170, w: 400, h: 300}} wall="#33408a" />
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${430 + i * 150} ${560 + i * 40}) rotate(${-8 + i * 6})`}>
            <rect x={-130} y={-170} width={260} height={340} rx={22} fill={PAPER} stroke={line(PAPER)} strokeWidth={6} />
            <rect x={-100} y={-140} width={200} height={40} rx={10} fill="#c9c2e0" />
            {Array.from({length: 6}, (_, k) => <rect key={k} x={-100} y={-80 + k * 36} width={180 - (k % 3) * 30} height={14} rx={7} fill="#d9d3ea" />)}
          </g>
        ))}
        {st > 0 && <g transform={`translate(${lerp(1200, 880, ease(st / 0.6))} 700) rotate(10)`}>
          <rect x={-130} y={-170} width={260} height={340} rx={22} fill="none" stroke="#fff6e6" strokeWidth={7} strokeDasharray="22 16" />
          <Word x={0} y={30} t="?" size={140} c="#fff6e6" />
        </g>}
        {person(DISP, 220, 1560, 1.5, move(st, 0.2, 'stand', 'shrug'), st > 0.2 ? 'thinking' : 'neutral', 0.6, 4, true)}
      </g>);
    }
    case 'tower-top': {
      const f = since('s3-four');
      return svg(<g>
        <DispatchRoom frame={frame} floor={1400} back={false} win={{x: 3000, y: 170, w: 400, h: 300}} wall="#2e3a7e" />
        <Panel x={110} y={520} w={860} h={600} r={60} c="#2c3478" />
        <g transform={`translate(250 940) scale(${pop(t + 0.5, 0.3)})`}>
          <rect x={-90} y={-180} width={180} height={180} rx={34} fill={RED} stroke={line(RED)} strokeWidth={8} />
          <Handset x={0} y={-90} s={0.55} c="#fff6e6" />
        </g>
        {[0, 1, 2, 3].map((i) => {
          const p = pop(t + 0.35 - i * 0.07, 0.3);
          return <g key={i} transform={`translate(${460 + i * 140} ${940 - (1 - Math.min(1, p)) * 400})`} opacity={clamp01(p * 2)}>
            <rect x={-62} y={-180} width={124} height={180} rx={30} fill={AMBER} stroke={line(AMBER)} strokeWidth={7} />
            <Handset x={0} y={-90} s={0.42} c="#fff6e6" />
          </g>;
        })}
        <Word x={250} y={1030} t="911" size={44} c="#ffd0d4" />
        <Word x={670} y={1030} t="not emergencies" size={44} c="#ffe3a8" />
        <Word x={670} y={640} t="four to one" size={64} c={AMBER} op={after(t - 0.2, 0.3)} />
        <Burst x={670} y={820} p={(t - 0.1) / 0.6} color={AMBER} />
      </g>);
    }
    // ------------------------------------------------------------------ s4 she rolls past empty seats, phones ringing
    case 'empty-chairs': {
      const a = since('s4-chairs');
      const roll = ease(a / 2.2);
      return svg(<g>
        <DispatchRoom frame={frame} floor={1000} win={{x: 140, y: 110, w: 820, h: 190}} />
        {[0, 1, 2, 3].map((i) => <g key={i}>
          <Chair x={170 + i * 250} y={1110} s={0.8} facing={-1} c={i === 0 ? '#5a64b8' : '#4a50a0'} />
          <g transform={`translate(${150 + i * 250} 720)`}>
            <Handset x={0} y={Math.abs(Math.sin(frame / 2 + i)) * -14} s={0.5} rot={Math.sin(frame * 1.3 + i) * 6} />
            {[0, 1].map((k) => <path key={k} d={`M${70 + k * 18} -40 q14 22 0 44`} stroke={AMBER} strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.5 + 0.5 * Math.sin(frame / 2 + i + k)} />)}
          </g>
        </g>)}
        <rect x={-240} y={780} width={1560} height={30} rx={14} fill="#6f78c8" />
        <Chair x={lerp(170, 800, roll) - 70} y={1480} s={1.1} facing={1} c="#6f78c8" />
        {person(DISP, lerp(170, 800, roll), 1450, 1.4, since('s4-more') > 0 ? {pose: 'hold', fromPose: 'shrug', poseBlend: clamp01(since('s4-more') / 0.35)} : {pose: roll < 0.95 ? 'shrug' : 'think'}, 'worried', -0.4, 4, true,
          since('s4-more') > 0 ? {holding: <Handset x={0} y={0} s={0.95} rot={Math.sin(frame * 1.2) * 8} />} : {})}
      </g>);
    }
    // ------------------------------------------------------------------ s4 the desk pile squeezing the red card
    case 'desk-pile': {
      const q = since('s4-squeeze');
      const push = ease(q / 1.2);
      return svg(<g>
        <DispatchRoom frame={frame} floor={1300} back={false} win={{x: 3000, y: 170, w: 400, h: 300}} wall="#33408a" />
        <StatusWall frame={frame} y={120} h={380} />
        {person(DISP, 200, 1450, 1.45, {pose: 'panic'}, 'worried', 0.5, 4, true)}
        <Desk y={960} />
        {Array.from({length: 9}, (_, i) => {
          const p = pop(q - i * 0.1, 0.35);
          return <CallCard key={i} x={420 + (i % 4) * 140 + push * 50} y={1060 - Math.floor(i / 4) * 60 - (1 - Math.min(1, p)) * 500} s={0.75} c={AMBER} rot={((i * 37) % 24) - 12} op={clamp01(p * 2)} />;
        })}
        <CallCard x={lerp(860, 990, push)} y={lerp(1040, 1100, push)} s={0.8} c={RED} t="911" rot={push * 24} />
      </g>);
    }
    // ------------------------------------------------------------------ s5 / s13 the wall calendar (wall view)
    case 'calendar': {
      const f = since('s5-date');
      const flip = (f % 0.25) / 0.25;
      const landed = f > 0.9;
      return svg(<g>
        <g transform={`rotate(${landed ? Math.sin((f - 0.9) * 6) * 4 * Math.exp(-(f - 0.9) * 0.8) : 0} 540 440)`}>
          <Calendar x={540} y={820} s={1.4} month={landed ? 'NOVEMBER' : 'OCTOBER'} day={landed ? '18' : String(10 + Math.floor(f * 8))}
            year="2025" flip={landed ? 0 : flip} />
        </g>
        {/* a marker circles the day, then a small speaker icon pops onto the page: the trial starts here */}
        {since('s5-mark') > 0 && <path d="M540 830 m-170 0 a170 130 0 1 0 340 0 a170 130 0 1 0 -340 0" fill="none" stroke={MINT} strokeWidth={14} strokeLinecap="round"
          strokeDasharray="1000" strokeDashoffset={1000 * (1 - ease(since('s5-mark') / 0.8))} />}
        {f > 2.0 && <g transform={`translate(800 1060) scale(${pop(f - 2.0, 0.4)})`}><Speaker x={0} y={0} s={0.42} frame={frame} mood="happy" awake={1} /></g>}
        <Burst x={540} y={820} p={(f - 0.9) / 0.6} color={RED} />
      </g>);
    }
    // ------------------------------------------------------------------ s5 the speaker wakes
    case 'speaker-wakes': {
      const w = since('s5-wake');
      const rise = ease(w / 0.9), awake = clamp01((w - 0.5) / 0.5);
      return svg(<g>
        <DispatchRoom frame={frame} floor={1000} win={{x: 560, y: 150, w: 400, h: 330}} />
        {person(DISP, 210, FEET, SC, move(w, 0.6, 'stand', 'crossed'), w > 0.6 ? 'surprised' : 'neutral', 0.6, 4, true)}
        <defs><clipPath id="ll-desktop"><rect x={-240} y={-240} width={1560} height={DESK + 250} /></clipPath></defs>
        <g clipPath="url(#ll-desktop)">
          <Speaker x={720} y={lerp(1300, 880, rise)} s={1.05} frame={frame} mood={awake > 0.5 ? 'wide' : 'sleep'} awake={awake} look={-0.6} />
        </g>
        <Desk y={DESK} props={false} />
        <Glow x={720} y={880} r={300} color={MINT} opacity={0.25 * awake} />
        <Burst x={720} y={800} p={(w - 0.5) / 0.6} color={MINT} />
      </g>);
    }
    // ------------------------------------------------------------------ s6 the amber lamps fly into the speaker, her finger answers the red
    case 'lamps-slide': {
      const s = since('s6-slide');
      const p = ease(s / 1.0);
      const fx = 200;
      const rowX = fx + HAND.pointR[0] * SC, rowY = FEET + HAND.pointR[1] * SC + 36;
      const spX = 870, spY = 880;
      const pressed = s > 0.5;
      return svg(<g>
        <DispatchRoom frame={frame} floor={1000} back={false} win={{x: 3000, y: 170, w: 400, h: 300}} wall="#33408a" />
        <StatusWall frame={frame} y={140} h={420} />
        {person(DISP, fx, FEET, SC, move(s, 0.3, 'crossed', 'point'), s > 0.8 ? 'happy' : 'surprised', 0.5, 4, true)}
        <Desk y={DESK} />
        <Speaker x={spX} y={spY} s={0.7} frame={frame} mood={s > 0.9 ? 'happy' : 'talk'} talk={s > 0 && s < 0.9 ? 0.6 : 0} awake={1} />
        {speakerLamps(spX, spY + 135, 0.5, Math.round(4 * clamp01((p - 0.6) / 0.4)))}
        <LampRow x={rowX} y={rowY} s={0.7} frame={frame} lamps={[p < 0.98 ? 'amber' : 'off', p < 0.98 ? 'amber' : 'off', pressed ? 'off' : 'red', p < 0.98 ? 'amber' : 'off', p < 0.98 ? 'amber' : 'off']} />
        {[0, 1, 3, 4].map((i, k) => {
          const u = clamp01((s - k * 0.08) / 0.8);
          if (u <= 0 || u >= 1) return null;
          const x0 = rowX + (-224 + i * 112) * 0.7, y0 = rowY;
          return <circle key={i} cx={lerp(x0, spX, ease(u))} cy={lerp(y0, spY + 135, ease(u)) - Math.sin(u * Math.PI) * 240} r={24} fill={AMBER} stroke={line(AMBER)} strokeWidth={5} />;
        })}
        <Burst x={spX} y={spY} p={(s - 0.8) / 0.6} color={AMBER} />
      </g>);
    }
    // ------------------------------------------------------------------ s6 several calls at once, Hello to Hola
    case 'cords': {
      const c = since('s6-cords'), h = since('s6-hola');
      const grow = ease(c / 0.9);
      const hola = h > 0;
      const ends = [[190, 520], [890, 540], [170, 1000], [910, 1000]];
      return svg(<g>
        <DispatchRoom frame={frame} floor={1300} back={false} win={{x: 3000, y: 170, w: 400, h: 300}} wall="#3a3590" />
        <Desk y={1180} props={false} />
        {ends.map(([x, y], i) => <g key={i}>
          <Cord x0={540} y0={880} x1={x} y1={y} p={clamp01((grow - i * 0.12) / 0.6)} />
          {grow - i * 0.12 > 0.55 && <Handset x={x} y={y} s={0.75} rot={Math.sin(frame / 6 + i) * 10 + (i % 2 ? 20 : -20)} />}
        </g>)}
        <Speaker x={540} y={920} s={1.15} frame={frame} mood={hola ? 'proud' : 'talk'} talk={hola ? 0 : 0.7} awake={1} brow={hola ? -14 * Math.exp(-h * 4) : 0} />
        {c > 0.3 && <Bubble x={560} y={600} w={300} t={hola ? 'Hola' : 'Hello'} c={hola ? '#ffe3a8' : '#ffffff'} s={1.3 * (hola ? 0.9 + 0.1 * pop(h, 0.3) : 1)} rot={hola ? 4 : -3} size={60} />}
        {speakerLamps(540, 1090, 0.55)}
        {person(DISP, 120, 1560, 1.3, move(c, 0.4, 'stand', 'wave'), hola ? 'excited' : c > 0.3 ? 'surprised' : 'thinking', 0.6, 4, true)}
      </g>);
    }
    // ------------------------------------------------------------------ s7 the abandoned sedan, under a post oak (exterior)
    case 'sad-sedan': {
      const a = since('s7-sedan');
      const sag = ease(a / 0.8);
      const fx = 180, fy = 1500, fs = 1.45;
      return svg(<g>
        <Oak x={820} y={1120} s={1.0} seed={3} frame={frame} color="#5f8a3a" />
        <g>
          <rect x={360} y={760} width={560} height={300} rx={18} fill="#e7d3b0" stroke={line('#e7d3b0')} strokeWidth={6} />
          <path d="M330 770 L640 600 L950 770 Z" fill="#a8503a" stroke={line('#a8503a')} strokeWidth={6} strokeLinejoin="round" />
          <rect x={420} y={850} width={120} height={100} rx={12} fill="#bfe3f2" stroke="#f4e2c4" strokeWidth={8} />
          <rect x={760} y={850} width={110} height={210} rx={12} fill="#6a3f24" />
          <rect x={980} y={930} width={14} height={130} fill="#6a5a5a" /><rect x={950} y={890} width={74} height={50} rx={18} fill="#3b6fd1" />
        </g>
        <path d="M-240 1100 L1320 1060 L1320 1240 L-240 1300 Z" fill="#9a94a8" />
        <path d="M-240 1092 L1320 1052" stroke="#e8e0d8" strokeWidth={18} />
        <path d="M-240 1196 L1320 1150" stroke="#f6e7b0" strokeWidth={8} strokeDasharray="40 34" opacity={0.8} />
        <path d="M-240 1100 L1320 1060" stroke="#c9c2d8" strokeWidth={10} />
        <Sedan x={640} y={1150} s={1.1} frame={frame} sag={sag} />
        {person(NEIGHBOR, fx, fy, fs, {pose: 'think'}, a > 0.5 ? 'worried' : 'neutral', 0.6, 5)}
        {earPhone(fx, fy, fs)}
      </g>);
    }
    // ------------------------------------------------------------------ s7 the noise next door (exterior)
    case 'noise-porch': {
      const n = since('s7-noise');
      const fx = 220, fy = 1480, fs = 1.45;
      return svg(<g>
        <Porch x={720} y={1180} s={0.7} frame={frame} night />
        <BoomBox x={760} y={1080} s={1.0} frame={frame} thump={clamp01(n / 0.2)} />
        {person(BOOMNEIGH, fx, fy, fs, {pose: 'think'}, n > 0.2 ? 'angry' : 'neutral', 0.5, 6)}
        {earPhone(fx, fy, fs)}
      </g>);
    }
    // ------------------------------------------------------------------ s7 the rule book on a patio table (exterior)
    case 'rule-table': {
      const r = since('s7-rule');
      const open = ease(r / 0.5);
      const fx = 250, fy = 1480, fs = 1.45;
      return svg(<g>
        <ContactShadow x={700} y={1180} w={520} />
        <rect x={450} y={900} width={500} height={44} rx={20} fill="#c98a5a" stroke={line('#c98a5a')} strokeWidth={6} />
        {[500, 900].map((x) => <rect key={x} x={x - 14} y={940} width={28} height={240} rx={12} fill={mix('#c98a5a', '#3a2a5a', 0.2)} />)}
        <g transform="translate(700 880)">
          <path d={`M0 0 L${-170 * open - 10} ${-20 - 10 * open} L${-170 * open - 10} -200 L0 -180 Z`} fill={PAPER} stroke={line(PAPER)} strokeWidth={6} />
          <path d="M0 0 L170 -20 L170 -200 L0 -180 Z" fill={light(PAPER, 0.3)} stroke={line(PAPER)} strokeWidth={6} />
          {[0, 1, 2, 3].map((i) => <rect key={i} x={24} y={-160 + i * 34} width={120} height={12} rx={6} fill="#c9c2e0" />)}
          <rect x={-6} y={-190} width={12} height={194} fill={RED} />
        </g>
        <Word x={760} y={lerp(640, 560, pop(r - 0.2, 0.4))} t="?" size={140} c={AMBER} op={clamp01((r - 0.2) / 0.2)} />
        {person(RULECALLER, fx, fy, fs, {pose: 'think'}, 'thinking', 0.5, 7)}
        {earPhone(fx, fy, fs)}
      </g>);
    }
    // ------------------------------------------------------------------ s7 the form fills on the speaker's screen
    case 'form-fill': {
      const f = since('s7-form');
      const rows = ['Where', 'What', 'When', 'Call back'];
      return svg(<g>
        <DispatchRoom frame={frame} floor={1500} back={false} win={{x: 3000, y: 170, w: 400, h: 300}} wall="#2e3a7e" />
        <Panel x={120} y={470} w={620} h={660} r={60} c="#2c3478" />
        <Word x={430} y={560} t="Same details" size={50} c={PAPER} />
        {rows.map((rw, i) => {
          const tick = clamp01((f - 0.2 - i * 0.3) / 0.25);
          return <g key={i}>
            <rect x={170} y={610 + i * 120} width={520} height={90} rx={28} fill={mix('#3a428e', '#3e7f8a', tick)} stroke="#6f78c8" strokeWidth={5} />
            <Ink x={205} y={668 + i * 120} t={rw} size={40} c="#e9ecff" />
            <rect x={430} y={640 + i * 120} width={170 * tick} height={30} rx={15} fill="#bfe3ff" opacity={0.8} />
            {tick > 0.5 && <path d={`M615 ${655 + i * 120} l18 18 l32 -36`} stroke={MINT} strokeWidth={11} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
          </g>;
        })}
        {person(DISP, 900, 1500, 1.3, move(f, 0.6, 'stand', 'point'), f > 0.6 ? 'happy' : 'thinking', -0.6, 4, true)}
        <Desk y={1130} props={false} />
        <Speaker x={600} y={1030} s={0.5} frame={frame} mood="talk" talk={0.5} awake={1} look={0.6} />
      </g>);
    }
    // ------------------------------------------------------------------ s8 the long story scroll into short notes
    case 'scroll': {
      // OVERHEAD: the desk from above. The caller's story unrolls out of a phone across the desk into the speaker, and a
      // sticky note pops out and lands by her keyboard; her head and headset from above, hands on the keys.
      const s = since('s8-scroll'), n = since('s8-note');
      const len = 520 * ease(s / 1.6) + 260 * ease(since('s8-long') / 1.0);
      const stick = ease(n / 0.6);
      return svg(<g>
        <rect x={-240} y={-240} width={1560} height={2400} fill="#4a52a8" />
        {Array.from({length: 9}, (_, i) => <rect key={i} x={-240} y={i * 240} width={1560} height={5} fill="#ffffff" opacity={0.05} />)}
        <PhoneSmall x={150} y={560} s={0.7} rot={-20} />
        <g transform="translate(200 560) rotate(8)"><Scroll x={0} y={0} len={Math.max(40, len)} s={1} /></g>
        <Speaker x={860} y={640} s={0.85} frame={frame} mood={n > 0 ? 'proud' : 'talk'} talk={n > 0 ? 0 : 0.4} awake={1} look={-0.7} />
        <g transform="translate(540 980) rotate(-2)">
          <rect x={-300} y={-80} width={600} height={170} rx={34} fill="#3a3f8e" stroke={line('#3a3f8e')} strokeWidth={6} />
          {Array.from({length: 39}, (_, i) => <rect key={i} x={-274 + (i % 13) * 42} y={-58 + Math.floor(i / 13) * 44} width={34} height={34} rx={8} fill="#6f78c8" />)}
        </g>
        {n > 0 && <Sticky x={lerp(860, 300, stick)} y={lerp(700, 860, stick) - Math.sin(stick * Math.PI) * 160} s={1.0} rot={lerp(20, -8, stick)} />}
        {/* her, from above: shoulders, head with the bun, the headset band, forearms to the keys */}
        <g transform="translate(560 1260)">
          <ellipse cx={0} cy={60} rx={260} ry={110} fill="#2f6fd6" stroke={line('#2f6fd6')} strokeWidth={7} />
          {[-1, 1].map((sd) => <g key={sd}>
            <path d={`M${sd * 200} 40 Q${sd * 230} -120 ${sd * 140 + Math.sin(frame / 3 + sd) * 8} -230`} stroke="#2f6fd6" strokeWidth={66} fill="none" strokeLinecap="round" />
            <circle cx={sd * 140 + Math.sin(frame / 3 + sd) * 8} cy={-240} r={36} fill="#9a6440" stroke={line('#9a6440')} strokeWidth={5} />
          </g>)}
          <circle cx={0} cy={0} r={118} fill="#20140e" />
          <circle cx={0} cy={-10} r={52} fill="#2b1a12" />
          <path d="M-118 0 Q0 -40 118 0" stroke="#2d2f66" strokeWidth={22} fill="none" strokeLinecap="round" />
          {[-1, 1].map((sd) => <rect key={sd} x={sd * 118 - 22} y={-40} width={44} height={80} rx={18} fill="#2d2f66" />)}
        </g>
      </g>);
    }
    // ------------------------------------------------------------------ s8 a call finished start to end (overhead)
    case 'done-check': {
      const d = since('s8-done');
      const hang = ease(d / 0.5);
      return svg(<g>
        <rect x={-240} y={-240} width={1560} height={2400} fill="#3a3f8e" />
        {Array.from({length: 8}, (_, i) => <rect key={i} x={-240} y={i * 260} width={1560} height={6} fill="#ffffff" opacity={0.05} />)}
        <circle cx={540} cy={820} r={320} fill={mix('#7a86e0', '#2a2b66', 0.3)} />
        <Speaker x={540} y={800} s={1.15} frame={frame} mood={d > 0.5 ? 'happy' : 'talk'} talk={d > 0.5 ? 0 : 0.5} awake={1} />
        <Handset x={lerp(820, 640, hang)} y={lerp(470, 600, hang)} s={1.0} rot={lerp(-30, 0, hang)} />
        <g transform={`translate(860 560) scale(${pop(d - 0.4, 0.4) || 0.001})`}>
          <circle r={86} fill={MINT} stroke={line(MINT)} strokeWidth={8} />
          <path d="M-40 0 l28 30 l52 -60" stroke="#fff6e6" strokeWidth={18} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        {d > 0.6 && <g>
          <path d={`M260 1060 Q540 ${1110 - 40 * ease((d - 0.6) / 0.5)} ${lerp(280, 800, ease((d - 0.6) / 0.6))} 1060`} stroke={AMBER} strokeWidth={22} fill="none" strokeLinecap="round" />
          <CallCard x={lerp(260, 820, ease((d - 0.6) / 0.6))} y={1030} s={0.7} c={AMBER} />
        </g>}
        {person(DISP, 930, 1560, 1.25, move(d, 0.5, 'stand', 'cheer'), d > 0.5 ? 'excited' : 'thinking', -0.6, 4, true)}
      </g>);
    }
    // ------------------------------------------------------------------ s9 transcript to dispatcher (top), text to caller (bottom half above captions)
    case 'transcript-text': {
      const tr = since('s9-transcript'), tx = since('s9-text');
      const slide = ease((since('s9-keep') >= 0 ? since('s9-keep') : -1) / 0.8);
      const buzz = clamp01(1 - Math.abs(tx - 0.3) * 1.5);
      return svg(<g>
        <defs><clipPath id="ll-left"><rect x={-240} y={-240} width={780} height={2400} /></clipPath><clipPath id="ll-right"><rect x={540} y={-240} width={780} height={2400} /></clipPath></defs>
        <g clipPath="url(#ll-left)">
          <DispatchRoom frame={frame} floor={1000} back={false} win={{x: 60, y: 170, w: 420, h: 300}} />
          {person(DISP, 250, 1440, 1.35, move(tx, 0, 'think', 'hold'), tx > 0 ? 'happy' : 'thinking', 0.3, 4, true)}
          <Desk y={1080} x1={540} />
          <g transform={`translate(${lerp(520, 300, slide)} ${lerp(980, 1000, slide)}) rotate(${lerp(14, -4, slide)})`}>
            <rect x={-100} y={-120} width={200} height={220} rx={18} fill={PAPER} stroke={line(PAPER)} strokeWidth={6} />
            {Array.from({length: 6}, (_, i) => <rect key={i} x={-74} y={-92 + i * 32} width={110 + ((i * 29) % 40)} height={12} rx={6} fill="#c9c2e0" />)}
          </g>
          <Word x={270} y={560} t="transcript" size={44} c={PAPER} op={slide} />
        </g>
        <g clipPath="url(#ll-right)">
          <rect x={540} y={-240} width={780} height={2400} fill="#f0d9b0" />
          <Porch x={840} y={1260} s={0.55} frame={frame} />
          {person(CALLER, 800, 1450, 1.35, move(tx, 0.3, 'stand', 'hold'), tx > 0.4 ? 'happy' : 'neutral', -0.3, 8, false,
            {holding: <PhoneSmall x={0} y={-40} s={0.42} buzz={buzz} frame={frame}>
              {tx > 0.3 && <g><rect x={14} y={90} width={128} height={60} rx={18} fill={MINT} /><rect x={26} y={112} width={100} height={12} rx={6} fill="#ffffff" /></g>}
            </PhoneSmall>})}
          <Word x={810} y={600} t="text back" size={56} c="#ffffff" op={after(tx - 0.2, 0.3)} />
        </g>
        <rect x={532} y={-240} width={16} height={2400} fill="#fff6e6" />
      </g>);
    }
    // ------------------------------------------------------------------ s10 the resident on her porch (exterior)
    case 'porch': {
      const a = since('s10-porch');
      const fx = 430, fy = 1500, fs = 1.5;
      const held = a > 0.3;
      return svg(<g>
        <Porch x={620} y={1220} s={0.75} frame={frame} />
        {person(PORCHRES, fx, fy, fs, move(a, 0.3, 'think', 'hold'), since('s10-who') > 0 ? 'determined' : 'worried', since('s10-who') > 0 ? 0.2 + Math.sin(since('s10-who') * 14) * 0.5 * Math.exp(-since('s10-who') * 2) : 0.2, 9, false,
          held ? {holding: <PhoneSmall x={0} y={-30} s={0.42}>
            <g><circle cx={78} cy={110} r={40} fill="#7a86e0" /><ellipse cx={64} cy={104} rx={6} ry={9} fill={MINT} /><ellipse cx={92} cy={104} rx={6} ry={9} fill={MINT} /></g>
          </PhoneSmall>} : {})}
        {!held && earPhone(fx, fy, fs)}
        {a > 0.5 && <Bubble x={760} y={640} w={330} t="a machine?" c="#ffe3a8" s={1.1} op={after(a - 0.5, 0.3)} size={50} />}
      </g>);
    }
    // ------------------------------------------------------------------ s10 her line, said (exterior)
    case 'porch-say': {
      const q = since('s10-quote');
      return svg(<g>
        <Porch x={540} y={1240} s={0.85} frame={frame} />
        {person(PORCHRES, 260, 1560, 1.6, move(q, 0, 'hold', 'point'), 'determined', 0.4, 9)}
        <g transform={`translate(640 640) scale(${0.85 + 0.15 * pop(q, 0.4)})`} opacity={clamp01(q / 0.2)}>
          <rect x={-370} y={-150} width={740} height={300} rx={70} fill={mix('#ffffff', '#3a2a6a', 0.15)} />
          <rect x={-370} y={-160} width={740} height={300} rx={70} fill="#ffffff" stroke={line('#ffffff')} strokeWidth={7} />
          <path d="M-200 130 L-300 240 L-120 140 Z" fill="#ffffff" stroke={line('#ffffff')} strokeWidth={6} strokeLinejoin="round" />
          <text x={0} y={-50} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={62} fill={INK}>People need to be</text>
          <text x={0} y={36} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={62} fill={INK}>answered by people</text>
          <text x={0} y={104} textAnchor="middle" fontFamily={FONT.body} fontWeight={800} fontSize={36} fill="#6a6290">Colleen Blair, Bryan</text>
        </g>
      </g>);
    }
    // ------------------------------------------------------------------ s11 a human listening in
    case 'listen-in': {
      // TIGHT FACE: her face fills the frame, a hand pressed to the ear cup, the call's waveform running in from the right
      const l = since('s11-listen');
      const wave = (k: number) => Math.sin(frame / 3 + k) * 34;
      const fx = 470, fs = 3.3, fy = 2400;
      return svg(<g>
        <DispatchRoom frame={frame} floor={1600} back={false} win={{x: 700, y: 150, w: 320, h: 380}} />
        {person(DISP, fx, fy, fs, {pose: 'stand'}, l > 0.3 ? 'thinking' : 'neutral', 0.55, 4, true)}
        <path d={`M1140 ${820} ${Array.from({length: 14}, (_, k) => `L${1120 - k * 26} ${820 + wave(k) * clamp01(l / 0.4) * (1 - k / 16)}`).join(' ')}`}
          stroke={MINT} strokeWidth={12} fill="none" strokeLinecap="round" opacity={0.9} />
        <Glow x={fx + 300} y={fy - 420 * fs} r={200} color={MINT} opacity={0.35 * clamp01(l / 0.4)} />
      </g>);
    }
    // ------------------------------------------------------------------ s11 the sieve, one word lights red
    case 'sieve': {
      const f = since('s11-flag');
      const words = ['noise', 'parked', 'loud', 'help', 'tonight', 'car'];
      return svg(<g>
        <rect x={-240} y={-240} width={1560} height={2400} fill="#2c3478" />
        <Sieve x={540} y={760} s={1.25} shake={Math.sin(frame * 1.7) * 6} />
        {words.map((w, i) => {
          const isFlag = w === 'help';
          const start = (i * 0.37) % 1.8;
          const u = ((t + start) % 1.8) / 1.8;
          const caught = isFlag && f > 0;
          const y = caught ? lerp(600, 760, ease(f / 0.4)) : lerp(380, 1120, u);
          const x = 260 + ((i * 197) % 560);
          return <WordPill key={i} x={caught ? 540 : x} y={y} t={w} c={caught ? RED : '#b9bedf'} s={caught ? 1.8 + 0.1 * Math.sin(frame / 3) : 1.4}
            op={caught ? 1 : (y > 800 ? 0.5 : 1)} />;
        })}
        {f > 0 && <Glow x={540} y={760} r={260} color={RED} opacity={0.35} />}
        <Burst x={540} y={760} p={f / 0.6} color={RED} />
        <Word x={540} y={1060} t="flagged" size={80} c="#ffd0d4" op={after(f - 0.2, 0.3)} />
      </g>);
    }
    // ------------------------------------------------------------------ s11 the hot potato: the red call slides to her
    case 'hot-potato': {
      const k = since('s11-take');
      const slide = ease(k / 0.6);
      const L = lampsNow();
      const fx = 260, fy = 1800, fs = 2.3;
      const hx = fx + 80 * fs, hy = fy - 495 * fs;   // the raised right hand of pose 'raise'
      return svg(<g>
        <DispatchRoom frame={frame} floor={1000} back={false} win={{x: 3000, y: 170, w: 400, h: 300}} wall="#33408a" />
        <StatusWall frame={frame} y={120} h={340} />
        {person(DISP, fx, fy, fs, move(k, 0.25, 'think', 'raise'), k > 0.5 ? 'determined' : 'surprised', 0.6, 4, true)}
        <Desk y={1110} props={false} />
        <Speaker x={830} y={800} s={1.0} frame={frame} mood="oops" awake={1} look={-0.9} tilt={-10 * Math.exp(-k * 3)} brow={-8} />
        {speakerLamps(830, 960, 0.6, 4, L.jump < 0.1 ? 1 : -1)}
        <LampRow x={560} y={1060} s={0.6} frame={frame} lamps={L.row} big={2} swell={0.3 * L.jump} />
        {L.jump > 0 && L.jump < 1 && <circle cx={lerp(800, 560, L.jump)} cy={lerp(960, 1060, L.jump) - Math.sin(L.jump * Math.PI) * 220} r={24} fill={RED} stroke={line(RED)} strokeWidth={5} />}
        <g transform={`translate(${lerp(720, hx + 40, slide)} ${lerp(820, hy - 20, slide) - Math.sin(slide * Math.PI) * 140}) rotate(${Math.sin(frame) * 10 * (1 - slide) - 8})`}>
          <CallCard x={0} y={0} s={1.15} c={RED} t="URGENT" />
          {slide < 1 && [0, 1, 2].map((i) => <path key={i} d={`M${-60 + i * 50} -90 q-14 -30 0 -60`} stroke={RED} strokeWidth={7} fill="none" opacity={0.7} strokeLinecap="round" />)}
        </g>
        <Burst x={hx + 40} y={hy - 20} p={(k - 0.55) / 0.6} color={RED} />
      </g>);
    }
    // ------------------------------------------------------------------ s12 the $60,000 tag and nine headsets
    case 'cost-tag': {
      // THE DIRECTOR'S OFFICE, no console: warm wall, a bookshelf, his desk; the price tag swings onto the speaker, then
      // eight headsets and a ninth in dashes pop up in a row (about eight or nine people)
      const g = since('s12-tag'), n = since('s12-nine');
      return svg(<g>
        <DispatchRoom frame={frame} floor={1000} back={false} wall="#6e3a2c" win={{x: 520, y: 200, w: 440, h: 360}} />
        <g transform="translate(90 220)">
          <rect x={0} y={0} width={340} height={620} rx={24} fill="#7a4a2e" stroke={line('#7a4a2e')} strokeWidth={6} />
          {[0, 1, 2, 3].map((r) => <g key={r}>
            <rect x={14} y={140 + r * 150} width={312} height={14} rx={6} fill="#5a3420" />
            {Array.from({length: 7}, (_, k) => <rect key={k} x={26 + k * 42} y={44 + r * 150 + (k % 3) * 6} width={32} height={96 - (k % 3) * 6} rx={6}
              fill={['#e2483d', '#f2b632', '#1fa5a0', '#5a64b8', '#fff4e2'][(k + r) % 5]} />)}
          </g>)}
        </g>
        {person(DIRECTOR, 300, 1560, 1.6, since('s12-name') > 0 ? move(since('s12-name'), 0, 'stand', 'point') : {pose: 'stand'}, since('s12-name') > 0 ? 'proud' : 'happy', 0.5, 11)}
        <rect x={-240} y={1130} width={1560} height={900} fill="#5a3426" />
        <rect x={-240} y={1110} width={1560} height={36} rx={16} fill="#c98a5a" stroke={line('#c98a5a')} strokeWidth={6} />
        <Speaker x={780} y={1000} s={0.7} frame={frame} mood="proud" awake={1} look={-0.5} />
        <g transform={`rotate(${Math.sin(g * 5) * 10 * Math.exp(-g * 2)} 780 640)`}>
          <PriceTag x={780} y={790} s={0.95 * (pop(g, 0.4) || 0.001)} t="$60,000" />
        </g>
        <rect x={470} y={330} width={560} height={300} rx={40} fill="#1c1f58" opacity={0.85 * clamp01(n / 0.3)} stroke="#fff1c4" strokeWidth={4} />
        {Array.from({length: 9}, (_, i) => {
          const p = pop(n - i * 0.12, 0.35);
          if (p <= 0) return null;
          const dash = i === 8;
          const px = 530 + (i % 5) * 110, py = i < 5 ? 470 : 590;
          return <g key={i} transform={`translate(${px} ${py}) scale(${p})`} opacity={dash ? 0.8 : 1}>
            <path d="M-34 0 Q-34 -40 0 -40 Q34 -40 34 0 L34 20 L-34 20 Z" fill={dash ? 'none' : '#2f6fd6'} stroke="#fff1c4" strokeWidth={dash ? 5 : 3} strokeDasharray={dash ? '8 7' : undefined} />
            <circle cx={0} cy={-62} r={24} fill={dash ? 'none' : '#e8b48a'} stroke="#fff1c4" strokeWidth={dash ? 5 : 3} strokeDasharray={dash ? '8 7' : undefined} />
            <path d="M-26 -66 Q0 -104 26 -66" stroke="#fff1c4" strokeWidth={6} fill="none" strokeLinecap="round" />
          </g>;
        })}
      </g>);
    }
    // ------------------------------------------------------------------ s12 the dispatcher grins, team seated
    case 'grin': {
      // the director says the staff stays: he spreads his hands in front, the team stays seated behind, the dispatcher grins
      const st = since('s12-stay');
      return svg(<g>
        <DispatchRoom frame={frame} floor={1000} win={{x: 140, y: 170, w: 820, h: 300}} />
        {person(COWORKER, 640, 1260, 0.85, {pose: since('s12-says') > 0 ? 'wave' : 'stand'}, 'happy', since('s12-says') > 0 ? -0.8 : 0.2, 5, true)}
        {person(NURSE, 860, 1240, 0.8, {pose: 'stand'}, since('s12-says') > 0 ? 'surprised' : 'happy', since('s12-says') > 0 ? -0.9 : 0.2, 6, true)}
        {person(DISP, 1000, 1300, 0.95, move(st, 0.3, 'stand', 'cheer'), st > 0.3 ? 'excited' : 'happy', -0.5, 4, true)}
        <rect x={-240} y={1150} width={1560} height={800} fill="#2a2b66" />
        {person(DIRECTOR, 330, 1640, 1.75, move(st, 0.1, 'stand', 'shrug'), st > 0.1 ? 'happy' : 'proud', 0.3, 11)}
      </g>);
    }
    // ------------------------------------------------------------------ s13 the TRIAL sign and the hourglass
    case 'trial': {
      // LOW ANGLE on the speaker: it looms large and worried, the TRIAL sign drops onto it on a string and swings, the
      // clock sweeps one lap and the hourglass runs (about one hour of live calls); her face watches from the left edge
      const tr = since('s13-trial'), h = since('s13-hour');
      const drop = pop(tr, 0.5, 2.2);
      return svg(<g>
        <rect x={-240} y={-240} width={1560} height={2400} fill="#2c3478" />
        <path d="M-240 300 L1320 120 L1320 -240 L-240 -240 Z" fill="#3b4a9a" />
        {[0, 1, 2].map((i) => <rect key={i} x={120 + i * 330} y={180 - i * 40} width={240} height={110} rx={20} fill="#1c1d4a" stroke="#4b55a8" strokeWidth={5} />)}
        <path d="M-240 1180 Q540 1080 1320 1180 L1320 2160 L-240 2160 Z" fill="#5560b8" />
        <Speaker x={600} y={900} s={1.55} frame={frame} mood="worried" awake={1} look={-0.3} />
        <g transform={`translate(600 ${lerp(160, 520, Math.min(1, drop))}) rotate(${Math.sin(tr * 4) * 12 * Math.exp(-tr * 1.5)})`}>
          <path d="M-90 -200 L0 -60 L90 -200" stroke="#e8e0c8" strokeWidth={6} fill="none" />
          <Panel x={-200} y={-80} w={400} h={150} r={40} c={AMBER} />
          <text x={0} y={24} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={88} fill={INK}>TRIAL</text>
        </g>
        {h > 0 && <Hourglass x={960} y={1050} s={0.55} turn={ease(h / 0.4)} p={clamp01((h - 0.4) / 1.2)} />}
        {h > 0 && <g transform="translate(900 700)">
          <circle r={80} fill={PAPER} stroke={line(PAPER)} strokeWidth={7} />
          <path d={`M0 0 L${Math.sin(clamp01(h / 1.6) * Math.PI * 2) * 58} ${-Math.cos(clamp01(h / 1.6) * Math.PI * 2) * 58}`} stroke={INK} strokeWidth={9} strokeLinecap="round" />
          <circle r={10} fill={INK} />
          <Word x={0} y={130} t="an hour" size={42} c={PAPER} />
        </g>}
        {person(DISP, 170, 1800, 1.8, {pose: 'think'}, 'thinking', 0.8, 4, true)}
      </g>);
    }
    // ------------------------------------------------------------------ s13 her 2026? sticky note on the speaker
    case 'sticky-2026': {
      const s = since('s13-hope');
      const press = ease(s / 0.7);
      const fx = 230;
      const hx = fx + HAND.pointR[0] * SC, hy = FEET + HAND.pointR[1] * SC;
      return svg(<g>
        <DispatchRoom frame={frame} floor={1000} win={{x: 80, y: 160, w: 380, h: 320}} />
        {person(DISP, fx, FEET, SC, move(s, 0, 'stand', 'point'), 'happy', 0.6, 4, true)}
        <Desk y={DESK} props={false} />
        <Speaker x={760} y={940} s={1.0} frame={frame} mood={press > 0.9 ? 'happy' : 'talk'} talk={press > 0.9 ? 0 : 0.3} awake={1} look={-0.5} />
        <g transform={`translate(${lerp(hx, 760, press)} ${lerp(hy, 860, press)}) rotate(${lerp(-20, 6, press)})`}>
          <Sticky x={0} y={0} s={0.9} />
          <text x={0} y={26} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={34} fill={INK}>next year?</text>
        </g>
      </g>);
    }
    // ------------------------------------------------------------------ s14 her finger on the one red lamp, close
    case 'red-hand': {
      const p = since('s14-pick');
      const press = ease(p / 0.4);
      const fx = 170, fs = 2.1, fy = 1700;
      const hx = fx + HAND.pointR[0] * fs, hy = fy + HAND.pointR[1] * fs;
      return svg(<g>
        <DispatchRoom frame={frame} floor={1000} back={false} win={{x: 3000, y: 170, w: 400, h: 300}} wall="#3a3590" />
        {person(DISP, fx, fy, fs, move(p, -0.2, 'think', 'point'), 'happy', 0.6, 4, true)}
        <Desk y={1150} props={false} />
        <LampRow x={hx + 10} y={hy + 40 + press * 6} s={1.15} frame={frame} lamps={['off', 'off', 'red', 'off', 'off']} big={2} swell={0.2 + 0.2 * (1 - press)} />
        <Speaker x={900} y={720} s={0.5} frame={frame} mood="happy" awake={1} brow={press > 0.5 ? -8 : 0} tilt={press > 0.5 ? 8 : 0} />
        <Burst x={hx} y={hy + 40} p={(p - 0.3) / 0.6} color={RED} />
      </g>);
    }
    default:
      return svg(<g>
        <DispatchRoom frame={frame} floor={1000} />
        {person(DISP, 400, FEET, SC, {pose: 'stand'}, 'neutral', 0.3, 4, true)}
        <Desk y={DESK} />
      </g>);
  }
};
