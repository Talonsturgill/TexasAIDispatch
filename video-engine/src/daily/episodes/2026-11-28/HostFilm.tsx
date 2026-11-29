import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {FilmRenderProps} from '../../../modern/types';
import {actionWindows, type DirectedScene} from '../../../lib/direction';
import {Figure, castV2, figureHands, type FigureEmotion, type FigurePose, type FigureProps} from '../../../look/Figure';
import {Burst, ContactShadow, Glow, clamp01, ease, easeOutBack, lerp} from '../../../look/Kit';
import {line, shade} from '../../../look/color';
import {FONT} from '../../../lib/type';
import {
  Apron, Bill, BillStack, Bubble, CHILI, Clock, CREAM, DeskPhone, Flame, GLOWC, GOLD, Haniya, Hook, Ink, LitBox, Pass, Phone, Pot,
  Printer, QRStand, Room, SCREEN, Table, TEAL, TipJar, Word, after, pop, BackWalker,
} from './parts';

/**
 * ai-host-1128 (November 28th, 2026): "The host he built". At Wok and Karahi, a family restaurant in Spring (Harris
 * County), the only server walked off the job, and the owner, a former Google software engineer, built an AI host called
 * Haniya. It seats guests from a tablet, takes orders at the table in seven languages, takes payment first, answers late
 * catering calls, and the tips now go to the kitchen. A customer and a professor say it is not for everyone. Every fact
 * is in claims.json.
 *
 * Hero: Haniya, the tablet with a face. Throughline: the tip jar, nearly empty on the abandoned stand, stranded where
 * the host desk was, sliding down the pass, full in the chef's hands. Every person is illustrative from the v2 cast. No
 * real person's likeness, no sign or logo, and the dining room is not drawn as documentary.
 */
const OWNER: Partial<FigureProps> = {...castV2('owner')};
const CHEF: Partial<FigureProps> = {...castV2('hand'), hat: 'scrubcap', hatColor: '#f4f4ef', top: 'apron', shirt: '#f4f4ef', trim: '#2a2346',
  pants: '#3a3550'};
const SERVER: Partial<FigureProps> = {skin: '#c98a5a', hair: 'long', hairColor: '#20140e', top: 'tee', shirt: '#2a2346', pants: '#2a2346'};
const PARENT: Partial<FigureProps> = {...castV2('teacher')};
const GIRL: Partial<FigureProps> = {skin: '#9a6440', hair: 'curly', hairColor: '#20140e', top: 'tee', shirt: GOLD, pants: '#5a4fb0'};
const GUEST: Partial<FigureProps> = {...castV2('coder'), skin: '#e8b48a', hairColor: '#20140e'};
const MOM: Partial<FigureProps> = {...castV2('resident'), skin: '#e8b48a'};
const MAN: Partial<FigureProps> = {...castV2('trucker')};

const move = (t: number, at: number, before: FigurePose, after2: FigurePose) => (
  t < at ? {pose: before} : {pose: after2, fromPose: before, poseBlend: clamp01((t - at) / 0.35)}
);

export const HostFilm: React.FC<FilmRenderProps> = ({board, shot, time_s, shot_s}) => {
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
  /** the kitchen behind the pass: chili wall, white subway tile, a small window onto the pines */
  const kitchen = (floor = 1700) => <Room frame={frame} win={{x: 700, y: 160, w: 300, h: 300}} floor={floor} wall="#c4553a" />;
  /** a counter front at y, warm wood with a steel top */
  const counter = (y: number, x0 = -240, x1 = 1320) => (
    <g>
      <rect x={x0} y={y} width={x1 - x0} height={2160 - y} fill={shade('#9a5a34', 0.15)} />
      {Array.from({length: 12}, (_, i) => <rect key={i} x={x0 + 30 + i * 140} y={y + 60} width={110} height={500} rx={24} fill={shade('#9a5a34', 0.25)} />)}
      <rect x={x0} y={y - 30} width={x1 - x0} height={44} rx={18} fill="#c9cfe0" stroke={line('#c9cfe0')} strokeWidth={6} />
      <rect x={x0} y={y - 24} width={x1 - x0} height={10} fill="#ffffff" opacity={0.5} />
    </g>
  );

  switch (shot.view) {
    // ------------------------------------------------------------------ s1 the apron, the door
    case 'apron-door': {
      const a = since('s1-apron');
      const fall = clamp01((a - 0.5) / 1.6);
      const door = 0.35 + 0.65 * Math.sin(clamp01(a / 2.6) * Math.PI);
      const walk = clamp01(a / 4.2);
      return svg(<g>
        <Room frame={frame} win={{x: 600, y: 240, w: 420, h: 520}} floor={1400} />
        {/* the glass door on the right, swinging open, the street and the pines behind it */}
        <rect x={640} y={360} width={420} height={1060} rx={30} fill="#3a2a2a" />
        <rect x={660} y={380} width={380} height={1020} rx={22} fill="#bfe3f2" />
        <rect x={660} y={1000} width={380} height={400} fill="#9a9aa8" />
        <g transform={`translate(660 380) scale(${1 - door * 0.6} 1)`}>
          <rect x={0} y={0} width={380} height={1020} rx={22} fill="#e8f6ff" opacity={0.35} stroke="#f4e2c4" strokeWidth={14} />
        </g>
        {/* the hook on the left wall, the apron sliding off it */}
        <Hook x={260} y={700} />
        <Apron x={240} y={725} s={1.1} fall={fall * 0.45} swing={1 - fall} frame={frame} />
        <Burst x={360} y={1200} p={(a - 0.6) / 0.6} color={CHILI} />
        {/* the abandoned stand with the tip jar, small, at the back */}
        <rect x={480} y={1220} width={200} height={220} rx={26} fill={shade('#9a5a34', 0.1)} stroke={line('#9a5a34')} strokeWidth={6} />
        <TipJar x={580} y={1110} s={0.5} fill={0.08} label="TIPS" frame={frame} />
        <BackWalker x={lerp(720, 860, walk)} y={lerp(1560, 1420, walk)} s={lerp(1.45, 1.15, walk)} walk={t} />
        {person(OWNER, 260, 1900, 2.2, move(a, 0.5, 'hold', 'shrug'), a > 0.5 ? 'surprised' : 'neutral', 0.7, 4)}
      </g>);
    }
    // ------------------------------------------------------------------ s1 / s11 the phone on the empty stand
    case 'stand-phone': {
      const night = shot.scene_id === 's11';
      const r = since(night ? 's11-nobody' : 's1-ring');
      const ring = night ? clamp01(1 - r / 1.4) : clamp01(r * 3);
      return svg(<g>
        <Room frame={frame} win={{x: 620, y: 200, w: 400, h: 420}} floor={1500} night={night ? 1 : 0} />
        {counter(1180)}
        <DeskPhone x={400} y={1100} s={2.3} ring={ring} frame={frame} />
        <TipJar x={850} y={960} s={1.15} fill={0.08} label="TIPS" frame={frame} />
        {night && <g opacity={clamp01(1 - r / 1.2)}>
          <rect x={250} y={600} width={340} height={200} rx={40} fill="#8a90c8" opacity={0.5} stroke="#c9cdf2" strokeWidth={6} strokeDasharray="20 14" />
          <Word x={420} y={720} t="no answer" size={52} c="#e6e8ff" />
        </g>}
        {night && r > 0.6 && <Word x={420} y={560} t="..." size={90} c="#c9cdf2" op={after(r - 0.6, 0.4)} />}
      </g>);
    }
    // ------------------------------------------------------------------ s2 the three kitchens on the pass
    case 'dish-pass': {
      const d = since('s2-dishes');
      return svg(<g>
        <rect x={-240} y={-240} width={1560} height={2400} fill="#d9643f" />
        <rect x={-240} y={900} width={1560} height={300} fill={shade(TEAL, 0.1)} />
        {person(CHEF, 540, 1300, 1.5, {pose: 'cheer'}, 'happy', 0, 6)}
        <Pass y={1200} frame={frame} lamp={false} />
        <Pot x={220} y={1150} s={1.1} kind="wok" frame={frame} p={pop(d, 0.5)} />
        <Pot x={560} y={1150} s={1.1} kind="karahi" frame={frame} p={pop(d - 0.6, 0.5)} />
        <Pot x={880} y={1150} s={1.0} kind="basket" frame={frame} p={pop(d - 1.2, 0.5)} />
        <Burst x={220} y={1050} p={d / 0.6} color={GOLD} />
        <Burst x={560} y={1050} p={(d - 0.6) / 0.6} color={GOLD} />
        <Burst x={880} y={1050} p={(d - 1.2) / 0.6} color={GOLD} />
      </g>);
    }
    // ------------------------------------------------------------------ s2 the owner at the counter, the laptop
    case 'owner-counter': {
      const e = since('s2-engineer');
      const lap = pop(e, 0.6);
      return svg(<g>
        <Room frame={frame} win={{x: 80, y: 220, w: 420, h: 480}} floor={1500} />
        {person(OWNER, 330, 1620, 1.6, e > 0 ? move(e, 0, 'wave', 'reach') : move(since('s2-owner'), 0, 'hips', 'wave'), e > 0 ? 'determined' : 'happy', 0, 4)}
        <Burst x={420} y={900} p={since('s2-owner') / 0.6} color={GOLD} />
        {counter(1260)}
        <g transform={`translate(${lerp(1300, 720, lap)} 1180) scale(1.55)`}>
          <rect x={-170} y={-20} width={340} height={30} rx={14} fill="#9aa3c8" stroke={line('#9aa3c8')} strokeWidth={5} />
          <g transform={`rotate(${lerp(90, 0, lap)} 0 -20)`}>
            <rect x={-150} y={-230} width={300} height={210} rx={22} fill="#3a3360" stroke={line('#3a3360')} strokeWidth={6} />
            <rect x={-130} y={-212} width={260} height={174} rx={14} fill={SCREEN} />
            {Array.from({length: 6}, (_, i) => <rect key={i} x={-110 + (i % 2) * 20} y={-196 + i * 26} width={90 + ((i * 37) % 110)} height={12} rx={6}
              fill={i % 3 === 0 ? GLOWC : '#c9b8ff'} opacity={after(e - 0.3 - i * 0.1, 0.3)} />)}
          </g>
        </g>
        <Burst x={760} y={1080} p={(e - 0.2) / 0.6} color={GLOWC} />
      </g>);
    }
    // ------------------------------------------------------------------ s4 pacing under the clock
    case 'pacing-clock': {
      const c = since('s4-clock');
      const x = 540 + Math.sin(t * 1.6) * 260;
      return svg(<g>
        <Room frame={frame} win={{x: 640, y: 260, w: 380, h: 420}} floor={1420} dark={0.1} />
        <Clock x={540} y={700} r={260} turns={c * 1.8} />
        {[0, 1, 2].map((k) => <rect key={k} x={150 + k * 300} y={1180} width={200} height={240} rx={30} fill={shade('#9a5a34', 0.2)} />)}
        {person(OWNER, x, 1640, 1.25, {pose: 'hold', walk: t}, 'worried', Math.cos(t * 1.6) > 0 ? 0.7 : -0.7, 4,
          {holding: <g><rect x={-34} y={-120} width={68} height={120} rx={16} fill="#2a2346" stroke={line('#2a2346')} strokeWidth={5} />
            <rect x={-26} y={-110} width={52} height={90} rx={10} fill={frame % 20 < 10 ? GOLD : '#5a4fb0'} /></g>})}
        {[0, 1].map((k) => <path key={k} d={`M${x + 70 + k * 24} ${1250 - k * 10} q16 24 0 48`} stroke={GOLD} strokeWidth={8} fill="none" strokeLinecap="round"
          opacity={0.5 + 0.5 * Math.sin(frame / 3 + k)} />)}
      </g>);
    }
    // ------------------------------------------------------------------ s4 the shift board
    case 'shift-board': {
      const b = since('s4-board');
      const strike = clamp01((b - 0.3) / 0.5);
      return svg(<g>
        <rect x={-240} y={-240} width={1560} height={2400} fill="#c4553a" />
        <Glow x={540} y={760} r={700} color="#ffd79a" opacity={0.3} />
        <LitBox x={130} y={360} w={820} h={880} r={50} c="#fffaf0" />
        <Ink x={200} y={480} t="SHIFTS" size={64} c={CHILI} weight={900} />
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d, i) => (
          <g key={d}>
            <Ink x={200} y={600 + i * 120} t={d} size={46} c="#5a5470" />
            <rect x={360} y={560 + i * 120} width={500} height={60} rx={20} fill={i === 2 ? '#ffe2a8' : '#efe8f6'} />
            {i === 2 && <Ink x={390} y={604} t="SERVER" size={42} c="#2a2346" />}
          </g>
        ))}
        <path d={`M370 ${590} L${lerp(370, 850, strike)} ${590 + strike * 10}`} stroke={CHILI} strokeWidth={18} strokeLinecap="round" />
        {[1, 3, 4].map((i) => <Word key={i} x={610} y={604 + i * 120} t="?" size={52} c="#b9b0d6" op={after(b - 0.6 - i * 0.1, 0.3)} />)}
        {person(OWNER, 900, 2100, 2.6, move(b, 0.4, 'think', 'shrug'), b > 0.4 ? 'worried' : 'thinking', -0.7, 4)}
      </g>);
    }
    // ------------------------------------------------------------------ s3 coding at night
    case 'night-code': {
      const c = since('s3-code');
      const tap = (k: number) => Math.max(0, Math.sin(t * 14 + k * 1.9)) * 18;
      return svg(<g>
        <rect x={-240} y={-240} width={1560} height={2400} fill="#1c2257" />
        <Glow x={540} y={700} r={700} color={GLOWC} opacity={0.25} />
        {/* the laptop screen, big, code scrolling */}
        <rect x={110} y={240} width={860} height={600} rx={50} fill="#3a3360" stroke={line('#3a3360')} strokeWidth={8} />
        <rect x={150} y={280} width={780} height={520} rx={30} fill={SCREEN} />
        {Array.from({length: 11}, (_, i) => <rect key={i} x={190 + (i % 3) * 40} y={310 + i * 44} width={160 + (((i + Math.floor(t * 5)) * 53) % 420)} height={22} rx={11}
          fill={i % 3 === 0 ? GLOWC : i % 3 === 1 ? '#c9b8ff' : GOLD} opacity={0.9} />)}
        <g transform={`translate(800 ${640 - Math.sin(t * 2) * 10}) scale(0.5)`} opacity={clamp01(t / 3)}><Haniya x={0} y={0} s={1} frame={frame} mood="sleep" awake={clamp01(t / 4)} /></g>
        {/* the keyboard and two hands typing, sleeves from the bottom of the frame */}
        <path d="M60 860 L1020 860 L1100 1120 L-20 1120 Z" fill="#9aa3c8" stroke={line('#9aa3c8')} strokeWidth={8} strokeLinejoin="round" />
        {Array.from({length: 30}, (_, i) => <rect key={i} x={80 + (i % 10) * 92 + Math.floor(i / 10) * 14} y={890 + Math.floor(i / 10) * 64} width={78} height={50} rx={12} fill="#6e7698" />)}
        {[[330, 0], [720, 1]].map(([hx, k]) => (
          <g key={k}>
            <path d={`M${hx + (k ? 200 : -200)} 1920 Q${hx + (k ? 80 : -80)} 1400 ${hx} ${1010 - tap(k)}`} stroke="#3b6fd1" strokeWidth={150} fill="none" strokeLinecap="round" />
            <ellipse cx={hx} cy={990 - tap(k)} rx={80} ry={56} fill="#e0a97e" stroke={line('#e0a97e')} strokeWidth={6} />
            {[0, 1, 2, 3].map((f) => <rect key={f} x={hx - 70 + f * 36} y={930 - tap(k) - (f === 1 ? tap(k + 2) : 0)} width={28} height={70} rx={14} fill="#e0a97e" stroke={line('#e0a97e')} strokeWidth={5} />)}
          </g>
        ))}
        <Burst x={800} y={640} p={c / 0.6} color={GLOWC} />
      </g>);
    }
    // ------------------------------------------------------------------ s3 Haniya wakes
    case 'haniya-wake': {
      const w = since('s3-wake');
      const on = clamp01(w / 0.5);
      return svg(<g>
        <rect x={-240} y={-240} width={1560} height={2400} fill="#1c2257" />
        <Glow x={540} y={900} r={800} color={GLOWC} opacity={0.15 + 0.3 * on} />
        <Haniya x={540} y={880} s={2.1 + pop(w, 0.6) * 0.15} frame={frame} awake={on} mood={on > 0.6 ? 'beam' : 'sleep'} talk={w > 0.8 ? 0.6 : 0} />
        <Burst x={540} y={880} p={(w - 0.1) / 0.7} color={GLOWC} />
        <Word x={540} y={1230} t="Haniya" size={84} c="#e8fff8" op={after(w - 0.3, 0.4)} />
        {person(OWNER, 860, 2150, 2.4, move(w, 0.2, 'reach', 'cheer'), w > 0.2 ? 'excited' : 'thinking', -0.7, 4)}
      </g>);
    }
    // ------------------------------------------------------------------ s5 the day counter
    case 'day-counter': {
      const s = since('s5-spin');
      const p = clamp01(s / 2.6);
      const sky = p < 0.5 ? lerp(0, 1, p * 2) : lerp(1, 0, (p - 0.5) * 2);
      return svg(<g>
        <Room frame={frame} win={{x: 140, y: 140, w: 800, h: 420}} floor={1520} night={sky > 0.5 ? 1 : 0} />
        <g transform="translate(540 860)">
          <LitBox x={-260} y={-150} w={520} h={300} r={60} c="#2a2346" />
          <text x={0} y={60} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={170} fill={GOLD}>{24}</text>
          <text x={0} y={128} textAnchor="middle" fontFamily={FONT.body} fontWeight={800} fontSize={44} fill="#e8e2ff">HOURS</text>
        </g>
        <Burst x={540} y={860} p={(s - 2.6) / 0.6} color={GOLD} />
        <Clock x={860} y={640} r={70} turns={p * 24} />
        {person(OWNER, 190, 1900, 1.9, {pose: 'point'}, 'proud', 0.7, 4)}
      </g>);
    }
    // ------------------------------------------------------------------ s5 QR stands pop on every table, overhead
    case 'tables-overhead': {
      const q = since('s5-codes');
      const tables = [[260, 700], [800, 700], [260, 1200], [800, 1200], [530, 950]];
      return svg(<g>
        <rect x={-240} y={-240} width={1560} height={2400} fill="#c98f5a" />
        {Array.from({length: 12}, (_, i) => <rect key={i} x={-240 + i * 140} y={-240} width={6} height={2400} fill="#a86f45" opacity={0.5} />)}
        {tables.map(([x, y], i) => (
          <g key={i}>
            <ContactShadow x={x + 20} y={y + 130} w={300} opacity={0.4} />
            {[0, 1, 2, 3].map((k) => <circle key={k} cx={x + Math.cos(k * Math.PI / 2 + 0.4) * 170} cy={y + Math.sin(k * Math.PI / 2 + 0.4) * 170} r={44}
              fill={shade('#9a5a34', 0.1)} stroke={line('#9a5a34')} strokeWidth={5} />)}
            <circle cx={x} cy={y} r={130} fill={CREAM} stroke={line(CREAM)} strokeWidth={7} />
            <g transform={`translate(${x} ${y + 60})`}><QRStand x={0} y={0} s={0.9} p={pop(q - i * 0.35, 0.45)} seed={i + 1} /></g>
            <Burst x={x} y={y} p={(q - i * 0.35) / 0.5} color={GOLD} n={8} />
          </g>
        ))}
        {person(OWNER, 1000, 1780, 1.8, {pose: 'point'}, 'proud', -0.8, 4)}
      </g>);
    }
    // ------------------------------------------------------------------ s6 the family walks in
    case 'front-door': {
      const w = since('s6-walkin');
      const x = lerp(160, 520, ease(clamp01(w / 3.2)));
      return svg(<g>
        <Room frame={frame} win={{x: 80, y: 240, w: 420, h: 520}} floor={1440} />
        {/* where the stand used to be: a pale square on the floor and the stranded tip jar on a ledge */}
        <rect x={640} y={1460} width={280} height={60} rx={20} fill="#e2b48a" opacity={0.6} />
        <rect x={700} y={1180} width={260} height={30} rx={12} fill={shade('#9a5a34', 0.1)} stroke={line('#9a5a34')} strokeWidth={5} />
        <TipJar x={830} y={1090} s={0.55} fill={0.1} label="TIPS" frame={frame} />
        <Haniya x={960} y={900} s={0.55} frame={frame} mood="happy" stand={1} />
        {person(GIRL, x + 280, 1540, 1.25, {pose: 'stand', walk: w < 3.2 ? t + 0.3 : undefined}, 'excited', 0.6, 8)}
        {person(PARENT, x, 1820, 2.0, {pose: 'wave', walk: w < 3.2 ? t : undefined}, 'happy', 0.6, 5)}
      </g>);
    }
    // ------------------------------------------------------------------ s6 the tablet asks how many
    case 'haniya-pedestal': {
      const p = since('s6-tap');
      const tap = pop(p, 0.3);
      const screen = (
        <g>
          <text x={0} y={-6} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={26} fill="#ffffff">How many?</text>
          {[1, 2, 3, 4].map((n, i) => <g key={n}><rect x={-118 + i * 60} y={6} width={50} height={22} rx={11} fill={i === 3 && tap > 0.5 ? GOLD : '#5a4fb0'} /></g>)}
        </g>
      );
      return svg(<g>
        <Room frame={frame} win={{x: 620, y: 220, w: 400, h: 420}} floor={1600} />
        <Haniya x={560} y={820} s={1.6} frame={frame} mood={tap > 0.5 ? 'beam' : 'happy'} talk={p < 0 ? 0.6 : 0} stand={1}>{screen}</Haniya>
        <Burst x={660} y={920} p={p / 0.5} color={GOLD} />
        {person(GIRL, 220, 1880, 2.1, move(p, -0.2, 'stand', 'reach'), p > 0 ? 'excited' : 'happy', 0.8, 8)}
      </g>);
    }
    // ------------------------------------------------------------------ s6 the arrow runs to the table, floor level
    case 'arrow-floor': {
      const a = since('s6-arrow');
      const run = ease(clamp01(a / 0.9));
      return svg(<g>
        <Room frame={frame} win={{x: 340, y: 200, w: 400, h: 380}} floor={1000} />
        <Table x={620} y={1150} s={1.1} />
        <path d={`M40 1820 Q300 1500 ${lerp(40, 600, run)} ${lerp(1820, 1300, run)}`} stroke={GLOWC} strokeWidth={34} fill="none" strokeLinecap="round" opacity={0.85} />
        {run > 0.95 && <path d="M560 1270 L620 1300 L570 1340" stroke={GLOWC} strokeWidth={30} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
        <Burst x={620} y={1200} p={(a - 0.8) / 0.6} color={GLOWC} />
        {person(PARENT, 180, 2100, 2.4, {pose: 'point'}, 'happy', 0.8, 5)}
        {person(GIRL, 400, 2050, 1.5, {pose: 'cheer'}, 'excited', 0.8, 8)}
      </g>);
    }
    // ------------------------------------------------------------------ s7 / s8 the phone scans the code
    case 'phone-scan':
    case 'pay-shoulder': {
      const pay = shot.view === 'pay-shoulder';
      const sc = since('s7-scan');
      const pp = since('s8-pay');
      const face = pop(sc - 0.4, 0.5);
      const ok = pop(pp - 0.2, 0.4);
      const screen = (
        <g>
          <rect x={0} y={0} width={300} height={560} fill={SCREEN} />
          {!pay && face <= 0.05 && <g transform="translate(70 180)">{Array.from({length: 25}, (_, i) => ((i * 7 + 13) % 5) < 3 && <rect key={i} x={(i % 5) * 32} y={Math.floor(i / 5) * 32} width={28} height={28} rx={4} fill="#ffffff" />)}</g>}
          {!pay && face > 0.05 && <g transform={`translate(150 230) scale(${0.6 * face})`}><Haniya x={0} y={0} s={1} frame={frame} mood="beam" talk={0.5} /></g>}
          {pay && <g>
            <Ink x={150} y={120} t="Your order" size={30} c="#e8e2ff" anchor="middle" />
            <rect x={40} y={170} width={220} height={20} rx={10} fill="#5a4fb0" /><rect x={40} y={210} width={160} height={20} rx={10} fill="#5a4fb0" />
            <rect x={50} y={400} width={200} height={84} rx={42} fill={ok > 0.5 ? '#2fbf71' : GOLD} />
            <text x={150} y={455} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={36} fill="#ffffff">{ok > 0.5 ? 'PAID' : 'PAY'}</text>
          </g>}
        </g>
      );
      return svg(<g>
        <Room frame={frame} win={{x: 80, y: 200, w: 380, h: 380}} floor={1300} />
        {pay && <g><rect x={500} y={560} width={560} height={300} rx={30} fill="#5a5470" /><Glow x={780} y={640} r={260} color="#ff9a3c" opacity={0.4} />
          {person(CHEF, 780, 1000, 0.9, {pose: 'hold'}, 'neutral', -0.3, 6)}</g>}
        {!pay && <g><Table x={820} y={1420} s={1.0} /><QRStand x={820} y={1420} s={0.9} p={1} seed={3} />
          <path d="M720 860 L780 1290 L880 1290 Z" fill={GLOWC} opacity={face > 0 ? 0.1 : 0.3 + 0.15 * Math.sin(frame / 3)} /></g>}
        
        {(() => { const H = figureHands('point'); const gx = pay ? 300 : 300, gy = 1960, gs = 2.3;
          const hx = gx + gs * H.r.x, hy = gy + gs * H.r.y;
          return <g>{person(GUEST, gx, gy, gs, {pose: 'point'}, pay ? (ok > 0 ? 'happy' : 'thinking') : (face > 0 ? 'happy' : 'thinking'), 0, 2)}
            <Phone x={hx + 30} y={hy - 150} s={0.5} rot={pay ? -6 : 14}>{screen}</Phone>
            <ellipse cx={hx + 10} cy={hy} rx={46} ry={38} fill="#e8b48a" stroke={line('#e8b48a')} strokeWidth={6} />
            {pay && <circle cx={hx + 40 + Math.sin(t * 8) * 4} cy={hy - 70 + Math.abs(Math.sin(t * 5)) * 30} r={20} fill="#e8b48a" stroke={line('#e8b48a')} strokeWidth={5} />}</g>; })()}
        {pay && <Burst x={760} y={700} p={(pp - 0.2) / 0.6} color="#2fbf71" />}
        {pay && ok > 0.5 && <path d={`M820 ${620 - after(pp - 0.4, 0.4) * 200} l40 40 l80 -90`} stroke="#2fbf71" strokeWidth={26} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
        {!pay && <Burst x={760} y={760} p={(sc - 0.4) / 0.6} color={GLOWC} />}
      </g>);
    }
    // ------------------------------------------------------------------ s7 seven languages fan out
    case 'language-fan': {
      const f = since('s7-fan');
      const langs = ['English', 'Spanish', 'Urdu', 'Hindi', 'Gujarati', 'Punjabi', 'Arabic'];
      const cols = ['#ffffff', '#ffe2a8', '#c9f2e6', '#ffd0d8', '#e1d8ff', '#d6f0ff', '#fff0c8'];
      return svg(<g>
        <rect x={-240} y={-240} width={1560} height={2400} fill="#c4553a" />
        <Glow x={540} y={1300} r={800} color={GLOWC} opacity={0.25} />
        <Phone x={540} y={1180} s={0.62}>
          <rect x={0} y={0} width={300} height={560} fill={SCREEN} />
          <g transform="translate(150 230) scale(0.85)"><Haniya x={0} y={0} s={1} frame={frame} mood="beam" talk={0.7} /></g>
        </Phone>
        <Burst x={540} y={640} p={since('s7-pick') / 0.6} color={GOLD} />
        {langs.map((l, i) => {
          const pk = since('s7-pick');
          const chosen = i === 2;
          const pick = after(pk, 0.5);
          const p = pop(f - i * 0.28, 0.45, 1.4) * (chosen ? 1 : 1 - 0.45 * pick);
          const ang = -66 + i * 22;
          const r = 520;
          const bx = 540 + Math.sin(ang * Math.PI / 180) * r * 0.78 * p, by = 1000 - Math.cos(ang * Math.PI / 180) * r * p;
          return <g key={l}>
            {chosen && pick > 0 && <Glow x={lerp(bx, 540, pick)} y={lerp(by, 640, pick)} r={260} color={GOLD} opacity={0.6 * pick} />}
            <Bubble x={chosen ? lerp(bx, 540, pick) : bx} y={chosen ? lerp(by, 640, pick) : by} w={230} t={l} c={chosen && pick > 0.5 ? GOLD : cols[i]}
              s={(0.3 + 0.7 * p) * (chosen ? 1 + 0.5 * pop(pk, 0.5) : 1)} rot={ang * 0.25 * (chosen ? 1 - pick : 1)} op={clamp01(p * 2)} />
          </g>;
        })}
      </g>);
    }
    // ------------------------------------------------------------------ s8 the printer waits for payment
    case 'printer': {
      const k = since('s8-ticket');
      const feed = clamp01((k - 0.5) / 1.0);
      return svg(<g>
        {kitchen()}
        <Glow x={540} y={900} r={700} color="#ff9a3c" opacity={0.3} />
        <Pass y={1080} frame={frame} lamp={false} />
        <Printer x={540} y={960} s={1.3} p={feed} frame={frame} />
        {k < 0.5 && <Word x={540} y={700} t="waiting" size={60} c="#e8e2ff" op={0.6 + 0.4 * Math.sin(frame / 5)} />}
        <Burst x={540} y={600} p={(k - 0.5) / 0.6} color="#2fbf71" />
      </g>);
    }
    // ------------------------------------------------------------------ s9 the wok line
    case 'wok-line': {
      const r = since('s9-rail');
      const slide = ease(clamp01(r / 0.8));
      return svg(<g>
        <rect x={-240} y={-240} width={1560} height={2400} fill="#c4553a" />
        <rect x={-240} y={300} width={1560} height={60} rx={20} fill="#c9cfe0" />
        {[0, 1, 2].map((i) => <rect key={i} x={120 + i * 200} y={340} width={140} height={230} rx={12} fill="#ffffff" opacity={0.85} />)}
        <g transform={`translate(${lerp(1300, 760, slide)} 340)`}>
          <rect x={0} y={0} width={160} height={260} rx={12} fill="#ffffff" stroke={line('#ffffff')} strokeWidth={5} />
          <text x={80} y={60} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={30} fill="#2fbf71">PAID</text>
          {[0, 1, 2].map((k) => <rect key={k} x={24} y={100 + k * 40} width={110 - k * 20} height={14} rx={7} fill="#5a5470" />)}
        </g>
        <Burst x={840} y={460} p={(r - 0.7) / 0.6} color={GOLD} />
        <rect x={-240} y={1350} width={1560} height={900} fill="#3a3550" />
        <Flame x={600} y={1360} s={1.2} h={0.4 + 0.2 * Math.sin(frame / 4)} frame={frame} />
        <Pot x={600} y={1330} s={1.3} kind="wok" frame={frame} />
        {person(CHEF, 360, 1900, 2.3, move(r, 0.6, 'reach', 'point'), r > 0.6 ? 'happy' : 'thinking', 0.6, 6)}
      </g>);
    }
    // ------------------------------------------------------------------ s9 the chef tosses, the flame jumps
    case 'chef-close': {
      const f = since('s9-flame');
      const toss = Math.max(0, Math.sin(clamp01(f / 0.7) * Math.PI));
      return svg(<g>
        {kitchen()}
        <Glow x={640} y={1000} r={700} color="#ff9a3c" opacity={0.3 + 0.3 * toss} />
        <Flame x={540} y={1560} s={1.6} h={0.3 + toss} frame={frame} />
        {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={560 + k * 40} cy={1100 - toss * (200 + k * 40)} r={16} fill={k % 2 ? '#7cc48a' : '#f6efe0'} opacity={toss} />)}
        <Burst x={640} y={1100} p={f / 0.6} color={GOLD} />
        {person(CHEF, 520, 2060, 2.6, {pose: 'hold'}, f > 0.2 ? 'excited' : 'happy', 0, 6,
          {holding: <g transform={`translate(0 ${40 - toss * 50}) rotate(${-toss * 12})`}><Flame x={0} y={70} s={0.5} h={0.3 + toss} frame={frame} /><Pot x={0} y={20} s={0.75} kind="wok" frame={frame} /></g>})}
        <Word x={700} y={560} t="fresh" size={90} c="#fff1c8" op={after(f - 1.0, 0.4)} rot={-6} />
      </g>);
    }
    // ------------------------------------------------------------------ s10 the jar slides down the pass
    case 'pass-slide': {
      const s = since('s10-slide');
      const p = ease(clamp01(s / 1.6));
      return svg(<g>
        <rect x={-240} y={-240} width={1560} height={2400} fill="#d9643f" />
        <rect x={-240} y={500} width={1560} height={600} fill="#5a5470" />
        <Glow x={800} y={760} r={400} color="#ff9a3c" opacity={0.4} />
        {person(CHEF, 860, 1420, 1.6, move(s, 1.2, 'stand', 'reach'), p > 0.9 ? 'surprised' : 'neutral', -0.5, 6)}
        <Pass y={1150} frame={frame} lamp={false} />
        <TipJar x={lerp(120, 760, p)} y={1010} s={0.7} fill={0.12} label="TIPS" frame={frame} />
        {p < 0.95 && [0, 1, 2].map((k) => <path key={k} d={`M${lerp(120, 760, p) - 120 - k * 50} ${980 + k * 20} l-60 0`} stroke="#ffffff" strokeWidth={8} strokeLinecap="round" opacity={0.6} />)}
        {person(OWNER, 180, 1900, 2.1, {pose: 'point'}, 'proud', 0.7, 4)}
      </g>);
    }
    // ------------------------------------------------------------------ s10 / s14 the jar fills, the chef holds it
    case 'jar-close': {
      const end = shot.scene_id === 's14';
      const h = end ? since('s14-jar') : since('s10-hundred');
      const fill = end ? lerp(0.7, 1, clamp01(h / 1.2)) : lerp(0.12, 0.75, clamp01(h / 1.6));
      const n = end ? 100 : Math.round(100 * ease(clamp01(t / 0.45)));
      const lift = end && h > 0 ? easeOutBack(clamp01(h / 0.8), 1.4) : 0;
      return svg(<g>
        {kitchen()}
        <Glow x={540} y={900} r={700} color={GOLD} opacity={0.25} />
        {end && <Flame x={850} y={1300} s={1.2} h={0.5 + 0.4 * Math.sin(frame / 3)} frame={frame} />}
        {!end && Array.from({length: 8}, (_, i) => {
          const k = ((h * 1.4 + i / 8) % 1);
          return h > 0 && h < 2.4 ? <ellipse key={i} cx={480 + (i % 4) * 40} cy={lerp(300, 820, k)} rx={20} ry={11} fill={GOLD} stroke={line(GOLD)} strokeWidth={4} /> : null;
        })}
        {!end && <Pass y={1110} frame={frame} lamp={false} />}
        {!end && <TipJar x={660} y={900} s={1.3} fill={fill} label="KITCHEN" frame={frame} shine={clamp01(h)} />}
        {!end && <g><LitBox x={720} y={460} w={300} h={170} r={50} c={TEAL} />
          <Word x={870} y={570} t={`${n}%`} size={90} c="#fff6e6" /></g>}
        {end
          ? (h > 0 ? person(CHEF, 540, 2150, 2.6, {pose: 'cheer', fromPose: 'hold', poseBlend: clamp01(h / 0.35)}, 'proud', 0, 6)
            : person(CHEF, 540, 2150, 2.6, {pose: 'hold'}, 'happy', 0, 6, {holding: <TipJar x={0} y={-60} s={0.42} fill={fill} label="KITCHEN" frame={frame} />}))
          : person(CHEF, 260, 1500, 1.6, move(h, 0, 'stand', 'cheer'), h > 0 ? 'excited' : 'happy', 0.7, 6)}
        {end && h > 0 && (() => { const H = figureHands('cheer'); const jx = 540 + 2.6 * (H.l.x + H.r.x) / 2; const jy = 2150 + 2.6 * Math.min(H.l.y, H.r.y);
          return <TipJar x={jx} y={jy - 120 * lift} s={1.1} fill={fill} label="KITCHEN" frame={frame} shine={1} />; })()}
        <Burst x={540} y={700} p={(h - 0.1) / 0.6} color={GOLD} />
      </g>);
    }
    // ------------------------------------------------------------------ s11 the dark room, the phone rings
    case 'night-room': {
      const r = since('s11-ring');
      return svg(<g>
        <Room frame={frame} win={{x: 140, y: 220, w: 800, h: 560}} floor={1360} night={1} />
        {[[220, 1300], [860, 1300]].map(([x, y], i) => <g key={i}><Table x={x} y={y} s={0.7} cloth="#8a86b8" />
          {[-60, 60].map((d) => <rect key={d} x={x + d - 20} y={y - 80} width={40} height={70} rx={10} fill="#6a6898" />)}</g>)}
        <rect x={420} y={1180} width={240} height={250} rx={30} fill="#3a3460" />
        <DeskPhone x={540} y={1150} s={1.1} ring={r > 0 ? 1 : 0} frame={frame} c="#5aa0d6" />
        <Haniya x={540} y={900} s={0.55} frame={frame} mood="sleep" awake={0.3} />
        <Word x={540} y={1010} t="ring" size={64} c="#fff1c8" op={0.5 + 0.5 * Math.sin(frame / 3)} rot={-8} />
        {person(OWNER, lerp(900, 1180, clamp01(t / 4)), 1560, 1.2, {pose: 'stand', walk: t}, 'neutral', 0.9, 4)}
      </g>);
    }
    // ------------------------------------------------------------------ s11 Haniya answers in the dark
    case 'night-glow': {
      const b = since('s11-book');
      const eyes = pop(b, 0.3);
      const stamp = Math.max(pop(b - 0.8, 0.35), pop(t - 0.4, 0.35));
      return svg(<g>
        <Room frame={frame} win={{x: 620, y: 180, w: 400, h: 400}} floor={1500} night={1} />
        <Glow x={480} y={900} r={700} color={GLOWC} opacity={0.15 + 0.3 * eyes} />
        <Haniya x={420} y={880} s={1.5} frame={frame} awake={0.3 + 0.7 * eyes} mood={eyes > 0.5 ? 'wide' : 'sleep'} talk={eyes > 0.5 && stamp < 0.5 ? 0.8 : 0} stand={1} />
        <g transform={`translate(830 760) rotate(${-8 + (1 - stamp) * 30}) scale(${lerp(1.6, 1, stamp)})`} opacity={clamp01(stamp * 2)}>
          <LitBox x={-150} y={-120} w={300} h={260} r={40} c={CREAM} />
          <Ink x={0} y={-40} t="CATERING" size={36} c="#5a5470" anchor="middle" />
          <Ink x={0} y={30} t="tomorrow" size={54} c={CHILI} anchor="middle" weight={900} />
          <path d="M-60 80 l30 30 l70 -70" stroke="#2fbf71" strokeWidth={16} fill="none" strokeLinecap="round" />
        </g>
        <Burst x={830} y={760} p={(b - 0.8) / 0.6} color={GOLD} />
        <DeskPhone x={180} y={560} s={0.7} ring={b < 0 ? 1 : 0} frame={frame} c="#5aa0d6" />
      </g>);
    }
    // ------------------------------------------------------------------ s12 the cost stack, the claim
    case 'cost-stack': {
      const claim = shot.id === 's12-c';
      const b = since('s12-bills');
      const c = since('s12-claim');
      const n = Math.min(30, Math.floor(clamp01(b / 3.2) * 30));
      const rise = ease(clamp01(c / 1.6));
      return svg(<g>
        <rect x={-240} y={-240} width={1560} height={2400} fill="#fff3df" />
        <Glow x={540} y={700} r={800} color="#ffffff" opacity={0.5} />
        <rect x={-240} y={1500} width={1560} height={700} fill="#efd9b6" />
        {claim && <g>
          {/* the owner's own claim, drawn as a dashed outline, 9,650 against 300 */}
          <rect x={560} y={lerp(1490, 1490 - 1300, rise)} width={300} height={lerp(0, 1300, rise)} rx={30} fill="#ffe2a8" opacity={0.35}
            stroke={CHILI} strokeWidth={10} strokeDasharray="34 22" />
          <LitBox x={560} y={lerp(1400, 120, rise)} w={300} h={110} r={40} c={CHILI} op={after(c - 0.6, 0.4)} />
          <Word x={710} y={lerp(1475, 195, rise)} t="$9,650" size={60} c="#fff6e6" op={after(c - 0.6, 0.4)} />
          <Ink x={710} y={lerp(1560, 280, rise)} t="his claim" size={40} c={CHILI} anchor="middle" op={after(c - 0.8, 0.4)} />
        </g>}
        <BillStack x={claim ? 300 : 420} y={1490} n={claim ? 3 : n} s={claim ? 0.8 : 1.1} />
        {!claim && b > 0 && n < 30 && <Bill x={420} y={lerp(300, 1490 - n * 15, (b * 9.4) % 1)} s={0.9} rot={(frame * 7) % 40 - 20} />}
        <LitBox x={claim ? 160 : 120} y={claim ? 1530 : 380} w={claim ? 280 : 380} h={claim ? 100 : 150} r={40} c={TEAL} />
        <Word x={claim ? 300 : 310} y={claim ? 1598 : 478} t="$300" size={claim ? 56 : 84} c="#fff6e6" />
        {!claim && <Haniya x={820} y={1100} s={0.9} frame={frame} mood="beam" stand={1} />}
        {claim && person(OWNER, 980, 1960, 2.0, move(c, 0.2, 'stand', 'raise'), 'determined', -0.7, 4)}
        <Burst x={710} y={200} p={(c - 1.6) / 0.6} color={CHILI} />
      </g>);
    }
    // ------------------------------------------------------------------ s12 ten dollars a day, slid under the stand
    case 'bill-slide': {
      const d = since('s12-day');
      const slide = ease(clamp01(d / 0.9));
      return svg(<g>
        <rect x={-240} y={-240} width={1560} height={2400} fill="#c4553a" />
        <Glow x={540} y={900} r={700} color={GOLD} opacity={0.3} />
        <Haniya x={600} y={760} s={1.6} frame={frame} mood={slide > 0.9 ? 'beam' : 'happy'} stand={1} />
        <Bill x={lerp(-100, 600, slide)} y={1270} s={1.5} rot={lerp(-20, -4, slide)} />
        <Burst x={600} y={1270} p={(d - 0.8) / 0.6} color={GOLD} />
        <Word x={600} y={1500} t="$10 a day" size={78} c="#fff6e6" op={after(d - 0.5, 0.4)} />
      </g>);
    }
    // ------------------------------------------------------------------ s13 the mom and the QR code
    case 'mom-table': {
      const m = since('s13-mom');
      const d = since('s13-daughter');
      const far = Math.sin(t * 2) * 30;
      return svg(<g>
        <Room frame={frame} win={{x: 620, y: 200, w: 400, h: 400}} floor={1300} />
        <Table x={540} y={1280} s={1.3} />
        <QRStand x={600} y={1280} s={1.0} p={1} seed={4} />
        <Haniya x={880} y={760} s={0.55} frame={frame} mood={m > 0.6 ? 'sad' : 'happy'} stand={0} />
        {(() => { const H = figureHands('point'); const mx = 260, my = 1900, ms = 2.2; const hx = mx + ms * H.r.x, hy = my + ms * H.r.y;
          return <g>{person(MOM, mx, my, ms, {pose: 'point'}, 'worried', 0, 9)}
            <g transform={`translate(${hx + 20 + far * 0.4} ${hy - 90}) rotate(-12)`}><rect x={-44} y={-90} width={88} height={160} rx={18} fill="#2a2346" />
              <rect x={-36} y={-80} width={72} height={128} rx={12} fill="#ffffff" />
              {Array.from({length: 9}, (_, i) => (i * 5) % 3 < 2 && <rect key={i} x={-26} y={-66} width={0} height={0} />)}
              {[[-24, -60], [4, -60], [-24, -32], [10, -20], [-10, -4]].map(([qx, qy], i) => <rect key={i} x={qx} y={qy} width={18} height={18} fill="#2a2346" />)}</g>
            <ellipse cx={hx + 10} cy={hy} rx={44} ry={36} fill="#e8b48a" stroke={line('#e8b48a')} strokeWidth={6} /></g>; })()}
        {d > 0 && person(GUEST, 800, 1930, 2.2, move(d, 0, 'stand', 'reach'), 'worried', d > 1 ? 0.8 : -0.6, 2)}
        <Word x={300} y={760} t="?" size={140} c="#fff6e6" op={pop(m - 0.5, 0.4)} rot={-10} />
      </g>);
    }
    // ------------------------------------------------------------------ s13 the split: quick lunch and fine dining
    case 'lunch-split': {
      const s = since('s13-split');
      const slam = pop(s, 0.35, 1.2);
      return svg(<g>
        <rect x={-240} y={-240} width={780} height={2400} fill="#f2b632" />
        <rect x={540} y={-240} width={780} height={2400} fill="#2a2346" />
        {/* the quick lunch side: a counter, a tray, a happy tablet */}
        <rect x={-240} y={1200} width={780} height={960} fill={shade('#9a5a34', 0.1)} />
        <rect x={40} y={1150} width={360} height={30} rx={12} fill="#c9cfe0" />
        <Pot x={200} y={1130} s={0.8} kind="karahi" frame={frame} />
        <Haniya x={270} y={740} s={0.75} frame={frame} mood="beam" />
        <Word x={270} y={480} t="quick lunch" size={54} c="#fff6e6" />
        {/* the fine dining side: a white tablecloth, a candle */}
        <Table x={810} y={1200} s={1.0} cloth="#ffffff" />
        <rect x={800} y={1110} width={20} height={90} rx={8} fill="#fff6e6" />
        <Glow x={810} y={1100} r={180} color="#ffd79a" opacity={0.6} />
        <path d={`M810 ${1100 - Math.sin(frame / 3) * 4} q-12 -20 0 -40 q12 20 0 40Z`} fill="#ffb02e" />
        <Word x={810} y={480} t="fine dining" size={50} c="#ffe8b8" />
        {/* the seam slams down */}
        <rect x={528} y={lerp(-2000, -240, slam)} width={24} height={2400} fill="#fff6e6" />
        <Burst x={540} y={900} p={(s - 0.2) / 0.6} color="#fff6e6" />
        {person({...castV2('executive')}, 540, 1960, 1.9, move(s, 0.5, 'think', 'point'), 'thinking', s > 2.5 ? -0.6 : 0.6, 13)}
        <LitBox x={330} y={1640} w={420} h={80} r={36} c="#fff6e6" op={after(s - 0.6, 0.4)} />
        <Ink x={540} y={1694} t="a Houston professor" size={36} c="#2a2346" anchor="middle" op={after(s - 0.6, 0.4)} />
      </g>);
    }
    // ------------------------------------------------------------------ s13 only as good as the prompts
    case 'prompt-card': {
      const p = since('s13-prompts');
      const flip = 0.3 + 0.7 * ease(clamp01((p + 0.3) / 0.6));
      return svg(<g>
        <Room frame={frame} win={{x: 60, y: 120, w: 240, h: 200}} floor={1800} />
        <Glow x={540} y={900} r={700} color="#ffd79a" opacity={0.2} />
        <g transform={`translate(540 600) scale(${0.85} ${0.85 * Math.max(0.05, flip)})`}>
          <LitBox x={-400} y={-260} w={800} h={520} r={50} c={CREAM} />
          <Ink x={-330} y={-140} t="PROMPT" size={48} c={CHILI} weight={900} />
          {[0, 1, 2, 3].map((k) => <rect key={k} x={-330} y={-80 + k * 70} width={[560, 480, 600, 300][k]} height={28} rx={14} fill="#c9c2dc" />)}
        </g>
        <Haniya x={540} y={1010} s={0.8} frame={frame} mood={flip > 0.9 ? 'squint' : 'happy'} look={-0.4} />
        <Word x={860} y={1000} t="?" size={110} c="#ffe8b8" op={pop(p - 0.7, 0.4)} rot={12} />
      </g>);
    }
    // ------------------------------------------------------------------ s14 the door, from inside
    case 'door-inside': {
      const d = since('s14-door');
      const h = since('s14-hand');
      const step = ease(clamp01(d / 1.2));
      const shake = after(h, 0.5);
      return svg(<g>
        <Room frame={frame} win={{x: 80, y: 260, w: 420, h: 520}} floor={1420} />
        <rect x={560} y={380} width={400} height={1040} rx={30} fill="#3a2a2a" />
        <rect x={580} y={400} width={360} height={1000} rx={22} fill="#bfe3f2" />
        {[0.2, 0.7].map((u, i) => <ellipse key={i} cx={580 + u * 360} cy={560} rx={70} ry={46} fill="#4f7d55" />)}
        {person(MAN, lerp(900, 800, step), 1420, 1.5, move(h, 0, 'stand', 'reach'), shake > 0.5 ? 'happy' : 'thinking', -0.3, 12)}
        {person(OWNER, lerp(300, 480, step), 1560, 1.7, move(d, 0.6, 'stand', 'reach'), 'happy', 0.6, 4)}
        <Haniya x={160} y={760} s={0.8} frame={frame} mood="happy" talk={d > 0 && h < 0 ? 0.6 : 0} stand={1} look={0.6} />
        <Burst x={660} y={1220} p={(h - 0.3) / 0.6} color={GOLD} />
        <Word x={760} y={300} t="?" size={110} c="#fff6e6" op={pop(d - 0.6, 0.4) * (1 - shake)} />
      </g>);
    }
    case 'hand-insert': {
      const h = since('s14-hand');
      const reach = ease(clamp01((h + 0.4) / 0.8));
      return svg(<g>
        <rect x={-240} y={-240} width={1560} height={2400} fill="#d9643f" />
        <Glow x={540} y={900} r={700} color="#ffd79a" opacity={0.35} />
        <Haniya x={250} y={620} s={1.2} frame={frame} mood="happy" talk={0.4} stand={0} look={0.6} />
        {/* the owner's offered hand from the right, the guest's hand from below, stopped between them */}
        <path d="M1320 760 Q1060 760 880 800" stroke="#3b6fd1" strokeWidth={130} fill="none" strokeLinecap="round" />
        <ellipse cx={850} cy={805} rx={86} ry={60} fill="#e0a97e" stroke={line('#e0a97e')} strokeWidth={6} />
        <rect x={760} y={760} width={70} height={34} rx={17} fill="#e0a97e" stroke={line('#e0a97e')} strokeWidth={5} />
        <path d={`M540 2000 Q${lerp(540, 560, reach)} 1500 ${lerp(540, 560, reach)} ${lerp(1500, 1050, reach)}`} stroke="#0ea5e9" strokeWidth={140} fill="none" strokeLinecap="round" />
        <g transform={`translate(${lerp(540, 560, reach)} ${lerp(1450, 1000, reach)}) rotate(${Math.sin(t * 3) * 8})`}>
          <ellipse cx={0} cy={0} rx={78} ry={92} fill="#e8b48a" stroke={line('#e8b48a')} strokeWidth={6} />
          {[0, 1, 2, 3].map((k) => <rect key={k} x={-62 + k * 34} y={-150} width={28} height={80} rx={14} fill="#e8b48a" stroke={line('#e8b48a')} strokeWidth={5} />)}
        </g>
        <path d="M380 900 L460 960" stroke="#fff6e6" strokeWidth={10} strokeDasharray="16 12" strokeLinecap="round" opacity={reach} />
        <path d="M740 880 L660 940" stroke="#fff6e6" strokeWidth={10} strokeDasharray="16 12" strokeLinecap="round" opacity={reach} />
        <Word x={560} y={500} t="screen or person?" size={56} c="#fff6e6" op={after(h, 0.4)} />
      </g>);
    }
    default:
      return svg(<g><Room frame={frame} /><Haniya x={540} y={960} s={1.2} frame={frame} /></g>);
  }
};

void Pot; void Hook; void Bubble; void Bill;
