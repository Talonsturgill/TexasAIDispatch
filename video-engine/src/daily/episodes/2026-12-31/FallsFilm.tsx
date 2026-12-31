import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {FilmRenderProps} from '../../../modern/types';
import {HAIR_V3, SKIN_V3, personFromSpec} from '../../../look3/FigureV3';
import {clamp01, ease, hash01, jolt, lerp, mix, pop, usePaint} from '../2026-12-07/parts';
import {makeAct, type Pt} from './acting';
import {makeKit, on, spline, wander, type P2} from './kit';

/**
 * bat-falls-1231 (filed December 31st, 2026): "The falls that never happened". Researchers at a Zapata County wind farm taught an AI to
 * spot falling bats on heat video, partly with thousands of simulated falls. Every shot is a coded drawing in look v3.
 * THE RULE OF THE PICTURE: coral loops are living bats, a yellow line is a fall, solid dots are real or flagged, hollow rings are pretend.
 * Counts drawn as counts are exact: 189 flagged, 165 judged false, 23 at flags, 1 likely fall nobody found. No dead bat is ever drawn.
 * BANDS: hook y 190 to 595 to 3 s, chips top left (y 250 to 400), captions y 1050 to 1250. The action sits between. People are role ids.
 */
const ZAMORA = personFromSpec('biologist-zamora', {skin: SKIN_V3[4], hair: 'curly', hairColor: HAIR_V3[0], hat: 'none', top: 'snap', shirt: '#4f9a62', pants: '#4a4a6a', trim: '#f3ecdc',
  face: {head: 'round', jaw: 'soft', nose: 'broad', age: 'none', glasses: 'round', facialHair: 'none', brows: 'thick', hairline: 'mid', ears: 'small'}, body: {build: 'average', posture: 'upright', height: 0.97, shoulders: 'average'}});
const BENA = personFromSpec('searcher-benavides', {skin: SKIN_V3[3], hair: 'short', hairColor: '#b9b2a6', hat: 'cap', top: 'snap', shirt: '#a9c0ee', pants: '#5b5480', trim: '#f3ecdc',
  face: {head: 'round', jaw: 'soft', nose: 'aquiline', age: 'wrinkles', glasses: 'none', facialHair: 'none', brows: 'thick', hairline: 'mid', ears: 'large'}, body: {build: 'slim', posture: 'upright', height: 1.02, shoulders: 'average'}});
const LOZA = personFromSpec('installer-lozano', {skin: SKIN_V3[2], hair: 'buzz', hairColor: HAIR_V3[1], hat: 'none', top: 'tee', shirt: '#8fcfc2', pants: '#3c5a78', trim: '#f3ecdc',
  face: {head: 'round', jaw: 'soft', nose: 'straight', age: 'none', glasses: 'none', facialHair: 'none', brows: 'straight', hairline: 'low', ears: 'medium'}, body: {build: 'slim', posture: 'upright', height: 1.08, shoulders: 'average'}});
const MONT = personFromSpec('reviewer-montemayor', {skin: SKIN_V3[1], hair: 'bun', hairColor: '#d4d0ca', hat: 'none', top: 'polo', shirt: '#a04fa6', pants: '#3f3f5c', trim: '#f3ecdc',
  face: {head: 'square', jaw: 'soft', nose: 'straight', age: 'wrinkles', glasses: 'rect', facialHair: 'none', brows: 'arched', hairline: 'mid', ears: 'small'}, body: {build: 'heavy', posture: 'upright', height: 0.94, shoulders: 'average'}});
const TECH = personFromSpec('wind-tech-cantu', {skin: SKIN_V3[3], hair: 'bun', hairColor: HAIR_V3[0], hat: 'hardhat', top: 'snap', shirt: '#8a86d6', pants: '#3f3f5c', trim: '#f3ecdc',
  face: {head: 'round', jaw: 'soft', nose: 'button', age: 'none', glasses: 'none', facialHair: 'none', brows: 'arched', hairline: 'mid', ears: 'small'}, body: {build: 'broad', posture: 'upright', height: 0.98, shoulders: 'average'}});
const GLOVE = '#d9b27a';

// frame 0's bat starts where the last frame's bat ends
const LOOP = spline([[1190, 470], [960, 660], [640, 900], [330, 930], [150, 780], [300, 640], [600, 690], [860, 860], [1010, 760], [900, 640], [640, 760], [330, 820], [-160, 700]]);
const A1 = spline([[-120, 700], [180, 620], [470, 720], [720, 920], [940, 860], [930, 680], [720, 640], [480, 800], [220, 960], [-140, 900]]);
const A2 = spline([[1200, 560], [900, 760], [600, 760], [330, 660], [160, 780], [330, 930], [700, 860], [1200, 980]]);
const A3 = spline([[-120, 1000], [300, 860], [640, 980], [1000, 940], [1200, 760]]);
const TANGLE = Array.from({length: 34}).map((_, i) => wander(i + 1, -140, 260, 1220, 1120, 8));
const LINKS = [spline([[60, 520], [260, 440], [470, 560], [520, 760], [380, 880], [230, 770], [360, 620], [660, 600], [1010, 470]]), spline([[1020, 640], [860, 720], [760, 890], [880, 1000], [1010, 900]]), spline([[70, 980], [230, 1000], [420, 960], [600, 990], [700, 1010]])];
const PICK = spline([[-80, 900], [220, 940], [420, 780], [330, 590], [160, 660], [250, 850], [540, 860], [700, 700], [640, 640]]);
const HUBS = spline([[1420, 720], [1060, 600], [740, 480], [420, 470], [100, 560], [-300, 640]]);
const ASKL = spline([[600, 662], [330, 655], [132, 566], [98, 390], [196, 238], [510, 196], [830, 226], [934, 390], [888, 575], [620, 662], [470, 752], [560, 838]]);
/** where the ask's ring has closed; after that the bat flies on with no dots behind it */
const RING = (() => {let b = 1, e = 1e9; ASKL.q.forEach(([x, y], i) => {const w = ASKL.d[i] / ASKL.len, q = Math.hypot(x - 600, y - 662); if (w > 0.6 && q < e) {e = q; b = w;}}); return b - 0.004;})();
/** 189 flagged lines, exactly, on a loose lattice */
const FLAGS = Array.from({length: 189}).map((_, i) => {const c = i % 21, r = Math.floor(i / 21); return {x: 40 + c * 50 + (hash01(i * 3.7) - 0.5) * 26, y: 420 + r * 66 + (hash01(i * 5.1) - 0.5) * 24, a: (hash01(i * 2.3) - 0.5) * 16, k: hash01(i * 9.7)};});
/** the 165 judged false: everything but 24 seeded survivors */
const KEEP = new Set(FLAGS.map((f, i) => ({i, k: f.k + (f.x < 620 && f.y > 440 ? 2 : 0) + (f.y > 620 && f.x < 920 ? 2 : 0)})).sort((a, b) => a.k - b.k).slice(0, 24).map((q) => q.i));

const svg = (children: React.ReactNode) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

export const FallsFilm: React.FC<FilmRenderProps> = ({board, shot, time_s, shot_s}) => {
  const frame = useCurrentFrame();
  const P = usePaint();
  const p = P.p, t = time_s, disp = P.voice.display;
  const act0 = makeAct(frame, p);
  const act = ((id: string, who: Parameters<typeof act0>[1], o: Parameters<typeof act0>[2]) => act0(id, who, {...o, turn: Math.max(-0.3, Math.min(0.3, o.turn)), feet: o.feet ?? [[o.hip[0] - 34 * o.sc, o.hip[1] + 288 * o.sc], [o.hip[0] + 34 * o.sc, o.hip[1] + 288 * o.sc]]})) as typeof act0;
  const K = makeKit(p, t), st = K.st;
  const spoken = ((board as unknown as {words?: {word: string; start: number}[]}).words ?? []);
  /** seconds since this shot's word is spoken */
  const said = (word: string, fallback: number) => {
    const hit = spoken.find((q) => q.start >= shot.start_s - 0.25 && q.start <= shot.start_s + shot.duration_s + 0.25 && q.word.toLowerCase().replace(/[^a-z0-9'-]/g, '').startsWith(word));
    return hit ? time_s - hit.start : shot_s - fallback * shot.duration_s;
  };
  const u = clamp01(shot_s / Math.max(0.5, shot.duration_s));
  const cam = (cx: number, cy: number, z0: number, z1: number, children: React.ReactNode, near: React.ReactNode = null, dx = 0, dy = 0) => (
    <g><g transform={`translate(${cx + dx * ease(u)} ${cy + dy * ease(u)}) scale(${lerp(z0, z1, ease(u))}) translate(${-cx} ${-cy})`}>{children}</g>{near && <g transform={`translate(540 1500) scale(${lerp(1, 1 + (z1 - z0) * 2, ease(u))}) translate(-540 -1500)`}>{near}</g>}</g>
  );
  const go = (s: number, d: number) => ease(clamp01(s / d));
  const drop = (s: number, d: number) => {const q = clamp01(s / d); return q * q;};
  const mini = (f: {x: number; y: number; a: number}, i: number, lit: number, r = 6.2, col = p.accent, sp = 15) => <g key={i} transform={`translate(${f.x} ${f.y}) rotate(${f.a})`}>{[0, 1, 2, 3].map((k) => <circle key={k} cx={0} cy={(k - 1.5) * sp} r={r * (0.55 + 0.45 * lit)} fill={lit > 0.5 ? col : mix(p.shade, p.ink, 0.12)} />)}</g>;
  const monitor = (x: number, y: number, w: number, h: number, id: string, screen: React.ReactNode) => <g><path d={`M${x + w * 0.4} ${y + h} L${x + w * 0.6} ${y + h} L${x + w * 0.64} ${y + h + 150} L${x + w * 0.36} ${y + h + 150} Z`} fill={mix(p.shade, p.ink, 0.3)} {...st(10)} /><rect x={x - 28} y={y - 28} width={w + 56} height={h + 56} rx={26} fill={mix(p.sky, p.paper, 0.3)} {...st(12)} /><clipPath id={`bf-${id}`}><rect x={x} y={y} width={w} height={h} rx={8} /></clipPath><g clipPath={`url(#bf-${id})`}><rect x={x} y={y} width={w} height={h} fill={K.NIGHT} />{screen}</g><rect x={x} y={y} width={w} height={h} rx={8} fill="none" {...st(8)} /></g>;

  switch (shot.view) {
    // ============ s1-a: alive. A bat swoops at us and its dots write a loop
    case 'loop': {
      const v = 0.3 + 0.42 * u, [x, y, a] = on(LOOP, v), near = 1.15 + 0.6 * Math.exp(-Math.pow((shot_s - 0.88) / 0.5, 2));
      return svg(cam(540, 820, 1.0, 1.08,
        <g>{K.fill(K.NIGHT)}{K.stars(46, 2, 1100)}{K.turbine(850, 700, 1275, 330, 12 + t * 78, 0.35)}{K.mesquite(1010, 1290, 0.8, 2)}{K.land(1270)}{K.mesquite(300, 1310, 0.7, 5)}
          {K.dots(LOOP, 0, v - 0.015, {r: 11, gap: 31})}{K.flyer(A2, 0.1 + 0.5 * u, 0.36, 0.3, {trail: 0.3, r: 6, gap: 20})}
          {K.bat(x, y, near, K.flap(5.6), Math.cos(a * Math.PI / 180) * 16 - 6)}</g>,
        <g>{K.heatCam(300, 1520, 1.25, -34)}{K.pear(900, 1900, 1.55)}{K.tufts(1900, 12, 120)}</g>));
    }
    // ============ s1-b: one line drops dead straight through every loop
    case 'drop-line': {
      const f = said('falling', 0.14), k = drop(f + 0.17, 0.42), hang = go(f - 0.25, 0.6), j = jolt(f - 0.24) * 12;
      return svg(<g transform={`translate(0 ${j})`}>{cam(560, 820, 1.12, 1.2,
        <g>{K.fill(K.DEEP)}{K.stars(40, 7, 1100)}{K.tower(840, 640, 1236, 26, 60)}{K.rotor(840, 630, 400, 34, 48 + shot_s * 105, 0.4)}{K.dots(A1, 0, 1, {r: 13, gap: 36})}{K.dots(A2, 0, 1, {r: 13, gap: 36})}{K.dots(A3, 0, 1, {r: 13, gap: 36})}
          {K.flyer(A1, 0.55 + 0.25 * u, 0.72, 0.4, {trail: 0})}{K.flyer(A2, 0.6 + 0.3 * u, 0.6, 0.1, {trail: 0})}
          {K.fall([600, 480], [652, 1000], k * 0.72 + hang * 0.05, {r: 21, gap: 54, edge: 9})}{k > 0 && K.fold(lerp(600, 650, k), lerp(480, 905, k) + hang * 28, 1.4, -6 + hang * 5)}{K.land(1230)}</g>,
        <g>{K.yucca(210, 1860, 2.0, 6)}{K.mesquite(900, 1850, 1.7, 8)}</g>)}</g>);
    }
    // ============ s1-c: a finger on a key, and the line turns out to be hollow
    case 'key': {
      const q = said('partly', 0.12), press = q < 0 ? go(q + 0.12, 0.12) : 1 - go(q - 0.12, 0.2), hol = clamp01((q - 0.02) / 0.42);
      return svg(cam(540, 860, 1.0, 1.06,
        <g>{K.fill(mix(p.ground, p.shade, 0.42))}<path d="M-300 1190 L1400 1190 L1400 2500 L-300 2500 Z" fill={mix(p.ground, p.paper, 0.12)} {...st(12)} />
          {monitor(90, 400, 900, 610, 'key', <g>{K.dots(A1, 0, 1, {r: 11, gap: 32})}{K.dots(A2, 0, 1, {r: 11, gap: 32})}{K.fall([560, 420], [622, 990], 1, {r: 24, gap: 60, hol, edge: 8})}</g>)}</g>,
        <g><path d="M-60 1330 L1140 1300 L1200 1900 L-120 1930 Z" fill={mix(p.sky, p.paper, 0.3)} {...st(12)} />
          {Array.from({length: 15}).map((_, i) => {const c = i % 5, r = Math.floor(i / 5), hit = i === 7, d = hit ? press * 20 : 0, x = 30 + c * 212 - r * 12, y = 1350 + r * 176; return <g key={i}><rect x={x} y={y + 14} width={190} height={152} rx={22} fill={mix(p.shade, p.ink, 0.2)} {...st(8)} /><rect x={x} y={y + d} width={190} height={138} rx={22} fill={hit ? p.paper : mix(p.shade, p.paper, 0.42)} {...st(9)} /></g>;})}
          {K.hand(766, 1836 + press * 34 - (1 - press) * 40, -148, 1.75, ZAMORA.skin ?? '#a96f45', '#4f9a62', 'point', -1)}</g>));
    }
    // ============ s1-d: her pretend falls wink out, and she grins
    case 'grin': {
      const n = said('never', 0.28), h = said('happened', 0.57), g = go(h + 0.1, 0.18), fl = go(n + 0.36, 0.34), fly = Math.sin(clamp01((n + 0.02) / 0.3) * Math.PI);
      const r = act('grin', ZAMORA, {hip: [530, 1500 - g * 20], sc: 3.8, turn: -0.16, lean: lerp(3, -5, g), emotion: h > -0.04 ? 'excited' : 'thinking', near: [lerp(900, 900, fl) + fly * 70, lerp(1190, 790, fl) + jolt(n) * 20], far: [250, 1560], nearBend: -1, farBend: -1, nearOpen: fl > 0.5});
      const cols: [number, number][] = [[80, 0.3], [190, 0.22], [905, 0], [1010, 0.07]];
      return svg(cam(540, 700, 1.0, 1.07,
        <g>{K.fill(mix(p.sky, p.shade, 0.55))}<clipPath id="bf-win"><rect x={-200} y={330} width={560} height={600} /></clipPath><rect x={-200} y={330} width={560} height={600} fill={K.NIGHT} {...st(13)} /><g clipPath="url(#bf-win)">{K.stars(40, 3, 930)}{K.turbine(150, 640, 990, 150, t * 60, 0.3)}</g><path d="M-200 930 L380 930" {...st(26)} />
          {r.legs}{r.near}{r.body}{r.far}
          {cols.map(([x, d], i) => <g key={i}>{K.fall([x, 400 + i * 14], [x + 18, 880], clamp01((shot_s + 0.6 - d) / 0.24), {r: 20, gap: 56, hol: 1, edge: 7, gone: clamp01((n - 0.02 - d) / 0.16) * 1.05})}{n - d < 0.14 && K.fold(x + 20, 918, 0.84 * (1 - clamp01((n - d) / 0.14)), -4 + 5 * Math.sin(t * 5 + i), p.paper)}{n - d > 0 && n - d < 0.26 && [0, 1, 2, 3].map((m) => <path key={m} d={`M${x + 10} ${500 + m * 140} m${-30 - (n - d) * 120} 0 l-22 0 m${84 + (n - d) * 240} 0 l22 0`} stroke={p.accent} strokeWidth={9} strokeLinecap="round" />)}</g>)}</g>,
        <g>{n > 0.05 && Array.from({length: 14}).map((_, i) => {const s = n - 0.05 - (i % 2) * 0.22, x = [70, 200, 900, 1000][i % 4] + (hash01(i * 3.7) - 0.5) * 130; return s > 0 && <circle key={i} cx={x + Math.sin(s * 6 + i) * 14} cy={520 + hash01(i * 5.3) * 380 + s * 330} r={9 * (1 - clamp01((s - 0.4) / 0.6)) + 2} fill={p.accent} stroke={p.ink} strokeWidth={4} />;})}<path d="M-100 1700 L1200 1700 L1200 2000 L-100 2000 Z" fill={mix(p.ground, p.paper, 0.2)} {...st(13)} /><path d="M190 1510 L890 1490 L930 1712 L160 1712 Z" fill={mix(p.sky, p.paper, 0.3)} {...st(13)} /><path d="M430 1590 L650 1584 M434 1632 L654 1626" {...st(13)} opacity={0.55} /></g>));
    }
    // ============ s2-a: the exact county, and a turbine grows out of it
    case 'map': {
      const z = said('zapata', 0.4), k = lerp(2.35, 4.1, go(shot_s - 0.05, 0.75)), lit = go(z + 0.24, 0.16), up = pop(z - 0.18, 0.4), cx = 226, cy = 338, X = lerp(560, 520, u), Y = lerp(980, 900, go(shot_s, 0.75));
      return svg(<g>{K.fill(mix(p.ground, p.shade, 0.42))}{Array.from({length: 30}).map((_, i) => <path key={i} d={`M${hash01(i * 3.1) * 700 - 40} ${760 + hash01(i * 7.7) * 1100} q26 -34 54 0 t50 4`} fill="none" stroke={mix(p.ground, p.ink, 0.5)} strokeWidth={8} strokeLinecap="round" />)}
        <g transform={`translate(${X - cx * k} ${Y - cy * k}) scale(${k})`}><path d="M284 366 Q276 430 282 520 T262 900 L1000 900 L1000 222 L370 224 L290 262 L276 330 Z" fill={mix(p.sky, p.ink, 0.12)} stroke={p.ink} strokeWidth={3} />{Array.from({length: 9}).map((_, i) => <path key={i} d={`M${310 + (i % 2) * 20} ${330 + i * 34} q14 -7 28 0 t28 0 t28 0 t28 0`} fill="none" stroke={mix(p.sky, p.paper, 0.35)} strokeWidth={2} />)}</g>
        {K.map(X - cx * k, Y - cy * k, k, lit)}
        <g transform={`translate(${X} ${Y})`}>{lit > 0 && lit < 1 && <circle r={60 + lit * 130} fill="none" stroke={p.paper} strokeWidth={16 * (1 - lit)} />}<g transform={`scale(1 ${up})`}>{K.turbine(0, -390, 0, 220, t * 100, 0.3)}</g></g>
        {K.big(330, 1500, 'MEXICO', 84, disp, {w: 16})}{K.big(812, 1560, 'GULF', 58, disp, {w: 14})}
        {K.flyer(spline([[1180, 700], [900, 560], [760, 700], [900, 820], [1180, 760]]), 0.15 + u * 0.7, 0.42, 0.2, {trail: 0.4, r: 8, gap: 24})}</g>);
    }
    // ============ s2-b: looking up. Small living things, one enormous blade
    case 'tower': {
      const deg = 20 + shot_s * 88, wh = [A1, A2, A3];
      return svg(cam(560, 700, 1.0, 1.09,
        <g>{K.fill(K.VIOLET)}{K.stars(50, 11, 1200)}{K.moon(170, 560, 78)}
          {K.tower(660, 520, 1960, 44, 150)}<rect x={596} y={452} width={176} height={104} rx={16} fill={mix(K.STEEL, p.shade, 0.25)} {...st(9)} />
          {K.dots(A3, 0, 0.2 + 0.6 * u, {r: 8})}{K.rotor(660, 500, 860, 46, deg, 0.35)}
          {wh.map((w, i) => <g key={i}>{K.flyer(w, 0.12 + i * 0.1 + 0.55 * u, 0.62 + i * 0.12, i * 0.3, {trail: 0.42, r: 9, gap: 27})}</g>)}</g>,
        <g>{K.mesquite(170, 1860, 1.8, 3)}{K.mesquite(1000, 1920, 1.3, 9)}{K.tufts(1910, 14, 110)}</g>));
    }
    // ============ s2-c: a line comes down, and a person marks where it ended
    case 'flag': {
      const b = said('blades', 0.08), f = drop(b + 0.12, 0.34), kl = said('kill', 0.6), pl = go(kl + 0.2, 0.22), j = jolt(kl), day = go(shot_s - 0.42, 0.24), hill = mix(p.ground, p.paper, 0.14);
      const fx = 400, fy = 1000, hx = fx + 10, hy = lerp(730, 800, pl) + j * 5;
      const r = act('flag', BENA, {hip: [690, 1290], sc: 1.7, turn: -0.62, lean: lerp(-4, -15, pl), emotion: pl > 0.5 ? 'worried' : 'thinking', near: [hx + 16, hy + 128], far: [hx + 4, hy + 84], kneeling: true, feet: [[465, 1540], [905, 1534]], knees: [-1, -1]});
      return svg(cam(520, 860, 1.0, 1.06,
        <g>{K.fill(K.NIGHT)}{K.stars(34, 21, 800)}<g opacity={day}>{K.fill(K.DAWN)}<path d="M-300 640 Q500 600 1400 650 L1400 1000 L-300 1000 Z" fill={K.ROSE} /></g>{K.turbine(930, 480, 900, 150, t * 40, 0.1)}{K.mesquite(150, 900, 0.7, 4)}{K.land(880)}<g opacity={day}>{K.land(880, {earth: hill})}</g>
          {f < 1 || shot_s < 0.7 ? K.fall([330, 330], [fx - 14, 900], f * 0.8, {r: 18, gap: 50, edge: 7, gone: go(shot_s - 0.4, 0.22) * 1.1}) : null}{f > 0 && day < 1 && <g opacity={1 - day}>{K.fold(lerp(330, fx - 20, f), lerp(330, 890, f), 1.25, -6)}</g>}{K.tufts(1010, 6, 70, undefined, 3, 300, 520)}
          <g opacity={day}>{K.shadow(700, 1540, 260)}{r.legs}{r.body}<g transform={`translate(${2 * hx} 0) scale(-1 1)`}>{K.flagPin(hx, hy + 200, 1.6)}</g>{r.far}{r.near}<ellipse cx={hx} cy={fy + 4} rx={54} ry={12} fill={mix(hill, p.ink, 0.4)} opacity={pl} /></g></g>,
        <g>{K.brush(150, 1890, 1.4, 2)}{K.tufts(1900, 15, 130, mix(p.ground, p.paper, 0.5), 5)}</g>));
    }
    // ============ s3-a: barely any wind
    case 'cups': {
      const l = said('light', 0.6), a = t * 1.7, sag = Math.sin(t * 1.3) * 10, arms = [0, 1, 2].map((i) => a + i * Math.PI * 2 / 3);
      const cup = (q: number, i: number) => {const x = Math.cos(q) * 250, y = Math.sin(q) * 56, f = Math.sin(q); return <g key={i}><path d={`M0 0 L${x} ${y}`} {...st(24)} /><path d={`M0 0 L${x} ${y}`} stroke={K.STEEL} strokeWidth={11} /><g transform={`translate(${x} ${y}) scale(${1 + f * 0.14})`}><ellipse rx={76} ry={74} fill={mix(p.sky, p.paper, 0.3)} {...st(10)} /><ellipse cx={-Math.sin(q) * 14} rx={Math.abs(Math.cos(q + 0.5)) * 40 + 20} ry={60} fill={mix(p.shade, p.ink, 0.15)} {...st(7)} /></g></g>;};
      return svg(cam(500, 760, 1.04, 1.12,
        <g>{K.fill(mix(p.shade, p.sky, 0.32))}{K.stars(40, 31, 1100)}
          <path d="M400 1960 L400 660" {...st(56)} /><path d="M400 1960 L400 660" stroke={K.STEEL} strokeWidth={36} /><path d="M400 960 L800 540" {...st(40)} /><path d="M400 960 L800 540" stroke={K.STEEL} strokeWidth={22} />
          <g transform="translate(400 640)">{arms.map((q, i) => ({q, i})).sort((x, y) => Math.sin(x.q) - Math.sin(y.q)).map(({q, i}) => cup(q, i))}<circle r={34} fill={K.STEEL} {...st(9)} /></g>
          <g transform={`translate(806 540) rotate(${lerp(-14, 3, go(l + 0.4, 0.5)) + sag * 0.25})`}><path d={`M-62 0 L66 0 Q${72 + sag} 180 ${44 + sag} 420 L${-34 + sag} 424 Q${-70 + sag} 200 -62 0 Z`} fill={p.paper} {...st(11)} /><clipPath id="bf-sock"><path d={`M-62 0 L66 0 Q${72 + sag} 180 ${44 + sag} 420 L${-34 + sag} 424 Q${-70 + sag} 200 -62 0 Z`} /></clipPath><g clipPath="url(#bf-sock)">{[0, 1].map((i) => <rect key={i} x={-120} y={92 + i * 170} width={240} height={84} fill={mix(p.sky, p.paper, 0.1)} {...st(7)} />)}</g><path d={`M-62 0 L66 0 Q${72 + sag} 180 ${44 + sag} 420 L${-34 + sag} 424 Q${-70 + sag} 200 -62 0 Z`} fill="none" {...st(11)} /><ellipse rx={64} ry={20} fill={mix(p.shade, p.ink, 0.2)} {...st(10)} /></g></g>,
        <g>{K.brush(850, 1900, 2.1, 6)}{K.brush(150, 1930, 1.3, 9)}{K.tufts(1900, 14, 90)}</g>));
    }
    // ============ s3-b: a blade as big as the street drags to a crawl
    case 'blade': {
      const s = said('slow', 0.56), T = 0.9 * shot.duration_s, q = Math.min(shot_s, T), w0 = 620, deg = -70 + w0 * (q - q * q / (2 * T)) + 10 * Math.max(0, shot_s - T) + shot_s * 9, bl = Math.pow(1 - q / T, 1.2) * 1.5;
      return svg(cam(540, 780, 1.0, 1.06,
        <g>{K.fill(K.TEAL)}{K.stars(40, 41, 1200)}{[[90, 0.8], [330, 1.05], [880, 0.9], [1050, 0.7]].map(([x, k], i) => <g key={i}>{K.turbine(x, 1090 - k * 150, 1290, 105 * k, deg * 0.8 + i * 40, bl * 0.5, mix(K.STEEL, p.sky, 0.35))}</g>)}{K.land(1280)}
          {K.tower(560, 740, 2300, 58, 170)}<g>{K.rotor(560, 720 + jolt(s) * 6, 740, 62, deg, bl)}</g></g>,
        <g>{K.post(170, 1870, 1.25)}{K.tufts(1900, 14, 120)}</g>));
    }
    // ============ s3-c: the power thins out
    case 'cable': {
      const q = said('power', 0.7), sag = go(q + 0.05, 0.24), gone = clamp01((shot_s - 0.12) / 0.62), run = shot_s * 1.5;
      const C = spline([[-160, 1010], [120, 1000], [420, 985], [620, 830], [800, 650], [1220, 560]]), d = 'M' + C.q.map((v) => v.map((n) => n.toFixed(1)).join(' ')).join(' L');
      const r = act('cab', TECH, {hip: [290, 1010 + sag * 14], sc: 1.85, turn: 0.62, lean: lerp(-2, 9, sag), emotion: sag > 0.4 ? 'worried' : 'neutral', near: [lerp(420, 196, sag), lerp(850, 1066, sag)], far: [lerp(450, 440, sag), lerp(800, 1052, sag)], nearBend: -1, nearOpen: true, farOpen: true});
      return svg(cam(560, 820, 1.0, 1.06,
        <g>{K.fill(K.DEEP)}{K.stars(30, 51, 900)}{K.tower(20, 200, 1500, 130, 170)}{K.land(1180, {road: false})}
          <path d={d} fill="none" stroke={p.ink} strokeWidth={156} strokeLinecap="round" /><path d={d} fill="none" stroke={mix(p.shade, p.sky, 0.35)} strokeWidth={132} strokeLinecap="round" /><path d={d} fill="none" stroke={mix(p.ink, p.shade, 0.25)} strokeWidth={90} strokeLinecap="round" />
          {Array.from({length: 11}).map((_, i) => {const v = ((i / 11 + run) % 1), [x, y, a] = on(C, v), keep = i === 5 ? 1 : 1 - clamp01((gone * 11 - ((i * 4) % 11)) * 1.2); return keep > 0.02 && <g key={i} transform={`translate(${x} ${y}) rotate(${a}) scale(${keep * 1.35})`}><path d="M-46 8 L6 -34 L-2 -6 L46 -10 L-8 34 L2 6 Z" fill={K.PALE} {...st(7)} /></g>;})}
          {r.legs}{r.far}{r.body}{r.near}</g>,
        <g>{K.tufts(1690, 12, 170, undefined, 9)}{K.battery(850, 1820, 1.5)}{K.tufts(1910, 14, 130)}</g>));
    }
    // ============ s3-d: stopped blades, a moon, one moth, no bats
    case 'moon': {
      const no = said('no', 0.4), off = go(no - 0.1, 0.95), cl = (x: number, y: number, s: number, c: string) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-330 40 Q-350 -8 -270 -12 Q-230 -74 -140 -50 Q-90 -110 10 -76 Q90 -110 150 -48 Q250 -66 280 -8 Q350 0 330 40 Z" fill={c} {...st(8)} /></g>;
      return svg(cam(560, 720, 1.0, 1.1,
        <g>{K.fill(K.NIGHT)}{K.stars(46, 61, 1200)}{K.moon(570, 740, 300)}{cl(lerp(560, 1420, off), 700, 1.15, mix(p.shade, p.paper, 0.34))}{cl(lerp(430, 1250, off), 850, 0.9, mix(p.shade, p.paper, 0.22))}
          <g transform={`translate(-60 1330) rotate(${-52 - 7 * (1 - go(shot_s, 0.7))})`}>{K.blade(1240, 74)}</g><g transform={`translate(1200 1320) rotate(${-128 - 7 * (1 - go(shot_s, 0.7))})`}>{K.blade(900, 58)}</g></g>,
        <g>{K.mesquite(270, 1880, 1.8, 11)}{K.yucca(890, 1880, 1.5, 3)}</g>));
    }
    // ============ s4-a: the machine goes in the ground
    case 'tripod': {
      const f = said('fall', 0.48), a = said('aimed', 0.81), stomp = drop(f + 0.16, 0.16), wind = go(f + 0.6, 0.4) * (1 - stomp), j = jolt(f) * 12, tl = lerp(14, -15, go(a + 0.1, 0.24)) - jolt(a) * 8, lift = go(f + 1.05, 0.55), back = go(f + 0.3, 0.4), hold = go(a + 0.5, 0.35);
      const cx = 660, cy = 790 + j, H: Pt = [lerp(190, 246, hold), 1040];
      const r = act('tri', LOZA, {hip: H, sc: 1.95, turn: 0.7, lean: lerp(6, 12, back), emotion: a > 0 ? 'happy' : 'determined', near: [lerp(500, 470, hold), lerp(900, 806, hold) + j], far: [lerp(560, 566, hold), lerp(985, 975, hold) + j], feet: [[H[0] - 80, 1600], [H[0] + lerp(120, 180, stomp) - wind * 20, 1600 - wind * 150]], glove: GLOVE, cuff: p.shade, handK: 1.2});
      return svg(cam(560, 860, 1.04, 1.0,
        <g>{K.fill(K.VIOLET)}{K.stars(44, 71, 1000)}{K.turbine(930, 420, 1130, 240, t * 60, 0.25)}{K.turbine(120, 640, 1120, 150, t * 66 + 40, 0.25)}{K.mesquite(420, 1130, 0.6, 7)}{K.land(1110)}
          {a > 0 && <path d={`M${cx + 130} ${cy - 66} L1240 ${cy - 120} L1240 ${cy + 90} Z`} fill={p.paper} opacity={0.3 * go(a, 0.2)} />}
          {K.shadow(H[0] + 20, 1600, 200)}{r.legs}{r.body}{K.heatCam(cx, cy, 1.5, tl, {lit: clamp01(a * 6), leg: f < -0.16 ? lerp(0.5, -0.45, lift) : lerp(-0.45, 1, stomp)})}{r.far}{r.near}
          {f > 0 && f < 0.45 && [-1, 1].map((g) => <path key={g} d={`M${cx + 310 + g * 40} ${1480} q${g * 50} ${-50 - f * 90} ${g * (90 + f * 160)} ${-10 - f * 60}`} fill="none" stroke={mix(p.ground, p.paper, 0.5)} strokeWidth={46 * (1 - f / 0.45)} strokeLinecap="round" />)}</g>,
        <g>{K.solar(230, 1720, 1.35)}{K.battery(640, 1850, 1.1)}<path d="M700 1800 Q820 1850 860 1700 T930 1560" fill="none" {...st(20)} />{K.tufts(1910, 14, 110)}</g>));
    }
    // ============ s4-b: what the machine gets to see
    case 'heatview': {
      const b = said('below', 0.28), tw = said('two', 0.5), R = lerp(120, 1300, go(shot_s, 0.42)), sp = go(tw + 0.04, 0.22), cold = mix(p.sky, p.shade, 0.35);
      const pane = (id: string, x: number, w: number, s: number, n: number) => <g><clipPath id={`bf-hv${id}`}><rect x={x} y={410} width={w} height={620} rx={14} /></clipPath><g clipPath={`url(#bf-hv${id})`}><rect x={x} y={400} width={w} height={640} fill={K.DEEP} /><circle cx={x + w / 2} cy={720} r={R} fill={cold} /><path d={`M${x} 960 Q${x + w / 2} 930 ${x + w} 966 L${x + w} 1040 L${x} 1040 Z`} fill={mix(cold, p.ink, 0.35)} />{K.tower(x + 60, 300, 1040, 44, 58, mix(cold, p.paper, 0.25))}
        {Array.from({length: n}).map((_, i) => {const q = [A1, A2, A3, A2][i], [bx, by, a] = on(q, 0.15 + i * 0.12 + 0.4 * u + s * 0.1), X = x + (bx / 1080) * w, Y = 420 + (by - 560) * 1.15 + i * 24; return <g key={i}><g opacity={0.35}>{K.bat(X, Y, 0.98 - i * 0.12, K.flap(6, i * 0.3 + s), Math.cos(a / 57.3) * 14, {col: mix(p.accent2, cold, 0.4)})}</g>{K.bat(X, Y, 0.84 - i * 0.12, K.flap(6, i * 0.3 + s), Math.cos(a / 57.3) * 14)}<ellipse cx={X} cy={Y + 6} rx={9} ry={20} fill={mix(p.accent2, '#ffffff', 0.7)} /></g>;})}</g><rect x={x} y={410} width={w} height={620} rx={14} fill="none" {...st(11)} /></g>;
      const w = lerp(960, 465, sp);
      return svg(cam(540, 720, 1.0 + jolt(b) * 0.02, 1.05,
        <g>{K.fill(mix(p.ink, p.shade, 0.3))}{pane('a', 60, w, 0, 4)}{sp > 0.02 && <g transform={`translate(${lerp(560, 0, sp)} 0)`}>{pane('b', 555, 465, 1, 3)}</g>}
          {([[40, 390, 1, 1], [1040, 390, -1, 1], [40, 1050, 1, -1], [1040, 1050, -1, -1]] as const).map(([x, y, a, c], i) => <path key={i} d={`M${x} ${y + c * 90} L${x} ${y} L${x + a * 90} ${y}`} fill="none" stroke={p.paper} strokeWidth={13} strokeLinecap="round" />)}</g>,
        <g>{K.heatCam(360, 1560, 1.5, -24)}{K.heatCam(900, 1660, 1.15, -30)}{K.tufts(1920, 12, 100)}</g>));
    }
    // ============ s4-c: hours turned into weight
    case 'pile': {
      const th = said('thousand', 0.47), n = 13, H = (i: number) => {const at = 0.12 + i * 0.125; return shot_s - at;}, slump = go(shot_s - 2.15, 0.25);
      const r = act('pile', MONT, {hip: [540, 1190], sc: 2.35, turn: 0.1, front: true, lean: Math.sin(t * 2) * 1.2, emotion: th > 0 ? 'surprised' : 'worried', near: [180, 1000], far: [900, 1000], nearOpen: true, farOpen: true});
      return svg(cam(540, 800, 1.0, 1.06,
        <g>{K.fill(mix(p.sky, p.shade, 0.3))}<rect x={620} y={300} width={330} height={360} fill={K.NIGHT} {...st(12)} /><clipPath id="bf-w2"><rect x={620} y={300} width={330} height={360} /></clipPath><g clipPath="url(#bf-w2)">{K.stars(60, 5, 640)}</g><path d="M785 300 L785 660 M620 480 L950 480" {...st(12)} />
          {r.legs}{r.body}{r.near}{r.far}
          <g transform={`rotate(${slump * 3.5} 860 1060) translate(${slump * 18} 0)`}>{Array.from({length: n}).map((_, i) => {const s = H(i); if (s <= 0) return null; const k = drop(s, 0.12), y = lerp(330, 1020 - i * 34, k) + (k >= 1 ? jolt(s - 0.12) * 7 : 0), x = 540 + (hash01(i * 3.3) - 0.5) * 74; return <g key={i} transform={`translate(${x} ${y}) rotate(${(hash01(i * 7) - 0.5) * 5})`}><path d="M-300 0 L300 0 L318 42 L-318 42 Z" fill={i % 2 ? K.NIGHT : p.shade} {...st(9)} /><path d="M-318 42 L318 42 L318 56 L-318 56 Z" fill={p.paper} {...st(6)} /><path d={`M${-250} 24 q60 -26 120 0 t120 0 t120 0 t110 -4`} fill="none" stroke={p.accent2} strokeWidth={8} strokeDasharray="1 17" strokeLinecap="round" /></g>;})}</g>
          <path d="M-300 1072 L1400 1072 L1400 1140 L-300 1140 Z" fill={mix(p.ground, p.paper, 0.4)} {...st(11)} /><path d="M-300 1140 L1400 1140 L1400 2600 L-300 2600 Z" fill={mix(p.ground, p.shade, 0.2)} {...st(11)} />
          {th > 0.14 && <g>{K.big(540, 1500, '7,000+', 178 * pop(th - 0.13, 0.26), disp)}{K.big(540, 1620, 'HOURS OF VIDEO', 74, disp)}</g>}</g>));
    }
    // ============ s5-a: everything that holds still comes off like a sticker
    case 'peel': {
      const e = said('erases', 0.5), k = go(e + 0.62, 0.95), ex = lerp(960, -60, k), sk = 170;
      const pts = Array.from({length: 46}).map((_, i) => ({x: 110 + hash01(i * 3.9) * 860, y: 450 + hash01(i * 6.1) * 530}));
      const front = <g><path d="M90 890 Q500 850 990 896 L990 1010 L90 1010 Z" fill={mix(p.sky, p.paper, 0.1)} {...st(8)} />{K.tower(300, 390, 940, 40, 60)}{K.mesquite(700, 940, 1.0, 3, mix(p.sky, p.ink, 0.1))}</g>;
      return svg(cam(540, 740, 1.0, 1.06,
        <g>{K.fill(mix(p.ground, p.shade, 0.16))}{Array.from({length: 11}).map((_, i) => <path key={i} d={`M-300 ${i * 190} q600 ${26 - i * 6} 1800 0`} stroke={mix(p.ground, p.ink, 0.3)} strokeWidth={8} fill="none" />)}
          <g transform="rotate(-2 540 720)"><rect x={84} y={424} width={940} height={620} fill={p.ink} opacity={0.4} /><rect x={66} y={396} width={948} height={640} fill={p.paper} {...st(11)} /><clipPath id="bf-pl"><rect x={90} y={420} width={900} height={592} /></clipPath>
            <g clipPath="url(#bf-pl)"><rect x={90} y={420} width={900} height={592} fill={K.NIGHT} />{pts.map((q, i) => <circle key={i} cx={q.x} cy={q.y} r={i % 5 === 0 ? 9 : 14} fill={i % 5 === 0 ? K.PALE : p.accent2} transform={`translate(${Math.sin(t * 5 + i) * 5} ${Math.cos(t * 4 + i) * 5})`} />)}
              <clipPath id="bf-pl2"><path d={`M-100 300 L${ex + sk} 300 L${ex - sk} 1100 L-100 1100 Z`} /></clipPath><g clipPath="url(#bf-pl2)"><rect x={90} y={420} width={900} height={592} fill={mix(p.shade, p.sky, 0.3)} />{front}</g></g>
            {k > 0.01 && k < 0.99 && <path d={`M${ex + sk * 0.7} 420 L${ex - sk * 0.7} 1012 Q${ex + 40} 1080 ${ex + 170} 1040 L${ex + sk + 190} 470 Q${ex + sk + 90} 400 ${ex + sk * 0.7} 420 Z`} fill={mix(p.sky, p.paper, 0.6)} {...st(11)} />}</g>
</g>,
        <g><path d="M-100 1380 L1200 1330 L1200 2000 L-100 2000 Z" fill={mix(p.sky, p.paper, 0.2)} {...st(13)} />{[0, 1, 2].map((i) => <g key={i} transform={`translate(${300 + i * 230} ${1620 + (i % 2) * 40}) rotate(${-13 + i * 11})`}><rect x={-210} y={-150} width={420} height={300} fill={p.paper} {...st(10)} /><rect x={-188} y={-128} width={376} height={256} fill={K.NIGHT} />{Array.from({length: 12}).map((_, j) => <circle key={j} cx={-160 + hash01(j * 3.3 + i) * 320} cy={-100 + hash01(j * 7.1 + i) * 200} r={j % 4 ? 13 : 9} fill={j % 4 ? p.accent2 : K.PALE} />)}</g>)}</g>));
    }
    // ============ s5-b: a dot is nothing. A string of dots is a path
    case 'link': {
      const l = said('links', 0.07), heads = [clamp01((l + 0.05) / 0.72), clamp01((l - 0.42) / 0.5), clamp01((l - 0.72) / 0.5)];
      return svg(cam(500, 740, 1.12, 1.0,
        <g>{K.fill(K.VIOLET)}{Array.from({length: 9}).map((_, i) => <path key={i} d={`M-300 ${300 + i * 210} L1400 ${280 + i * 210} M${-60 + i * 170} -200 L${-80 + i * 170} 2300`} stroke={mix(K.VIOLET, p.ink, 0.25)} strokeWidth={6} />)}
          {LINKS.map((L, j) => {const n = Math.floor(L.len / 82), h = heads[j]; return <g key={j}>{Array.from({length: n}).map((_, i) => {const a = on(L, i / n), b = on(L, (i + 1) / n), f = clamp01(h * n - i), far = 1 - go(h * n - i + 1.4, 1.2) , jx = (hash01(i * 3 + j) - 0.5) * 90 * far, jy = (hash01(i * 5 + j) - 0.5) * 90 * far; return <g key={i}>{f > 0 && <path d={`M${a[0]} ${a[1]} L${lerp(a[0], b[0], f)} ${lerp(a[1], b[1], f)}`} stroke={mix(p.accent2, p.paper, 0.35)} strokeWidth={15} strokeLinecap="round" />}<circle cx={a[0] + jx} cy={a[1] + jy} r={21 + 13 * Math.max(0, 1 - Math.abs(h * n - i - 0.4)) * (h > 0 && h < 1 ? 1 : 0)} fill={p.accent2} {...st(7)} /></g>;})}</g>;})}
          {heads[0] >= 0.97 && (() => {const [x, y] = on(LINKS[0], 1); return K.bat(x - 60, y - 20, 0.6 * pop(l - 0.66, 0.25), K.flap(6), -14);})()}</g>,
        <g>{K.heatCam(540, 1560, 1.9, -58)}</g>));
    }
    // ============ s5-c: bugs fall away, a bat flies out
    case 'pick': {
      const k = said('picks', 0.24), b = said('bats', 0.56), out = go(k + 0.05, 0.5), burst = clamp01((b + 0.12) / 0.8), v = lerp(0.25, 1, ease(clamp01(shot_s / (0.56 * shot.duration_s + 0.1)))), [x, y] = on(PICK, v), sc = lerp(0.6, 2.5, ease(burst));
      return svg(cam(540, 760, 1.0, 1.08,
        <g>{K.fill(K.DEEP)}{K.stars(20, 9, 1200)}
          {Array.from({length: 9}).map((_, i) => {const X = 90 + hash01(i * 4.1) * 880, Y = 440 + hash01(i * 7.3) * 500, fy = drop(k - i * 0.05, 0.55) * 700, d = `M${X - 80} ${Y} ` + Array.from({length: 9}).map((__, j) => `L${X - 80 + j * 20} ${Y + (hash01(i * 9 + j) - 0.5) * 80}`).join(' '); return <g key={i} transform={`translate(0 ${fy}) rotate(${fy * 0.03} ${X} ${Y})`} opacity={1 - out * 0.65}><path d={d} fill="none" stroke={K.PALE} strokeWidth={11} strokeDasharray="1 20" strokeLinecap="round" /><g transform={`translate(${X + 96} ${Y})`}><ellipse rx={16} ry={11} fill={K.PALE} {...st(6)} /><path d={`M-4 -8 q-16 ${-26 - 8 * Math.sin(t * 50 + i)} -26 -8 M4 -8 q12 ${-28 - 8 * Math.sin(t * 50 + i)} 24 -10`} fill="none" stroke={K.PALE} strokeWidth={6} strokeLinecap="round" /></g></g>;})}
          {K.dots(PICK, 0, v, {r: 17, gap: 42, edge: 5})}{K.bat(lerp(x, 560, burst), lerp(y, 760, burst), sc, K.flap(4.6), -8 + 10 * burst)}</g>,
        <g>{K.mesquite(270, 1890, 1.8, 15)}{K.brush(860, 1900, 1.4, 8)}</g>));
    }
    // ============ s6-a: a wall of nothing, and one line
    case 'lone': {
      const r0 = said('rare', 0.66), l = go(r0 + 0.72, 0.42), tl = (c: number, r: number) => [500 + c * 178, 350 + r * 226] as const;
      const r = act('lone', ZAMORA, {hip: [lerp(150, 220, l), 1090], sc: 2.15, turn: 0.78, lean: lerp(3, 14, l), emotion: r0 > -0.1 ? 'worried' : 'thinking', near: [lerp(330, 380, l), 1000], far: [lerp(420, 560, l), lerp(900, 720, l)], farOpen: true});
      return svg(cam(560, 760, 1.0, 1.1,
        <g>{K.fill(mix(p.ground, p.paper, 0.5))}<path d="M-300 1190 L1400 1190 L1400 2600 L-300 2600 Z" fill={mix(p.ground, p.shade, 0.3)} {...st(11)} />
          {[-2, -1, 0, 1, 2, 3].flatMap((c) => [0, 1, 2].map((q) => {const [x, y] = tl(c, q), hit = c === 1 && q === 1; return <g key={`${c}${q}`} transform={`rotate(${(hash01(c * 5 + q) - 0.5) * 3} ${x + 80} ${y + 100})`}><rect x={x} y={y} width={156} height={202} fill={p.paper} {...st(8)} /><rect x={x + 13} y={y + 13} width={130} height={166} fill={hit ? K.DEEP : mix(p.shade, p.paper, 0.46)} {...st(6)} />{hit && <g transform={`translate(${x + 78} ${y + 96}) scale(${1 + 0.25 * pop(r0 + 0.1, 0.3)}) translate(${-x - 78} ${-y - 96})`}>{K.fall([x + 66, y + 34], [x + 90, y + 162], 1, {r: 9, gap: 24, edge: 3})}</g>}</g>;}))}
          {(() => {const [x, y] = tl(1, 1), k = pop(r0, 0.3); return k > 0 && <rect x={x - 16} y={y - 16} width={188} height={234} rx={12} fill="none" stroke={p.ink} strokeWidth={15 * Math.min(1, k)} />;})()}
          {r.legs}{r.body}{r.near}{r.far}</g>,
        <g><path d="M-100 1560 L1200 1520 L1200 2000 L-100 2000 Z" fill={mix(p.sky, p.paper, 0.2)} {...st(12)} /><g transform="translate(760 1560) rotate(-6)">{[0, 1, 2].map((i) => <rect key={i} x={-170 + i * 14} y={-60 - i * 16} width={360} height={250} fill={i === 2 ? p.paper : mix(p.paper, p.shade, 0.3)} {...st(9)} />)}<path d="M-100 -30 L160 -30 M-100 20 L120 20 M-100 70 L150 70" {...st(11)} opacity={0.5} /></g></g>));
    }
    // ============ s6-b: physics does the falling
    case 'physics': {
      const f = said('physics', 0.4), k = clamp01((shot_s + 0.06) / 0.98), y = lerp(500, 940, k * k * 0.55 + k * 0.45), x = lerp(430, 640, k), rot = -30 + k * 250;
      return svg(cam(540, 740, 1.0, 1.05,
        <g>{K.fill(mix(p.sky, p.ink, 0.36))}{Array.from({length: 15}).map((_, i) => <path key={i} d={`M-300 ${i * 130} L1400 ${i * 130} M${-240 + i * 130} -200 L${-240 + i * 130} 2300`} stroke={mix(p.sky, p.paper, 0.12)} strokeWidth={i % 3 ? 4 : 8} />)}
          {K.fall([424, 470], [652, 1010], k * 0.94, {r: 24, gap: 66, hol: 1, edge: 7})}
          {K.bat(x, y, 1.15, 0.35 * Math.sin(k * 14), rot, {paper: true})}
          <g transform={`scale(${pop(f + 0.16, 0.24)})`} style={{transformOrigin: `${x + 230}px ${y}px`}}>{K.arrow(x + 230, y - 60, 190, 90)}</g><g transform={`scale(${pop(f, 0.24)})`} style={{transformOrigin: `${x - 240}px ${y}px`}}>{K.arrow(x - 240, y + 90, 150, -90, mix(p.sky, p.paper, 0.5))}</g></g>,
        <g><path d="M-100 1500 L1200 1440 L1200 2000 L-100 2000 Z" fill={mix(p.shade, p.paper, 0.3)} {...st(13)} /><g transform="translate(620 1640) rotate(8)"><rect x={-150} y={-110} width={300} height={230} rx={90} fill={mix(p.sky, p.paper, 0.4)} {...st(12)} /><path d="M0 -110 L0 -10" {...st(9)} /></g>{K.hand(390, 1690, -14, 1.6, ZAMORA.skin ?? '#a96f45', '#4f9a62', 'flat', 1)}</g>));
    }
    // ============ s6-c: thousands of pretend ones
    case 'rain': {
      const h = said('thousands', 0.08), g = go(h + 0.1, 0.26), cols = (seed: number, n: number, r: number, v: number, a: number, solid = 2) => <g fill="none">{Array.from({length: n}).map((_, i) => {const x = -60 + (i + hash01(i + seed) * 0.7) * (1220 / n), off = (solid === 9 ? hash01(i * 3.7 + seed) : ((i * 0.618 + hash01(seed)) % 1)) * 2300, y0 = -760 + ((off + (shot_s + 0.35) * v) % 2300); if (solid === 9 && x > 70 && x < 975) return null; const real = i % 5 === solid && (x < 60 || (x > 270 && x < 820) || x > 1010); return <g key={i} opacity={a}>{!real && K.fold(x + 11 * r * 0.22, y0 + 11.4 * r * 3.1, r / 19, -4, p.paper)}{Array.from({length: 11}).map((__, j) => {const y = y0 + j * r * 3.1; return y > 1950 ? null : real ? <circle key={j} cx={x + j * r * 0.22} cy={y} r={r * 1.2} fill={p.accent} stroke={p.ink} strokeWidth={5} /> : <g key={j}><circle cx={x + j * r * 0.22} cy={y} r={r} stroke={p.ink} strokeWidth={r * 0.55 + 9} /><circle cx={x + j * r * 0.22} cy={y} r={r} stroke={p.accent} strokeWidth={r * 0.55} /></g>;})}</g>;})}</g>;
      const r = act('rain', ZAMORA, {hip: [540, 1290 - g * 26], sc: 2.5, turn: 0.2, front: false, lean: -4 - g * 3, emotion: g > 0.3 ? 'excited' : 'surprised', near: [lerp(330, 176, g), lerp(1000, 700, g)], far: [lerp(760, 916, g), lerp(1000, 690, g)], nearBend: 1, farBend: -1, nearOpen: true, farOpen: true});
      return svg(cam(540, 800, 1.0, 1.07, <g>{K.fill(p.shade)}{cols(4, 17, 9, 800, 0.5)}{cols(1, 19, 13, 1100, 0.8)}{cols(23, 15, 11, 900, 0.7)}{r.legs}{r.far}{r.body}{r.near}</g>, <g>{cols(9, 12, 27, 1700, 1, 9)}</g>));
    }
    // ============ s7-a: the haystack
    case 'tangle': {
      const e = said('tracks', 0.93), k = ease(clamp01(shot_s / 1.95)), n = Math.round(274051 * Math.min(1, k)), drawn = 6 + k * 28;
      return svg(cam(540, 760, 1.12, 1.0,
        <g>{K.fill(K.DEEP)}{TANGLE.map((w, i) => {const q = clamp01(drawn - i); return q > 0 && <g key={i}>{K.dots(w, 0, q, {r: 8 + (i % 3) * 2, gap: 27, col: i % 3 === 0 ? mix(p.accent2, p.shade, 0.4) : p.accent2})}{i % 6 === 0 && q >= 1 && K.flyer(w, (t * 0.22 + i * 0.13) % 1, 0.52, i * 0.2, {trail: 0})}</g>;})}
          {K.flyer(A1, 0.1 + u * 0.8, 0.9, 0.2, {trail: 0.2, r: 12})}
          {K.big(540, 800 + jolt(e) * 10, n.toLocaleString('en-US'), 168, disp, {w: 52})}</g>,
        <g>{K.brush(230, 1900, 1.7, 5)}{K.heatCam(810, 1560, 1.5, -46)}{K.tufts(1910, 13, 100)}</g>));
    }
    // ============ s7-b: THE PICTURE. The camera, the loops, and 189 straight lines
    case 'signature': {
      const f = said('flagged', 0.2), j = jolt(f) * 10;
      return svg(<g transform={`translate(0 ${j})`}>{cam(480, 900, 1.0, 1.06,
        <g>{K.fill(K.NIGHT)}{TANGLE.map((w, i) => <g key={i}>{K.dots(w, 0, 1, {r: 8, gap: 25, col: mix(p.accent2, p.shade, lerp(0.12, 0.42, go(f + 0.1, 0.3)))})}</g>)}
          {FLAGS.map((q0, i) => {const a = (q0.x - 540) / 500, b = (q0.y - 684) / 270, q = {...q0, x: 545 + 310 * a * Math.sqrt(Math.max(0, 1 - b * b / 2)) + (hash01(i * 6.1) - 0.5) * 24, y: 740 + 215 * b * Math.sqrt(Math.max(0, 1 - a * a / 2)) + (hash01(i * 7.3) - 0.5) * 16}, s = f - hash01(i * 4.7) * 0.6 + 0.04; return s > 0 ? <g key={i} transform={`translate(${q.x} ${q.y}) scale(${1 + 0.8 * Math.max(0, 1 - s / 0.16)}) translate(${-q.x} ${-q.y})`}><path d="M0 0" />{mini({...q, y: q.y}, i, 1, 4.6, p.accent, 7.5)}</g> : null;})}
          {K.land(1330)}</g>,
        <g>{K.heatCam(270, 1470, 1.8, -38, {legs: 330})}{f > 0.36 && K.big(712, 1680, '189', 178 * pop(f - 0.36, 0.26), disp, {w: 42})}</g>)}</g>);
    }
    // ============ s7-c: people throw most of them out
    case 'wave-off': {
      const w = said('ruled', 0.35), fz = w - 0.26, sw = go(w + 0.12, 0.85), edge = lerp(-60, 1160, sw), hx = lerp(560, 850, sw), hy = lerp(900, 720, sw) - Math.sin(sw * Math.PI) * 110;
      const order = FLAGS.map((q, i) => ({q, i}));
      const r = act('wave', MONT, {hip: [lerp(250, 330, sw), 1130], sc: 2.15, turn: 0.6, lean: lerp(-6, 9, sw), emotion: w > 0.1 ? 'determined' : 'thinking', near: [lerp(170, 236, sw), 1070], far: [hx, hy], nearBend: -1, farOpen: true, armK: 1.15});
      return svg(cam(540, 780, 1.0, 1.05,
        <g>{K.fill(mix(p.shade, p.ink, 0.2))}{order.map(({q, i}) => {const off = q.x < edge && !KEEP.has(i); return mini(q, i, off ? 0 : 1, KEEP.has(i) && sw > 0.9 ? 8.5 : 6.6);})}
          {r.legs}{r.body}{r.near}{r.far}{sw > 0.05 && sw < 0.95 && [0, 1, 2].map((i) => <path key={i} d={`M${hx - 60 - i * 34} ${hy - 90 - i * 40} l-80 -14`} stroke={p.paper} strokeWidth={12} strokeLinecap="round" />)}
          <path d="M-300 1290 L1400 1290 L1400 2600 L-300 2600 Z" fill={mix(p.ground, p.shade, 0.25)} {...st(12)} />
          {fz > -0.04 && <g>{K.big(540, 1560, 'MOST', 220 * pop(fz + 0.05, 0.26), disp)}{K.big(540, 1680, 'JUDGED FALSE', 88, disp)}</g>}</g>));
    }
    // ============ s7-d: not ready is a thing somebody does
    case 'unplug': {
      const q = said("isn't", 0.38), rd = said('ready', 0.52), hang = go(q - 0.14, 0.27), let_ = go(rd + 0.1, 0.35), sw = Math.sin(Math.max(0, q) * 9) * 9 * Math.exp(-Math.max(0, q) * 1.6) * hang;
      const tx = lerp(560, 330, hang), ty = lerp(760, 742, hang) - Math.sin(hang * Math.PI) * 60, hx = lerp(tx + 96, 640, let_), hy = lerp(ty + 60, 960, let_);
      const r = act('unp', LOZA, {hip: [lerp(790, 750, hang) + let_ * 40, 1050], sc: 1.95, turn: -0.62, lean: lerp(-2, -12, hang) + let_ * 12, emotion: rd > 0 ? 'smug' : 'determined', near: [hx, hy], far: [lerp(tx + 60, 690, let_), lerp(ty + 20, 1000, let_)], glove: GLOVE, cuff: p.shade, handK: 1.2, feet: [[740, 1620], [890, 1626]]});
      return svg(cam(540, 840, 1.0, 1.06,
        <g>{K.fill(mix(p.shade, p.sky, 0.42))}{K.stars(26, 81, 900)}{FLAGS.filter((_, i) => i % 9 === 0).map((f, i) => mini({...f, y: f.y - 40}, i, 0))}{K.turbine(560, 560, 1140, 170, 30 + shot_s * 6)}{K.land(1130)}
          <g transform="translate(560 0) scale(-1 1)">{K.heatCam(300, 780, 1.45, -28, {lit: 1})}</g>
          {K.shadow(810, 1620, 210)}{r.legs}{r.far}{r.body}
          <g transform={`translate(${tx} ${ty}) rotate(${sw + (1 - hang) * 8}) scale(${1 + 0.12 * jolt(q)})`}><path d="M0 0 Q-34 34 -4 84 M0 0 Q34 34 4 84" fill="none" {...st(9)} /><path d="M-150 112 L-104 76 L104 76 L150 112 L150 262 L-150 262 Z" fill={p.paper} {...st(12)} /><circle cx={0} cy={104} r={13} fill={mix(p.shade, p.ink, 0.2)} {...st(5)} /><text x={0} y={216} textAnchor="middle" fontFamily={disp} fontSize={60} fontWeight={800} fill={p.ink}>NOT YET</text></g>
          {r.near}</g>,
        <g>{K.battery(330, 1800, 1.75)}{K.tufts(1910, 13, 110)}{K.yucca(960, 1900, 1.0, 7)}</g>));
    }
    // ============ s8-a: 23 lines over 23 flags, and one over bare grass
    case 'flags': {
      const w = said('twenty-three', 0.43), clump = (i: number, x: number, y: number, r: number) => <g key={i} transform={`translate(${x} ${y})`}><path d={`M0 ${r * 0.5} L${-r * 3.4} ${r * 1.5} L${-r * 0.6} ${-r * 0.4} Z`} fill={mix(p.ground, p.shade, 0.5)} opacity={0.5} />{[0, 1, 2].map((m) => <path key={m} transform={`translate(${(m - 1) * r * 1.1} ${(hash01(i + m) - 0.5) * r}) scale(${r / 20})`} d="M-22 6 L-18 -10 L-6 -8 L0 -22 L10 -10 L22 -12 L20 6 L8 14 L-8 10 Z" fill={i % 3 ? K.SCRUB : mix(p.sky, '#5a8a4a', 0.5)} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />)}</g>, ln = said('lined', 0.7), spot = Array.from({length: 24}).map((_, i) => ({x: 120 + (i % 6) * 168 + (Math.floor(i / 6) % 2) * 34 + (hash01(i * 3) - 0.5) * 40, y: 628 + Math.floor(i / 6) * 128 + (hash01(i * 5) - 0.5) * 30, i}));
      const G = mix(p.ground, p.paper, 0.2);
      return svg(cam(560, 780, 1.1, 1.0,
        <g>{K.fill(G)}<path d="M1400 1250 L560 380 L640 372 L1400 1050 Z" fill={mix(p.ground, p.shade, 0.45)} opacity={0.38} />{[[-80, 300], [250, 430], [640, 590], [1010, 740]].map(([a, b], i) => <path key={i} d={`M${a} 2000 Q${(a + b) / 2 - 60} 1300 ${b} 400`} fill="none" stroke={mix(G, p.paper, 0.3)} strokeWidth={26} />)}{Array.from({length: 30}).map((_, i) => {const x = hash01(i * 3.7) * 1240 - 80, y = 480 + hash01(i * 8.3) * 1420; return (y > 1330 && y < 1640) ? null : clump(i, x, y, 9 + (y - 400) / 90);})}{K.tufts(420, 26, 40, mix(p.ground, p.paper, 0.55), 2)}{Array.from({length: 46}).map((_, i) => <path key={i} d={`M${hash01(i * 3.3) * 1200 - 60} ${470 + hash01(i * 8.1) * 1400} q-6 -22 -14 -34 m14 34 q4 -24 10 -38`} stroke={mix(p.ground, p.ink, 0.35)} strokeWidth={7} fill="none" strokeLinecap="round" />)}
          {spot.map(({x, y, i}) => {const lone = i === 23, s = w + 0.42 - i * 0.03, k = clamp01(s / 0.16), fl = 1 + 0.18 * jolt(s - 0.14); return <g key={i}><ellipse cx={x + 10} cy={y + 4} rx={34} ry={9} fill={p.ink} opacity={0.3 * k} />{!lone && K.flagPin(x, y, 0.6, fl, i)}{K.fall([x - 24, y - 176], [x - 10, y - 108], k, {r: 10, gap: 21, edge: 5})}</g>;})}
          {ln > -0.24 && <g>{K.big(284, 1580, '23', 225 * pop(ln + 0.25, 0.26), disp)}{ln > -0.02 && K.big(440, 1492, 'LINED UP', 76, disp, {anchor: 'start', w: 18})}{ln > -0.02 && K.big(440, 1576, 'WITH BATS FOUND', 48, disp, {anchor: 'start', w: 15})}</g>}</g>));
    }
    // ============ s8-b: a person at the end of the line
    case 'kneel': {
      const f = said('found', 0.37), ft = said('foot', 0.64), arr = go(shot_s, 0.5), dn = go(f + 0.12, 0.34), step = Math.sin(shot_s * 12) * (1 - arr);
      const fx = 770, H: Pt = [lerp(230, 400, arr), lerp(930, 1170, dn) + Math.abs(step) * 8];
      const r = act('kn', BENA, {hip: H, sc: 1.7, turn: 0.66, lean: lerp(3, 15, dn), emotion: ft > -0.1 ? 'worried' : 'thinking', near: [lerp(H[0] + 60, H[0] + 170, dn), lerp(940, 1142, dn) + step * 20], far: [lerp(H[0] + 130, fx + 2, dn), lerp(890, 850, dn) - step * 20], armK: lerp(1, 0.96, dn), kneeling: dn > 0.4, feet: [[H[0] + lerp(40 + step * 70, 225, dn), 1420], [H[0] - lerp(40 + step * 70, 215, dn), 1420 - 6 * dn]], knees: [-1, -1]});
      return svg(cam(560, 820, 1.0, 1.08,
        <g>{K.fill(K.DAWN)}<path d="M-300 640 Q500 600 1400 650 L1400 900 L-300 900 Z" fill={K.ROSE} />{K.turbine(1030, 600, 930, 120, 18 + shot_s * 4, 0, p.paper)}{K.mesquite(380, 818, 0.5, 3)}{K.mesquite(80, 818, 0.5, 8)}{K.land(800, {earth: mix(p.ground, p.paper, 0.14), road: false})}
          {Array.from({length: 3}).map((_, i) => <g key={i}>{K.print(-60 + i * 104, 1432, 0.95, 0)}</g>)}{K.shadow(H[0], 1424, 230)}
          {K.fall([fx - 24, 300], [fx - 2, 600], 1, {r: 19, gap: 50, edge: 7})}{K.flagPin(fx - 4, 968, 2)}{K.tufts(940, 7, 44, mix(p.ground, p.paper, 0.55), 4, 640, 900)}
          {r.legs}{r.far}{r.body}{r.near}</g>,
        <g>{K.pear(940, 1910, 1.7, 2)}{K.tufts(1700, 9, 190, mix(p.ground, p.paper, 0.55), 6, -60, 700)}{K.tufts(1910, 14, 150, mix(p.ground, p.paper, 0.5))}</g>));
    }
    // ============ s9-a: his own straight dotted line
    case 'walk': {
      const X = lerp(330, 640, u), s = shot_s * 8.4, a = Math.sin(s), up = Math.abs(Math.cos(s)) * 10, Y = 1010 - up, sc = 1.7, gy = Y + 288 * sc + up - 8;
      const r = act('wk', BENA, {hip: [X, Y], sc, turn: 0.8, lean: 6, emotion: 'neutral', near: [X - 60 - a * 84, 990 - Math.abs(a) * 26], far: [X + 70 + a * 84, 990 - Math.abs(a) * 26], nearBend: -1, farBend: -1, feet: [[X + a * 110, gy - Math.max(0, Math.cos(s)) * 44], [X - a * 110, gy - Math.max(0, -Math.cos(s)) * 44]]});
      return svg(cam(540, 820, 1.0, 1.05,
        <g>{K.fill(mix(p.sky, p.paper, 0.24))}<path d="M-300 760 Q500 700 1400 770 L1400 1100 L-300 1100 Z" fill={K.ROSE} />{K.turbine(200, 640, 1040, 160, 50 + shot_s * 20, 0, p.paper)}{K.turbine(900, 560, 1040, 200, 80 + shot_s * 20, 0, p.paper)}{K.mesquite(720, 1040, 0.6, 4)}{K.land(1020, {earth: mix(p.ground, p.paper, 0.16), road: false})}
          {Array.from({length: 12}).map((_, i) => {const x = -60 + i * 104; return x < X - 90 && <g key={i}>{K.print(x, gy + 6, 1.05)}</g>;})}{K.shadow(X, gy + 6, 170)}{r.legs}{r.far}{r.body}{r.near}</g>,
        <g>{K.heatCam(900, 1500, 1.7, -30, {lit: 0.2})}{K.tufts(1910, 13, 150, mix(p.ground, p.paper, 0.5))}</g>));
    }
    // ============ s9-b: from up on the hub. The blade waits, the bats go through
    case 'hub': {
      const s = said('slow', 0.51), T = 0.66, q = Math.min(shot_s, T), deg = -84 - 222 * (q - q * q / (2 * T)) , bl = (1 - q / T) * 0.8, G = mix(p.sky, p.ink, 0.12);
      return svg(cam(560, 800, 1.0, 1.05,
        <g>{K.fill(mix(p.ground, p.paper, 0.2))}<path d="M-100 1240 Q300 900 700 760 T1300 420" fill="none" stroke={mix(p.ground, p.paper, 0.55)} strokeWidth={56} />{Array.from({length: 74}).map((_, i) => {const x = hash01(i * 3.7) * 1240 - 80, y = 250 + hash01(i * 8.3) * 1650, r = 12 + hash01(i * 2.1) * 20, c = i % 3 ? K.SCRUB : mix(p.sky, '#5a8a4a', 0.5); return y > 360 && y < 800 && i % 4 ? null : <g key={i} transform={`translate(${x} ${y})`}><path d={`M0 ${r * 0.5} L${-r * 3.4} ${r * 1.5} L${-r * 0.6} ${-r * 0.4} Z`} fill={mix(p.ground, p.shade, 0.5)} opacity={0.5} />{[0, 1, 2].map((m) => <path key={m} transform={`translate(${(m - 1) * r * 1.1} ${(hash01(i + m) - 0.5) * r}) scale(${r / 20})`} d="M-22 6 L-18 -10 L-6 -8 L0 -22 L10 -10 L22 -12 L20 6 L8 14 L-8 10 Z" fill={c} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />)}</g>;})}
          <g transform={`translate(1010 1240) rotate(${deg})`}>{bl > 0.04 && [1, 2, 3].map((g) => <g key={g} transform={`rotate(${g * 9 * bl})`} opacity={0.22}>{K.blade(1080, 88)}</g>)}{K.blade(1080, 88)}</g>
          <circle cx={1010} cy={1240} r={104} fill={K.STEEL} {...st(12)} /><circle cx={990} cy={1220} r={46} fill={mix(K.STEEL, p.paper, 0.5)} />{[0, 1, 2, 3].map((i) => {const v = (shot_s - 0.42) * 0.86 + 0.06 - i * 0.165; return v > 0 && <g key={i}>{K.flyer(HUBS, v, [0.56, 0.48, 0.58, 0.5][i], i * 0.23, {trail: i === 3 ? 0.12 : 0.1, r: 8, gap: 26})}</g>;})}</g>,
        <g><path d="M520 2000 L600 1420 Q820 1300 1140 1370 L1200 2000 Z" fill={K.STEEL} {...st(14)} /><path d="M860 1340 Q1010 1330 1140 1372 L1200 2000 L900 2000 Z" fill={mix(K.STEEL, p.shade, 0.36)} /><path d="M660 1500 L820 1480 M650 1580 L826 1560" {...st(12)} /><path d={`M740 1400 L740 1280 M690 1290 L790 1270`} {...st(18)} /><circle cx={740} cy={1262 + jolt(s) * 6} r={22} fill={p.paper} {...st(8)} /></g>));
    }
    // ============ s9-c: the question, and one living loop closing round it
    case 'ask':
    default: {
      const m = said('most', 0.29), v = lerp(0.4, 0.985, 1 - Math.pow(1 - clamp01(shot_s / 2.35), 2.3)), [x, y, a] = on(ASKL, v), g = go(m, 0.3), lines = ['WOULD YOU GIVE UP', 'SOME POWER', 'TO SAVE A BAT?'];
      const r = act('ask', BENA, {hip: [330, 1250], sc: 1.75, turn: 0.42, lean: lerp(-2, -15, g) + 4 * Math.sin(Math.PI * clamp01((m + 0.16) / 0.16)), emotion: m > 0.02 ? 'excited' : 'neutral', near: [lerp(220, 205, g), 1225], far: [lerp(460, 500, g), lerp(1180, 1010, g)], farOpen: true, nearBend: -1});
      return svg(cam(540, 760, 1.0, 1.03,
        <g>{K.fill(mix(p.sky, p.ink, 0.12))}<path d="M-300 840 Q500 790 1400 850 L1400 1200 L-300 1200 Z" fill={mix(K.ROSE, p.sky, 0.2)} />{K.turbine(940, 930, 1180, 120, 24 + shot_s * 1.5, 0, p.paper)}{K.mesquite(690, 1172, 0.8, 4)}{K.land(1150, {earth: mix(p.ground, p.paper, 0.1)})}
          {K.dots(ASKL, 0, Math.min(v - 0.02, RING), {r: 11, gap: 31})}{lines.map((l, i) => <g key={i}>{K.big(510, 350 + i * 96, l, 68, disp, {w: 18})}</g>)}
          {r.legs}{r.far}{r.body}{r.near}{(() => {const w = go(v - RING, 0.05), L = Math.hypot(x - 516, (y - 440) * 1.6) || 1, o = 56 * (1 - w); return K.bat(x + (x - 516) / L * o, y + (y - 440) * 1.6 / L * o * 1.15, lerp(0.56, 0.8, w), K.flap(5), Math.cos(a / 57.3) * 12);})()}</g>,
        <g>{K.pear(880, 1900, 1.6, 3)}{K.tufts(1910, 14, 150)}</g>));
    }
  }
};
