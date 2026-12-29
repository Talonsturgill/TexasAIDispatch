import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {FilmRenderProps} from '../../../modern/types';
import {HAIR_V3, SKIN_V3, personFromSpec} from '../../../look3/FigureV3';
import {Txt, clamp01, ease, hash01, jolt, lerp, mix, pop, rgba, usePaint} from '../2026-12-07/parts';
import {makeAct, type Pt} from './acting';
import {BAY, BLUE, CGLOVE, COPPER, CREAM, PLUM, RUST, STEEL, TAN, WALL, makeKit} from './kit';

/**
 * hands-know-1229 (filed December 29th, 2026): "What his hands know". Nailor Industries in Houston: a laborer records his job
 * with a camera on his forehead and AI turns it into steps. Every shot is a coded drawing in look v3. The lead is the shop
 * tablet: HIS is ink dark with paper tape and shows violet (what the AI caught from his hands). HERS is cream with green tape
 * and shows one green ring. She is never shown using his guide. The man who made louvers is never drawn. Robots are dashed
 * outlines with no faces. People are role ids, no likenesses.
 * BANDS: hook y 190 to 595 to 3 s, chips top left (y 250 to 400), captions y 1050 to 1250. The action sits between.
 */
const TATE = personFromSpec('laborer-tate', {skin: SKIN_V3[6], hair: 'short', hairColor: '#8f8b86', hat: 'none', top: 'snap', shirt: '#c24a1e', pants: '#2f4a7a', trim: '#f3ead4',
  face: {head: 'square', jaw: 'strong', age: 'wrinkles', glasses: 'none', facialHair: 'beard', brows: 'thick', hairline: 'mid'}, body: {build: 'broad', posture: 'upright', height: 1.0, shoulders: 'wide'}});
const SALGADO = personFromSpec('welder-salgado', {skin: SKIN_V3[4], hair: 'bun', hairColor: '#4b4350', hat: 'none', top: 'jacket', shirt: '#8a2f7a', pants: '#2f4a7a', trim: '#e9b7d8',
  face: {head: 'round', jaw: 'soft', age: 'smile', glasses: 'round', facialHair: 'none', brows: 'thick', hairline: 'low'}, body: {build: 'broad', posture: 'upright', height: 0.9, shoulders: 'average'}});
const TRAN = personFromSpec('supervisor-tran', {skin: SKIN_V3[2], hair: 'short', hairColor: HAIR_V3[0], hat: 'none', top: 'polo', shirt: '#1f3f8a', pants: '#8a6a3a', trim: '#f3ead4',
  face: {head: 'long', jaw: 'defined', age: 'smile', glasses: 'none', facialHair: 'none', brows: 'straight', hairline: 'mid'}, body: {build: 'slim', posture: 'upright', height: 1.0, shoulders: 'average'}});
const HOLLIS = personFromSpec('supervisor-hollis', {skin: SKIN_V3[0], hair: 'curly', hairColor: '#c3c8d8', hat: 'none', top: 'snap', shirt: '#c9527a', pants: '#4a4a6a', trim: '#f3ead4',
  face: {head: 'oval', jaw: 'defined', age: 'wrinkles', glasses: 'none', facialHair: 'none', brows: 'arched', hairline: 'low'}, body: {build: 'average', posture: 'upright', height: 1.05, shoulders: 'average'}});
const ADEYEMI = personFromSpec('reviewer-adeyemi', {skin: SKIN_V3[6], hair: 'afro', hairColor: HAIR_V3[0], hat: 'none', top: 'tee', shirt: '#f0603c', pants: '#3b4252', trim: '#f3ead4',
  face: {head: 'heart', jaw: 'soft', age: 'none', glasses: 'round', facialHair: 'none', brows: 'arched', hairline: 'low'}, body: {build: 'average', posture: 'upright', height: 0.96, shoulders: 'average'}});
const RUIZ = personFromSpec('learner-ruiz', {skin: SKIN_V3[3], hair: 'curly', hairColor: HAIR_V3[1], hat: 'none', top: 'tee', shirt: '#6fb6e8', pants: '#5a4a3a', trim: '#f3ead4',
  face: {head: 'long', jaw: 'defined', age: 'none', glasses: 'none', facialHair: 'none', brows: 'thick', hairline: 'low'}, body: {build: 'slim', posture: 'upright', height: 1.02, shoulders: 'average'}});

const svg = (children: React.ReactNode) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);
const ASK = ['What do you know', 'at work that nobody', 'ever wrote down?'];

export const HandsKnowFilm: React.FC<FilmRenderProps> = ({board, shot, time_s, shot_s}) => {
  const frame = useCurrentFrame();
  const P = usePaint();
  const p = P.p, t = time_s;
  const act = makeAct(frame, p);
  const K = makeKit(p);
  const spoken = ((board as unknown as {words?: {word: string; start: number}[]}).words ?? []);
  const said = (word: string, fallback: number) => {
    const hit = spoken.find((q) => q.start >= shot.start_s - 0.25 && q.start <= shot.start_s + shot.duration_s + 0.25 && q.word.toLowerCase().replace(/[^a-z0-9']/g, '').startsWith(word));
    return hit ? time_s - hit.start : shot_s - fallback * shot.duration_s;
  };
  const u = clamp01(shot_s / Math.max(0.5, shot.duration_s));
  const cam = (cx: number, cy: number, z0: number, z1: number, children: React.ReactNode, dx = 0, dy = 0) => (
    <g transform={`translate(${cx + dx * ease(u)} ${cy + dy * ease(u)}) scale(${lerp(z0, z1, ease(u))}) translate(${-cx} ${-cy})`}>{children}</g>
  );
  const st = K.st;
  const go = (s: number, d: number) => ease(clamp01(s / d));
  /** the green ring on her screen */
  const ring = (x: number, y: number, r: number, w = 20) => <g fill="none"><circle cx={x} cy={y} r={r} stroke={p.paper} strokeWidth={w + 18} /><circle cx={x} cy={y} r={r} stroke={p.accent2} strokeWidth={w} /></g>;
  const collarMic = (r: {put: (a: number, b: number) => Pt; sc: number}, k: number) => {const m = r.put(16, -560 * k + 2 * 44 + 44); return <g><path d={`M${m[0]} ${m[1]} q${8 * r.sc} ${26 * r.sc} ${-4 * r.sc} ${60 * r.sc}`} stroke={p.ink} strokeWidth={2.4 * r.sc} fill="none" /><rect x={m[0] - 5 * r.sc} y={m[1] - 8 * r.sc} width={10 * r.sc} height={17 * r.sc} rx={5 * r.sc} fill={p.ink} stroke={p.paper} strokeWidth={1.6 * r.sc} /></g>;};
  /** her machine as her screen shows it, 0..w by 0..h */
  const live = (w: number, h: number, dx: number, rx: number, ry: number, r: number, on = true) => (
    <g><rect width={w} height={h} fill={mix(BAY, p.paper, 0.25)} /><rect y={h * 0.86} width={w} height={h * 0.2} fill={p.ground} />{K.welder(w * 0.5 + dx, h * 0.98, h / 1080, 0)}{on && ring(rx, ry, r, w * 0.032)}</g>
  );
  /** dashed outline of a humanoid. A plain shell, no face. feet at y. arm swings 0..1 */
  const robot = (x: number, y: number, s: number, a: number, o = 1, key: React.Key = 0) => {
    const ang = lerp(-62, 6, a) * Math.PI / 180, sx = 66, sy = -416, ex = sx + Math.cos(ang) * 84, ey = sy + Math.sin(ang) * 84, hx = ex + Math.cos(ang - 0.35) * 82, hy = ey + Math.sin(ang - 0.35) * 82;
    const d = `M-72 -440 Q-70 -478 0 -482 Q70 -478 72 -440 L56 -270 L-56 -270 Z M-50 -262 L-58 -128 L-62 -14 L-22 -14 L-20 -128 L-6 -258 M6 -258 L20 -128 L22 -14 L62 -14 L58 -128 L50 -262 M-72 -430 L-104 -330 L-92 -232`;
    const arm = `M${sx} ${sy} L${ex} ${ey} L${hx} ${hy}`, plate = mix(p.paper, STEEL, 0.45), bolt = (x0: number, y0: number, r0 = 17) => <circle key={`${x0}${y0}`} cx={x0} cy={y0} r={r0} fill={STEEL} stroke={p.ink} strokeWidth={8} />;
    return <g key={key} transform={`translate(${x} ${y}) scale(${s})`} opacity={o} fill="none" strokeLinecap="round" strokeLinejoin="round"><ellipse rx={90} ry={12} stroke={p.ink} strokeWidth={5} strokeDasharray="14 14" />
      <path d={d} fill={rgba(p.paper, 0.72)} stroke={p.paper} strokeWidth={22} /><path d={arm} stroke={p.paper} strokeWidth={56} /><path d={d} stroke={p.ink} strokeWidth={10} strokeDasharray="24 14" /><path d={arm} stroke={p.ink} strokeWidth={42} strokeDasharray="24 14" strokeLinecap="butt" /><path d={arm} stroke={mix(p.paper, STEEL, 0.3)} strokeWidth={27} />
      {/* a blank head plate on a neck post, bolts at every joint */}
      <path d="M0 -484 L0 -512" stroke={p.ink} strokeWidth={34} /><path d="M-38 -522 L-42 -590 Q-40 -612 -18 -614 L22 -614 Q42 -612 44 -590 L38 -522 Q0 -508 -38 -522 Z" fill={plate} stroke={p.ink} strokeWidth={11} /><path d="M-28 -596 L18 -598" stroke="#ffffff" strokeWidth={8} />
      <path d={`M${hx} ${hy} l22 -16 M${hx + 4} ${hy + 4} l26 8`} stroke={p.ink} strokeWidth={17} />{[[sx, sy], [ex, ey], [-72, -430], [-104, -330], [-30, -262], [30, -262], [-39, -128], [39, -128]].map(([a0, b0]) => bolt(a0, b0))}{bolt(hx, hy, 15)}</g>;
  };
  /** the front of a glove closed over an edge: the arm is behind the tablet, the thumb is on it */
  const grip = (q: Pt, k: number, f: 1 | -1) => <g transform={`translate(${q[0]} ${q[1]}) scale(${k * f} ${k})`} strokeLinecap="round"><path d="M-16 -26 Q-34 0 -14 30 Q8 36 16 18 L16 -18 Q4 -34 -16 -26 Z" fill={CGLOVE} {...st(6)} /><path d="M4 -4 L44 -12" stroke={p.ink} strokeWidth={27} /><path d="M4 -4 L44 -12" stroke={CGLOVE} strokeWidth={17} /></g>;
  const grey = '#7e8790';

  switch (shot.view) {
    // ============ s1-a: the strap comes down onto his forehead and snaps
    case 'strap': {
      const s = said('camera', 0.55), n = said('strapped', 0.74), down = ease(clamp01((s + 1.1) / 1.0)), snap = clamp01((s + 0.08) / 0.1), j = jolt(s) * 9, dip = go(n, 0.34);
      const drop = lerp(34, 13, down) * (1 - snap);
      const so = {hip: [512 + dip * 12, 1690 + dip * 26 + j] as Pt, sc: 3.5, turn: 0.4, lean: -2 + dip * 8}, h0 = act('strap0', TATE, {...so, emotion: 'neutral', near: [0, 0], far: [0, 0]}).head;
      const sy = h0[1] - drop * 3.5 - 6, nx = h0[0] - 196, fx = h0[0] + 238;
      const r = act('strap', TATE, {...so, emotion: s < 0 ? 'determined' : dip > 0.5 ? 'thinking' : 'determined',
        near: [nx - dip * 40, lerp(sy, 1180, dip)], far: [fx + dip * 60, lerp(sy, 1190, dip)], nearBend: 1, farBend: -1, glove: TAN, handK: 1.05});
      return svg(cam(540, 860, 1.0, 1.06,
        <g>
          {K.room(1210, {door: [-160, 640, 470], seed: 2, line: 0, id: 'st'})}
          <g>{K.duct(930, 760, 0.9, 1)}{K.duct(985, 980, 0.8, 3, 8)}<path d="M820 860 L1200 860 M820 1068 L1200 1068" stroke={p.ink} strokeWidth={20} /></g>
          {r.legs}{r.body}{collarMic(r, 1)}{K.headcam(r, drop)}{r.far}{r.near}
          {K.ticks(520, 720, 210, s > 0 ? s / 0.34 : 0, p.ink, 10, 13)}
          {/* the slats waiting for him, between us and his chest */}
          {K.bench(1330, {seed: 4})}{[0, 1, 2, 3].map((i) => <g key={i}>{K.slat(300 + i * 34, 1310 - i * 44, 640, 58, -2 + i, {k: 0.9})}</g>)}
        </g>));
    }
    // ============ s1-b and s9-a share this framing. From the camera on his forehead: two gloves lock two slats
    case 'pov': {
      const b = said('because', 0.55), close = ease(clamp01((b + 0.5) / 0.46)), j = jolt(b) * 12, breathe = Math.sin(t * 5) * 5;
      const gap = lerp(150, 0, close), wob = (1 - close) * Math.sin(shot_s * 9) * 2;
      return svg(cam(540, 860, 1.05, 1.1,
        <g>
          <rect x={-300} y={-300} width={1700} height={2600} fill={BLUE} /><path d="M-300 470 L1400 440 L1400 -300 L-300 -300 Z" fill={K.sh(BLUE, 0.4)} /><path d="M-300 470 L1400 440" stroke={p.ink} strokeWidth={14} />
          {[0, 1, 2, 3, 4].map((i) => <g key={i}><circle cx={90 + i * 230} cy={300} r={88} fill={mix(STEEL, p.shade, 0.2)} {...st(12)} /><circle cx={90 + i * 230} cy={300} r={24} fill={p.ink} /></g>)}
          <path d="M-300 1210 L1400 1190" stroke={mix(BLUE, '#ffffff', 0.5)} strokeWidth={20} />{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${60 + i * 170} ${1090 + hash01(i) * 260} l${60 + hash01(i * 3) * 60} -8`} stroke={i % 2 ? mix(BLUE, '#ffffff', 0.6) : K.sh(BLUE, 0.6)} strokeWidth={10} strokeLinecap="round" />)}
          {/* his own shirt and boots at the bottom of the view */}
          <path d="M-100 1960 L-60 1700 Q540 1500 1140 1700 L1180 2300 L-100 2300 Z" fill={RUST} {...st(12)} /><path d="M540 1560 L540 2200" stroke={K.sh(RUST, 0.5)} strokeWidth={12} /><circle cx={540} cy={1700} r={16} fill={p.paper} {...st(6)} />
          <g transform={`translate(${breathe} ${j})`}>
            {K.hand(214, 960, 1.42, 58 + wob, 1, 'under')}{K.hand(872, 968, 1.42, -58, -1, 'under')}
            {K.slat(520, 760 - gap, 820, 148, lerp(-9, -3, close) + wob, {row: 'bot'})}{K.slat(560, 878 + gap * 0.25, 820, 148, lerp(6, -3, close), {row: 'top'})}
            {close > 0.96 && [0, 1, 2, 3, 4, 5, 6].map((i) => <circle key={i} cx={232 + i * 104} cy={834 - i * 5.4} r={13} fill={p.ink} />)}
            {K.hand(184, 986, 1.42, 58 + wob, 1, 'over')}{K.hand(902, 992, 1.42, -58, -1, 'over')}
          </g>
          {b > 0 && b < 0.4 && <g>{[-1, 0, 1].map((i) => <g key={i}>{K.ticks(540 + i * 250, 820 - i * 14, 60, b / 0.4, p.paper, 7, 12)}</g>)}</g>}
          {/* the edge of the camera's own picture */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">{[['M70 760 L70 640 L190 640'], ['M890 640 L1010 640 L1010 760'], ['M70 1440 L70 1560 L190 1560'], ['M890 1560 L1010 1560 L1010 1440']].map(([d]) => <g key={d}><path d={d} stroke={p.paper} strokeWidth={36} /><path d={d} stroke={p.accent} strokeWidth={20} /></g>)}</g>
        </g>));
    }
    // ============ s1-c: he turns to a blank tablet on a stool and shows it the slats
    case 'stool': {
      const a = said('apprentice', 0.08), ai = said('ai', 0.6), pt = go(a + 0.05, 0.3), wake = go(ai + 0.06, 0.16), j = jolt(ai) * 7;
      const r = act('stool', TATE, {hip: [268, 1164], sc: 1.98, turn: 0.72, lean: 5 + pt * 7, emotion: ai > 0 ? 'happy' : 'neutral', near: [lerp(412, 520, pt), lerp(980, 930, pt)], far: [lerp(502, 572, pt), lerp(900, 800, pt)], feet: [[350, 1690], [212, 1704]], glove: TAN});
      return svg(cam(560, 860, 1.0, 1.06,
        <g>
          {K.room(1180, {door: [700, 470, 520], seed: 5, id: 'sl'})}
          {K.stool(762, 1070, 560, 300)}
          {K.shadow(282, 1706, 210)}{r.legs}{r.body}{collarMic(r, 1)}{K.headcam(r)}
          {r.far}<g transform={`rotate(${Math.sin(shot_s * 7) * 2} 532 860)`}>{K.slat(538, 862, 270, 58, -52, {row: 'top', k: 0.7})}{K.slat(584, 894, 270, 58, -52, {row: 'none', k: 0.7})}</g>{r.near}
          <g transform={`translate(0 ${j})`}>{K.tablet(776, 860, 260, 330, 5, 'sl', <g><rect width={260} height={330} fill={mix(p.accent, p.paper, 0.72)} />{[[26, 26, 1, 1], [234, 26, -1, 1], [26, 304, 1, -1], [234, 304, -1, -1]].map(([x, y, a1, b1], i) => <path key={i} d={`M${x} ${y + 46 * b1} L${x} ${y} L${x + 46 * a1} ${y}`} stroke={p.accent} strokeWidth={13} fill="none" strokeLinecap="round" />)}</g>, {wake})}</g>
          {K.ticks(800, 900, 178, ai > 0 ? ai / 0.35 : 0, p.ink, 10, 12)}
          {/* a coil of steel between us and them */}
          <g transform="translate(980 1760)">{[250, 200, 150, 100].map((q, i) => <circle key={q} r={q} fill={i % 2 ? K.sh(STEEL, 0.35) : STEEL} {...st(10)} />)}<circle r={52} fill={mix(p.ink, p.shade, 0.3)} /></g>
        </g>));
    }
    // ============ s2-a: his whole body goes into the button-lock machine
    case 'machine': {
      const m = said('parts', 0.76), push = go(m + 1.2, 1.2), roll = shot_s * 260, j = Math.sin(t * 40) * 1.6 * push;
      const r = act('machine', TATE, {hip: [lerp(196, 262, push), 1100 + push * 14], sc: 1.78, turn: 0.86, lean: lerp(4, 24, push), emotion: 'determined', near: [lerp(420, 566, push), 906], far: [lerp(470, 610, push), 880], feet: [[lerp(270, 330, push), 1560], [96, 1580]], knees: [-1, -1], glove: TAN});
      return svg(cam(540, 900, 1.0, 1.05,
        <g>
          {K.room(1090, {door: null, seed: 7, id: 'mc'})}
          <g>{[0, 1, 2, 3].map((i) => K.duct(560 + i * 170, 500, 0.62, [4, 0, 9, 2][i], 0, i))}<path d="M450 566 L1300 566" stroke={p.ink} strokeWidth={22} /><path d="M450 566 L1300 566" stroke={K.sh(BLUE, 0.2)} strokeWidth={10} /></g>
          {K.shadow(230, 1582, 210)}{r.legs}
          <g transform={`translate(0 ${j})`}>{K.slat(lerp(560, 760, push), 938, 460, 44, 0, {k: 0.7})}{K.machine(850, 1500, 1.32, roll)}</g>
          {r.body}{K.headcam(r)}{r.far}{r.near}
          {push > 0.4 && [0, 1, 2].map((i) => <path key={i} d={`M${706 + i * 40} ${830 - i * 22} l${-20 + i * 26} ${-34 - ((shot_s * 160 + i * 30) % 40)}`} stroke={p.ink} strokeWidth={9} strokeLinecap="round" />)}
          <g transform="translate(120 1810)">{[0, 1, 2, 3, 4].map((i) => <g key={i}>{K.slat(120 + i * 12, 40 - i * 44, 560, 52, -3 + i * 1.5, {k: 0.8})}</g>)}</g>
        </g>));
    }
    // ============ s2-b: the finished duct rolls past the open bay door
    case 'door': {
      const x = lerp(420, 640, u), rl = shot_s * 420, wk = shot_s * 7;
      const r = act('door', TATE, {hip: [x - 300, 1108 + Math.abs(Math.sin(wk)) * -10], sc: 1.72, turn: 0.86, lean: 13, emotion: 'happy', near: [x - 122, 930], far: [x - 110, 900], feet: [[x - 300 + Math.cos(wk) * 130, 1552 - Math.max(0, Math.sin(wk)) * 50], [x - 300 - Math.cos(wk) * 130, 1558 - Math.max(0, -Math.sin(wk)) * 50]], glove: TAN});
      return svg(
        <g>
          {K.room(1080, {door: [250, 410, 900], seed: 3, id: 'dr', line: 1.3})}
          {K.shadow(x - 290, 1570, 190)}{r.legs}
          {K.shadow(x + 150, 1592, 300)}
          <g transform={`translate(${x + 150} 0)`}>
            <path d="M-270 1420 L270 1420 L270 1466 L-270 1466 Z" fill={K.sh(BLUE, 0.15)} {...st(10)} /><path d="M-262 1424 L-280 920" stroke={p.ink} strokeWidth={32} strokeLinecap="round" /><path d="M-262 1424 L-280 920" stroke={BLUE} strokeWidth={16} strokeLinecap="round" />
            {[-200, 200].map((q) => <g key={q} transform={`translate(${q} 1524) rotate(${rl})`}><circle r={56} fill={p.ink} /><circle r={26} fill={STEEL} /><path d="M-46 0 L46 0" stroke={STEEL} strokeWidth={8} /></g>)}
            <g transform={`rotate(${Math.sin(shot_s * 20) * 0.6})`}><path d="M-220 960 L150 960 L150 1416 L-220 1416 Z" fill={STEEL} {...st(12)} /><path d="M-160 1016 L90 1016 L90 1360 L-160 1360 Z" fill={mix(p.ink, p.shade, 0.35)} {...st(9)} /><path d="M150 960 L248 884 L248 1330 L150 1416 Z" fill={K.sh(STEEL, 0.38)} {...st(12)} /><path d="M-220 960 L-120 884 L248 884 L150 960 Z" fill={mix(STEEL, '#ffffff', 0.6)} {...st(12)} /></g>
          </g>
          {r.body}{K.headcam(r)}{r.far}{r.near}
          {/* a yellow bollard by the door, close to us */}
          <g><path d="M70 2000 L70 1500" stroke={p.ink} strokeWidth={130} strokeLinecap="round" /><path d="M70 2000 L70 1500" stroke={WALL} strokeWidth={108} strokeLinecap="round" /><path d="M18 1610 l104 -40 M18 1750 l104 -40" stroke={p.ink} strokeWidth={34} /></g>
        </g>);
    }
    // ============ s2-c: up the wall of parts that never repeats
    case 'wall': {
      const y = lerp(0, 1240, ease(clamp01(shot_s / 1.7))), rare = go(said('rarely', 0.88) + 0.42, 0.16);
      const tints = [STEEL, STEEL, '#e8e2d2', STEEL, '#8fa3b8', STEEL, '#e2705a', STEEL, '#7fb0e6', STEEL, '#d9945e'], seen: number[] = [];
      const kindOf = (i: number) => {while (seen.length <= i) {let c = Math.floor(hash01(seen.length * 7.31 + 2.2) * 18); while (seen.slice(-8).includes(c)) c = (c + 5) % 18; seen.push(c);} return seen[i];};
      return svg(
        <g transform={`translate(0 ${y})`}>
          <rect x={-100} y={-2300} width={1300} height={4500} fill={WALL} /><rect x={-100} y={1700} width={1300} height={900} fill={p.ground} /><path d="M-100 1700 L1300 1700" stroke={p.ink} strokeWidth={10} />
          {Array.from({length: 13}).map((_, row) => {const yy = 1530 - row * 262, off = row % 2 ? 60 : 0; return (
            <g key={row}><rect x={-100} y={yy + 104} width={1300} height={26} fill={K.sh(BLUE, 0.1)} {...st(8)} />
              {[0, 1, 2, 3, 4].map((c) => {const i = row * 5 + c, sw = Math.sin(t * 3 + i) * 1.4; const fl = hash01(i * 4.7) > 0.5 ? -1 : 1, X = 80 + c * 244 - off, Y = yy + (hash01(i * 2.2) - 0.5) * 10; if (row === 8 && c === 2) return null; return <g key={`${row}-${c}`} transform={`translate(${X} ${Y}) scale(${fl} 1)`}>{K.duct(0, 0, 0.8 + hash01(i * 1.3) * 0.32, kindOf(i), (hash01(i * 3.3) - 0.5) * 14 + sw, 0, tints[Math.floor(hash01(i * 5.9 + 1) * tints.length)])}</g>;})}
            </g>);})}
          {/* the rare one: everything else falls back and one odd part is lit */}
          {rare > 0 && <rect x={-100} y={-2300} width={1300} height={4500} fill={rgba('#2b2358', 0.42 * rare)} />}
          <g transform={`translate(568 ${1530 - 8 * 262})`}>{rare > 0 && <g><circle r={170 * rare} fill="#fff3b0" {...st(10)} />{K.ticks(0, 0, 190, clamp01((said('rarely', 0.88) + 0.42) / 0.5), p.paper, 12, 14)}</g>}<g transform={`scale(${1 + rare * 0.35})`}>{K.duct(-24, -34, 0.62, 14, 0, 0, '#d9945e')}{K.duct(20, 40, 0.7, 16, 168, 0, STEEL)}{K.duct(46, -50, 0.46, 5, 0, 0, '#e8e2d2')}</g></g>
                    {/* the rolling ladder's rail, nearest us */}
          <g transform={`translate(0 ${-y * 0.35})`}><path d="M1000 -2400 L960 2300" stroke={p.ink} strokeWidth={62} /><path d="M1000 -2400 L960 2300" stroke="#e2503a" strokeWidth={42} />{Array.from({length: 26}).map((_, i) => <path key={i} d={`M${998 - i * 1.6} ${-2300 + i * 180} L1200 ${-2290 + i * 180}`} stroke={p.ink} strokeWidth={34} />)}</g>
        </g>);
    }
    // ============ s2-d: three heads over one odd part while the bays behind go dark
    case 'few': {
      const s = said('few', 0.35), rot = Math.sin(shot_s * 2.2) * 9, l = [said('few', 0.35), said('few', 0.35) - 0.6, said('know', 0.6)].map((q) => clamp01(q / 0.12));
      const a = act('few-a', HOLLIS, {hip: [250, 1180], sc: 1.74, turn: 0.55, lean: 12, emotion: 'thinking', near: [396, 986], far: [452, 900], feet: [[330, 1668], [220, 1680]]});
      const c = act('few-c', TRAN, {hip: [846, 1180], sc: 1.7, turn: -0.6, lean: -13, emotion: 'worried', near: [684, 980], far: [640, 890], feet: [[770, 1668], [880, 1680]]});
      const b = act('few-b', TATE, {hip: [548, 1110], sc: 1.66, turn: 0.2, front: true, lean: 0, emotion: 'determined', near: [470, 940], far: [622, 940], glove: TAN});
      return svg(cam(540, 860, 1.0, 1.07,
        <g transform="translate(0 -115)">
          {K.room(1060, {door: null, seed: 9, id: 'fw', dark: s > 0 ? 0.35 : 0})}
          {/* three bays with a lamp each, going out one by one from the outside in */}
          {[60, 1020, 540].map((x, i) => <g key={x}><path d={`M${x} 160 L${x} 330`} stroke={p.ink} strokeWidth={10} /><path d={`M${x - 76} 390 L${x + 76} 390 L${x + 34} 326 L${x - 34} 326 Z`} fill={K.sh(BLUE, 0.2)} {...st(9)} />{(i === 2 || l[i] < 0.5) && <path d={`M${x - 70} 394 L${x + 70} 394 L${x + (i === 2 ? 330 : 200)} 1060 L${x - (i === 2 ? 330 : 200)} 1060 Z`} fill="#fff3b0" opacity={i === 2 ? 0.55 : 0.5} />}{i < 2 && l[i] >= 0.5 && <rect x={x - 260} y={394} width={i ? 400 : 420} height={666} fill={rgba('#2b2358', 0.42)} />}</g>)}
          {b.body}{K.headcam(b)}
          {K.shadow(280, 1684, 190)}{a.legs}{a.body}{K.shadow(840, 1684, 190)}{c.legs}{c.body}
          {/* the bench end they stand at */}
          <path d="M330 1090 L760 1090 L800 1170 L290 1170 Z" fill="#b9774a" {...st(10)} /><path d="M330 1174 L330 1660 M760 1174 L760 1660" stroke={p.ink} strokeWidth={44} /><path d="M330 1174 L330 1660 M760 1174 L760 1660" stroke={K.sh('#b9774a', 0.3)} strokeWidth={26} />
          {b.far}{b.near}{a.far}{c.far}<g>{K.duct(546, 962, 1.46, 3, rot)}</g>{a.near}{c.near}
          <g>{K.duct(150, 1770, 1.5, 7, -8)}{K.duct(960, 1780, 1.4, 5, 0)}</g>
        </g>));
    }
    // ============ s3-a: nobody at the louver bench. The unfinished louver swings and stops
    case 'bench': {
      const d = said('died', 0.75), amp = d < 0 ? 1 : Math.exp(-d * 5), sw = Math.sin(shot_s * 3.4) * 11 * amp, sl = 0.72 + 0.26 * Math.sin(shot_s * 3.4 + 0.6) * amp, lamp = clamp01((d - 0.02) / 0.1);
      return svg(cam(520, 860, 1.0, 1.1,
        <g>
          {K.room(1220, {door: [-220, 560, 400], seed: 11, id: 'bn', line: 0})}
          {/* the vent that moves it */}
          <g><rect x={420} y={150} width={420} height={120} fill={STEEL} {...st(11)} />{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${450 + i * 78} 176 l40 66`} stroke={p.ink} strokeWidth={13} />)}{amp > 0.2 && [0, 1, 2].map((i) => <path key={i} d={`M${500 + i * 120} ${300 + ((shot_s * 180 + i * 40) % 70)} q16 24 0 50`} stroke={p.paper} strokeWidth={9} fill="none" strokeLinecap="round" />)}</g>
          <path d="M330 120 L980 120" stroke={p.ink} strokeWidth={24} />
          <g transform={`rotate(${sw} 640 130)`}><path d="M500 130 L500 480 M780 130 L780 480" stroke={p.ink} strokeWidth={11} />{K.louver(640, 700, 440, 480, [sl, sl, sl, -1, -1])}</g>
          {/* his gloves on their hook, his stool pushed in */}
          <g transform={`translate(180 0)`}><rect x={-30} y={528} width={190} height={34} rx={8} fill={K.sh('#b9774a', 0.2)} {...st(9)} /><path d="M20 560 q0 34 22 30 M104 560 q0 34 22 30" stroke={p.ink} strokeWidth={11} fill="none" /></g>
          <g transform={`rotate(${sw * 0.25} 220 590)`}>{K.hand(212, 690, 0.86, 186, 1, 'under', {col: '#c98a4a', curl: 0.25})}<g transform="translate(212 690) rotate(186) scale(.86)"><path d="M-86 -30 Q-94 40 -70 104 L58 104 Q92 40 90 -26 Q0 -66 -86 -30 Z" fill="#c98a4a" {...st(9)} /><path d="M-58 56 Q-112 20 -118 -44" stroke={p.ink} strokeWidth={60} fill="none" strokeLinecap="round" /><path d="M-58 50 Q-112 20 -118 -44" stroke="#c98a4a" strokeWidth={43} fill="none" strokeLinecap="round" /><rect x={-88} y={92} width={164} height={50} rx={12} fill="#a86c36" {...st(8)} /></g></g>
          {K.bench(1110, {seed: 6, front: 'lockers'})}
          {[0, 1, 2].map((i) => <g key={i}>{K.slat(300 + i * 30, 1084 - i * 38, 430, 42, i * 2 - 1, {k: 0.7})}</g>)}
          {K.stool(560, 1430, 520, 330)}
          <rect x={-300} y={-300} width={1700} height={2600} fill={rgba('#2b2358', 0.26 * lamp)} />
        </g>));
    }
    // ============ s3-b: he tries a slat, wrong, tries again. Days and nights pass in the door
    case 'bent': {
      const cyc = (shot_s / 0.39) % 2, night = clamp01(cyc < 1 ? (cyc - 0.72) / 0.2 : 1 - (cyc - 1.72) / 0.2) * (cyc < 0.72 ? 0 : 1);
      const q = (shot_s / 0.39) % 1, inn = q < 0.5 ? ease(q / 0.5) : 1 - ease((q - 0.5) / 0.5), n = Math.floor(shot_s / 0.39);
      const r = act('bent', RUIZ, {hip: [300, 1182], sc: 1.84, turn: 0.8, lean: lerp(4, 13, inn), emotion: q > 0.5 ? 'angry' : 'thinking', near: [lerp(476, 566, inn), lerp(960, 890, inn)], far: [lerp(520, 640, inn), lerp(900, 846, inn)], feet: [[380, 1680], [240, 1692]]});
      return svg(cam(560, 860, 1.02, 1.07,
        <g>
          {K.room(1160, {door: [-40, 500, 460], seed: 13, night, id: 'bt'})}
          {K.shadow(300, 1696, 200)}{r.legs}{r.body}
          <path d="M700 1240 L640 1690 M980 1240 L1040 1690" stroke={p.ink} strokeWidth={36} strokeLinecap="round" />{K.louver(840, 850, 400, 640, [0.7, 0.7, -1, -1, -1, -1])}<path d="M600 1210 L1100 1210 L1110 1260 L590 1260 Z" fill="#b9774a" {...st(10)} />
          {r.far}<g transform={`rotate(${lerp(-34, 24 - (n % 3) * 22, inn)} ${lerp(560, 690, inn)} 860)`}>{K.slat(lerp(610, 770, inn), 850, 330, 54, 0, {k: 0.7, row: 'none'})}</g>{r.near}
          {q > 0.46 && q < 0.8 && K.ticks(700, 850, 70, (q - 0.46) / 0.34, p.ink, 6, 11)}
          {K.bench(1560, {x0: 540, x1: 1500, seed: 8})}{[0, 1, 2].map((i) => <g key={i}>{K.slat(860 + i * 20, 1536 - i * 44, 500, 48, i - 1, {k: 0.8})}</g>)}
          {night > 0.4 && <rect x={-300} y={-300} width={1700} height={2600} fill={rgba('#2b2358', 0.2)} />}
        </g>));
    }
    // ============ s3-c: close on the frame. The slat turns in its notch and drops in
    case 'slot': {
      const m = said('make', 0.52), turn = m < 0 ? Math.sin(shot_s * 12) * 7 + lerp(26, 12, clamp01(shot_s / 0.6)) : 12 * (1 - go(m, 0.08)), dropY = go(m, 0.1) * 66, j = jolt(m - 0.08) * 12;
      const notch = (y: number, k: number) => <path key={k} d={`M690 ${y} L900 ${y + 40}`} stroke={p.ink} strokeWidth={34} strokeLinecap="round" />;
      return svg(cam(540, 820, 1.02, 1.08,
        <g>
          <rect x={-300} y={-300} width={1700} height={2600} fill={WALL} />{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${60 + i * 200} -300 L${60 + i * 200} 2300`} stroke={mix(WALL, '#b86f1c', 0.3)} strokeWidth={8} />)}
          <g transform={`translate(0 ${j})`}>
            {/* the frame's side rail with its angled notches */}
            <path d="M660 -300 L950 -300 L950 2300 L660 2300 Z" fill={STEEL} {...st(14)} /><path d="M880 -300 L944 -300 L944 2300 L880 2300 Z" fill={K.sh(STEEL, 0.4)} />{[330, 566, 802, 1038, 1274, 1510, 1746].map(notch)}
            {[330, 566].map((y) => <g key={y} transform={`translate(700 ${y + 4}) rotate(11)`}><rect x={-1100} y={-50} width={1230} height={86} fill={mix(STEEL, '#ffffff', 0.3)} {...st(11)} /><rect x={-1096} y={10} width={1220} height={22} fill={K.sh(STEEL, 0.4)} /></g>)}
            {K.hand(330, 1000 + dropY * 0.8, 1.55, 24, 1, 'under', {col: SKIN_V3[3], sleeve: SKIN_V3[3]})}
            <g transform={`translate(700 ${742 + dropY}) rotate(${11 - turn})`}><rect x={-1100} y={-50} width={1230} height={86} fill={STEEL} {...st(12)} /><rect x={-1096} y={10} width={1220} height={22} fill={K.sh(STEEL, 0.4)} /><path d="M-600 -22 l240 0 M-260 -20 l120 0" stroke="#ffffff" strokeWidth={10} strokeLinecap="round" /></g>
            <g transform={`translate(${318} ${1010 + dropY * 0.8}) rotate(24) scale(1.55)`} strokeLinecap="round" fill="none"><path d="M-10 90 L-6 900" stroke={p.ink} strokeWidth={132} /><path d="M-10 90 L-8 230" stroke={SKIN_V3[3]} strokeWidth={118} strokeLinecap="butt" /><path d="M-9 300 L-6 900" stroke="#6fb6e8" strokeWidth={122} strokeLinecap="butt" /><path d="M38 270 L42 900" stroke={K.sh('#6fb6e8', 0.35)} strokeWidth={24} strokeLinecap="butt" /><path d="M-86 -10 Q-94 50 -70 110 Q-10 130 58 110 Q92 50 90 -6 Q0 -40 -86 -10 Z" fill={SKIN_V3[3]} stroke={p.ink} strokeWidth={8} /><path d="M-56 90 L-55 190 M44 90 L43 190" stroke={SKIN_V3[3]} strokeWidth={16} /><path d="M-58 56 Q-112 20 -120 -70" stroke={p.ink} strokeWidth={60} /><path d="M-54 60 Q-112 20 -120 -70" stroke={SKIN_V3[3]} strokeWidth={45} /><path d="M-128 -86 q8 -12 18 0" stroke={p.ink} strokeWidth={5} /><rect x={-80} y={196} width={144} height={58} rx={12} fill={mix('#6fb6e8', p.paper, 0.35)} stroke={p.ink} strokeWidth={8} /></g>
          </g>
          {m > 0.06 && m < 0.5 && K.ticks(790, 826, 120, (m - 0.06) / 0.42, p.ink, 9, 15)}
          {m < 0 && [0, 1, 2].map((i) => <path key={i} d={`M${760 + i * 40} ${690 - i * 14} l${14} ${-30 - 20 * Math.abs(Math.sin(shot_s * 12 + i))}`} stroke={p.ink} strokeWidth={11} strokeLinecap="round" />)}
        </g>));
    }
    // ============ s4-a: from across the bench. One palm blow, and pictures start printing off his camera
    case 'record': {
      const s = said('records', 0.42), wind = go(s + 0.5, 0.32), hit = clamp01((s + 0.12) / 0.12), after = Math.max(0, s - 0.25), run = go(after, 1.0), j = jolt(s) * 12;
      const hx = s < 0 ? lerp(lerp(600, 780, wind), 720, hit) : lerp(720, 470, run), hy = s < 0 ? lerp(lerp(960, 720, wind), 1000, hit) : 1000 - run * 4;
      const r = act('record', TATE, {hip: [560, 1215], sc: 2.2, turn: -0.42, lean: -7 - hit * 5, emotion: s < 0 ? 'determined' : 'proud', near: [hx, hy], far: [330, 1012], glove: TAN, nearOpen: true});
      const hc: Pt = [r.head[0] - 70, r.head[1] - 66];
      return svg(cam(540, 840, 1.0, 1.06,
        <g transform="translate(0 -140)">
          {K.room(1130, {door: [640, 440, 560], seed: 15, id: 'rc', line: 0})}
          {r.body}{collarMic(r, 1)}{K.headcam(r)}
          {/* the pictures print off the camera and arc away to screen left */}
          {[0, 1, 2, 3].map((i) => {const q = (s - 0.02 - i * 0.38) / 0.5; if (q <= 0) return null; const k = pop(q, 0.7), e = ease(clamp01(q)); return K.card(lerp(hc[0], 190 - (i % 2) * 40, e), lerp(hc[1], 500 + i * 140, e), 200, 144, lerp(0, -8 + i * 5, e), [2, 1, 4, 3][i], `rc${i}`, {k: Math.max(0.12, Math.min(1.05, k * (0.3 + 0.7 * e)))});})}
          {K.bench(1040, {seed: 3, front: 'drawers'})}
          <g transform={`translate(0 ${j})`}>{K.slat(560, 1000, 760, 60, -1, {row: 'top'})}{K.slat(560, 1056, 760, 56, -1, {row: 'none'})}</g>
          {r.far}<g transform={`translate(0 ${j * 0.4})`}>{r.near}</g>
          {s > 0 && s < 0.4 && K.ticks(716, 1000, 96, s / 0.4, p.ink, 10, 15)}
        </g>));
    }
    // ============ s4-b: the strip of pictures runs down the bench into the side of the tablet
    case 'feed': {
      const run = shot_s * 620, m = said('minutes', 0.65), j = jolt(m) * 8, fill = clamp01(shot_s / 1.0);
      const Y = (x: number) => 850 + Math.sin((x - run) / 190) * 14 * clamp01((700 - x) / 300);
      return svg(cam(600, 820, 1.04, 1.1,
        <g>
          <rect x={-300} y={-300} width={1700} height={1000} fill={WALL} /><rect x={-300} y={320} width={1700} height={260} fill={mix(WALL, '#d9822b', 0.55)} /><path d="M-300 320 L1400 320" stroke={p.ink} strokeWidth={6} />
          <g>{K.duct(150, 470, 1.2, 1)}{K.duct(430, 490, 1.0, 9)}{K.duct(960, 470, 1.2, 8)}</g>
          <path d="M-300 570 L1400 570 L1400 2300 L-300 2300 Z" fill="#c98654" {...st(12)} />{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d={`M${hash01(i) * 900} ${1080 + i * 96} l${120 + hash01(i * 3) * 200} 6`} stroke={i % 2 ? mix('#c98654', p.paper, 0.45) : mix('#c98654', p.ink, 0.35)} strokeWidth={9} strokeLinecap="round" />)}
          <path d="M-300 1010 L740 1010 L700 1050 L-300 1050 Z" fill={rgba(p.ink, 0.25)} />
          {Array.from({length: 9}).map((_, i) => {const x = ((i * 262 + run) % 2358) - 900, y = Y(x); if (x > 760) return null; return <g key={i} transform={`translate(${x} ${y}) rotate(${Math.cos((x - run) / 190) * 3})`}><rect x={-134} y={-140} width={268} height={300} fill={p.paper} {...st(8)} /><g transform="translate(-112 -98)">{K.pic(224, 210, [0, 1, 4, 2, 3][i % 5], `fd${i}`)}</g>{[-92, -46, 0, 46, 92].map((q) => <g key={q}><rect x={q - 9} y={-130} width={18} height={18} fill={p.ink} /><rect x={q - 9} y={128} width={18} height={18} fill={p.ink} /></g>)}</g>;})}
          <g transform={`translate(${j} ${j * 0.5})`}>{K.tablet(880, 830, 320, 520, 2, 'fd', <g><rect width={320} height={520} fill={mix(p.accent, p.paper, 0.86)} /><g transform={`translate(0 ${520 - 520 * fill})`}>{[0, 1, 2].map((i) => <g key={i} transform={`translate(34 ${20 + i * 168})`}>{K.pic(252, 150, [0, 1, 4][i], `fs${i}`)}</g>)}</g></g>)}<path d="M690 660 L690 1020" stroke={p.ink} strokeWidth={26} strokeLinecap="round" /></g>
          {K.slat(760, 1560, 720, 130, 7)}
        </g>));
    }
    // ============ s4-c: inside the tablet. The strip is cut at each move of his hands and the pieces stack in order
    case 'steps': {
      const cut = [said('turns', 0.25), said('footage', 0.42), said('instructions', 0.55)];
      const kinds = [0, 2, 4], V = p.accent, sx = 640, SY = [628, 916, 1420];
      return svg(cam(540, 860, 1.0, 1.05,
        <g>
          <rect x={-300} y={-300} width={1700} height={2600} fill={mix(V, p.paper, 0.8)} />{[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M-300 ${120 + i * 300} L1400 ${120 + i * 300}`} stroke={mix(V, p.paper, 0.7)} strokeWidth={6} />)}
          {/* the strip comes down on the right */}
          {(() => {const feed = cut.reduce((a, c) => a + go(c - 0.05, 0.22) * 330, 0) + Math.min(shot_s, 0.25) * 90; return <g transform={`translate(850 ${feed})`}>{[-4, -3, -2, -1, 0, 1, 2].map((i) => {const gone = i > 0 - 0 && false; const idx = 2 - i; const dead = idx < cut.length && cut[idx] > 0; if (dead || gone) return null; return <g key={i} transform={`translate(0 ${-140 + i * 330})`}><rect x={-150} y={-165} width={300} height={330} fill={p.paper} {...st(9)} /><g transform="translate(-124 -112)">{K.pic(248, 224, idx < 3 ? kinds[idx] : [2, 3, 0, 1][idx % 4], `sp${i}`)}</g>{[-104, -52, 0, 52, 104].map((q) => <g key={q}><rect x={q - 10} y={-153} width={20} height={20} fill={p.ink} /><rect x={q - 10} y={133} width={20} height={20} fill={p.ink} /></g>)}
            {/* the AI finds the hand and the steel in this picture before it cuts: a box closes on the hand, a line runs down the slat */}
            {idx < 3 && (() => {const c = cut[idx], m = clamp01((c + (idx ? 0.42 : 0.7)) / 0.26); if (m <= 0) return null; const B = [[-76, 34, 92], [52, -10, 104], [38, 44, 96]][idx], z = B[2] * lerp(1.5, 1, ease(m)) * 0.62; return <g fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={clamp01(m * 2)}>
              {[[p.paper, 26], [p.ink, 17], ['#ffcf3a', 10]].map(([col, w2]) => <g key={col as string} stroke={col as string} strokeWidth={w2 as number}><g transform={`translate(${B[0]} ${B[1]})`}>{[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a1, b1]) => <path key={`${a1}${b1}`} d={`M${a1 * z} ${b1 * z * 0.45} L${a1 * z} ${b1 * z} L${a1 * z * 0.45} ${b1 * z}`} />)}</g><path d={`M-112 ${[-24, 40, -30][idx]} L${lerp(-112, 112, ease(m))} ${[-36, 30, -18][idx]}`} /></g>)}</g>;})()}
            </g>;})}</g>;})()}
          {/* the pieces land as steps, one under another */}
          <path d="M176 560 L176 1700" stroke={p.paper} strokeWidth={34} strokeLinecap="round" /><path d="M176 560 L176 1700" stroke={V} strokeWidth={16} strokeLinecap="round" strokeDasharray="2 44" />
          {cut.map((c, i) => {if (c <= 0) return null; const e = go(c, 0.26), b = jolt(c - 0.26) * 8, w = 460, h = 222; return <g key={i}>{K.card(lerp(850, 462, e), lerp(520, SY[i], e) + b - Math.sin(e * Math.PI) * 60, w, h, lerp(10, [-1.5, 1, -1][i], e), kinds[i], `st${i}`, {k: lerp(0.62, 1, e)})}{e > 0.95 && <g transform={`translate(176 ${SY[i]}) scale(${pop(c - 0.24, 0.2)})`} strokeLinecap="round" strokeLinejoin="round" fill="none"><circle r={58} fill={p.paper} {...st(10)} />
            {i === 0 && <path d="M-36 0 L-10 0 M-20 -12 L-8 0 L-20 12 M36 0 L10 0 M20 -12 L8 0 L20 12 M0 -32 L0 32" stroke={V} strokeWidth={9} />}
            {i === 1 && <g><path d="M-30 26 L30 26" stroke={V} strokeWidth={12} /><path d="M0 -36 L0 8 M-14 -6 L0 10 L14 -6" stroke={V} strokeWidth={10} /><path d="M-34 8 L-26 14 M34 8 L26 14" stroke={V} strokeWidth={8} /></g>}
            {i === 2 && <path d="M-28 2 L-8 22 L30 -24" stroke={V} strokeWidth={13} />}</g>}</g>;})}
          {/* the cutter */}
          {(() => {const c = cut.filter((q) => q > -0.12).pop() ?? -1, k = c > -0.12 && c < 0.2 ? 1 - Math.abs(clamp01((c + 0.12) / 0.32) * 2 - 1) : 0; return <g transform={`translate(${sx + 100 - k * 40} ${690})`}><path d={`M-30 ${-16 - k * 6} L420 ${-50 + k * 44} L420 ${-94 + k * 44} L-30 -60 Z`} fill={STEEL} {...st(10)} /><path d="M-30 24 L420 24 L420 62 L-30 62 Z" fill={K.sh(STEEL, 0.35)} {...st(10)} /><circle cx={-22} cy={0} r={34} fill={p.ink} /><circle cx={-22} cy={0} r={12} fill={STEEL} /></g>;})()}
          <path d="M-300 1840 L1400 1800 L1400 2300 L-300 2300 Z" fill={mix(p.ink, p.shade, 0.2)} />
        </g>));
    }
    // ============ s5-a: a person reviews. Pen up, one brow up, where two pictures do not connect
    case 'review': {
      const s = said('reviews', 0.42), v = said('every', 0.6), lean = go(s + 0.25, 0.4), stop = clamp01(v / 0.1);
      const r = act('review', ADEYEMI, {hip: [720, 1420], sc: 2.7, turn: -0.5, lean: -3 - lean * 9, emotion: stop > 0.5 ? 'surprised' : 'neutral', near: [lerp(620, 470, lean), lerp(1110, 1030, lean) - Math.sin(shot_s * 9) * 5 * (1 - stop)], far: [520, 1185], armK: 0.9, handK: 1.1});
      return svg(cam(560, 820, 1.0, 1.07,
        <g>
          {K.room(1260, {door: null, seed: 17, id: 'rv', line: 0, wall: '#b9d9a8', office: true})}
          <g><rect x={70} y={470} width={330} height={250} fill="#c98654" {...st(12)} />{[[96, 496, 110, 84, '#fbf5e6'], [226, 500, 80, 104, '#ffcf3a'], [326, 496, 56, 72, '#fbf5e6'], [104, 606, 86, 88, '#6fb6e8'], [214, 628, 130, 68, '#fbf5e6']].map(([x, y, w, h, c], i) => <rect key={i} x={x as number} y={y as number} width={w as number} height={h as number} fill={c as string} {...st(6)} />)}</g>
          <g><rect x={700} y={330} width={460} height={330} fill={mix(p.sky, p.paper, 0.4)} {...st(12)} /><path d="M930 330 L930 660" stroke={p.ink} strokeWidth={12} />{K.duct(800, 580, 0.8, 0)}{K.duct(1020, 570, 0.8, 7)}</g>
          <path d="M770 1010 Q960 960 1010 1080 L1010 1900 L760 1900 Z" fill={K.sh(BLUE, 0.2)} {...st(11)} />
          {r.body}
          {r.far}{K.bench(1200, {col: '#e7c48d', seed: 12, front: 'panel'})}
          <g transform="translate(230 1000) skewX(-4)">{K.tablet(0, 0, 330, 360, -7, 'rv', <g><rect width={330} height={360} fill={mix(p.accent, p.paper, 0.86)} /><g transform="translate(24 16)">{K.pic(282, 150, 1, 'rva')}</g><g transform={`translate(24 ${194})`}>{K.pic(282, 150, 3, 'rvb')}</g>{stop > 0 && <path d={`M18 180 L${18 + 294 * stop} 180`} stroke={p.ink} strokeWidth={13} strokeDasharray="22 16" />}</g>)}</g>
          <g transform={`translate(${r.n[0]} ${r.n[1]}) rotate(${-128 + stop * -8})`}><path d="M-60 0 L120 0" stroke={p.ink} strokeWidth={26} strokeLinecap="round" /><path d="M-56 0 L92 0" stroke="#fbf5e6" strokeWidth={13} strokeLinecap="round" /></g>{r.near}
          {stop > 0 && v < 0.42 && K.ticks(r.head[0], r.head[1] - 20, 210, v / 0.42, p.ink, 9, 13)}
          <g transform="translate(920 1130)"><path d="M-90 -140 L90 -140 L72 110 L-72 110 Z" fill="#e2503a" {...st(11)} /><path d="M88 -90 q80 10 64 90 q-14 50 -74 46" stroke={p.ink} strokeWidth={26} fill="none" /><ellipse cx={0} cy={-140} rx={90} ry={22} fill={mix(p.ink, '#6b3a20', 0.5)} {...st(9)} /></g>
        </g>));
    }
    // ============ s5-b: the pen parts the two pictures and draws the hand that was missing
    case 'sketch': {
      const s = said('skipped', 0.2), m = said('steps', 0.33), a = said('added', 0.75), open = go(s + 0.02, 0.26), dr = clamp01((m - 0.02) / 0.82), tick = clamp01((a - 0.02) / 0.2);
      const top = lerp(690, 604, open), bot = lerp(930, 1450, open);
      const path: Pt[] = [[330, 760], [500, 790], [680, 750], [610, 850], [470, 910], [640, 940], [760, 830], [690, 900]];
      const at = dr * (path.length - 1), i0 = Math.min(path.length - 2, Math.floor(at)), f = at - i0, pen: Pt = s < 0 ? [560, 800] : tick > 0 ? (tick < 0.4 ? [lerp(820, 860, tick / 0.4), lerp(900, 950, tick / 0.4)] : [lerp(860, 960, (tick - 0.4) / 0.6), lerp(950, 800, (tick - 0.4) / 0.6)]) : [lerp(path[i0][0], path[i0 + 1][0], f), lerp(path[i0][1], path[i0 + 1][1], f)];
      return svg(cam(540, 860, 1.0, 1.04,
        <g>
          <rect x={-300} y={-300} width={1700} height={2600} fill={mix(p.ink, p.shade, 0.18)} /><rect x={40} y={-300} width={1000} height={2050} rx={30} fill={mix(p.accent, p.paper, 0.86)} {...st(10)} />
          {K.card(520, top, 540, 196, -1.5, 1, 'ska')}{K.card(540, bot, 560, 260, 1.5, 3, 'skb')}
          <g transform="translate(0 62)">{open > 0.2 && <g><clipPath id="hk-draw"><rect x={190} y={690} width={20 + 700 * dr} height={360} /></clipPath>
            <rect x={204} y={704} width={660} height={322} rx={6} fill="none" stroke={p.ink} strokeWidth={8} strokeDasharray="26 18" />
            <g clipPath="url(#hk-draw)"><g transform="translate(216 716)">{K.pic(636, 298, 5, 'skc', true)}</g></g></g>}
          {tick > 0 && <path d={`M820 900 L${lerp(820, 860, clamp01(tick / 0.4))} ${lerp(900, 950, clamp01(tick / 0.4))}${tick > 0.4 ? ` L${lerp(860, 960, (tick - 0.4) / 0.6)} ${lerp(950, 800, (tick - 0.4) / 0.6)}` : ''}`} stroke={p.ink} strokeWidth={26} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
          {/* her hand and pen */}
          <g transform={`translate(${pen[0]} ${pen[1]})`}><g transform="rotate(34)"><path d="M0 0 L26 -14 L300 -14 L300 14 L26 14 Z" transform="rotate(12)" fill={p.paper} {...st(9)} /><path d="M0 0 L26 -14 L26 14 Z" transform="rotate(12)" fill={p.ink} /></g>
            <g transform="translate(236 270) rotate(-46) scale(1.35)" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d="M-6 90 L30 1100" stroke={p.ink} strokeWidth={146} /><path d="M-6 90 L-3 170" stroke={SKIN_V3[6]} strokeWidth={128} /><path d="M0 210 L30 1100" stroke="#e8623f" strokeWidth={130} strokeLinecap="butt" />{[[70, -20, 60, -92], [34, -34, 14, -112]].map(([x0, y0, x1, y1], i) => <g key={i}><path d={`M${x0} ${y0} L${x1} ${y1}`} stroke={p.ink} strokeWidth={54} /><path d={`M${x0} ${y0} L${x1} ${y1}`} stroke={K.sh(SKIN_V3[6], 0.2)} strokeWidth={40} /></g>)}<path d="M-80 -30 Q-92 40 -66 104 Q-10 128 58 104 Q92 40 86 -26 Q0 -66 -80 -30 Z" fill={SKIN_V3[6]} stroke={p.ink} strokeWidth={8} /><path d="M-30 -30 L-66 -104 L-40 -150" stroke={p.ink} strokeWidth={54} /><path d="M-30 -30 L-66 -104 L-40 -150" stroke={SKIN_V3[6]} strokeWidth={40} /><path d="M-60 40 L-96 -40 L-72 -110" stroke={p.ink} strokeWidth={54} /><path d="M-56 44 L-96 -40 L-72 -110" stroke={SKIN_V3[6]} strokeWidth={40} /></g></g></g>
        </g>));
    }
    // ============ s6-a: his swing hangs in the air as violet pictures
    case 'arc': {
      const s = said('use', 0.55), sw = shot_s < 0.45 ? 0 : clamp01((s + 0.55) / 0.75), a = lerp(-118, 22, ease(sw)) * Math.PI / 180, C: Pt = [470, 800], R = 340;
      const hx = C[0] + Math.cos(a) * R, hy = C[1] + Math.sin(a) * R, wind = shot_s < 0.45 ? Math.sin(shot_s * 7) * 8 : 0, front = ease(sw) > 0.62;
      const r = act('arc', TATE, {hip: [330, 1220], sc: 2.14, turn: 0.84, lean: lerp(0, 12, ease(sw)), emotion: 'determined', near: [hx - 16, hy + wind], far: [560, 1064], glove: TAN, nearOpen: true, armK: 1.12});
      return svg(cam(560, 840, 1.0, 1.06,
        <g>
          {K.room(1160, {door: null, seed: 21, id: 'ar', line: 0})}
          {!front && r.near}{r.body}{collarMic(r, 1)}{K.headcam(r)}{r.far}
          {[0, 1, 2, 3, 4].map((i) => {const q = i / 4.6, aa = lerp(-104, 6, q) * Math.PI / 180, on = clamp01((ease(sw) - q - 0.06) / 0.1); if (on <= 0) return null; return K.card(C[0] + 40 + Math.cos(aa) * (R + 60), C[1] - 20 + Math.sin(aa) * (R + 60) + Math.sin(t * 3 + i) * 4, 190, 138, lerp(-26, 24, q), [3, 0, 4, 1, 2][i], `ar${i}`, {k: pop(on * 0.4, 0.3)});})}
          {K.bench(1090, {seed: 14, col: '#8fa3b8', front: 'shelf'})}{K.slat(700, 1052, 620, 62, 0, {row: 'top'})}{K.slat(860, 1030, 300, 40, 0, {row: 'none'})}
          {front && r.near}{sw >= 1 && K.ticks(hx + 30, hy + 20, 84, (s - 0.2) / 0.36, p.ink, 9, 14)}
        </g>));
    }
    // ============ s6-b: dashed outlines swing the same arc beside him. He looks sideways at them
    case 'robots': {
      const h = said('humanoid', 0.35), grow = (i: number) => pop(shot_s - 0.02 - i * 0.12, 0.26), sw = go(h, 0.32), back = go(h + 0.35, 0.3) - sw;
      const r = act('robots', TATE, {hip: [186, 1078], sc: 1.62, turn: h > 0.1 ? 0.95 : 0.4, lean: h > 0.1 ? -7 : 3, emotion: h > 0.1 ? 'surprised' : 'determined', near: [296, 1010], far: [336, 940], feet: [[258, 1512], [120, 1520]], glove: TAN});
      return svg(cam(600, 860, 1.0, 1.05,
        <g>
          {K.room(1090, {door: [440, 460, 620], seed: 23, id: 'rb', line: 1.2})}
          {[1, 0].map((i) => {const k = Math.max(0, grow(i)); return k > 0 && <g key={i} transform={`translate(${556 + i * 300} 1512) scale(${k}) translate(${-(556 + i * 300)} -1512)`}>{robot(556 + i * 300, 1512, 1.16, clamp01(sw - back * 0.4), 1, i)}</g>;})}
          {K.shadow(200, 1524, 180)}{r.legs}{r.body}{K.headcam(r)}{r.far}{K.slat(330, 968, 230, 50, -16, {k: 0.7})}{r.near}
          {K.bench(1660, {x0: -200, x1: 1300, seed: 19, stuff: false})}{K.duct(200, 1590, 0.9, 2)}{K.duct(860, 1586, 0.95, 6)}
        </g>));
    }
    // ============ s6-c: people with duct on their shoulders walk across in front
    case 'crew': {
      const wk = (o: number) => shot_s * 7.4 + o, X = (i: number) => lerp(-260, 420, clamp01(shot_s / 1.44)) + i * 400;
      const who = [HOLLIS, RUIZ, TRAN], man = (i: number) => {
        const x = X(i), w = wk(i * 2.1), y = 1104 - Math.abs(Math.sin(w)) * 12;
        const r = act(`crew${i}`, who[i], {hip: [x, y], sc: 1.72, turn: 0.86, lean: 5, emotion: i === 1 ? 'happy' : 'determined', near: [x - 34, y - 566], far: [x + 92, y - 566], feet: [[x + Math.cos(w) * 140, 1552 - Math.max(0, Math.sin(w)) * 54], [x - Math.cos(w) * 140, 1558 - Math.max(0, -Math.sin(w)) * 54]]});
        return {r, x, y};
      };
      const c = [0, 1, 2].map(man);
      return svg(cam(540, 900, 1.0, 1.03,
        <g transform="translate(0 86)">
          {K.room(1070, {door: [560, 440, 560], seed: 25, id: 'cw', line: 1.3})}
          {[0, 1, 2].map((i) => robot(300 + i * 250, 1330, 1.2, 1, 0.8 * (1 - go(shot_s - 0.25 - i * 0.3, 0.3)), i))}
          {c.map(({r, x}, i) => <g key={i}>{K.shadow(x, 1572, 180)}{r.legs}{r.body}{r.far}</g>)}
          {[0, 1].map((i) => {const a = c[i], b = c[i + 1], y0 = a.y - 452, y1 = b.y - 452; return i === 0 && <g key={i}><path d={`M${a.x - 70} ${y0} L${b.x + 170} ${y1} L${b.x + 170} ${y1 + 124} L${a.x - 70} ${y0 + 124} Z`} transform="translate(0 -236)" fill={STEEL} {...st(11)} /><path d={`M${a.x - 70} ${y0 + 90} L${b.x + 170} ${y1 + 90} L${b.x + 170} ${y1 + 124} L${a.x - 70} ${y0 + 124} Z`} transform="translate(0 -236)" fill={K.sh(STEEL, 0.4)} />{[0.25, 0.5, 0.75].map((q) => <path key={q} d={`M${lerp(a.x - 70, b.x + 170, q)} ${lerp(y0, y1, q) - 246} l0 144`} stroke={p.ink} strokeWidth={12} />)}</g>;})}
          {(() => {const b = c[2]; return <g transform={`translate(${b.x + 20} ${b.y - 610}) rotate(-4)`}><rect x={-150} y={-90} width={360} height={130} fill={mix(STEEL, '#ffffff', 0.3)} {...st(11)} /><rect x={-144} y={6} width={348} height={30} fill={K.sh(STEEL, 0.4)} /><ellipse cx={210} cy={-25} rx={26} ry={65} fill={mix(p.ink, p.shade, 0.4)} {...st(9)} /></g>;})()}
          {c.map(({r}, i) => <g key={i}>{r.near}</g>)}
          <g><path d="M-100 1960 L-60 1700 L300 1690 L340 1960 Z" fill={K.sh(BLUE, 0.15)} {...st(12)} />{K.duct(120, 1650, 1.1, 11)}</g>
        </g>));
    }
    // ============ s6-d: he and the young worker lift the finished louver together
    case 'hoist': {
      const s = said('cut', 0.3), up = ease(clamp01((s + 0.45) / 0.55)), w = said('workforce', 0.55), j = jolt(s - 0.1) * 6, y = lerp(1120, 830, up) + j;
      const a = act('hoist-a', TATE, {hip: [196, lerp(1205, 1152, up)], sc: 1.86, turn: 0.72, lean: lerp(20, 4, up), emotion: w > 0 ? 'proud' : 'determined', near: [366, y + 110], far: [384, y - 40], feet: [[270, 1650], [120, 1664]], knees: [-1, -1], glove: TAN});
      const b = act('hoist-b', RUIZ, {hip: [892, lerp(1200, 1156, up)], sc: 1.8, turn: -0.72, lean: lerp(-20, -4, up), emotion: w > 0 ? 'happy' : 'determined', near: [712, y + 110], far: [696, y - 40], feet: [[810, 1650], [960, 1664]], knees: [-1, -1]});
      return svg(cam(540, 860, 1.0, 1.06,
        <g>
          {K.room(1130, {door: null, seed: 27, id: 'hs', line: 1.2})}
          <g>{[0, 1, 2, 3, 4].map((i) => K.duct(110 + i * 220, 470, 0.7, [2, 10, 6, 11, 1][i], 0, i))}<path d="M-100 546 L1300 546" stroke={p.ink} strokeWidth={26} /><path d="M-100 546 L1300 546" stroke={K.sh(BLUE, 0.2)} strokeWidth={12} /></g>
          {K.shadow(210, 1668, 180)}{K.shadow(880, 1668, 180)}{a.legs}{b.legs}{a.body}{K.headcam(a)}{b.body}{a.far}{b.far}
          {K.louver(540, y, 340, 420, [0.7, 0.7, 0.7, 0.7, 0.7], Math.sin(shot_s * 8) * (1 - up) * 3)}{a.near}{b.near}
          {/* the cart waiting for it */}
          <g><path d="M250 1500 L830 1500 L830 1546 L250 1546 Z" fill={BLUE} {...st(11)} />{[330, 750].map((x) => <g key={x}><circle cx={x} cy={1600} r={52} fill={p.ink} /><circle cx={x} cy={1600} r={20} fill={STEEL} /></g>)}<path d="M290 1490 q250 -40 500 0" stroke="#e2503a" strokeWidth={26} fill="none" strokeLinecap="round" /></g>
          {K.slat(200, 1830, 700, 90, 4)}
        </g>));
    }
    // ============ s7-a: a tablet is pushed into her gloves
    case 'handed': {
      const s = said('tablet', 0.4), inn = go(shot_s + 0.06, 0.34), q = said('person', 0.8), tilt = go(s, 0.3), j = jolt(shot_s - 0.3) * 8;
      const tx = lerp(860, 560, inn), ty = 944 + j;
      const r = act('handed', SALGADO, {hip: [470, 1205], sc: 2.36, turn: 0.34, lean: q > 0 ? 4 : 1, emotion: q > -0.05 ? 'surprised' : 'neutral', near: [tx - 190, ty + 24], far: [tx + 186, ty + 24], glove: CGLOVE, cuff: '#e8563c', handK: 1.2});
      const arm = 1 - go(shot_s - 0.42, 0.4);
      return svg(cam(520, 840, 1.0, 1.07,
        <g transform="translate(0 -84)">
          {K.room(1190, {door: [-200, 520, 440], seed: 29, id: 'hd', wall: BAY, line: 0})}
          {K.welder(1090, 1560, 1.1, 0)}
          {r.body}{r.far}{r.near}
          {arm > 0 && <g transform={`translate(${lerp(420, 0, arm)} 0)`}><path d={`M${tx + 230} ${ty + 40} L1300 ${ty + 220}`} stroke={p.ink} strokeWidth={140} strokeLinecap="round" /><path d={`M${tx + 300} ${ty + 58} L1300 ${ty + 220}`} stroke="#c9527a" strokeWidth={120} /><path d={`M${tx + 230} ${ty + 40} L${tx + 280} ${ty + 52}`} stroke={SKIN_V3[0]} strokeWidth={104} strokeLinecap="round" /><path d={`M${tx + 190} ${ty + 4} l50 10 M${tx + 184} ${ty + 40} l50 8 M${tx + 194} ${ty + 74} l46 6`} stroke={p.ink} strokeWidth={42} strokeLinecap="round" /><path d={`M${tx + 190} ${ty + 4} l50 10 M${tx + 184} ${ty + 40} l50 8 M${tx + 194} ${ty + 74} l46 6`} stroke={SKIN_V3[0]} strokeWidth={28} strokeLinecap="round" /></g>}
          {K.tablet(tx, ty, 330, 200, lerp(9, -5, tilt), 'hd', live(330, 200, -10, 163, 109, 30, s > 0), {hers: true})}
          {grip([tx - 196, ty + 20], 1.5, 1)}{grip([tx + 196, ty + 20], 1.5, -1)}
          {K.bench(1230, {seed: 22})}{K.slat(300, 1204, 520, 50, -2, {k: 0.8})}{K.duct(860, 1140, 0.9, 6)}
        </g>));
    }
    // ============ s7-b: she carries it around a machine that is a stranger to her
    case 'walk': {
      const wk = shot_s * 6.6, x = lerp(210, 470, clamp01(shot_s / 1.3)), y = 1090 - Math.abs(Math.sin(wk)) * 11;
      const r = act('walk', SALGADO, {hip: [x, y], sc: 1.86, turn: 0.7, lean: 7, emotion: 'neutral', near: [x + 150, y - 160], far: [x + 230, y - 190], feet: [[x + Math.cos(wk) * 118, 1528 - Math.max(0, Math.sin(wk)) * 46], [x - Math.cos(wk) * 118, 1536 - Math.max(0, -Math.sin(wk)) * 46]], glove: CGLOVE, cuff: '#e8563c'});
      return svg(cam(560, 880, 1.0, 1.06,
        <g>
          {K.room(1100, {door: [40, 480, 420], seed: 31, id: 'wk', wall: BAY, line: 1.3})}
          {K.welder(960, 1500, 1.24, 0.1)}
          {K.shadow(x, 1538, 190)}{r.legs}{r.body}{r.far}<g transform={`rotate(-8 ${x + 214} ${y - 200})`}>{K.tablet(x + 222, y - 214, 190, 140, 0, 'wk', live(190, 140, 0, 96, 76, 22), {hers: true})}</g>{r.near}
        </g>));
    }
    // ============ s7-c: over the tablet. A green ring hunts across her live view and lands on the button
    case 'ring': {
      const s = said('normally', 0.6), land = clamp01((s + 0.12) / 0.14), w = 640, h = 470, bx = 443, by = 218;
      const hunt: Pt = [320 + Math.sin(shot_s * 7.4) * 190, 240 + Math.cos(shot_s * 5.2) * 120], rx = lerp(hunt[0], bx, ease(land)), ry = lerp(hunt[1], by, ease(land)), j = jolt(s) * 7, sway = Math.sin(shot_s * 4) * 10 * (1 - land);
      return svg(cam(540, 800, 1.02, 1.1,
        <g>
          {K.room(1180, {door: null, seed: 33, id: 'rg', wall: BAY, line: 0})}{K.welder(760, 1500, 1.36, 0)}
          <g transform={`translate(${sway} ${j})`}>
            {K.hand(214, 1030, 1.32, 30, 1, 'under', {col: CGLOVE, sleeve: PLUM})}{K.hand(866, 1030, 1.32, -30, -1, 'under', {col: CGLOVE, sleeve: PLUM})}
            {K.tablet(540, 770, w, h, -2, 'rg', <g><rect width={w} height={h} fill={mix(BAY, p.paper, 0.3)} /><rect y={h * 0.9} width={w} height={80} fill={p.ground} /><g transform={`translate(${-sway * 0.8} 0)`}>{K.welder(400, 790, 0.98, 0)}</g>{ring(rx, ry, lerp(84, 58, land) * (1 + Math.max(0, jolt(s)) * 0.2), 24)}</g>, {hers: true, bz: 44})}
            {K.hand(176, 1090, 1.32, 30, 1, 'over', {col: CGLOVE, sleeve: PLUM})}{K.hand(904, 1090, 1.32, -30, -1, 'over', {col: CGLOVE, sleeve: PLUM})}
          </g>
        </g>));
    }
    // ============ s7-d: two supervisors lean in and all three tilt together
    case 'coach': {
      const s = said('two', 0.18), c = said('coaching', 0.6), inn = go(s + 0.2, 0.32), tl = Math.sin(clamp01((c + 0.1) / 0.6) * Math.PI) * 6 + go(c, 0.4) * 2, tap = Math.max(0, Math.sin(shot_s * 11)) * 10;
      const a = act('coach-a', TRAN, {hip: [lerp(60, 190, inn), 1230], sc: 1.94, turn: 0.62, lean: lerp(4, 15, inn) + tl * 0.6, emotion: 'determined', near: [lerp(300, 442, inn) + tap, 900], far: [330, 1040]});
      const b = act('coach-b', HOLLIS, {hip: [lerp(1040, 916, inn), 1230], sc: 1.94, turn: -0.62, lean: lerp(-4, -13, inn) + tl * 0.6, emotion: c > 0 ? 'happy' : 'determined', near: [lerp(800, 652, inn) - tap, 880], far: [760, 1040]});
      const m = act('coach-m', SALGADO, {hip: [552, 1190], sc: 2.0, turn: 0.2, front: true, lean: tl * 0.5, emotion: c > 0 ? 'happy' : 'neutral', near: [396, 990], far: [708, 990], glove: CGLOVE, cuff: '#e8563c'});
      return svg(cam(550, 820, 1.0, 1.06,
        <g transform="translate(0 -140)">
          {K.room(1200, {door: [330, 480, 460], seed: 35, id: 'ch', wall: BAY, line: 0})}
          {a.body}{b.body}{a.far}{b.far}{m.body}{m.far}{m.near}
          <g transform={`rotate(${tl} 552 990)`}>{K.tablet(552, 968, 260, 150, 0, 'ch', live(260, 150, 0, 134, 76, 25), {hers: true})}</g>
          <g transform={`rotate(${tl} 552 990)`}>{grip([398, 990], 1.3, 1)}{grip([706, 990], 1.3, -1)}</g>{a.near}{b.near}
          <g transform="translate(0 60)">{K.bench(1200, {seed: 28, col: '#c98654', front: 'lockers'})}</g><g>{K.slat(300, 1226, 560, 60, 1)}</g>
        </g>));
    }
    // ============ s8-a: the tablet goes in its stand and she swings to the machine
    case 'stand': {
      const s = said('tablet', 0.55), set = ease(clamp01((shot_s + 0.25) / (Math.max(0.2, shot_s - s) + 0.25))), swing = go(s + 0.02, 0.42), j = jolt(s) * 9, walk = go(s + 0.1, 0.7);
      const tx = 236, ty = lerp(760, 860, set) + (s > 0 ? j : 0), x = lerp(548, 566, walk), y = 1122;
      const r = act('stand', SALGADO, {hip: [x, y], sc: 1.9, turn: lerp(-0.72, 0.8, swing), lean: lerp(-7, 9, swing), emotion: swing > 0.5 ? 'proud' : 'neutral',
        near: [lerp(352, 660, swing), lerp(ty + 118, 985, swing)], far: [lerp(286, 712, swing), lerp(ty + 146, 940, swing)], feet: [[lerp(486, 650, walk), 1560], [lerp(598, 492, walk), 1572]], glove: CGLOVE, cuff: '#e8563c'});
      return svg(cam(540, 880, 1.0, 1.06,
        <g>
          {K.room(1110, {door: [330, 450, 400], seed: 37, id: 'sd', wall: BAY, line: 1.2})}
          {K.welder(1010, 1530, 1.22, 0.1)}
          {/* the stand */}
          {K.shadow(236, 1580, 130)}<path d="M236 1030 L236 1570 M130 1576 L342 1576" stroke={p.ink} strokeWidth={42} strokeLinecap="round" /><path d="M236 1030 L236 1570 M130 1576 L342 1576" stroke={BLUE} strokeWidth={22} strokeLinecap="round" />
          <g>{K.tablet(tx, ty, 210, 250, lerp(-10, -3, set), 'sd', live(210, 250, 0, 112, 108, 32), {hers: true})}</g>
          <path d="M112 1010 L112 1046 L360 1046 L360 1010" stroke={p.ink} strokeWidth={36} fill="none" strokeLinejoin="round" strokeLinecap="round" /><path d="M112 1010 L112 1046 L360 1046 L360 1010" stroke={BLUE} strokeWidth={18} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          {s > 0 && s < 0.35 && K.ticks(236, 1010, 150, s / 0.35, p.ink, 9, 13)}
          {K.shadow(x, 1580, 170)}{r.legs}{r.body}{r.far}{swing > 0.75 && K.slat(734, 948, 260, 44, -4, {k: 0.7})}{r.near}
          <g>{K.duct(900, 1800, 1.5, 0)}{K.duct(640, 1850, 1.2, 10)}</g>
        </g>));
    }
    // ============ s8-b: at jaw height. The copper closes on her steel and a white spark jumps
    case 'spark': {
      const s = said('fused', 0.35), cl = ease(clamp01((s + 0.36) / 0.34)), on = s > 0 ? Math.max(0, 1 - s / 0.5) : 0, fl = s > 0 && s < 0.16 ? 1 : 0, glow = s > 0.05 ? 1 - go(s - 0.3, 0.8) * 0.4 : 0, Yt = lerp(560, 752, cl), jj = jolt(s) * 6;
      return svg(cam(560, 820, 1.04, 1.12,
        <g>
          <rect x={-300} y={-300} width={1700} height={2600} fill={fl ? '#fff2b8' : BAY} />{!fl && [0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${20 + i * 220} -300 L${20 + i * 220} 2300`} stroke={mix(BAY, '#2b5f8a', 0.3)} strokeWidth={9} />)}
          <path d="M-300 1330 L1400 1330 L1400 2300 L-300 2300 Z" fill={K.sh(p.ground, 0.25)} {...st(12)} />
          <g transform={`translate(0 ${jj})`}>
            {/* lower arm and tip */}
            <path d="M420 1300 L1400 1240 L1400 1560 L420 1450 Z" fill={K.sh(CREAM, 0.16)} {...st(15)} /><path d="M426 1412 L1400 1500 L1400 1552 L426 1444 Z" fill={K.sh(CREAM, 0.45)} /><path d="M470 1300 L470 1060 L520 930 L620 930 L670 1060 L670 1300 Z" fill={COPPER} {...st(14)} /><path d="M610 940 L664 1062 L664 1294 L610 1294 Z" fill={K.sh(COPPER, 0.4)} />
            {K.hand(120, 1010, 1.4, 82, 1, 'under', {col: CGLOVE, sleeve: PLUM})}
            <g>{K.slat(500, 850, 900, 74, -1, {row: 'none'})}{K.slat(560, 905, 900, 66, -1, {row: 'none'})}</g>
            {K.hand(96, 1030, 1.4, 82, 1, 'over', {col: CGLOVE, sleeve: PLUM})}
            {/* upper arm and tip */}
            <g transform={`translate(0 ${Yt - 752})`}><path d="M420 390 L1400 300 L1400 640 L420 540 Z" fill={CREAM} {...st(15)} /><path d="M426 500 L1400 580 L1400 632 L426 534 Z" fill={K.sh(CREAM, 0.4)} /><path d="M470 536 L470 690 L520 812 L620 812 L670 690 L670 536 Z" fill={COPPER} {...st(14)} /><path d="M610 540 L664 540 L664 690 L614 806 Z" fill={K.sh(COPPER, 0.4)} /></g>
            {glow > 0 && <ellipse cx={570} cy={872} rx={76} ry={44} fill={mix('#ffcf3a', '#ffffff', on)} stroke="#f0701e" strokeWidth={14} opacity={glow} />}
          </g>
          {on > 0 && <g transform={`translate(570 872) rotate(${Math.floor(s * 30) * 17})`}><path d={Array.from({length: 24}).map((_, i) => {const a = (i / 24) * Math.PI * 2, q = i % 2 ? 90 : (230 + hash01(i + Math.floor(s * 30)) * 200) * on; return `${i ? 'L' : 'M'}${Math.cos(a) * q} ${Math.sin(a) * q}`;}).join(' ') + ' Z'} fill="#ffffff" stroke={p.ink} strokeWidth={11} strokeLinejoin="round" /></g>}
          {s > 0.02 && s < 0.9 && Array.from({length: 14}).map((_, i) => {const a = hash01(i * 3.1) * Math.PI * 2, v = 380 + hash01(i) * 520, x = 570 + Math.cos(a) * v * s, y = 872 + Math.sin(a) * v * s + 700 * s * s; return <path key={i} d={`M${x} ${y} l${-Math.cos(a) * 40} ${-Math.sin(a) * 40 - s * 30}`} stroke={i % 2 ? '#f0701e' : '#ffffff'} strokeWidth={13} strokeLinecap="round" />;})}
        </g>));
    }
    // ============ s8-c: the spark in her glasses, the tablet behind her head for nobody
    case 'eyes': {
      const g = said('glancing', 0.3), sc = said('screen', 0.7), fl = Math.max(0, Math.sin(shot_s * 26)) * (shot_s < 0.9 ? 1 : 0.0), nod = go(sc, 0.3);
      const W: Pt = [806, 918];
      const r = act('eyes', SALGADO, {hip: [372, 1284 + nod * 8], sc: 2.5, turn: 0.62, lean: 12 + nod * 3, emotion: g > 0.3 ? 'happy' : 'neutral', near: [566, 962], far: [684, 962], glove: CGLOVE, cuff: '#e8563c', handK: 1.3});
      const eye = (lx: number) => r.put(lx, -560 * 0.9 + 42 - 2);
      return svg(cam(560, 800, 1.0, 1.05,
        <g>
          {K.room(1200, {door: null, seed: 39, id: 'ey', line: 0, wall: BAY})}
          <path d="M150 760 L150 1300" stroke={p.ink} strokeWidth={44} /><path d="M150 760 L150 1300" stroke={BLUE} strokeWidth={24} />
          {K.tablet(158, 620, 190, 230, -3, 'ey', live(190, 230, 0, 102 + Math.sin(t * 4) * 5, 100, 31 + Math.sin(t * 8) * 4), {hers: true})}
          {r.body}
          {/* light from the weld on her clear glasses */}
          {fl > 0.2 && [2, 27].map((lx) => {const q = eye(lx); return <path key={lx} d={`M${q[0] - 17} ${q[1] + 12} l23 -26`} stroke="#ffffff" strokeWidth={12} strokeLinecap="round" />;})}
          {/* the welder itself: its copper jaws are closed on the steel she is holding */}
          {r.far}{K.slat(W[0] - 86, W[1] + 6, 470, 34, -2, {row: 'none', k: 0.8})}{K.slat(W[0] - 40, W[1] + 34, 420, 32, -2, {row: 'none', k: 0.8})}
          {K.welder(W[0] + 286 * 1.34, W[1] + 618 * 1.34 + 8, 1.34, 1)}
          <ellipse cx={W[0]} cy={W[1] + 12} rx={shot_s < 0.9 ? 54 + fl * 14 : 40} ry={shot_s < 0.9 ? 34 + fl * 10 : 24} fill={mix('#ffcf3a', '#ffffff', shot_s < 0.9 ? 0.55 : 0)} stroke="#f0701e" strokeWidth={11} />
          {r.near}
          {shot_s < 1.0 && Array.from({length: 11}).map((_, i) => {const q = (shot_s * 2.1 + hash01(i * 2.7)) % 1, a = lerp(-0.62, 1.9, hash01(i * 5.3)), v = 130 + hash01(i) * 190, x = W[0] + Math.cos(a) * v * q + 20, y0 = W[1] + 14 + Math.sin(a) * v * q * 0.9 + 130 * q * q; return <path key={i} d={`M${x} ${y0} l${Math.cos(a) * 30} ${Math.sin(a) * 26 + 10 * q}`} stroke={i % 2 ? '#ffffff' : '#f0701e'} strokeWidth={12} strokeLinecap="round" />;})}
          {K.bench(1300, {seed: 41, col: '#d9d2bd', front: 'panel'})}{K.duct(300, 1240, 0.9, 13)}{K.duct(560, 1250, 0.8, 12)}
        </g>));
    }
    // ============ s9-a: his first framing, her gloves. The joined steel turns over and the wall asks
    case 'turn': {
      const q = [said('what', 0.03), said('you', 0.15), said('at', 0.26)], over = ease(clamp01((said('nobody', 0.42) + 0.5) / 0.5)), rock = Math.sin(t * 2.6) * 3, rot = lerp(-24, 3, over) + rock * 0.6, z = ease(clamp01(shot_s / 3.2)), sq = Math.abs(Math.cos(over * Math.PI));
      return svg(<g>
        <g transform={`translate(540 960) scale(${lerp(1, 1.05, z)}) translate(-540 -960)`}>
          <rect x={-300} y={-300} width={1700} height={1400} fill={BAY} />{Array.from({length: 13}).map((_, i) => <path key={i} d={`M${-260 + i * 140} -300 L${-260 + i * 140} 800`} stroke={mix(BAY, '#2b5f8a', 0.22)} strokeWidth={5} />)}
          <rect x={-300} y={640} width={1700} height={170} fill={mix(BAY, '#2b5f8a', 0.45)} /><path d="M-300 640 L1400 640" stroke={p.ink} strokeWidth={6} />{[0, 1, 2, 3].map((i) => <path key={i} d={`M${60 + i * 180} ${690 + hash01(i) * 60} l80 -6`} stroke={mix(BAY, p.ink, 0.5)} strokeWidth={7} strokeLinecap="round" />)}
          {/* the tablet, playing to nobody */}
          <path d="M820 760 L820 900" stroke={p.ink} strokeWidth={36} /><path d="M820 760 L820 900" stroke={BLUE} strokeWidth={18} />{K.tablet(820, 738, 170, 190, 5, 'tn', live(170, 190, 0, 92 + Math.sin(t * 4) * 4, 82, 25 + Math.sin(t * 8) * 3), {hers: true})}
          <path d="M-300 830 L1400 800 L1400 2300 L-300 2300 Z" fill={CREAM} {...st(14)} />{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${60 + i * 170} ${1300 + hash01(i) * 220} l${70 + hash01(i * 3) * 60} -8`} stroke={K.sh(CREAM, 0.4)} strokeWidth={10} strokeLinecap="round" />)}
          {/* loose slats, not joined yet */}
          {[0, 1, 2].map((i) => <g key={`d${i}`} transform={`translate(${560 - i * 26} ${1590 - i * 92}) rotate(${i * 2 - 3})`}><rect x={-390} y={-52} width={780} height={104} rx={6} fill={i % 2 ? mix(STEEL, '#ffffff', 0.35) : STEEL} {...st(11)} /><rect x={-384} y={18} width={768} height={28} fill={K.sh(STEEL, 0.4)} />{[-300, -200, -100, 0, 100, 200, 300].map((x) => <ellipse key={x} cx={x} cy={-14} rx={12} ry={9} fill={K.sh(STEEL, 0.5)} stroke={p.ink} strokeWidth={5} />)}</g>)}
          <path d="M-100 1960 L-60 1740 Q540 1560 1140 1740 L1180 2300 L-100 2300 Z" fill={PLUM} {...st(12)} /><path d="M540 1620 L540 2200" stroke={mix(PLUM, p.paper, 0.4)} strokeWidth={12} />
          <g transform={`translate(${rock} ${rock * 0.6 - 50})`}>
            {K.hand(214, 1090, 1.42, 58 + rock, 1, 'under', {col: CGLOVE, sleeve: PLUM})}{K.hand(872, 1096, 1.42, -58 + rock, -1, 'under', {col: CGLOVE, sleeve: PLUM})}
            <g transform={`translate(540 960) rotate(${rot}) scale(1 ${Math.max(0.12, sq)})`}><rect x={-410} y={-116} width={820} height={232} rx={6} fill={STEEL} {...st(12)} /><rect x={-404} y={-110} width={808} height={22} fill="#ffffff" opacity={0.7} /><rect x={-404} y={78} width={808} height={32} fill={K.sh(STEEL, 0.38)} /><path d="M-404 0 L404 0" stroke={p.ink} strokeWidth={9} />{over > 0.5 && [0].map((x) => <g key={x}><circle cx={x} cy={0} r={38} fill="#e8a13c" stroke={p.ink} strokeWidth={8} /><circle cx={x} cy={0} r={10} fill={K.sh(COPPER, 0.4)} /></g>)}</g>
            {K.hand(184, 1116, 1.42, 58 + rock, 1, 'over', {col: CGLOVE, sleeve: PLUM})}{K.hand(902, 1120, 1.42, -58 + rock, -1, 'over', {col: CGLOVE, sleeve: PLUM})}
          </g>
        </g>
        {/* the ask, painted on the wall */}
        {ASK.map((l, i) => {const k = clamp01((q[i] + 0.12) / 0.2); return k > 0 && <g key={l} opacity={k} transform={`translate(0 ${(1 - ease(k)) * 26})`}><Txt P={P} x={196} y={372 + i * 86} size={76} anchor="start" spacing={0}>{l}</Txt></g>;})}
      </g>);
    }
    default:
      return svg(<rect width={1080} height={1920} fill={grey} />);
  }
};

export default HandsKnowFilm;
