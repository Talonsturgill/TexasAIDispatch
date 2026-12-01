import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {FilmRenderProps} from '../../../modern/types';
import {actionWindows, type DirectedScene} from '../../../lib/direction';
import {Figure, castV2, type FigureEmotion, type FigurePose, type FigureProps} from '../../../look/Figure';
import {Burst, ContactShadow, Glow, clamp01, ease, easeOutBack, lerp} from '../../../look/Kit';
import {line, mix} from '../../../look/color';
import {
  AMBER, BLUE, Badge, Bubble, CrossTimbersView, Desk, DraftPage, GovAI, type GovMood, HandArm, INK, LawPage, MINT, Moth, Mug, Office,
  PAPER, Pen, Plane, RED, Scroll, SourceBook, WallClock, Word, after, pop,
} from './parts';

/**
 * draft-check-1130 (November 30th, 2026): "The draft and the check". Wise County (Cross Timbers) runs GovAI, an internal AI
 * platform. Staff upload the National Weather Service forecast PDF to an assistant and get back a draft briefing in the
 * county's format, with hazards, timing and impacts organized, which staff verify before it goes out. A sheriff's captain
 * tested it on the legal age for selling cigarettes and it sometimes cited outdated law, so he checks its conclusions
 * against the original source. Every fact is in claims.json.
 *
 * Hero: GovAI, a cream console with a screen face. Throughline: the briefing page, a gray scroll, then a three band DRAFT,
 * then ticked and VERIFIED, then a paper plane out the window. The staffer and the captain are illustrative v2 cast, no real
 * likeness, no seal, no logo. The storm is illustration only.
 *
 * STAGING. Captions sit low and the chip at the top left, so faces and the point of action live between y 450 and 1130.
 */
const STAFF: Partial<FigureProps> = {...castV2('operator'), hair: 'bun', hairColor: '#20140e', skin: '#c98a5a', top: 'polo', shirt: '#2f8f6f',
  pants: '#2a2b66', glasses: true, hat: 'none'};
const CAPT: Partial<FigureProps> = {...castV2('resident'), skin: '#6e4428', hair: 'short', hairColor: '#1a120c', top: 'snap', shirt: '#c8a96a',
  pants: '#3a3a5a', hat: 'none', glasses: false, build: 0.65};

const DESK = 1150;
const FEET = 1580;
const SC = 1.5;
/** hand positions in figure space (feet at 0, scale 1), from look/Figure.tsx */
const HAND = {pointR: [242, -327], thinkR: [83, -320], hold: [0, -200]};

const move = (t: number, at: number, before: FigurePose, after2: FigurePose) => (
  t < at ? {pose: before} : {pose: after2, fromPose: before, poseBlend: clamp01((t - at) / 0.35)}
);

export const DraftFilm: React.FC<FilmRenderProps> = ({board, shot, time_s, shot_s}) => {
  const frame = useCurrentFrame();
  const W = actionWindows(board.scenes as DirectedScene[]);
  const since = (id: string) => (W[id] ? time_s - W[id].start : -1);
  const t = shot_s;
  const svg = (children: React.ReactNode) => (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>{children}</svg>
  );
  const person = (who: Partial<FigureProps>, x: number, y: number, scale: number, pose: object, emotion: FigureEmotion, turn = 0, seed = 3,
    extra: Partial<FigureProps> = {}) => (
    <g>
      <ContactShadow x={x} y={y + 4} w={210 * scale} opacity={0.38} />
      <Figure frame={frame} x={x} y={y} scale={scale} {...who} {...pose} emotion={emotion} turn={turn} seed={seed} {...extra} />
    </g>
  );
  const mirror = (cx: number, node: React.ReactNode) => <g transform={`translate(${2 * cx} 0) scale(-1 1)`}>{node}</g>;
  const captain = (x: number, y: number, scale: number, pose: object, emotion: FigureEmotion, turn = 0) => (
    <g>
      {person(CAPT, x, y, scale, pose, emotion, turn, 9)}
      <Badge x={x - 42 * scale + turn * 10 * scale} y={y - 300 * scale} s={scale * 0.9} />
    </g>
  );

  /** THE THROUGHLINE state now: bands, ticks, stamp */
  const page = () => {
    const bands = since('s3-bands') < 0 ? 0 : clamp01(since('s3-bands') / 1.4) * 3;
    const ticks = since('s8-tick') < 0 ? 0 : clamp01(since('s8-tick') / 1.5) * 3;
    const verified = since('s8-stamp') >= 0;
    return {bands, ticks, stamp: (verified ? 'verified' : bands > 2.5 ? 'draft' : 'none') as 'none' | 'draft' | 'verified',
      stampPop: verified ? clamp01(since('s8-stamp') / 0.4) : clamp01((since('s3-bands') - 1.2) / 0.3)};
  };

  switch (shot.view) {
    // ------------------------------------------------------------------ s1 the scroll pours out of the monitor and slaps down
    case 'desk-close': {
      const pour = clamp01(since('s1-pour') / 1.4);
      const slap = since('s1-storm');
      const fall = slap >= 0 ? easeOutBack(clamp01(slap / 0.35), 2.5) : 0;
      const shake = slap >= 0 && slap < 0.3 ? Math.sin(frame * 3) * 10 * (1 - slap / 0.3) : 0;
      const flash = Math.max(Math.max(0, 1 - Math.abs(t - 0.15) / 0.3), Math.max(0, 1 - Math.abs(t - 1.5) / 0.22), slap >= 0 ? Math.max(0, 1 - slap / 0.5) : 0);
      return svg(<g>
        <rect x={-100} y={-100} width={1280} height={2200} fill="#4a3a6a" />
        <CrossTimbersView frame={frame} x={30} y={120} w={1020} h={1000} flash={flash} storm={1} />
        <rect x={18} y={108} width={1044} height={1024} rx={40} fill="none" stroke="#fff1dc" strokeWidth={24} />
        <rect x={533} y={120} width={14} height={1000} fill="#fff1dc" />
        {/* rain beading and running on the glass */}
        {Array.from({length: 18}, (_, i) => {
          const gx = 60 + ((i * 131) % 960), gy = 160 + ((i * 89 + frame * (3 + (i % 3))) % 900);
          return <g key={i}><ellipse cx={gx} cy={gy} rx={7} ry={10} fill="#e6eeff" opacity={0.55} /><path d={`M${gx} ${gy - 10} l0 -40`} stroke="#e6eeff" strokeWidth={3} opacity={0.3} /></g>;
        })}
        <Glow x={680} y={560} r={380} color="#d8ccff" opacity={flash * 0.35} />
        {person(STAFF, 760, FEET + 40, 1.75, move(t, 0.3, 'stand', 'panic'), t < 0.3 ? 'surprised' : slap > 0 ? 'worried' : 'surprised', -0.4, 4)}
        <Desk y={DESK} />
        <g transform={`translate(${300 + shake} ${DESK - 210})`}>
          <rect x={-20} y={110} width={40} height={90} fill="#3a3f7a" />
          <rect x={-90} y={190} width={180} height={24} rx={12} fill="#4a50a0" />
          <rect x={-200} y={-140} width={400} height={260} rx={34} fill="#22235a" stroke={line('#5a64b8')} strokeWidth={7} />
          <rect x={-178} y={-120} width={356} height={220} rx={20} fill="#9fb3ff" />
          <Scroll x={0} y={-60} len={lerp(20, 380, pour) - fall * 100} w={240} curl={lerp(0, 120, pour)} rot={-8 + fall * 20} />
        </g>
        <Mug x={900} y={DESK - 40} s={0.8} frame={frame} smile={slap > 0 ? -0.6 : 1} />
        <Burst x={330} y={DESK + 60} p={slap / 0.6} color={AMBER} />
      </g>);
    }
    // ------------------------------------------------------------------ s1 the storm at the window, she turns
    case 'window-storm': {
      const fl = since('s1-storm');
      const ph = fl >= 0 ? fl % 1.1 : 9;
      const flash = Math.max(0, 1 - ph / 0.35);
      const push = ease(t / 2.4);
      return svg(<g transform={`translate(540 700) scale(${1 + push * 0.08}) translate(-540 -700)`}>
        <rect x={-100} y={-100} width={1280} height={2200} fill="#3a2a5a" />
        <CrossTimbersView frame={frame} x={60} y={120} w={960} h={1180} flash={flash} storm={1} />
        <rect x={48} y={108} width={984} height={1204} rx={40} fill="none" stroke="#fff1dc" strokeWidth={24} />
        <rect x={533} y={120} width={14} height={1180} fill="#fff1dc" />
        <Glow x={540} y={600} r={700} color="#c8b8ff" opacity={flash * 0.45} />
        {person(STAFF, 250, 1480, 1.15, move(t, 0.3, 'stand', 'think'), t < 0.4 ? 'surprised' : 'worried', 0.6, 4)}
      </g>);
    }
    // ------------------------------------------------------------------ s2 she feeds the scroll into the slot
    case 'feed-slot': {
      const f = clamp01(since('s2-feed') / 2.2);
      const gx = 760, gy = 820, gs = 1.0;
      const slotY = gy - 255 * gs;
      return svg(<g>
        <Office frame={frame} win={{x: 80, y: 170, w: 360, h: 520}} />
        <GovAI x={gx} y={gy} s={gs} frame={frame} mood={since('s2-wake') >= 0 ? 'eager' : 'sleep'} awake={since('s2-wake') >= 0 ? 1 : 0.25}
          chew={f > 0.1 && f < 0.95 ? 1 : 0} lean={-4} />
        {/* the scroll runs from her hands over into the slot, getting shorter */}
        <path d={`M300 ${1180} Q${lerp(460, 560, f)} ${lerp(560, 480, f)} ${gx - 40} ${slotY}`} stroke="#d9d6e4" strokeWidth={lerp(120, 60, f)} fill="none"
          strokeLinecap="round" opacity={1 - clamp01((f - 0.85) / 0.15)} />
        {person(STAFF, 250, FEET, SC, {pose: 'hold'}, f < 0.5 ? 'determined' : 'happy', 0.6, 4,
          {holding: <Scroll x={0} y={-60} len={lerp(260, 40, f)} w={200} curl={30} />})}
        <Desk y={DESK + 260} />
      </g>);
    }
    // ------------------------------------------------------------------ s2 GovAI wakes and leans in
    case 'govai-face': {
      const w = since('s2-wake');
      const awake = clamp01(w / 0.4);
      const lean = w >= 0 ? -8 * easeOutBack(clamp01(w / 0.6), 2) + Math.sin(frame / 10) * 2 : 0;
      return svg(<g>
        <Office frame={frame} win={{x: 640, y: 160, w: 380, h: 500}} clock={false} />
        <GovAI x={540} y={900} s={1.55} frame={frame} mood={w < 0 ? 'sleep' : 'eager'} awake={awake} lean={lean} chew={w > 0.3 ? 1 : 0}
          look={-0.4} />
        <Scroll x={500} y={360 - clamp01(t / 2) * 120} len={Math.max(0, 240 - clamp01(w / 1.5) * 240)} w={220} />
        <Burst x={540} y={540} p={w / 0.6} color={MINT} />
      </g>);
    }
    // ------------------------------------------------------------------ s3 inside: rollers cut, the arm deals into three lanes
    case 'machine-cutaway': {
      const d = since('s3-deal');
      const lanes: [string, string, number][] = [['HAZARDS', RED, 260], ['TIMING', AMBER, 540], ['IMPACTS', BLUE, 820]];
      const roll = frame * 8;
      const deal = Math.max(0, d) / 0.55;
      const n = Math.floor(deal);
      const k = deal - n;
      const target = lanes[n % 3];
      const ax = lerp(540, target[2], easeOutBack(k, 1.4));
      return svg(<g>
        <rect x={0} y={0} width={1080} height={1920} fill="#2a2366" />
        <rect x={60} y={430} width={960} height={1120} rx={80} fill="#f1e7d3" opacity={0.12} />
        <Glow x={540} y={900} r={700} color={MINT} opacity={0.2} />
        {/* the scroll enters from the top and passes through two rollers */}
        <Scroll x={540} y={300} len={200} w={240} />
        {[-1, 1].map((sd) => <g key={sd} transform={`translate(${540 + sd * 140} 560) rotate(${roll * sd})`}>
          <circle r={110} fill="#8f8aa8" stroke={line('#8f8aa8')} strokeWidth={8} />
          {[0, 60, 120, 180, 240, 300].map((a) => <rect key={a} x={-8} y={-104} width={16} height={34} rx={8} fill="#5c567a" transform={`rotate(${a})`} />)}
          <circle r={26} fill="#5c567a" />
        </g>)}
        {/* the dealing arm, joined at a pivot */}
        <circle cx={540} cy={760} r={44} fill="#5c567a" stroke={line('#5c567a')} strokeWidth={6} />
        <path d={`M540 760 Q${(540 + ax) / 2} ${700} ${ax} ${900}`} stroke="#d0c8e8" strokeWidth={42} fill="none" strokeLinecap="round" />
        <rect x={ax - 70} y={880} width={140} height={60} rx={20} fill={target[1]} stroke={line(target[1])} strokeWidth={6} opacity={d >= 0 ? 1 : 0} />
        {lanes.map(([name, c, x], i) => {
          const count = d < 0 ? 0 : Math.floor((n + (3 - i)) / 3);
          return <g key={name}>
            <rect x={x - 120} y={1000} width={240} height={420} rx={40} fill={mix(c, '#2a2366', 0.6)} stroke={c} strokeWidth={8} />
            <Glow x={x} y={1200} r={200} color={c} opacity={0.3} />
            {Array.from({length: Math.min(6, count)}, (_, j) => <rect key={j} x={x - 90} y={1360 - j * 40} width={180} height={30} rx={12} fill={c}
              stroke={line(c)} strokeWidth={4} />)}
            <Word x={x} y={1480} t={name} size={40} c={c} />
          </g>;
        })}
      </g>);
    }
    // ------------------------------------------------------------------ s3 the draft page slides out of the tray
    case 'draft-out': {
      const p = shot.scene_id === 's9' ? {bands: 3, ticks: 0, stamp: 'draft' as const, stampPop: clamp01((t - 0.5) / 0.3)} : page();
      const slide = easeOutBack(clamp01(t / 0.7), 1.4);
      return svg(<g>
        <Office frame={frame} win={{x: 80, y: 170, w: 400, h: 520}} />
        <GovAI x={360} y={760} s={0.85} frame={frame} mood="proud" chew={t < 0.6 ? 1 : 0} />
        {person(STAFF, 860, FEET, SC, move(since('s3-bands'), 0.2, 'stand', 'reach'), since('s3-bands') > 0.2 ? 'surprised' : 'happy', -0.6, 4)}
        <Desk y={DESK + 80} />
        <DraftPage x={lerp(380, 560, slide)} y={lerp(1000, 900, slide)} s={0.95} rot={lerp(-10, 4, slide)} {...p} frame={frame} />
      </g>);
    }
    // ------------------------------------------------------------------ s4 the clock wedge, 15 to 20 then under 5
    case 'clock-wedge': {
      const sw = clamp01(since('s4-wedge') / 1.2);
      const sh = since('s4-shrink');
      const minutes = sh >= 0 ? lerp(20, 4.5, easeOutBack(clamp01(sh / 0.6), 1.2)) : lerp(0, 20, ease(sw));
      const green = sh >= 0;
      return svg(<g>
        <rect x={0} y={0} width={1080} height={1920} fill="#f3c48a" />
        <Glow x={540} y={760} r={600} color="#fff1c4" opacity={0.6} />
        <WallClock x={540} y={860} r={300} frame={frame} wedge={minutes} wedgeColor={green ? '#1fbf7a' : RED} ghost={green ? 20 : 0} />
        {person(STAFF, 880, 1640, 1.35, move(sh, 0, 'think', 'cheer'), green ? 'excited' : 'worried', -0.5, 4)}
        <Burst x={540} y={860} p={sh / 0.6} color="#1fbf7a" />
      </g>);
    }
    // ------------------------------------------------------------------ s4 reverse, from behind GovAI: her grin, the coffee steaming
    case 'reverse-grin': {
      const g = Math.max(0, since('s4-shrink'));
      return svg(<g>
        <Office frame={frame} win={{x: 560, y: 170, w: 440, h: 560}} storm={0.7} />
        {person(STAFF, 560, FEET + 60, 1.7, move(g, 0.1, 'think', 'cheer'), 'excited', 0, 4)}
        <Desk y={DESK + 40} />
        <Mug x={840} y={DESK - 20} s={0.9} frame={frame} smile={1.2} />
        {/* the back of GovAI in the foreground, its screen glow on her */}
        <g transform="translate(140 1260)">
          <rect x={-200} y={-300} width={420} height={560} rx={80} fill="#d8ccb4" stroke={line('#f1e7d3')} strokeWidth={8} />
          {[0, 1, 2, 3].map((i) => <rect key={i} x={-140} y={-220 + i * 50} width={280} height={16} rx={8} fill="#b8ab90" />)}
        </g>
        <Glow x={560} y={900} r={400} color={MINT} opacity={0.25} />
        <Word x={560} y={500} t="Under 5" size={90} c="#1fbf7a" op={after(g, 0.3)} />
      </g>);
    }
    // ------------------------------------------------------------------ s5 the badge board lights row by row
    case 'badge-board': {
      const b = since('s5-badges');
      const lit = b < 0 ? 0 : clamp01(b / 1.8) * 30;
      return svg(<g>
        <rect x={0} y={0} width={1080} height={1920} fill="#3b4a9a" />
        <rect x={80} y={560} width={920} height={700} rx={50} fill="#c8955c" stroke={line('#c8955c')} strokeWidth={8} />
        {Array.from({length: 30}, (_, i) => {
          const cx = 170 + (i % 6) * 148, cy = 640 + Math.floor(i / 6) * 125;
          const on = lit > i ? easeOutBack(clamp01(lit - i), 2) : 0;
          const c = mix('#8f8aa8', [MINT, AMBER, BLUE, '#ff8fb0'][i % 4], on);
          return <g key={i} transform={`translate(${cx} ${cy}) scale(${1 + on * 0.08})`}>
            <rect x={-56} y={-50} width={112} height={100} rx={20} fill={c} stroke={line(c)} strokeWidth={5} />
            <circle cx={0} cy={-12} r={20} fill={mix('#5c567a', PAPER, on)} />
            <rect x={-34} y={20} width={68} height={12} rx={6} fill={mix('#5c567a', PAPER, on)} />
          </g>;
        })}
        {person(STAFF, 880, 1560, 1.15, {pose: 'hips'}, b > 0.4 ? 'surprised' : 'thinking', -0.5, 4)}
      </g>);
    }
    // ------------------------------------------------------------------ s5 prompt slips pour into GovAI and overflow
    case 'prompt-stream': {
      const c = since('s5-count');
      const n = c < 0 ? 0 : Math.round(lerp(0, 2500, ease(c / 1.1)));
      return svg(<g>
        <Office frame={frame} win={{x: 80, y: 170, w: 380, h: 520}} />
        <GovAI x={640} y={860} s={1.05} frame={frame} mood={c > 1 ? 'proud' : 'eager'} chew={1} count={c > 1.0 ? '2,500' : undefined} />
        {Array.from({length: 12}, (_, i) => {
          const ph = ((t * 0.9 + i * 0.17) % 1);
          const x = lerp(i % 2 ? 1100 : -60, 640, ph), y = lerp(300 + (i * 97) % 400, 590, ph);
          return <Bubble key={i} x={x} y={y - Math.sin(ph * Math.PI) * 140} s={0.8 - ph * 0.3} c={['#ffffff', '#ffe3a8', '#c8e6ff'][i % 3]} />;
        })}
        {c > 0.8 && [0, 1, 2].map((i) => <Bubble key={`o${i}`} x={560 + i * 90} y={560 - easeOutBack(clamp01((c - 0.8 - i * 0.1) / 0.4)) * 80} s={0.6} c="#ffe3a8" />)}
        {person(STAFF, 200, FEET, 1.35, {pose: 'point'}, c > 0.3 ? 'excited' : 'happy', 0.6, 4)}
        <Desk y={DESK + 120} />
      </g>);
    }
    // ------------------------------------------------------------------ s6 the captain types a question
    case 'captain-desk': {
      const a = since('s6-ask');
      const zoom = 1 + 0.18 * ease(t / 4.5);
      const typing = a >= 0 ? Math.abs(Math.sin(frame / 2)) : 0;
      return svg(<g transform={`translate(380 900) scale(${zoom}) translate(-380 -900)`}>
        <Office frame={frame} win={{x: 600, y: 170, w: 400, h: 540}} storm={0.4} />
        {captain(400, FEET - 160, SC, {pose: 'hold'}, a > 0.4 ? 'thinking' : 'neutral', 0.7)}
        <Desk y={DESK - 40} c="#6a4a8a" />
        <GovAI x={800} y={900} s={0.62} frame={frame} mood="happy" look={-0.6} />
        <g transform="translate(400 1080)">
          <rect x={-200} y={-20} width={400} height={90} rx={24} fill="#3a3f8e" stroke={line('#3a3f8e')} strokeWidth={6} />
          {Array.from({length: 18}, (_, i) => <rect key={i} x={-180 + (i % 9) * 40} y={-6 + Math.floor(i / 9) * 34} width={32} height={26} rx={7} fill="#6f78c8" />)}
          {[-70, 70].map((hx, i) => <ellipse key={i} cx={hx} cy={10 - (a >= 0 ? Math.abs(Math.sin(frame / 2 + i * 1.7)) * 16 : 0)} rx={44} ry={32} fill={CAPT.skin as string} stroke={line(CAPT.skin as string)} strokeWidth={5} />)}
        </g>
        <Bubble x={600} y={700 - after(a - 0.3, 0.5) * 60} s={1.1 * after(a - 0.2, 0.4)} c="#ffffff" />
        <g opacity={after(a - 0.5, 0.3)}><rect x={350} y={530} width={500} height={84} rx={42} fill="#ffffff" stroke={line("#ffffff")} strokeWidth={6} /><Word x={600} y={590} t="Legal age to sell?" size={50} c={INK} /></g>
      </g>);
    }
    // ------------------------------------------------------------------ s6 GovAI proudly hands out the cobwebbed law page, a moth escapes
    case 'cobweb-page': {
      const d = since('s6-dust');
      const out = easeOutBack(clamp01(d / 0.6), 1.5);
      const mo = clamp01((d - 0.4) / 1.6);
      return svg(<g>
        <Office frame={frame} win={{x: 620, y: 170, w: 380, h: 520}} storm={0.4} />
        <GovAI x={220} y={860} s={0.8} frame={frame} mood={d < 0 ? 'happy' : d < 1.2 ? 'proud' : 'oops'} lean={4} />
        {captain(880, FEET - 60, 1.5, move(d, 0.6, 'stand', 'crossed'), d > 0.6 ? 'angry' : 'thinking', -0.5)}
        <Desk y={DESK + 120} c="#6a4a8a" />
        {d >= 0 && <LawPage x={lerp(330, 520, out)} y={lerp(1000, 780, out)} s={lerp(0.3, 0.8, out)} rot={lerp(-20, -6, out)} />}
        {d >= 0 && [0, 1, 2, 3, 4].map((i) => <circle key={i} cx={560 + Math.cos(i * 1.3) * (60 + mo * 200)} cy={720 - mo * 200 + Math.sin(i * 2) * 40}
          r={10 - i} fill="#e6d8b0" opacity={0.7 * (1 - mo)} />)}
        {d > 0.4 && <Moth x={lerp(560, 780, mo) + Math.sin(frame / 4) * 30} y={lerp(640, 360, mo) + Math.cos(frame / 5) * 20} s={1.4} frame={frame} />}
        <g opacity={after(d - 0.5, 0.3)}><rect x={300} y={470} width={480} height={100} rx={50} fill="#ffffff" stroke={line("#ffffff")} strokeWidth={6} /><Word x={540} y={540} t="Outdated law" size={66} c={RED} /></g>
      </g>);
    }
    // ------------------------------------------------------------------ s7 the split: dusty answer against the source, a red seam
    case 'source-split': {
      const s = since('s7-split');
      const k = since('s7-strike');
      const seam = after(s - 0.4, 0.5);
      return svg(<g>
        <rect x={0} y={0} width={540} height={1920} fill="#e8b45a" />
        <rect x={540} y={0} width={540} height={1920} fill="#5a8ae8" />
        <LawPage x={280} y={820} s={0.85} rot={-4} dust={k >= 0 ? 0.3 : 1} />
        <SourceBook x={800} y={lerp(1400, 820, easeOutBack(clamp01(s / 0.6), 1.4))} s={0.95} rot={3} />
        <rect x={528} y={300} width={24} height={980 * seam} rx={12} fill={RED} />
        <Glow x={540} y={760} r={260} color={RED} opacity={0.5 * seam} />
        {k >= 0 && <path d={`M120 ${700} L${lerp(120, 440, clamp01(k / 0.4))} ${700}`} stroke={RED} strokeWidth={14} strokeLinecap="round" />}
        {k >= 0 && <Pen x={lerp(120, 440, clamp01(k / 0.4))} y={700} s={0.9} rot={35} />}
        {captain(540, 1450, 0.95, move(s, 0.3, 'stand', 'point'), s > 0.3 ? 'determined' : 'thinking', 0.4)}
        <Word x={280} y={500} t="Answer" size={60} c="#7a4a10" />
        <Word x={800} y={500} t="Source" size={60} c="#ffffff" />
      </g>);
    }
    // ------------------------------------------------------------------ s8 her red pen ticks each band
    case 'pen-ticks': {
      const p = page();
      const tk = Math.max(0, since('s8-tick'));
      const band = Math.min(2, Math.floor(p.ticks));
      const sc = 1.4;
      const tx = 668, ty = 860 - 126 + band * 120 - Math.abs(Math.sin(tk * 9)) * 24;
      const gx = tx - 60, gy = ty - 104;
      return svg(<g>
        <rect x={0} y={0} width={1080} height={1920} fill="#8a5a3a" />
        <rect x={0} y={0} width={1080} height={1920} fill="#ffffff" opacity={0.06} />
        <DraftPage x={500} y={860} s={1.0} {...p} frame={frame} />
        {mirror(gx + 242 * sc, person(STAFF, gx + 242 * sc, gy + 327 * sc, sc, {pose: 'point'}, tk > 0.2 ? 'determined' : 'thinking', 0.4, 4))}
        <Pen x={tx} y={ty} s={0.7} rot={-30} />
        <Mug x={150} y={1260} s={0.8} frame={frame} />
      </g>);
    }
    // ------------------------------------------------------------------ s8 from above: the stamp lands, DRAFT flips to VERIFIED
    case 'stamp-top': {
      const p = page();
      const st = since('s8-stamp');
      const drop = st < 0 ? 0 : clamp01(st / 0.25);
      const lift = st < 0.35 ? 0 : clamp01((st - 0.35) / 0.4);
      const sy = lerp(760, 1010, drop) - lift * 240;
      const sc = 1.4;
      return svg(<g>
        <rect x={0} y={0} width={1080} height={1920} fill="#8a5a3a" />
        <DraftPage x={540} y={860} s={1.2} {...p} frame={frame} />
        <g transform={`translate(640 ${sy}) scale(${1 + (1 - drop) * 0.2})`}>
          <ellipse cx={0} cy={80} rx={150} ry={40} fill="#1fa36a" opacity={0.4} />
          <rect x={-130} y={-40} width={260} height={110} rx={30} fill="#1fa36a" stroke={line('#1fa36a')} strokeWidth={7} />
          <rect x={-40} y={-200} width={80} height={170} rx={30} fill="#7a4a2a" stroke={line('#7a4a2a')} strokeWidth={6} />
          <circle cx={0} cy={-210} r={60} fill="#9a6a4a" stroke={line('#9a6a4a')} strokeWidth={6} />
        </g>
        {mirror(640 + 242 * sc, person(STAFF, 640 + 242 * sc, sy - 210 + 327 * sc, sc, {pose: 'point'}, st > 0.3 ? 'proud' : 'determined', 0.4, 4))}
        <Burst x={640} y={1080} p={(st - 0.25) / 0.6} color="#1fbf7a" />
      </g>);
    }
    // ------------------------------------------------------------------ s9 the captain hands the verified page back, she folds it
    case 'handoff': {
      const h = since('s9-hand');
      const p = page();
      const held = <DraftPage x={0} y={-40} s={0.42} {...p} frame={frame} />;
      const pass = clamp01((h - 0.5) / 0.5);
      const nod = h > 1.0 ? Math.sin((h - 1.0) * 9) * 6 * Math.max(0, 1 - (h - 1.0) / 1.2) : 0;
      const push = ease(t / 3);
      return svg(<g transform={`translate(540 900) scale(${1 + push * 0.12}) translate(-540 -900)`}>
        <Office frame={frame} win={{x: 360, y: 170, w: 640, h: 560}} storm={0.45} />
        <g transform={`translate(0 ${nod})`}>{captain(330, FEET - 260, 1.15, h < 1.0 ? {pose: 'reach', holding: h < 0.5 ? held : undefined} : move(h, 1.0, 'reach', 'hips'), 'happy', 0.6)}</g>
        <Desk y={DESK + 30} c="#7a4e32" />
        {h >= 0.5 && h < 1.0 && <DraftPage x={lerp(340, 640, pass)} y={lerp(1000, 1060, pass) - Math.sin(pass * Math.PI) * 80} s={0.5} rot={lerp(-8, 6, pass)} {...p} frame={frame} />}
        {person(STAFF, 760, FEET + 260, 1.85, h < 0.8 ? {pose: 'stand'} : {pose: 'reach', fromPose: 'stand', poseBlend: clamp01((h - 0.8) / 0.3), holding: h >= 1.0 ? held : undefined},
          h > 1.0 ? 'proud' : 'happy', -0.5, 4)}
      </g>);
    }
    // ------------------------------------------------------------------ s9 close: her hands fold the verified page into a plane
    case 'fold-close': {
      const p = page();
      const f = clamp01(t / 1.3);
      const k1 = clamp01(f * 2), k2 = clamp01(f * 2 - 1);
      return svg(<g>
        <rect x={0} y={0} width={1080} height={1920} fill="#8a5a3a" />
        <Glow x={540} y={800} r={600} color="#fff1c4" opacity={0.4} />
        {f < 0.98
          ? <g transform={`translate(540 860) scale(${lerp(1.2, 0.9, f)} 1) rotate(${k2 * 8})`}>
              <DraftPage x={0} y={0} s={1} {...p} frame={frame} />
              <path d={`M-200 -260 L0 ${-260 + k1 * 300} L-200 ${-260 + k1 * 300} Z`} fill="#efe3c8" stroke={line(PAPER)} strokeWidth={6} opacity={k1} />
              <path d={`M200 -260 L0 ${-260 + k2 * 300} L200 ${-260 + k2 * 300} Z`} fill="#efe3c8" stroke={line(PAPER)} strokeWidth={6} opacity={k2} />
            </g>
          : <Plane x={540} y={860} s={2.6} rot={-12} />}
        <HandArm x={300} y={980} skin={STAFF.skin as string} sleeve="#2f8f6f" s={0.6} from={[-120, 1500]} />
        <HandArm x={760} y={980} skin={STAFF.skin as string} sleeve="#2f8f6f" s={0.6} from={[1200, 1500]} />
        <Burst x={540} y={860} p={(t - 1.3) / 0.6} color="#1fbf7a" />
      </g>);
    }
    // ------------------------------------------------------------------ s9 the plane flies out the window under a clearing sky
    case 'plane-out': {
      const pl = since('s9-plane');
      const p = page();
      const launch = 1.0;
      const fly = ease(clamp01((pl - launch) / 1.4));
      const px = lerp(560, 860, fly), py = lerp(1000, 330, fly) - Math.sin(fly * Math.PI) * 80;
      const checking = pl < launch;
      return svg(<g>
        <Office frame={frame} win={{x: 120, y: 150, w: 840, h: 820}} storm={lerp(0.6, 0.1, after(pl, 2))} clock={false} />
        <Glow x={800} y={300} r={420} color="#fff1c4" opacity={0.5 * after(pl - 0.8, 1.2)} />
        {captain(820, FEET - 40, 1.25, {pose: 'hips'}, 'happy', -0.4)}
        {person(STAFF, 420, FEET + 280, 1.9, checking ? {pose: 'hold', holding: <DraftPage x={0} y={20} s={0.45} {...p} frame={frame} />}
          : move(pl, launch, 'hold', 'wave'), checking ? 'thinking' : 'happy', 0.4, 4)}
        {checking && <g>
          <Pen x={540 + Math.sin(pl * 14) * 24} y={1610} s={0.7} rot={-25} />
          <Burst x={540} y={1600} p={(pl - 0.5) / 0.5} color="#1fbf7a" />
        </g>}
        {!checking && <Plane x={px} y={py} s={lerp(1.8, 0.6, fly)} rot={lerp(-20, -30, fly)} />}
        {!checking && Array.from({length: 6}, (_, i) => {
          const f2 = Math.max(0, fly - i * 0.05);
          return <circle key={i} cx={lerp(560, 860, f2)} cy={lerp(1000, 330, f2) - Math.sin(f2 * Math.PI) * 80} r={8 - i} fill="#ffffff" opacity={0.5 - i * 0.07} />;
        })}
      </g>);
    }
    default: {
      return svg(<g>
        <Office frame={frame} />
        <GovAI x={540} y={900} s={1.1} frame={frame} mood={'happy' as GovMood} />
        <CrossTimbersView frame={frame} x={0} y={0} w={0} h={0} />
      </g>);
    }
  }
};

export {pop, PAPER};
