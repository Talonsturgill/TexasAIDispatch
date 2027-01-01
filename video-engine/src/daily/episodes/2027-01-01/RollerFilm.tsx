import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {FilmRenderProps} from '../../../modern/types';
import {HAIR_V3, SKIN_V3, personFromSpec} from '../../../look3/FigureV3';
import {clamp01, ease, hash01, jolt, lerp, mix, pop, usePaint} from '../2026-12-07/parts';
import {makeAct, type Pt} from './acting';
import {makeKit} from './kit';

/**
 * empty-roller-0101 (filed January 1st, 2027): "The seat nobody wants". A contractor beta tested a kit that lets an ordinary drum roller pack
 * dirt with an empty seat on an airport project in Salado, Bell County. Every shot is a coded drawing in look v3.
 * THE RULE OF THE PICTURE: hot pink is the thing that must not be hit, and nothing else. Ochre is the roller. Nothing on the roller is a face.
 * Counts drawn as counts are exact: 30 one-acre squares, 6 cups, 1 cup left and not full. People are role ids, no real person or brand.
 * BANDS: hook y 190 to 595 to 3 s, chips top left (y 250 to 400), captions y 1050 to 1250. The action sits between.
 */
const GAINES = personFromSpec('operator-gaines', {skin: SKIN_V3[5], hair: 'short', hairColor: '#b9b2a6', hat: 'cap', top: 'snap', shirt: '#4d79b0', pants: '#4a4438', trim: '#f8f0de',
  face: {head: 'long', jaw: 'defined', nose: 'broad', age: 'wrinkles', glasses: 'none', facialHair: 'mustache', brows: 'thick', hairline: 'mid', ears: 'large'}, body: {build: 'slim', posture: 'upright', height: 1.05, shoulders: 'average'}});
const ARRE = personFromSpec('forewoman-arredondo', {skin: SKIN_V3[3], hair: 'long', hairColor: HAIR_V3[0], hat: 'hardhat', top: 'hivis', shirt: '#c9d94a', pants: '#3e5266', trim: '#f8f0de',
  face: {head: 'square', jaw: 'defined', nose: 'aquiline', age: 'smile', glasses: 'none', facialHair: 'none', brows: 'thick', hairline: 'mid', ears: 'small'}, body: {build: 'average', posture: 'upright', height: 0.95, shoulders: 'average'}});
const PRUITT = personFromSpec('surveyor-pruitt', {skin: SKIN_V3[0], hair: 'bun', hairColor: '#9c4f2a', hat: 'none', top: 'snap', shirt: '#5fa08c', pants: '#5b5140', trim: '#f8f0de',
  face: {head: 'oval', jaw: 'soft', nose: 'straight', age: 'none', glasses: 'none', facialHair: 'none', brows: 'arched', hairline: 'mid', ears: 'medium'}, body: {build: 'slim', posture: 'upright', height: 1.03, shoulders: 'narrow'}});
const TUALA = personFromSpec('grade-checker-tuala', {skin: SKIN_V3[4], hair: 'buzz', hairColor: HAIR_V3[0], hat: 'none', top: 'tee', shirt: '#eadfc4', pants: '#46586a', trim: '#f8f0de',
  face: {head: 'round', jaw: 'strong', nose: 'broad', age: 'none', glasses: 'none', facialHair: 'beard', brows: 'thick', hairline: 'low', ears: 'medium'}, body: {build: 'heavy', posture: 'upright', height: 1.0, shoulders: 'wide'}});
const CRUZ = personFromSpec('foreman-delacruz', {skin: SKIN_V3[2], hair: 'short', hairColor: HAIR_V3[1], hat: 'hardhat', top: 'polo', shirt: '#54704c', pants: '#4b4a52', trim: '#f8f0de',
  face: {head: 'round', jaw: 'soft', nose: 'button', age: 'greyTemples', glasses: 'rect', facialHair: 'none', brows: 'straight', hairline: 'mid', ears: 'medium'}, body: {build: 'broad', posture: 'upright', height: 0.96, shoulders: 'average'}});
const sk = (w: {skin?: string}) => w.skin ?? '#a96f45';

const svg = (children: React.ReactNode) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

export const RollerFilm: React.FC<FilmRenderProps> = ({board, shot, time_s, shot_s}) => {
  const frame = useCurrentFrame();
  const P = usePaint();
  const p = P.p, t = time_s, disp = P.voice.display;
  const act0 = makeAct(frame, p);
  /** near is always the screen-left arm and far the screen-right arm, whichever way the person faces; feet never cross */
  const act = ((id: string, who: Parameters<typeof act0>[1], o: Parameters<typeof act0>[2]) => {
    const turn = Math.max(-0.3, Math.min(0.3, o.turn)), g = turn < 0 ? -1 : 1, feet = o.feet ?? [[o.hip[0] + g * 36 * o.sc, o.hip[1] + 288 * o.sc], [o.hip[0] - g * 36 * o.sc, o.hip[1] + 288 * o.sc]] as [Pt, Pt];
    const q = g < 0 ? {...o, near: o.far, far: o.near, nearBend: o.farBend, farBend: o.nearBend, nearOpen: o.farOpen, farOpen: o.nearOpen, nearPoint: o.farPoint, farPoint: o.nearPoint} : o;
    const R = act0(id, who, {...q, turn, feet});
    const k = who.body?.height ?? 1, H = 560 * k, yw = o.front ? turn * 0.6 : Math.sign(g) * Math.sin((0.36 + 0.64 * Math.abs(turn)) * 84 / 57.3) * 0.62;
    const m = R.put(Math.abs(yw) * 31, -H + 94 - 29), c = o.sc * (o.front ? 1 : 0.8);
    const stache = who === GAINES ? <g transform={`translate(${m[0]} ${m[1]}) rotate(${o.lean ?? 0}) scale(${c})`}><path d="M-15 5 Q-12 -5 0 -5 Q12 -5 15 5 Q8 1 0 1 Q-8 1 -15 5 Z" fill="#8f887c" stroke={p.ink} strokeWidth={1.8} strokeLinejoin="round" /></g> : null;
    const S = {...R, body: <g>{R.body}{stache}</g>, el: <g>{R.legs}{R.body}{stache}{R.far}{R.near}</g>};
    return g < 0 ? {...S, near: R.far, far: R.near, n: R.f, f: R.n} : S;
  }) as typeof act0;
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
  const rum = (a = 3) => Math.sin(t * 47) * a;
  /** a close hand whose fingertip (or grip) lands at x, y */
  const tip = (x: number, y: number, rot: number, s: number, who: {skin?: string}, sleeve: string, pose: 'point' | 'grip' | 'flat' | 'pinch', flip: 1 | -1 = 1) => {
    const [a, b] = {point: [188, -34], grip: [110, -10], flat: [170, -10], pinch: [182, 4]}[pose], r = rot / 57.2958, X = a * s, Y = b * s * flip;
    return K.hand(x - (X * Math.cos(r) - Y * Math.sin(r)), y - (X * Math.sin(r) + Y * Math.cos(r)), rot, s, sk(who), sleeve, pose, flip);
  };
  const quad = (q: Pt[], k: number, w: number, col = p.paper) => {const c = [...q, q[0]], L = c.slice(1).map((v, i) => Math.hypot(v[0] - c[i][0], v[1] - c[i][1])), T = L.reduce((a, b) => a + b, 0); let left = clamp01(k) * T, at: Pt = q[0]; const pts: Pt[] = [q[0]]; for (let i = 0; i < L.length && left > 0; i++) {const f = Math.min(1, left / L[i]); at = [lerp(c[i][0], c[i + 1][0], f), lerp(c[i][1], c[i + 1][1], f)]; pts.push(at); left -= L[i];} const d = 'M' + pts.map((v) => v.join(' ')).join(' L'); return {at, el: <g fill="none"><path d={d} {...st(w + 13)} /><path d={d} stroke={col} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" /></g>};};
  const riding = (id: string, o: {emotion: 'neutral' | 'happy' | 'worried' | 'determined' | 'smug' | 'excited'; near: Pt; far: Pt; hip?: Pt; sc?: number; turn?: number; lean?: number; front?: boolean}) => {const r = act(id, GAINES, {hip: o.hip ?? [-50, -330], sc: o.sc ?? 0.74, turn: o.turn ?? 0.3, lean: o.lean ?? 2, front: o.front, emotion: o.emotion, near: o.near, far: o.far}); return <g>{r.near}{r.body}{r.far}</g>;};

  /** a small airfield at the edge of the pad: tin hangar, runway, windsock, one oak. The Salado job is an airport project */
  const field = (h: number, x0 = 0) => <g><path d={`M-600 ${h - 30} Q300 ${h - 46} 1700 ${h - 26} L1700 ${h + 60} L-600 ${h + 60} Z`} fill={K.TAN} {...st(8)} />{K.oak(x0 + 940, h - 20, 0.42, 6)}
    <path d={`M${x0 + 60} ${h - 14} L${x0 + 60} ${h - 120} Q${x0 + 200} ${h - 226} ${x0 + 348} ${h - 124} L${x0 + 350} ${h - 14} Z`} fill={mix(K.STEEL, p.shade, 0.16)} {...st(10)} /><path d={`M${x0 + 104} ${h - 14} L${x0 + 104} ${h - 104} L${x0 + 304} ${h - 106} L${x0 + 306} ${h - 14} Z`} fill={K.DARK} {...st(8)} /><path d={`M${x0 + 170} ${h - 104} l0 90 M${x0 + 238} ${h - 105} l0 91`} stroke={K.STEEL} strokeWidth={7} /><path d={`M${x0 + 72} ${h - 124} q12 30 4 58`} fill="none" stroke={K.OCD} strokeWidth={9} />
    <path d={`M${x0 + 390} ${h - 14} L${x0 + 392} ${h - 74} L${x0 + 520} ${h - 78} L${x0 + 520} ${h - 14} Z`} fill={K.LIME} {...st(8)} />{K.sock(x0 + 640, h - 12, 0.62)}<path d={`M-600 ${h - 14} L1700 ${h - 18} L1700 ${h + 26} L-600 ${h + 30} Z`} fill={mix(p.ink, K.STEEL, 0.5)} {...st(8)} />{Array.from({length: 11}).map((_, i) => <path key={i} d={`M${-120 + i * 130} ${h + 6} l60 -1`} stroke={p.paper} strokeWidth={7} />)}</g>;
  /** the limestone cut the road goes through, no tree line */
  const cut = (h: number) => <g><path d={`M-600 ${h - 20} L1700 ${h - 26} L1700 ${h + 60} L-600 ${h + 60} Z`} fill={K.TAN} {...st(8)} />{K.ledge(-120, h + 14, 560, 170, 3)}{K.ledge(620, h + 14, 640, 210, 8)}{K.juniper(330, h - 138, 0.34, 2)}{K.oak(900, h - 176, 0.34, 4)}</g>;

  switch (shot.view) {
    // ============ s1-a: a garage door of steel comes at us, and one thin stake is in the way
    case 'drum': {
      const k = Math.pow(u, 1.25), s = lerp(1.0, 1.5, k), y = lerp(1250, 1590, k) + rum(4);
      return svg(<g>{cam(540, 820, 1, 1.03,
        <g>{K.dawn(800, [880, 560, 70])}{K.cloud(200, 640, 0.9)}{K.edge(800, 0.52, 3)}{K.pad(810)}{K.grit(860, 1250, 22, 5)}<path d={`M${600 - 420 * s} ${y - 40} L${600 + 420 * s} ${y - 40} L1300 2100 L-200 2100 Z`} fill={K.DIRT} />
          {K.shadow(600, y - 6, 420 * s)}{K.rollFront(600, y, s, t * 0.5, {belt: Math.sin(t * 6) * 0.8})}
          {[-1, 1].map((g) => [0, 1].map((i) => <g key={`${g}${i}`}>{K.puff(600 + g * 400 * s, y - 20, 90 * s, (t * 1.5 + i * 0.5 + (g > 0 ? 0.2 : 0)) % 1)}</g>))}</g>)}
        <g>{K.shadow(216, 1624, 120)}{K.stake(206 + jolt(shot_s) * 4, 1630, 2.35, {rot: -3 + rum(0.5)})}{K.tufts(1900, 15, 130)}{K.grit(1650, 1880, 16, 9)}</g></g>);
    }
    // ============ s1-b: coffee for nobody
    case 'coffee': {
      const n = said('nobody', 0.44), d = said('driving', 0.74), X = lerp(600, 740, ease(u)), gy = 1400, s = 1.68, gx = lerp(190, 300, go(shot_s, 1.1)), step = Math.sin(shot_s * 11) * (1 - go(n + 0.1, 0.3));
      const up = go(n + 0.62, 0.42), back = go(d - 0.12, 0.24), seat: Pt = [X - 210, 800], mouth: Pt = [gx + 74, 728], hx = lerp(lerp(gx + 160, seat[0], up), mouth[0], back), hy = lerp(lerp(960, seat[1] - 20, up), mouth[1], back) - Math.sin(back * Math.PI) * 40;
      const r = act('cof', GAINES, {hip: [gx, 1040 - Math.abs(step) * 8], sc: 1.62, turn: 0.3, lean: lerp(lerp(3, 9, up), -5, back), emotion: d > -0.05 ? 'smug' : n > -0.04 ? 'surprised' : 'happy', near: [gx - 60 - step * 60, 1060], far: [hx, hy], nearBend: -1, feet: [[gx + 60 - step * 80, 1506], [gx - 50 + step * 80, 1506]]});
      return svg(cam(540, 820, 1.04, 1.1,
        <g>{K.dawn(900, [920, 700, 54])}{K.cloud(240, 660, 0.8)}{K.edge(900, 0.5, 8)}{K.pad(905)}{K.grit(1000, 1400, 18, 3)}<path d={`M-600 ${gy - 4} L${X + 380} ${gy - 4} L${X + 380} ${gy + 60} L-600 ${gy + 60} Z`} fill={K.PACK} {...st(8)} />
          {K.shadow(X, gy, 560)}{K.rollSide(X, gy + rum(3), s, u * 0.16 + 0.1, {belt: Math.sin(t * 6.5) * 0.9})}{K.puff(X + 590, gy - 10, 70, (t * 1.6) % 1)}
          {K.shadow(gx, 1506, 150)}{r.legs}{r.near}{r.body}{K.cup(hx + 34, hy + 34, 0.66, 1, {rot: back * -38, steam: 1 - back})}{r.far}
          {n > 0 && n < 0.34 && <g>{[-42, -10, 24].map((a, i) => <path key={i} transform={`translate(${X - 110} 690) rotate(${a})`} d={`M0 ${-90 - n * 90} l0 -46`} stroke={p.ink} strokeWidth={14} strokeLinecap="round" />)}</g>}</g>,
        <g>{K.tufts(1900, 15, 120, K.TAN, 7)}{K.cone(930, 1800, 1.7)}</g>));
    }
    // ============ s2-a: an ordinary roller gets a small box on its roof
    case 'kitbox': {
      const b = said('beta', 0.46), k = drop(b + 0.3, 0.3), y = lerp(430, 806, k), j = jolt(b) * 16, off = go(b - 0.06, 0.4);
      return svg(<g transform={`translate(0 ${j})`}>{cam(600, 820, 1.02, 1.1,
        <g>{K.dawn(1100, [160, 560, 80])}{K.cloud(820, 560, 1.1)}{K.oak(130, 1190, 1.5, 4)}{K.juniper(1000, 1200, 1.5, 2)}
          <path d="M20 1330 Q380 1290 720 1322 L790 2200 L-40 2200 Z" fill={K.OC} {...st(14)} /><path d="M120 1352 L600 1338" stroke={K.OCL} strokeWidth={20} strokeLinecap="round" /><path d="M380 1560 L372 1330" {...st(60)} /><ellipse cx={376} cy={1290} rx={230} ry={74} fill="none" {...st(50)} /><ellipse cx={376} cy={1290} rx={230} ry={74} fill="none" stroke={mix(K.DARK, p.paper, 0.32)} strokeWidth={22} /><path d="M152 1290 L600 1288" {...st(34)} />
          <path d="M-200 2200 L-180 900 M820 2200 L812 900" {...st(120)} /><path d="M-200 2200 L-180 900 M820 2200 L812 900" stroke={K.OCD} strokeWidth={88} />
          <path d="M-300 836 L1180 796 L1260 980 L-300 1030 Z" fill={K.OC} {...st(15)} /><path d="M-300 966 L1250 916 L1260 980 L-300 1030 Z" fill={K.OCD} {...st(11)} /><path d="M-60 880 L300 870 M920 850 L1020 847" stroke={K.OCL} strokeWidth={20} strokeLinecap="round" /><path d="M470 900 l40 20 l-14 26 l34 20" fill="none" {...st(7)} />
          <g transform="translate(180 852) scale(2.2)">{K.sensor(0, 0, 1.3, -1)}</g>
          <g transform={`translate(640 ${y}) scale(1 ${1 - Math.max(0, jolt(b)) * 0.25})`}><path d="M-150 20 L-132 -170 L120 -184 L156 10 Z" fill={K.DARK} {...st(15)} /><path d="M30 -140 L102 -144 L110 -58 L40 -54 Z" fill={K.STEEL} {...st(9)} /><path d="M50 -128 L74 -130" stroke={p.paper} strokeWidth={12} strokeLinecap="round" /><path d="M-100 -60 L-20 -64 M-98 -26 L-14 -30" stroke={mix(K.DARK, p.paper, 0.35)} strokeWidth={11} strokeLinecap="round" /><path d="M-172 22 L176 8 L178 36 L-174 50 Z" fill={K.STEEL} {...st(11)} /><circle cx={-112} cy={-130} r={15} fill={b > 0 ? p.paper : p.ink} {...st(7)} /></g>
          {tip(630 + off * 60, y - 178 - off * 250, 82 - off * 14, 1.7, {skin: '#d9b27a'}, ARRE.shirt ?? '#c9d94a', 'flat', 1)}
          {b > 0 && b < 0.3 && [-1, 1].map((g) => [0, 1, 2].map((i) => <path key={`${g}${i}`} d={`M${640 + g * (210 + b * 200)} ${800 - i * 60} l${g * 60} ${-16 - i * 16}`} stroke={p.ink} strokeWidth={14} strokeLinecap="round" />))}</g>,
        <g><path d="M-60 1500 L900 1470 L980 1960 L-60 1960 Z" fill={K.DARK} {...st(14)} /><path d="M120 1560 L700 1540 L740 1860 L110 1880 Z" fill={mix(K.DARK, p.paper, 0.18)} {...st(9)} />{K.belt(820, 1330, 420, Math.sin(t * 4) * 0.5, 44)}</g>)}</g>);
    }
    // ============ s2-b: an airport, a limestone cut, and the roller working beside the strip
    case 'plane': {
      const v = ease(u), px = lerp(1120, 640, v), py = lerp(440, 540, v);
      return svg(cam(520, 800, 1.0, 1.06,
        <g>{K.dawn(820, [250, 640, 60])}{K.cloud(900, 380, 0.7)}{field(826, -20)}{K.pad(840)}
          <path d="M-600 868 L1700 850 L1700 926 L-600 950 Z" fill={mix(p.ink, K.STEEL, 0.5)} {...st(9)} />{Array.from({length: 9}).map((_, i) => <path key={i} d={`M${-100 + i * 150} 908 l80 -1`} stroke={p.paper} strokeWidth={10} />)}
          <g transform={`translate(${px} ${py}) scale(-1 1)`}>{K.plane(0, 0, 1.05, lerp(7, -3, v))}</g>
          <path d={`M-600 1070 L${lerp(400, 540, ease(u))} 1066 L${lerp(400, 540, ease(u))} 1330 L-600 1350 Z`} fill={K.PACK} {...st(10)} />{[0, 1, 2, 3].map((i) => <path key={i} d={`M-600 ${1120 + i * 54} L${lerp(380, 520, ease(u))} ${1114 + i * 54}`} stroke={mix(K.PACK, p.shade, 0.26)} strokeWidth={9} />)}{K.shadow(lerp(430, 570, ease(u)), 1096, 300)}{K.rollSide(lerp(430, 570, ease(u)), 1096 + rum(2), 0.8, u * 0.4, {belt: Math.sin(t * 6) * 0.8})}{K.puff(lerp(430, 570, ease(u)) + 280, 1086, 46, (t * 1.7) % 1)}{K.grit(1200, 1480, 14, 3)}</g>,
        <g>{K.ledge(-140, 1960, 620, 250, 9)}{K.juniper(900, 1930, 2.0, 3)}{K.tufts(1910, 14, 130)}</g>));
    }
    // ============ s2-c: plans on a hood, a town on a sign
    case 'sign': {
      const s = said('salado', 0.1), un = go(s + 0.02, 0.45), sl = drop(s - 0.42, 0.14), j = jolt(s - 0.56) * 8;
      const r = act('sgn', PRUITT, {hip: [420, 1150], sc: 2.05, turn: 0.3, lean: lerp(2, 9, sl), emotion: sl > 0.5 ? 'proud' : 'determined', near: [140, 1010], far: [lerp(430, 770, un), lerp(930, 984, sl) - Math.sin(un * Math.PI) * 40 * (1 - sl)], nearOpen: true, farOpen: true});
      return svg(<g transform={`translate(0 ${j})`}>{cam(540, 800, 1.0, 1.06,
        <g transform="translate(0 -84)">{K.dawn(880)}{K.cloud(900, 560, 0.9)}{K.edge(880, 0.55, 12)}{K.pad(890)}
          <g transform="translate(146 196) scale(0.71)"><path d="M700 1400 L700 500 M960 1400 L960 490" {...st(34)} /><path d="M700 1400 L700 500 M960 1400 L960 490" stroke={K.STEEL} strokeWidth={17} /><g transform="rotate(-1.6 830 540)"><rect x={610} y={440} width={440} height={196} rx={16} fill="#2f6b4f" {...st(13)} /><rect x={628} y={458} width={404} height={160} rx={9} fill="none" stroke={p.paper} strokeWidth={7} /><text x={830} y={578} textAnchor="middle" fontFamily={disp} fontWeight={800} fontSize={124} fill={p.paper}>SALADO</text></g></g>
          {[0, 1, 2].map((i) => <g key={i}>{K.puff(lerp(-80, 1100, u) - i * 150, 860 - i * 20, 80, 0.25 + i * 0.18)}</g>)}
          {r.legs}{r.body}
          <path d="M-100 1050 Q500 950 1180 1030 L1180 2100 L-100 2100 Z" fill={mix(p.paper, p.sky, 0.35)} {...st(14)} /><path d="M40 1300 Q520 1220 1080 1290" fill="none" {...st(9)} /><path d="M120 1120 Q300 1080 420 1078" fill="none" stroke={p.paper} strokeWidth={18} strokeLinecap="round" />
          <path d={`M170 1010 L${lerp(260, 800, un)} ${lerp(1002, 968, un)} L${lerp(280, 870, un)} ${lerp(1120, 1090, un)} L150 1136 Z`} fill={p.paper} {...st(11)} />{un > 0.4 && <g opacity={go(un - 0.4, 0.3)} fill="none"><path d="M240 1040 L560 1018 L590 1072 L230 1098 Z M300 1060 L520 1046" {...st(7)} /><path d="M620 1020 L720 1012 M626 1046 L740 1038" {...st(7)} /></g>}<ellipse cx={lerp(270, 840, un)} cy={lerp(1060, 1030, un)} rx={20} ry={64} fill={mix(p.paper, p.shade, 0.25)} {...st(9)} />
          {r.near}{r.far}</g>,
        <g><path d="M-60 1600 L1140 1560 L1140 2000 L-60 2000 Z" fill={K.DARK} {...st(14)} />{Array.from({length: 9}).map((_, i) => <path key={i} d={`M${20 + i * 130} 1625 L${30 + i * 130} 1900`} stroke={K.STEEL} strokeWidth={26} strokeLinecap="round" />)}<g transform="rotate(-6 340 1440)"><path d="M90 1400 L560 1380 L564 1450 L94 1472 Z" fill={p.paper} {...st(12)} /><ellipse cx={562} cy={1415} rx={18} ry={36} fill={mix(p.paper, p.shade, 0.3)} {...st(9)} /><path d="M250 1392 L262 1464 M420 1386 L430 1457" stroke={p.accent} strokeWidth={22} /></g><path d="M740 1510 L746 1290 Q800 1270 860 1288 L868 1508 Q800 1530 740 1510 Z" fill="#2f6b4f" {...st(14)} /><path d="M752 1290 L756 1226 Q802 1210 850 1224 L854 1288 Q800 1270 752 1290 Z" fill={K.STEEL} {...st(12)} /><path d="M868 1330 Q930 1340 926 1400 Q922 1456 868 1452" fill="none" {...st(26)} /><path d="M742 1440 L867 1438" stroke={p.paper} strokeWidth={14} /></g>)}</g>);
    }
    // ============ s3-a: not me
    case 'point': {
      const a = said('maker', 0.2), n = said('says', 0.83), xs = [128, 372, 668, 948], hy = 1010, sc = 1.5, sy = 836;
      const ph1 = (i: number) => go(a + 0.3 - i * 0.16, 0.16), ph2 = (i: number) => go(n + 0.1 - i * 0.14, 0.15), me = go(n - 0.1, 0.16);
      const mk = (id: string, who: typeof GAINES, i: number, to: 1 | -1, k2: number) => {
        const x = xs[i], f: Pt = [x + to * lerp(60, 168, ph1(i)), lerp(1040, sy + jolt(a + 0.14 - i * 0.16) * 14, ph1(i))], g: Pt = [lerp(f[0], x + (i < 2 ? 1 : -1) * 176, k2), lerp(f[1], [846, 812, 0, 850][i], k2)], dir = k2 > 0.5 ? (i < 2 ? 1 : -1) : to, hang: Pt = [x - dir * 62, 1050];
        return act(id, who, {hip: [x, hy], sc, turn: dir * 0.3, lean: dir * lerp(0, 5, Math.max(ph1(i), k2)), emotion: k2 > 0.5 ? 'happy' : ph1(i) > 0.5 ? 'determined' : 'worried', near: dir === 1 ? hang : g, far: dir === 1 ? g : hang, handK: 1.12 + 0.55 * Math.max(ph1(i), k2), nearPoint: dir === -1 && ph1(i) > 0.3, farPoint: dir === 1 && ph1(i) > 0.3});
      };
      const A = mk('pa', PRUITT, 0, 1, ph2(0)), B = mk('pb', ARRE, 1, -1, ph2(1)), D = mk('pd', TUALA, 3, -1, ph2(2)), gp = ph1(2) * (1 - me), gx = xs[2];
      const G = act('pg', GAINES, {hip: [gx, hy + me * 10], sc: sc * 1.04, turn: lerp(0.3, 0, me), front: me > 0.5, lean: me > 0.5 ? Math.sin(t * 3) * 1.2 - 7 * Math.sin(Math.PI * clamp01((n + 0.05) / 0.4)) : 4, emotion: n > 0.34 ? 'worried' : n > 0.05 ? 'surprised' : 'smug', near: [lerp(gx - 64, gx - 84, me), 1050], far: [lerp(lerp(gx + 60, gx + 168, gp), gx + 84, me), lerp(lerp(1040, sy, gp), 1050, me)], farPoint: gp > 0.3, nearBend: me > 0.5 ? -1 : undefined, farBend: me > 0.5 ? 1 : undefined, handK: 1.12 + 0.55 * gp});
      return svg(cam(560, 800, 1.0, 1.05,
        <g transform="translate(0 -84)">{K.dawn(880)}{K.cloud(760, 560, 0.9)}{field(880, -40)}{K.pad(880)}{K.rollSide(560, 1180, 1.0, 0.2, {belt: Math.sin(t * 2.4) * 0.3})}{K.grit(1200, 1500, 18, 4)}
          {xs.map((x, i) => <g key={i}>{K.shadow(x, 1446, 110)}</g>)}{G.el}{B.el}{D.el}{A.el}{gp > 0.5 && G.far}
          {n > 0.2 && n < 0.62 && [-50, -18, 18, 50].map((q, i) => <path key={i} transform={`translate(${gx} 590) rotate(${q})`} d={`M0 ${-70 - n * 50} l0 -44`} stroke={p.ink} strokeWidth={13} strokeLinecap="round" />)}</g>,
        <g>{K.tufts(1900, 15, 120)}{K.cone(150, 1830, 1.7)}{K.grit(1600, 1860, 16, 12)}</g>));
    }
    // ============ s3-b: every finger finds the same man
    case 'face': {
      const fall = go(shot_s - 0.3, 0.3), F: [number, number, number, number, {skin?: string}, string, 1 | -1][] = [[318, 640, 14, 0, PRUITT, PRUITT.shirt ?? '', 1], [766, 590, 166, 0.07, TUALA, TUALA.shirt ?? '', -1], [300, 930, -12, 0.15, ARRE, ARRE.shirt ?? '', 1], [788, 900, 190, 0.22, CRUZ, K.LIME, -1]];
      const r = act('fc', GAINES, {hip: [540, 1560 + fall * 26], sc: 3.9, turn: 0, front: true, lean: Math.sin(t * 2.4), emotion: shot_s < 0.3 ? 'surprised' : 'worried', near: [330, 1700], far: [750, 1700]});
      return svg(cam(540, 760, 1.0, 1.1,
        <g>{K.dawn(900, [900, 420, 60])}{K.edge(900, 0.7, 15)}{K.pad(910)}{r.legs}{r.body}{r.near}{r.far}</g>,
        <g>{F.map(([x, y, a, d, w, sl, fl], i) => {const k = go(shot_s + 0.06 - d, 0.13), v = a / 57.3, off = (1 - k) * 520 - jolt(shot_s - d - 0.08) * 18; return <g key={i}>{tip(x - Math.cos(v) * off, y - Math.sin(v) * off, a, 0.9, w, sl, 'point', fl)}</g>;})}{K.tufts(1910, 14, 110)}</g>));
    }
    // ============ s3-c: the same oak, left, then right, then left
    case 'laps': {
      const ph = shot_s * 1.12 + 0.05, leg = Math.floor(ph), f = ph - leg, sw = leg % 2 ? 1 - ease(f) : ease(f), ox = lerp(-240, 1320, sw), b = Math.sin(t * 21) * 7, dz = go(shot_s - 0.5, 0.9);
      const r = act('lap', GAINES, {hip: [540, 1160 + b], sc: 2.35, turn: (leg % 2 ? -1 : 1) * 0.16, front: true, lean: (leg % 2 ? -1 : 1) * 3, emotion: dz > 0.5 ? 'neutral' : 'worried', armK: 0.56, near: [356, 912 + b * 0.6], far: [724, 912 + b * 0.6], nearBend: -1, farBend: 1});
      return svg(cam(540, 780, 1.0, 1.05,
        <g>{K.dawn(900)}{K.cloud(lerp(200, 900, sw), 500, 1)}<path d="M-600 860 Q500 810 1700 868 L1700 1000 L-600 1000 Z" fill={K.TAN} {...st(9)} />{K.pad(930)}{K.oak(ox, 930, 1.55, 3)}{K.juniper(ox + 560, 930, 0.9, 4)}{K.juniper(ox - 620, 930, 0.8, 7)}
          <path d="M300 1160 Q290 690 380 680 L690 676 Q790 690 778 1160 Z" fill={K.DARK} {...st(13)} />
          {r.body}
          <g transform={`translate(0 ${b * 0.6})`}><path d="M90 2000 L110 380 M980 2000 L966 376" {...st(78)} /><path d="M90 2000 L110 380 M980 2000 L966 376" stroke={K.OC} strokeWidth={54} /><path d="M20 372 L1060 356 L1080 436 L0 452 Z" fill={K.OC} {...st(14)} /><path d="M260 394 L520 390" stroke={K.OCL} strokeWidth={16} strokeLinecap="round" />
            <ellipse cx={540} cy={962} rx={220} ry={82} fill="none" {...st(50)} /><ellipse cx={540} cy={962} rx={220} ry={82} fill="none" stroke={mix(K.DARK, p.paper, 0.3)} strokeWidth={18} /></g>{r.near}{r.far}</g>,
        <g transform={`translate(0 ${b * 0.5})`}><path d="M-60 1310 L1140 1290 L1180 2000 L-100 2000 Z" fill={K.OC} {...st(15)} /><path d="M-60 1520 L1160 1500 L1180 2000 L-100 2000 Z" fill={K.OCD} {...st(11)} />{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${320 + i * 110} 1360 L${316 + i * 114} 1460`} {...st(20)} />)}<path d="M90 1370 L220 1366" stroke={K.OCL} strokeWidth={22} strokeLinecap="round" />{[210, 880].map((x) => <g key={x}><circle cx={x} cy={1660} r={74} fill={K.BUTTER} {...st(14)} /><path d={`M${x - 30} 1634 q20 -26 50 -20`} fill="none" stroke={p.paper} strokeWidth={12} strokeLinecap="round" /></g>)}<path d="M662 1586 l96 -10" fill="none" {...st(10)} /><path d="M666 1600 l90 -9" stroke={K.OCL} strokeWidth={8} strokeLinecap="round" />{Array.from({length: 18}).map((_, i) => <ellipse key={i} cx={80 + hash01(i * 3.7) * 920} cy={1770 + hash01(i * 5.1) * 120} rx={12 + hash01(i) * 30} ry={9 + hash01(i * 2.2) * 14} fill={K.DIRT} stroke={p.ink} strokeWidth={4} />)}</g>));
    }
    // ============ s4-a: a line on glass is a line on the ground
    case 'zone': {
      const d = said('draws', 0.4), k = ease(clamp01((d + 0.05) / 1.1)), R: Pt[] = [[330, 560], [770, 548], [960, 676], [150, 690]], T: Pt[] = [[300, 812], [790, 790], [860, 1004], [226, 1020]], a = quad(R, k, 13), b = quad(T, k, 17), full = go(k - 0.96, 0.04);
      return svg(cam(540, 800, 1.0, 1.06,
        <g transform="translate(0 -92)">{K.dawn(520)}{K.edge(520, 0.42, 21)}{K.pad(525)}<path d={`M${R.map((v) => v.join(' ')).join(' L')} Z`} fill={K.PACK} opacity={0.35 + 0.65 * full} />{K.grit(560, 720, 12, 3)}{a.el}{K.rollSide(930, 610, 0.27, 0.1, {flip: true})}
          <g><path d="M96 740 L950 712 L1020 1420 L60 1450 Z" fill={K.DARK} {...st(17)} /><path d="M150 768 L900 744 L960 1370 L122 1396 Z" fill={mix(p.ground, p.paper, 0.12)} {...st(9)} /><path d="M150 768 L900 744 L904 780 L146 804 Z" fill={K.STEEL} {...st(6)} />
            <path d="M140 1130 Q400 1080 560 1180 T950 1120" fill="none" stroke={mix(p.ground, p.shade, 0.4)} strokeWidth={10} />{[[200, 1210], [760, 1260], [480, 1300]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r={34} fill={K.OAK} {...st(7)} /><circle cx={x + 40} cy={y + 20} r={24} fill={K.JUN} {...st(7)} /></g>)}
            <path d={`M${T.map((v) => v.join(' ')).join(' L')} Z`} fill={p.paper} opacity={full * 0.45} />{b.el}<circle cx={b.at[0]} cy={b.at[1]} r={26} fill="none" stroke={p.ink} strokeWidth={7} opacity={0.6} /></g></g>,
        <g transform="translate(0 -92)">{tip(b.at[0], b.at[1], -128, 1.75, ARRE, ARRE.shirt ?? '#c9d94a', 'point', -1)}</g>));
    }
    // ============ s4-b: she says yes
    case 'route': {
      const r0 = said('route', 0.7), k = clamp01((shot_s + 0.1) / 0.62), rows = 7, pts: Pt[] = []; for (let i = 0; i < rows; i++) {const y = lerp(520, 980, i / (rows - 1)), w = lerp(170, 290, i / (rows - 1)); pts.push(i % 2 ? [330 + w, y] : [330 - w, y], i % 2 ? [330 - w, y] : [330 + w, y]);}
      const L = pts.slice(1).map((v, i) => Math.hypot(v[0] - pts[i][0], v[1] - pts[i][1])), T = L.reduce((a, b) => a + b, 0), c = go(r0 + 0.02, 0.14);
      const r = act('rt', ARRE, {hip: [820, 1170], sc: 2.15, turn: -0.3, lean: -4 - 11 * Math.sin(Math.PI * clamp01((r0 + 0.04) / 0.34)), emotion: r0 > -0.12 ? 'happy' : 'thinking', near: [640, 1030], far: [700, 1060]});
      return svg(cam(440, 780, 1.0, 1.06,
        <g transform="translate(0 -132)">{fillPad(K, p)}<path d="M110 470 L550 462 L690 1030 L-20 1046 Z" fill={K.PACK} {...st(9)} /><path d="M110 470 L550 462 L690 1030 L-20 1046 Z" fill="none" stroke={p.paper} strokeWidth={14} />
          <path d={'M' + pts.map((v) => v.join(' ')).join(' L')} fill="none" {...st(30)} strokeDasharray={`${T * k} ${T * 2}`} /><path d={'M' + pts.map((v) => v.join(' ')).join(' L')} fill="none" stroke={p.paper} strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${T * k} ${T * 2}`} />
          {c > 0 && <g transform={`translate(330 750) scale(${lerp(1.7, 1, c)})`} opacity={c}><path d="M-110 0 L-30 90 L130 -100" fill="none" {...st(84)} /><path d="M-110 0 L-30 90 L130 -100" fill="none" stroke={p.paper} strokeWidth={46} strokeLinecap="round" strokeLinejoin="round" /></g>}
          {r.legs}{r.far}{r.body}<path d="M560 1000 L770 950 L830 1110 L612 1172 Z" fill={K.DARK} {...st(13)} />{r.near}</g>,
        <g>{K.tufts(1900, 14, 120)}{K.cone(190, 1800, 1.9)}</g>));
    }
    // ============ s4-c: GO
    case 'go': {
      const g = said('go', 0.44), dn = g < 0 ? go(g + 0.2, 0.2) : 1 - 0.35 * go(g - 0.1, 0.2), run = Math.max(0, g), j = jolt(g) * 16;
      return svg(<g transform={`translate(0 ${j})`}>{cam(560, 800, 1.0, 1.08,
        <g>{K.dawn(620)}{K.edge(620, 0.45, 25)}{K.pad(624)}{K.shadow(760, 660, 190)}{K.rollFront(760, 664 + (g > 0 ? rum(3) : 0), 0.42 + run * 0.05, run * 1.2, {belt: g > 0 ? Math.sin(t * 9) * 0.9 : 0})}{g > 0 && [-1, 1].map((q) => <g key={q}>{K.puff(760 + q * 200, 656, 60, clamp01(g / 0.5))}</g>)}
          <path d="M30 712 L1050 690 L1130 1560 L-60 1590 Z" fill={K.DARK} {...st(18)} /><path d="M92 752 L990 732 L1060 1500 L10 1524 Z" fill={mix(p.sky, p.paper, 0.35)} {...st(10)} />
          <g transform={`translate(520 ${905 + dn * 14})`}><ellipse cx={0} cy={34 - dn * 14} rx={252} ry={150} fill={p.ink} {...st(12)} /><ellipse cx={0} cy={0} rx={246} ry={144} fill="#3d8f5f" {...st(14)} /><ellipse cx={0} cy={-8} rx={206} ry={112} fill="none" stroke={mix('#3d8f5f', p.paper, 0.45)} strokeWidth={10} /><text x={-16} y={56} textAnchor="middle" fontFamily={disp} fontWeight={800} fontSize={186} fill={p.paper}>GO</text></g>
          {g > 0 && g < 0.5 && [0, 0.14].map((q, i) => g - q > 0 && <ellipse key={i} cx={520} cy={910} rx={260 + (g - q) * 700} ry={156 + (g - q) * 420} fill="none" stroke={p.paper} strokeWidth={22 * (1 - (g - q) / 0.5)} />)}</g>,
        <g>{tip(690, 940 - (1 - dn) * 120, -132, 1.9, ARRE, ARRE.shirt ?? '#c9d94a', 'point', -1)}</g>)}</g>);
    }
    // ============ s5-a: the one bright thing on this site
    case 'mallet': {
      const h = [said('still', 0.25), said('know', 0.46), said('not', 0.64) - 0.254], hit = h.reduce((a, q) => a + go(q, 0.05), 0), last = Math.max(...h.map((q) => jolt(q))), nxt = h.find((q) => q < 0), sw = nxt === undefined ? 0 : Math.sin(Math.PI * clamp01((nxt + 0.38) / 0.38)), f = said('flatten', 0.89), rib = go(f + 0.3, 0.3);
      const top = 590 + hit * 42, sy = top + 300 * 1.5, tie = go(h[2] - 0.02, 0.22), mx = 690, my = top - 26 - sw * 170;
      const r = act('mal', PRUITT, {hip: [330, 1120], sc: 1.85, turn: 0.3, lean: lerp(8 - sw * 10, 12, tie), emotion: f > -0.1 ? 'proud' : 'determined', near: [lerp(664, 656, tie), lerp(900, top + 150, tie)], far: [lerp(mx - 150 * Math.cos(sw * 26 / 57.3) - 8, 676, tie), lerp(my + 150 * Math.sin(sw * 26 / 57.3) + 2, top + 84, tie)], kneeling: true, feet: [[500, 1410], [70, 1404]], knees: [-1, -1]});
      const rot = -sw * 26, ground = 1040;
      return svg(<g transform={`translate(0 ${last * 8})`}>{cam(600, 800, 1.0, 1.1,
        <g transform="translate(0 -90)">{K.dawn(880, [900, 620, 62])}{K.cloud(420, 520, 0.9)}{K.edge(880, 0.5, 31)}{K.pad(890)}{K.rollSide(880, 990, 0.42, 0.2, {flip: true, belt: Math.sin(t * 2) * 0.3})}{K.grit(1060, 1400, 20, 6)}{K.shadow(300, 1410, 240)}
          <clipPath id="er-mal"><rect x={-200} y={-200} width={1600} height={200 + ground} /></clipPath><g clipPath="url(#er-mal)">{K.stake(mx, sy, 1.5, {ribbon: rib, rot: jolt(h[1]) * 2})}</g><path d={`M${mx - 70} ${ground + 4} q30 -34 66 -20 q50 -18 84 22 Z`} fill={K.DIRT} {...st(8)} />
          {r.legs}{r.body}{r.near}{tie < 0.5 && <g transform={`translate(${mx} ${my}) rotate(${rot})`}><path d="M-210 2 L30 -4" {...st(30)} /><path d="M-210 2 L30 -4" stroke={mix(p.shade, p.ground, 0.4)} strokeWidth={15} strokeLinecap="round" /><path d="M-56 -66 L62 -70 L66 26 L-52 30 Z" fill={mix(p.ink, p.paper, 0.25)} {...st(12)} /></g>}{r.far}
          {h.map((q, i) => q > 0 && q < 0.16 && [-1, 1].map((g) => <path key={`${i}${g}`} d={`M${mx + g * 80} ${top} l${g * 60} -34 M${mx + g * 84} ${top + 30} l${g * 64} 4`} stroke={p.ink} strokeWidth={13} strokeLinecap="round" />))}</g>,
        <g><path d="M560 1960 L600 1560 L1000 1530 L1060 1960 Z" fill={mix(p.sky, p.shade, 0.35)} {...st(14)} />{[660, 760, 870, 950].map((x, i) => <g key={i}>{K.stake(x, 1660, 0.8, {ribbon: 0, rot: -12 + i * 9, h: 330})}</g>)}<path d="M574 1660 L1020 1630 L1060 1960 L560 1960 Z" fill={mix(p.sky, p.shade, 0.5)} {...st(12)} />{K.tufts(1910, 9, 120, K.TAN, 3, -60, 560)}</g>)}</g>);
    }
    // ============ s5-b: from behind the empty seat
    case 'wheel': {
      const s = said('this', 0.26), v = ease(clamp01((shot_s + 0.1) / 1.45)), turn = Math.sin(shot_s * 3.4) * 62, y = lerp(560, 782, v), z = lerp(0.62, 1.0, v), b = rum(2.5), drumY = 800;
      return svg(cam(540, 760, 1.0, 1.05,
        <g>{K.dawn(470)}{K.cloud(840, 330, 0.8)}{K.edge(470, 0.42, 41)}{K.pad(478)}<path d="M360 500 L700 498 L1260 1200 L-180 1200 Z" fill={K.PACK} opacity={0.5} />{K.grit(520, 780, 20, Math.floor(shot_s * 0))}
          <clipPath id="er-wh"><rect x={-300} y={-300} width={1700} height={300 + drumY + 20} /></clipPath><g clipPath="url(#er-wh)">{K.stake(600, y, z * 1.15, {})}<path d={`M-200 ${drumY - 120 * v} Q540 ${drumY - 190 * v} 1280 ${drumY - 120 * v} L1280 900 L-200 900 Z`} fill={p.ink} opacity={0.34 * v} />{s > 0.05 && <circle cx={600} cy={y - 250 * z} r={lerp(330, 150, go(s - 0.05, 0.22))} fill="none" stroke={p.paper} strokeWidth={15} opacity={1 - go(s - 0.35, 0.3)} />}</g>
          <g transform={`translate(0 ${b})`}><path d={`M-120 ${drumY} Q540 ${drumY - 40} 1200 ${drumY} L1240 ${drumY + 190} L-160 ${drumY + 190} Z`} fill={K.STEEL} {...st(15)} /><path d={`M-130 ${drumY + 50} Q540 ${drumY + 12} 1210 ${drumY + 50} L1218 ${drumY + 82} Q540 ${drumY + 42} -134 ${drumY + 82} Z`} fill={p.paper} />{Array.from({length: 9}).map((_, i) => {const q = (hash01(i * 2.1) + t * 0.55) % 1; return <path key={i} d={`M${hash01(i * 7.3) * 1000} ${drumY + 24 + (1 - q) * 120} l60 -14 l40 20 l-50 16 Z`} fill={mix(p.ground, p.shade, 0.3)} {...st(5)} />;})}
            <path d={`M-200 ${drumY + 150} L1280 ${drumY + 140} L1300 ${drumY + 240} L-200 ${drumY + 250} Z`} fill={K.OC} {...st(14)} /></g>
          <path d="M60 2000 L40 300 M1030 2000 L1046 300" {...st(70)} /><path d="M60 2000 L40 300 M1030 2000 L1046 300" stroke={K.OC} strokeWidth={46} /></g>,
        <g transform={`translate(0 ${b})`}><path d="M470 1560 L510 950 L580 950 L620 1560 Z" fill={K.DARK} {...st(14)} /><g transform="translate(540 896) scale(1 0.62)"><g transform={`rotate(${turn})`}><circle r={262} fill="none" {...st(62)} /><circle r={262} fill="none" stroke={mix(K.DARK, p.paper, 0.32)} strokeWidth={28} /><path d="M-240 0 L240 0 M0 0 L0 240" {...st(56)} /><path d="M-240 0 L240 0 M0 0 L0 240" stroke={mix(K.DARK, p.paper, 0.32)} strokeWidth={22} /><circle r={62} fill={K.OC} {...st(12)} /><path d="M-34 -262 L34 -262" stroke={p.paper} strokeWidth={34} /></g></g>
          <path d="M240 1960 Q220 1440 330 1400 L750 1390 Q860 1430 850 1960 Z" fill={K.DARK} {...st(16)} /><path d="M330 1960 Q320 1540 390 1510 L690 1504 Q764 1540 756 1960 Z" fill={mix(K.DARK, p.paper, 0.2)} {...st(10)} />{K.belt(850, 1440, 300, Math.sin(t * 5) * 0.7, 40)}</g>));
    }
    // ============ s6-a: the lesson starts as a sentence
    case 'card': {
      const txt = ['THIN WOOD', 'PINK RIBBON', "DON'T HIT"], w0 = shot_s + 0.1, ks = txt.map((l, i) => ease(clamp01((w0 - i * 0.48) / 0.36)) * l.length); let pen: Pt = [170, 580];
      txt.forEach((_, i) => {const a = w0 - i * 0.48; if (i > 0 && a > -0.12 && a <= 0) {const q = ease(clamp01((a + 0.12) / 0.12)); pen = [lerp(170 + txt[i - 1].length * 37, 170, q), lerp(430, 580, q) + i * 150 - 0];} else if (a > 0) pen = [170 + ks[i] * 37, 580 + i * 150];});
      const rows = txt.map((l, i) => <text key={i} x={164} y={610 + i * 150} fontFamily={disp} fontWeight={800} fontSize={82} fill={p.ink}>{l.slice(0, Math.floor(ks[i] + 0.01))}</text>);
      return svg(cam(520, 760, 1.0, 1.06,
        <g>{fillPad(K, p)}{K.grit(200, 1900, 50, 8)}<g transform="rotate(-2.5 440 720)"><path d="M84 448 L690 440 L700 1010 L92 1022 Z" fill={p.shade} opacity={0.6} transform="translate(22 24)" /><path d="M84 448 L690 440 L700 1010 L92 1022 Z" fill={p.paper} {...st(13)} />{[640, 790, 940].map((y) => <path key={y} d={`M130 ${y} L660 ${y - 4}`} stroke={p.sky} strokeWidth={9} />)}{rows}</g>
          {K.shadow(800, 1030, 90)}{K.stake(786, 1030, 1.75, {rot: -2})}</g>,
        <g><g transform="translate(250 1560) rotate(-14)"><path d="M-60 -24 L520 -24 L520 24 L-60 24 Z" fill={mix(p.shade, p.ground, 0.4)} {...st(13)} /><path d="M-150 -120 L-20 -124 L-14 116 L-146 122 Z" fill={mix(p.ink, p.paper, 0.25)} {...st(15)} /></g>{K.tufts(1910, 15, 130)}{<g><g transform={`translate(${pen[0]} ${pen[1] + Math.sin(shot_s * 50) * 9}) rotate(48)`}><path d="M0 0 L44 -20 L330 -20 L330 22 L44 22 Z" fill="#c9a24a" {...st(11)} /><path d="M0 0 L44 -20 L44 22 Z" fill={p.paper} {...st(9)} /><path d="M0 0 L16 -8 L16 8 Z" fill={p.ink} /></g>{tip(pen[0] + 110, pen[1] + 118 + Math.sin(shot_s * 50) * 9, -140, 1.7, PRUITT, PRUITT.shirt ?? '#5fa08c', 'pinch', -1)}</g>}</g>));
    }
    // ============ s6-b: the suspect, front and side
    case 'mugs': {
      const A: [number, number, number, number][] = [[230, 590, -5, 0], [556, 570, 3, 1], [872, 596, -3, 2], [396, 880, 4, 3], [730, 884, -4, 4]];
      const last = Math.min(4, Math.floor((shot_s + 0.16) / 0.17)), lp = A[last];
      return svg(cam(540, 740, 1.08, 1.0,
        <g>{K.fill(mix(p.sky, p.shade, 0.35))}<path d="M-100 380 L1200 360 L1200 1130 L-100 1150 Z" fill={mix(p.ground, p.shade, 0.35)} {...st(15)} />{A.map(([x, y, r, i]) => {const s = shot_s + 0.16 - i * 0.17, k = clamp01(s / 0.1); return s > 0 && <g key={i} transform={`translate(${x} ${y}) rotate(${r + (1 - k) * 12}) scale(${lerp(1.5, 1, k) + jolt(s - 0.1) * 0.05})`}><rect x={-142} y={-136} width={300} height={290} fill={p.shade} opacity={0.6} /><rect x={-150} y={-146} width={300} height={290} fill={p.paper} {...st(11)} /><clipPath id={`er-m${i}`}><rect x={-128} y={-124} width={256} height={214} /></clipPath><g clipPath={`url(#er-m${i})`}><rect x={-128} y={-124} width={256} height={214} fill={[p.sky, K.BUTTER, K.STEEL, K.BUTTER, p.sky][i]} />{[0, 1, 2, 3].map((q) => <path key={q} d={`M-128 ${-80 + q * 46} L128 ${-80 + q * 46}`} stroke={p.ink} strokeWidth={4} opacity={0.45} />)}
            {i === 0 && K.stake(-30, 96, 0.66, {})}{i === 1 && <g>{K.stake(20, 96, 0.66, {ribbon: 0.45})}</g>}{i === 2 && K.stake(-96, 70, 0.66, {rot: 74})}{i === 3 && K.stake(-60, 150, 1.05, {})}{i === 4 && <g transform="scale(-1 1)">{K.stake(-10, 96, 0.5, {rot: 9})}</g>}</g><rect x={-128} y={-124} width={256} height={214} fill="none" {...st(7)} /><circle cx={0} cy={-142} r={13} fill={K.DARK} {...st(5)} /></g>;})}</g>,
        <g>{tip(lp[0] + 36, lp[1] + 96 - 60 * (1 - clamp01(((shot_s + 0.16 - last * 0.17) / 0.1))) + (shot_s > 0.68 ? Math.pow((shot_s - 0.68) / 0.3, 2) * 300 : 0), -118, 1.6, PRUITT, PRUITT.shirt ?? '#5fa08c', 'flat', -1)}<path d="M-60 1560 L1140 1530 L1140 2000 L-60 2000 Z" fill={mix(p.shade, p.ground, 0.35)} {...st(14)} />{K.stake(190, 1790, 1.3, {rot: 64})}</g>));
    }
    // ============ s6-c: not that, not that, that
    case 'match': {
      const w = said('machine', 0.3) + 0.34, m = said('recognize', 0.62) + 0.4, T: [number, number, number, number][] = [[206, 900, 210, 190], [536, 850, 230, 290], [850, 800, 250, 440]], ix = m > -0.06 ? 2 : w > 0 ? 1 : 0, s = ix === 2 ? m + 0.06 : ix === 1 ? w : shot_s, pv = T[Math.max(0, ix - 1)], q = T[ix], k = ix === 0 ? 1 : go(s, 0.14), on = ix === 2 && m > 0.1, c = on ? p.accent : p.paper, sh = ix < 2 ? jolt(s - 0.16) * 12 : 0;
      const X = lerp(pv[0], q[0], k) + sh, Y = lerp(pv[1], q[1], k), W = lerp(pv[2], q[2], k) * (on ? 1 + 0.1 * jolt(m - 0.1) : 1), H = lerp(pv[3], q[3], k) * (on ? 1 + 0.1 * jolt(m - 0.1) : 1);
      return svg(cam(560, 760, 1.0, 1.05,
        <g>{K.dawn(760)}{K.edge(760, 0.5, 51)}{K.pad(770)}{K.grit(1010, 1500, 20, 4)}
          <path d="M110 990 L130 890 L190 850 L262 872 L300 940 L292 992 Z" fill={mix(p.ground, p.shade, 0.5)} {...st(12)} /><path d="M150 930 l50 -30 l40 20 M210 970 l40 -14" {...st(7)} fill="none" />
          <g>{[-54, -30, -8, 14, 36, 58].map((a, i) => <g key={i} transform={`translate(536 990) rotate(${a + Math.sin(t * 2 + i) * 2})`}><path d={`M0 0 Q${10 - i * 4} -120 0 ${-190 - (i % 3) * 36}`} {...st(20)} fill="none" /><path d={`M0 0 Q${10 - i * 4} -120 0 ${-190 - (i % 3) * 36}`} stroke={K.OAK} strokeWidth={9} fill="none" /><ellipse cx={0} cy={-200 - (i % 3) * 36} rx={17} ry={28} fill={K.TAN} {...st(7)} /></g>)}</g>
          {K.shadow(850, 1000, 90)}{K.stake(838, 1000, 1.32, {})}
          <rect x={-200} y={-200} width={1500} height={2400} fill={p.ink} opacity={0.14} />
          <g transform={`translate(${X} ${Y})`} fill="none">{([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).map(([a, b], i) => <g key={i}><path d={`M${a * W / 2} ${b * H / 2 - b * 74} L${a * W / 2} ${b * H / 2} L${a * W / 2 - a * 74} ${b * H / 2}`} {...st(34)} /><path d={`M${a * W / 2} ${b * H / 2 - b * 74} L${a * W / 2} ${b * H / 2} L${a * W / 2 - a * 74} ${b * H / 2}`} stroke={c} strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" /></g>)}</g>
          <g transform={`translate(${Math.min(X, 880) - 8} ${Y - H / 2 - 118}) rotate(${on ? 0 : -4 + sh})`}><rect x={-88} y={-92} width={176} height={176} fill={on ? p.accent : p.paper} {...st(10)} /><rect x={-70} y={-74} width={140} height={140} fill={p.sky} {...st(6)} />{K.stake(-26, 62, 0.4, {})}</g>
          {ix < 2 && s > 0.14 && <g transform={`translate(${X} ${Y})`}><path d="M-44 -44 L44 44 M44 -44 L-44 44" {...st(44)} /><path d="M-44 -44 L44 44 M44 -44 L-44 44" stroke={p.paper} strokeWidth={22} strokeLinecap="round" /></g>}</g>,
        <g><path d="M-60 1470 L1140 1450 L1140 2000 L-60 2000 Z" fill={K.OC} {...st(15)} /><path d="M-60 1640 L1140 1620 L1140 2000 L-60 2000 Z" fill={K.OCD} {...st(11)} /><g transform="translate(300 1476) scale(3)">{K.sensor(0, 0, 1.3)}</g><path d="M620 1540 L960 1530" stroke={K.OCL} strokeWidth={24} strokeLinecap="round" /></g>));
    }
    // ============ s6-d: THE PICTURE. A hand's width
    case 'stop': {
      const s = said('stops', 0.32), o = said('obstacles', 0.58), T = shot_s - s, q = clamp01(shot_s / Math.max(0.2, T)), X = lerp(1440, 1130, 1 - Math.pow(1 - q, 1.7)), rock = jolt(s) * 9, ex = go(o - 0.02, 0.3), gy = 1034;
      const r = act('stp', GAINES, {hip: [470, 790 + ex * 12], sc: 1.12, feet: [[440, 1100], [508, 1100]], turn: -0.3, lean: lerp(-9, 4, ex), emotion: o > 0 ? 'happy' : s > -0.1 ? 'surprised' : 'worried', near: [lerp(306, 424, ex), lerp(640, 800, ex)], far: [lerp(596, 588, ex), lerp(452, 800, ex)], nearBend: -1, farBend: 1, nearOpen: true, farOpen: true});
      return svg(cam(400, 900, 1.0, 1.12,
        <g>{K.dawn(880, [170, 620, 74])}{K.cloud(300, 480, 0.8)}{field(880, 330)}{K.pad(890)}{K.grit(920, 1160, 14, 2)}<g transform="translate(-292 -66) scale(1.14)">{r.el}</g>
          <path d={`M${X - 420} ${gy - 6} L1700 ${gy - 6} L1700 ${gy + 60} L${X - 420} ${gy + 60} Z`} fill={K.PACK} {...st(9)} />{K.shadow(X, gy + 4, 620)}
          <g transform={`rotate(${-rock * 0.25} ${X - 440} ${gy})`}>{K.rollSide(X, gy, 1.9, -X / 1480, {flip: true, belt: Math.sin(t * 7) * 0.5 + jolt(s) * 1.4})}</g>
          {s > -0.35 && [0, 1, 2].map((i) => <g key={i}>{K.puff(X - 560 + i * 60, gy - 6, 64, clamp01((s + 0.35 - i * 0.1) / 0.8))}</g>)}
          {K.shadow(352, gy + 8, 80)}<g transform="translate(340 0) scale(-1 1)">{K.stake(0, gy + 8, 1.6, {rot: jolt(s) * 3, wind: 0.4})}</g></g>,
        <g>{K.grit(1320, 1840, 26, 7)}<g transform="translate(-520 -40)"><path d="M560 1960 L600 1560 L1000 1530 L1060 1960 Z" fill={mix(p.sky, p.shade, 0.35)} {...st(14)} />{[660, 760, 870, 950].map((x, i) => <g key={i}>{K.stake(x, 1660, 0.8, {ribbon: 0, rot: -12 + i * 9, h: 330})}</g>)}<path d="M574 1660 L1020 1630 L1060 2060 L560 2060 Z" fill={mix(p.sky, p.shade, 0.5)} {...st(12)} /></g>{K.tufts(1900, 15, 150)}{K.juniper(960, 1950, 1.3, 5)}</g>));
    }
    // ============ s7-a: thirty acres, one toy
    case 'acres': {
      const a = said('thirty', 0.3), jb = said('job', 0.72), sw = go(a + 0.12, 0.34) * (1 - go(jb - 0.02, 0.24)), reach = clamp01((a + 0.1) / 0.8), pt = (c: number, r: number): Pt => {const v = r / 5, y = lerp(560, 1030, v * v * 0.45 + v * 0.55), w = lerp(620, 1560, v * v * 0.45 + v * 0.55); return [610 + (c / 6 - 0.5) * w, y];};
      const r = act('acr', CRUZ, {hip: [290, 1180], sc: 1.9, turn: 0.3, lean: lerp(2, 5, sw) + (jb > 0 ? Math.sin(jb * 20) * 2.5 * (1 - clamp01(jb / 0.45)) : 0), emotion: jb > 0 ? 'worried' : 'determined', near: [204, 1128], far: [lerp(398, lerp(600, 690, ease(reach)), sw), lerp(1128, lerp(860, 800, ease(reach)), sw)], nearBend: -1, farBend: sw > 0.5 ? undefined : 1, farOpen: sw > 0.3});
      return svg(cam(640, 740, 1.1, 1.0,
        <g>{K.noon(500, 560)}<g fill={mix(p.sky, p.shade, 0.32)} {...st(8)}>{([[-40, 84, 96], [70, 66, 124], [150, 96, 80], [262, 58, 116], [340, 90, 92]] as const).map(([x, w, q], i) => <path key={i} d={`M${x} 490 L${x} ${480 - q} L${x + w} ${480 - q + (i % 2 ? 14 : 0)} L${x + w} 490 Z`} />)}</g>{K.pad(508, mix(p.ground, p.paper, 0.3))}
          <path d="M-600 530 L1700 520 L1700 562 L-600 576 Z" fill={mix(p.ink, K.STEEL, 0.5)} {...st(8)} />{Array.from({length: 11}).map((_, i) => <path key={i} d={`M${-120 + i * 130} 552 l66 -1`} stroke={p.paper} strokeWidth={8} />)}{K.sock(640, 560, 0.7)}
          {Array.from({length: 30}).map((_, i) => {const c = i % 6, q = Math.floor(i / 6), A = pt(c, q), B = pt(c + 1, q), C = pt(c + 1, q + 1), D = pt(c, q + 1); return <path key={i} d={`M${A.join(' ')} L${B.join(' ')} L${C.join(' ')} L${D.join(' ')} Z`} fill={(c + q) % 2 ? K.DIRT : mix(K.DIRT, p.paper, 0.16)} {...st(7)} />;})}
          {K.shadow(766, 782, 100)}{K.rollSide(760, 780, 0.36, 0.1, {flip: true})}
          <g transform="translate(0 -84)"><path d="M-300 1250 Q260 1090 700 1260 T1500 1330 L1500 2400 L-300 2400 Z" fill={K.DIRT} {...st(13)} />{K.grit(1420, 1860, 26, 14)}{K.shadow(290, 1700, 170)}{r.el}</g></g>,
        <g>{K.tufts(1910, 15, 110)}{K.cone(900, 1800, 1.6)}</g>));
    }
    // ============ s7-b: somebody is using it
    case 'bird': {
      const l = drop(shot_s - 0.02, 0.15), x = lerp(1120, 480, l), y = lerp(330, 690, l), hd = Math.floor((shot_s - 0.19) / 0.2) % 2 ? -1 : 1, flap = (1 - l) * Math.sin(shot_s * 60), c = mix(p.ink, '#2b3f7a', 0.5), j = jolt(shot_s - 0.17) * 10;
      return svg(cam(560, 760, 1.0, 1.08,
        <g>{K.noon(900, 60)}{K.cloud(200, 470, 0.8)}{K.pad(910, mix(p.ground, p.paper, 0.3))}{K.shadow(900, 1030, 300)}{K.rollSide(900, 1030, 0.9, 0.1, {flip: true})}{K.grit(1100, 1500, 20, 9)}
          <g transform={`translate(-120 20) rotate(${j * 0.25} 560 1100)`}>{K.shadow(430, 1556, 90)}{K.shadow(712, 1556, 90)}<path d="M420 1560 L420 760 M700 1560 L700 750" {...st(40)} /><path d="M420 1560 L420 760 M700 1560 L700 750" stroke={K.STEEL} strokeWidth={21} />{[420, 700].map((x) => <path key={x} d={`M${x - 70} 1588 Q${x - 40} 1532 ${x} 1536 Q${x + 52} 1530 ${x + 78} 1588 Z`} fill={K.DIRT} {...st(10)} />)}<g transform="rotate(-1.4 560 860)"><rect x={290} y={740} width={540} height={250} rx={18} fill="#2f6b4f" {...st(15)} /><rect x={312} y={762} width={496} height={206} rx={10} fill="none" stroke={p.paper} strokeWidth={8} /><text x={560} y={922} textAnchor="middle" fontFamily={disp} fontWeight={800} fontSize={150} fill={p.paper}>AUSTIN</text></g></g>
          <g transform={`translate(${x} ${y + j}) scale(1.35)`}><path d="M-20 10 L-26 46 M14 12 L16 46 M-40 48 L-12 46 M2 48 L32 46" {...st(9)} /><path d="M-70 -30 L-250 60 L-226 88 L-190 76 L-60 14 Z" fill={mix(c, p.ink, 0.3)} {...st(10)} /><path d="M-96 -22 Q-60 -86 20 -84 Q84 -70 70 -14 Q40 30 -30 22 Q-80 14 -96 -22 Z" fill={c} {...st(11)} />
            <path d={`M-60 -40 Q-10 ${-60 - flap * 130} 30 -40 Q10 ${10 - flap * 60} -80 ${14 - flap * 40} Z`} fill={mix(c, p.sky, 0.25)} {...st(9)} /><g transform={`translate(58 -92) scale(${hd} 1) rotate(${shot_s > 0.4 ? -8 : 10})`}><path d="M-34 24 Q-44 -34 4 -38 Q40 -34 38 0 L112 4 L36 18 Q20 46 -34 24 Z" fill={c} {...st(10)} /><path d="M38 -2 L112 4 L36 16 Z" fill={p.ink} /><circle cx={12} cy={-8} r={11} fill={K.BUTTER} {...st(5)} /><circle cx={14} cy={-8} r={4.5} fill={p.ink} /></g></g></g>,
        <g>{K.grit(1560, 1860, 24, 8)}{K.cone(880, 1840, 1.7)}{K.tufts(1910, 15, 140)}</g>));
    }
    // ============ s7-c: one cup an hour
    case 'cups': {
      const d = said('daily', 0.06), H = (i: number) => d + 0.015 - i * 0.24, six = said('six', 0.76), cnt = [0, 1, 2, 3, 4, 5].filter((i) => H(i) >= 0.11).length;
      const r = act('cps', CRUZ, {hip: [540, 1060], sc: 1.85, turn: six > 0 ? 0.05 : 0.22, front: six > 0, lean: Math.sin(t * 2), emotion: six > 0 ? 'worried' : 'thinking', near: [250, 950 + go(six, 0.3) * 30], far: [830, 950 + go(six, 0.3) * 30]});
      return svg(cam(540, 820, 1.0, 1.06,
        <g>{K.noon(820, 40)}{K.pad(826, mix(p.ground, p.paper, 0.3))}{K.rollSide(860, 905, 0.62, 0.1, {flip: true})}<path d="M196 860 L196 480 M812 860 L812 480" {...st(26)} /><path d="M196 860 L196 480 M812 860 L812 480" stroke={K.STEEL} strokeWidth={12} /><path d="M122 434 L890 426 L892 540 L124 548 Z" fill={p.paper} {...st(12)} /><text x={507} y={518} textAnchor="middle" fontFamily={disp} fontWeight={800} fontSize={80} fill={p.ink}>{cnt < 6 ? 'DOWNTIME' : 'DOWNTIME 6 HOURS'}</text>{r.legs}{r.body}{r.near}{r.far}
          <path d="M-60 1000 L1140 988 L1160 1050 L-80 1064 Z" fill={mix(p.paper, p.sky, 0.45)} {...st(13)} />
          {Array.from({length: 6}).map((_, i) => {const s = H(i); if (s < 0) return null; const k = drop(s, 0.11), x = 140 + i * 160; return <g key={i} transform={`translate(0 ${lerp(-270, 0, k) + jolt(s - 0.11) * 12})`}>{K.glassCup(x, 1018, 0.98, 1)}{k >= 1 && [-18, 16].map((q, m) => <path key={m} d={`M${x + q} 826 q${12 * Math.sin(t * 3 + i + m)} -22 0 -40 t0 -34`} fill="none" stroke={p.paper} strokeWidth={10} strokeLinecap="round" />)}</g>;})}</g>,
        <g><path d="M-60 1080 L1140 1066 L1140 2000 L-60 2000 Z" fill={mix(p.sky, p.shade, 0.4)} {...st(14)} /><path d="M60 1330 L1020 1318 L1020 1700 L60 1712 Z" fill={mix(p.sky, p.shade, 0.52)} {...st(11)} /><rect x={440} y={1400} width={200} height={70} rx={14} fill={K.DARK} {...st(11)} />{K.tail()}<path d="M-60 1830 L1140 1816 L1140 2000 L-60 2000 Z" fill={K.STEEL} {...st(13)} /></g>));
    }
    // ============ s7-d: five gone, one left, not even full
    case 'sweep': {
      const w = said('under', 0.24), k = go(w - 0.07, 0.42), flip = w > -0.02, ax = lerp(270, 860, k), run = Math.max(0, w - 0.1);
      const r = act('swp', CRUZ, {hip: [540, 1060], sc: 1.85, turn: lerp(-0.25, 0.28, k), lean: lerp(-5, 8, k), emotion: k > 0.5 ? 'happy' : 'determined', near: [ax, 930], far: [lerp(830, 1010, k), lerp(950, 840, k)], nearOpen: true, farOpen: true});
      return svg(cam(160, 860, 1.0, 1.04,
        <g>{K.noon(820, 40)}{K.pad(826, mix(p.ground, p.paper, 0.3))}{K.rollSide(lerp(860, 800, go(run, 0.9)), 905 + (run > 0 ? rum(3) : 0), 0.62, -run * 0.8, {flip: true, belt: Math.sin(t * 8) * (run > 0 ? 0.9 : 0)})}{run > 0 && K.puff(1040, 900, 44, (run * 1.6) % 1)}<path d="M196 860 L196 480 M812 860 L812 480" {...st(26)} /><path d="M196 860 L196 480 M812 860 L812 480" stroke={K.STEEL} strokeWidth={12} /><path d="M122 434 L890 426 L892 540 L124 548 Z" fill={p.paper} {...st(12)} /><text x={507} y={518} textAnchor="middle" fontFamily={disp} fontWeight={800} fontSize={flip ? 66 : 80} fill={p.ink}>{`DOWNTIME ${flip ? 'UNDER 1 HOUR' : '6 HOURS'}`}</text>{r.legs}{r.body}{r.far}
          <path d="M-60 1000 L1140 988 L1160 1050 L-80 1064 Z" fill={mix(p.paper, p.sky, 0.45)} {...st(13)} />
          <g transform={`rotate(${jolt(w) * 5} 140 1018)`}>{K.glassCup(140, 1018, 1.0 + 0.16 * pop(w - 0.3, 0.3), 0.74)}</g>{r.near}</g>,
        <g><path d="M-60 1080 L1140 1066 L1140 2000 L-60 2000 Z" fill={mix(p.sky, p.shade, 0.4)} {...st(14)} /><path d="M60 1330 L1020 1318 L1020 1700 L60 1712 Z" fill={mix(p.sky, p.shade, 0.52)} {...st(11)} /><rect x={440} y={1400} width={200} height={70} rx={14} fill={K.DARK} {...st(11)} />{K.tail()}<path d="M-60 1830 L1140 1816 L1140 2000 L-60 2000 Z" fill={K.STEEL} {...st(13)} />
          {[1, 2, 3, 4, 5].map((i) => {const x = 140 + i * 160, s = Math.max(0, w - 0.07 - (i - 0.6) * 0.055); return s < 0.7 && <g key={i} transform={`translate(${s * (420 + i * 90)} ${-s * 760 + s * s * 4300}) rotate(${s * 420} ${x} 940)`}>{K.glassCup(x, 1018, 0.98, s > 0 ? 0.5 : 1)}</g>;})}</g>));
    }
    // ============ s8-a: flat as a table
    case 'strip': {
      const X = lerp(640, 840, ease(u)), s = shot_s * 6.0 + 0.587, a = Math.sin(s), hx = lerp(210, 350, ease(u)), hy = 966 - Math.abs(Math.cos(s)) * 8, gy = 1020;
      const r = act('str', TUALA, {hip: [hx, hy], sc: 1.5, turn: 0.3, lean: 3, emotion: 'determined', near: [hx - 60, hy - 130], far: [hx + 92, hy - 168], feet: [[hx + 12 + a * 90, 1372 - Math.max(0, Math.cos(s)) * 36], [hx - 12 - a * 90, 1372 - Math.max(0, -Math.cos(s)) * 36]]});
      return svg(cam(540, 800, 1.0, 1.06,
        <g>{K.dawn(900, [250, 690, 90])}{cut(786)}{K.pad(790)}<path d={`M${X + 250} ${gy} ${Array.from({length: 14}).map((_, i) => `q${24} ${-34 - hash01(i) * 30} ${48} 0`).join(' ')} L1700 1500 L${X + 250} 1500 Z`} fill={mix(p.ground, p.shade, 0.34)} {...st(10)} /><path d={`M-600 ${gy} L${X + 250} ${gy} L${X + 250} 1440 L-600 1440 Z`} fill={K.PACK} {...st(10)} /><path d={`M-600 ${gy + 70} L${X + 240} ${gy + 70} M-600 1380 L${X + 240} 1380`} stroke={mix(K.PACK, p.shade, 0.25)} strokeWidth={8} />
          {K.rollSide(X, gy + 6 + rum(2.5), 1.08, u * 0.36, {belt: Math.sin(t * 6) * 0.8})}{K.puff(X + 380, gy, 60, (t * 1.6) % 1)}
          {K.shadow(hx, 1372, 160)}{r.legs}{r.near}{r.body}<g transform={`rotate(${-7 + a * 1.4} ${hx} ${hy - 160})`}><path d={`M${hx - 330} ${hy - 186} L${hx + 380} ${hy - 190} L${hx + 380} ${hy - 138} L${hx - 330} ${hy - 134} Z`} fill={K.STEEL} {...st(11)} /><path d={`M${hx - 300} ${hy - 160} L${hx + 350} ${hy - 164}`} stroke={p.paper} strokeWidth={9} /></g>{r.far}</g>,
        <g>{K.grit(1560, 1860, 24, 8)}{K.tufts(1910, 15, 130)}</g>));
    }
    // ============ s8-b: no daylight
    case 'eye': {
      const c = said('correctly', 0.5), up = go(c + 0.16, 0.18), dn = drop(shot_s - 0.033, 0.16), fx = 700, fy = lerp(1000, 720, up) + jolt(c) * 14;
      const r = act('eye', TUALA, {hip: [400, 1420], sc: 2.75, turn: 0.2, lean: lerp(9, 2, up), emotion: c > -0.05 ? 'excited' : 'thinking', near: [150, 1300], far: [fx, fy], farBend: -1});
      return svg(cam(480, 780, 1.04, 1.1,
        <g>{K.dawn(980, [160, 740, 90])}{cut(906)}{K.rollSide(930, 930, 0.4, t * 0.3, {belt: Math.sin(t * 6)})}{r.legs}{r.body}{r.near}{r.far}{up > 0.3 && <g strokeLinecap="round"><path d={`M${fx + 6} ${fy - 50} Q${fx - 6} ${fy - 82} ${fx + 4} ${fy - 106}`} fill="none" stroke={p.ink} strokeWidth={50} /><path d={`M${fx + 6} ${fy - 50} Q${fx - 6} ${fy - 82} ${fx + 4} ${fy - 106}`} fill="none" stroke={sk(TUALA)} strokeWidth={31} /></g>}
          <path d="M-300 1016 L1400 1002 L1400 2400 L-300 2400 Z" fill={K.PACK} {...st(13)} />
          <g transform={`translate(0 ${lerp(-130, 0, dn)})`}><path d="M-120 930 L1000 918 L1000 1002 L-120 1014 Z" fill={K.STEEL} {...st(14)} /><path d="M-80 952 L960 941" stroke={p.paper} strokeWidth={16} /><path d="M520 938 L640 937 L640 978 L520 979 Z" fill={K.BUTTER} {...st(8)} /><circle cx={580 + (1 - up) * 26 * Math.sin(shot_s * 20)} cy={958} r={13} fill={p.paper} {...st(5)} /></g></g>,
        <g>{[[60, 300], [470, 640], [860, 1010]].map(([a, b], i) => <path key={i} d={`M${a} 2000 L${lerp(a, 560, 0.34)} 1300 M${b} 2000 L${lerp(b, 560, 0.34)} 1300`} stroke={mix(K.PACK, p.shade, 0.34)} strokeWidth={13} strokeLinecap="round" />)}<path d="M330 1560 L820 1500" {...st(40)} /><path d="M330 1560 L820 1500" stroke={K.BUTTER} strokeWidth={24} />{[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M${390 + i * 62} ${1540 - i * 7.6} l3 20`} {...st(6)} />)}<path d="M190 1470 Q190 1420 240 1420 L320 1420 Q370 1424 368 1480 L366 1610 L190 1614 Z" fill={K.OC} {...st(14)} /><circle cx={276} cy={1516} r={46} fill={K.DARK} {...st(10)} />{K.cone(880, 1860, 1.9)}{K.grit(1700, 1880, 12, 21)}</g>));
    }
    // ============ s8-c: the man with the dull job has a different one
    case 'levers': {
      const l = said('let', 0.1), o = said('operators', 0.4), run = said('run', 0.7), pull = go(l - 0.14, 0.2), look = go(o + 0.05, 0.25), b = rum(3);
      const r = act('lev', GAINES, {hip: [640, 1130 + b], sc: 2.2, turn: lerp(0.3, -0.3, look > 0.5 ? 1 : 0), lean: lerp(7, -7, look), emotion: run > 0 ? 'excited' : 'determined', near: [lerp(350, 290, pull), 930 + pull * 20], far: [lerp(940, 900, pull), 940 + pull * 20], nearBend: -1, farBend: 1, armK: 0.78});
      return svg(cam(540, 780, 1.0, 1.07,
        <g transform="translate(0 -64)">{K.dawn(860)}{cut(766)}{K.pad(770)}{[0, 1].map((i) => <g key={i}>{K.rollSide(150 + i * 270 + ease(u) * 40, 800 + i * 70 + rum(2), 0.44 + i * 0.12, u * 0.4, {belt: Math.sin(t * 6 + i) * 0.8})}</g>)}
          {r.legs}<path d="M560 1190 L576 800 Q580 760 630 758 L770 752 Q800 760 800 800 L820 1190 Z" fill={K.DARK} {...st(13)} />{r.body}
          <g transform={`translate(0 ${b})`}><path d="M1010 2000 L990 340" {...st(84)} /><path d="M1010 2000 L990 340" stroke={K.STEEL} strokeWidth={58} /><path d="M330 330 L1140 310 L1140 400 L320 418 Z" fill={K.STEEL} {...st(14)} />
            {([[lerp(350, 290, pull), 950], [lerp(940, 900, pull), 960]] as const).map(([x, y], i) => <g key={i}><path d={`M${480 + i * 380} 1330 L${x} ${y}`} {...st(36)} /><path d={`M${480 + i * 380} 1330 L${x} ${y}`} stroke={K.STEEL} strokeWidth={16} /><circle cx={x} cy={y - 10} r={36} fill={K.DARK} {...st(11)} /></g>)}</g>{r.near}{r.far}</g>,
        <g transform={`translate(0 ${b - 70})`}><path d="M-60 1340 L1140 1310 L1140 2000 L-60 2000 Z" fill={mix(p.paper, p.shade, 0.16)} {...st(15)} /><path d="M-60 1560 L1140 1530 L1140 2000 L-60 2000 Z" fill={mix(p.paper, p.shade, 0.42)} {...st(12)} />{[0, 1, 2, 3].map((i) => <circle key={i} cx={150 + i * 130} cy={1440 - i * 3} r={36} fill={K.DARK} {...st(10)} />)}<path d={`M150 1440 l${20 * Math.cos(t * 6)} ${-22}`} stroke={p.paper} strokeWidth={8} strokeLinecap="round" /><path d="M640 1600 L950 1580 L980 1850 L650 1874 Z" fill={p.paper} {...st(13)} /><path d="M740 1586 L850 1579 L854 1618 L744 1626 Z" fill={K.STEEL} {...st(9)} /><path d="M690 1680 L920 1664 M694 1730 L926 1714 M698 1780 L850 1770" stroke={p.sky} strokeWidth={12} strokeLinecap="round" />{K.cup(330, 1880, 1.7, 1)}<path d="M500 1620 q50 60 30 130 q-20 60 30 110" fill="none" stroke={p.accent} strokeWidth={26} /></g>));
    }
    // ============ s8-d: like ducks
    case 'convoy': {
      const m = said('multiple', 0.07), dx = lerp(-60, 130, ease(u)), w = go(said('once', 0.55), 0.25), bk = ease(clamp01((shot_s + 0.05) / 0.62));
      return svg(cam(540, 860, 1.06, 1.0,
        <g>{K.dawn(900, [190, 640, 92])}{cut(790)}{K.pad(790)}<path d="M-600 1000 L1700 992 L1700 1130 L-600 1140 Z" fill={K.PACK} {...st(9)} />
          <g transform={`translate(${lerp(540, 590, bk)} 1036) scale(${lerp(1.5, 0.94, bk)}) translate(${-lerp(770, 500, bk)} -1036)`}>
          {[0, 1].map((i) => {const x = -40 + i * 300 + dx, e = pop(m + 0.15 + i * -0.2, 0.3); return <g key={i} transform={`translate(0 ${(1 - Math.min(1, e)) * 10})`}>{K.shadow(x, 1030, 200)}{K.rollSide(x, 1030 + Math.sin(t * 30 + i) * 2, 0.66, u * 0.45, {belt: Math.sin(t * 6.5 + i * 2) * 0.9})}{K.puff(x - 240, 1020, 40, (t * 1.4 + i * 0.4) % 1)}</g>;})}
          {K.shadow(690 + dx, 1034, 260)}{K.dozer(690 + dx, 1034 + rum(2), 0.84, t * 0.5, {blade: 0.4, rider: riding('cv', {emotion: 'excited', hip: [-40, -262], sc: 0.66, turn: w > 0.5 ? -0.3 : 0.3, near: [-104 - w * 40, -310 - w * 84], far: [44, -310], lean: w * -5})})}{K.puff(960 + dx, 1020, 50, (t * 1.3) % 1)}
          <path d={`M${970 + dx} 1036 q-20 -80 50 -84 q90 -30 150 40 L1400 1036 Z`} fill={K.DIRT} {...st(10)} /></g></g>,
        <g>{[[-260, 300], [360, 700], [770, 1330]].map(([x0, x1], i) => <g key={i}><path d={`M${x0} 2000 L${x1} 2000 L${lerp(x1, 1500, 0.42)} 1330 L${lerp(x0, 1500, 0.42)} 1330 Z`} fill={K.PACK} {...st(10)} />{[0.2, 0.45, 0.72].map((q) => <path key={q} d={`M${lerp(x0, lerp(x0, 1500, 0.42), q) + 40} ${lerp(2000, 1330, q)} L${lerp(x1, lerp(x1, 1500, 0.42), q) - 40} ${lerp(2000, 1330, q)}`} stroke={mix(K.PACK, p.shade, 0.28)} strokeWidth={9} strokeLinecap="round" />)}</g>)}{K.shadow(900, 1772, 120)}{K.stake(896, 1770, 1.5, {rot: 4})}{K.tufts(1910, 14, 110)}</g>));
    }
    // ============ s9-a: inches to spare, and it stays outside
    case 'gate': {
      const e = said('everywhere', 0.28), h = clamp01((shot_s + 0.1) / Math.max(0.3, shot_s - e + 0.35)), gx = lerp(-120, 392, 1 - Math.pow(1 - h, 1.8)), j = jolt(e - 0.25);
      const post = (x: number, w: number) => <g><path d={`M${x} 570 L${x + w} 562 L${x + w + 8} 1100 L${x - 8} 1104 Z`} fill={K.LIME} {...st(13)} />{[660, 760, 870, 980].map((y, i) => <path key={y} d={`M${x - 4} ${y} L${x + w + 4} ${y - 4} M${x + w * (i % 2 ? 0.35 : 0.65)} ${y} L${x + w * (i % 2 ? 0.35 : 0.65)} ${y + 100}`} {...st(7)} />)}<path d={`M${x - 22} 540 L${x + w + 22} 530 L${x + w + 18} 576 L${x - 18} 586 Z`} fill={p.paper} {...st(12)} /></g>;
      return svg(cam(540, 820, 1.0, 1.06,
        <g>{K.dawn(820)}{K.cloud(300, 480, 0.9)}{K.edge(820, 0.5, 141)}{K.pad(830)}<path d={`M-600 1040 L${gx + 300} 1036 L${gx + 300} 1100 L-600 1104 Z`} fill={K.PACK} {...st(9)} />
          <path d="M850 690 L1400 676 L1400 1100 L850 1100 Z" fill={mix(K.LIME, p.shade, 0.12)} {...st(12)} />{[790, 890, 990].map((y, i) => <path key={y} d={`M850 ${y} L1400 ${y - 8} M${960 + (i % 2) * 60} ${y} l0 96`} {...st(7)} />)}
          {K.shadow(gx, 1052, 360)}{K.rollSide(gx, 1050 + j * 6, 0.9, h * 0.9, {belt: Math.sin(t * 6) * 0.6})}{h < 1 && K.puff(gx - 300, 1040, 54, (t * 1.6) % 1)}{post(780, 134)}
          <path d="M-300 1100 L1400 1096 L1400 2400 L-300 2400 Z" fill={mix(K.LIME, p.ground, 0.4)} {...st(12)} />{Array.from({length: 6}).map((_, i) => <path key={i} d={`M${-100 + i * 250} 1100 L${-400 + i * 400} 2200`} {...st(6)} opacity={0.5} />)}</g>,
        <g>{K.shadow(330, 1622, 110)}{K.stake(330, 1620, 1.25, {rot: -4})}<path d="M262 1634 Q284 1592 322 1596 Q372 1588 402 1634 Z" fill={K.DIRT} {...st(10)} /><path d="M640 1960 L690 1640 L1010 1630 L1060 1960 Z" fill={mix(p.shade, '#c96a3f', 0.4)} {...st(14)} /><path d="M664 1640 L1036 1628 L1042 1684 L660 1698 Z" fill={mix(p.shade, '#c96a3f', 0.6)} {...st(12)} />{[-60, -36, -12, 12, 36, 60].map((a, i) => <path key={i} transform={`translate(850 1640) rotate(${a})`} d="M-20 0 Q-34 -120 0 -250 Q34 -120 20 0 Z" fill={i % 2 ? K.JUN : K.OAK} {...st(10)} />)}{K.tufts(1910, 6, 110, K.TAN, 4, -60, 560)}</g>));
    }
    // ============ s9-b: no room in here
    case 'yard': {
      const h = said('home', 0.22), pull = go(h, 0.34), x = lerp(430, 375, pull), b = jolt(h - 0.024), nd = go(h + 0.16, 0.2), hit = jolt(h - 0.04);
      const r = act('yrd', PRUITT, {hip: [x, 1010 - b * 10], sc: 1.7, turn: 0.3, lean: lerp(6, -13, pull), emotion: pull > 0.3 ? 'worried' : 'surprised', near: [lerp(x + 90, 600, pull), lerp(980, 900, pull)], far: [lerp(x + 150, 625, pull), lerp(930, 760, pull)], nearOpen: pull > 0.2, farOpen: pull > 0.2, feet: [[x + 130, 1492], [x - 96, 1486]]});
      return svg(cam(520, 820, 1.0, 1.06,
        <g transform="translate(0 -76)">{K.dawn(600)}<path d="M-300 420 L520 400 L520 1060 L-300 1080 Z" fill={K.LIME} {...st(13)} />{[520, 630, 740, 850, 960].map((y, i) => <path key={y} d={`M-300 ${y} L520 ${y - 6} M${80 + (i % 2) * 120} ${y} l0 108 M${360 + (i % 2) * 70} ${y - 4} l0 108`} {...st(6)} opacity={0.7} />)}<path d="M40 560 L250 556 L250 830 L40 836 Z" fill={mix(p.sky, p.ink, 0.25)} {...st(12)} /><path d="M145 558 L145 834 M40 692 L250 690" {...st(9)} /><path d="M-340 430 L560 408 L470 300 L-340 320 Z" fill={mix(p.shade, '#c96a3f', 0.35)} {...st(13)} />
          {K.rollFront(820 + hit * 6, lerp(1016, 1066, nd) + rum(2), lerp(0.6, 0.8, nd), 0.2 + nd * 0.3, {belt: Math.sin(t * 6) * 0.5})}<path d="M520 700 L598 696 L604 1070 L520 1074 Z M1040 690 L1200 690 L1200 1070 L1040 1070 Z" fill={K.LIME} {...st(13)} />
          <path d="M-300 1070 L1400 1060 L1400 2400 L-300 2400 Z" fill={K.DIRT} {...st(13)} />
          <path d="M600 1130 L1160 1120" {...st(64)} /><path d="M600 1130 L1160 1120" stroke={mix('#c96a3f', p.paper, 0.2)} strokeWidth={42} /><path d="M640 1118 L1160 1108" stroke={p.paper} strokeWidth={8} opacity={0.8} />
          {([[660, 1050, 0.72], [960, 1064, 0.8], [90, 1160, 0.86]] as const).map(([a, c, q], i) => <g key={i}>{K.stake(a, c, q, {rot: -4 + i * 4})}</g>)}
          {K.shadow(x, 1490, 200)}{r.legs}{r.body}{r.near}{r.far}{nd > 0.5 && h < 0.9 && [-1, 1].map((g) => <g key={g}>{K.puff(820 + g * 190, 1066, 60, clamp01(h / 0.9))}</g>)}</g>,
        <g>{K.stake(880, 1740, 1.25, {rot: 5})}{K.stake(640, 1800, 1.35, {rot: -4})}<path d="M-80 1880 L620 1840" {...st(110)} /><path d="M-80 1880 L620 1840" stroke={mix(p.sky, p.shade, 0.3)} strokeWidth={82} /><ellipse cx={620} cy={1840} rx={28} ry={50} fill={K.DARK} {...st(12)} />{K.grit(1800, 1900, 12, 31)}</g>));
    }
    // ============ s9-c: everybody looks at the same person
    case 'stare': {
      const s = said('safety', 0.1), a = said('access', 0.52), k1 = s > 0.02, k2 = s > 0.2, k3 = s > 0.36, res = go(a - 0.145, 0.25);
      const L = act('sa', ARRE, {hip: [136, 1330], sc: 2.3, turn: 0.3, lean: k1 ? 7 : 1, emotion: k1 ? 'smug' : 'determined', near: [100, 1150], armK: 0.52, far: [lerp(290, 425, go(s - 0.02, 0.2)), lerp(1120, 1066, go(s - 0.02, 0.2))], farPoint: s > 0.04, handK: 1.5}), R = act('sb', PRUITT, {hip: [958, 1330], sc: 2.2, turn: -0.3, lean: k2 ? -7 : -1, emotion: k2 ? 'happy' : 'determined', armK: 0.52, near: [lerp(810, 672, go(s - 0.16, 0.2)), lerp(1120, 1066, go(s - 0.16, 0.2))], far: [960, 1150], nearPoint: s > 0.18, handK: 1.5});
      const G = act('sg', GAINES, {hip: [545, 1400 + res * 46], sc: 2.75, turn: lerp(0, -0.28, res), front: true, lean: lerp(Math.sin(t * 2), -5, res), emotion: a > 0 ? 'worried' : s > 0.28 ? 'surprised' : 'neutral', near: [415, 1485 + res * 22], far: [675, 1485 + res * 22], nearBend: -1, farBend: 1});
      return svg(cam(545, 800, 1.0, 1.14,
        <g transform="translate(0 -96)">{K.dawn(900, [820, 480, 60])}{K.edge(900, 0.6, 151)}{K.pad(910)}{K.rollFront(545, 960, 0.5, 0.1, {belt: Math.sin(t * 3) * 0.4})}{G.legs}{G.body}{G.near}{G.far}{L.legs}{L.near}{L.body}{L.far}{R.legs}{R.far}{R.body}{R.near}
          {k1 && !k3 && [0, 1].map((i) => <path key={i} d={`M${290 + i * 10} ${720 + i * 50} l60 6`} stroke={p.ink} strokeWidth={13} strokeLinecap="round" />)}</g>,
        <g>{K.stake(90, 1860, 1.5, {rot: -4})}{K.tufts(1910, 14, 110)}{K.stake(930, 1880, 1.6, {rot: 4})}</g>));
    }
    // ============ s10-a: click
    case 'buckle': {
      const th = said('there', 0.42) + 0.078, k = go(th + 0.3, 0.3), c = jolt(th), sh = GAINES.shirt ?? '#4d79b0', lx = lerp(250, 486, k), rx = lerp(900, 590, k), y = 830 + c * 14;
      return svg(<g transform={`translate(0 ${c * 10})`}>{cam(540, 830, 1.0, 1.12,
        <g>{K.fill(p.sky)}<path d="M-200 300 L1300 280 L1300 1000 L-200 1000 Z" fill={K.BUTTER} />{K.oak(40, 760, 1.0, 5)}{K.oak(1060, 760, 1.0, 2)}<path d="M40 2100 L70 360 Q80 300 170 296 L910 290 Q1000 300 1008 360 L1040 2100 Z" fill={K.DARK} {...st(16)} />
          <path d="M196 1200 L190 420 Q240 300 420 270 L660 268 Q840 300 890 420 L884 1200 Z" fill={sh} {...st(15)} /><path d="M800 330 Q890 380 890 460 L884 1200 L760 1200 Z" fill={mix(sh, p.shade, 0.4)} /><path d="M418 330 L440 -60 L650 -60 L664 330 Q540 390 418 330 Z" fill={sk(GAINES)} {...st(14)} /><path d="M430 150 Q540 250 656 140 L660 250 Q560 300 424 262 Z" fill={mix(sk(GAINES), p.shade, 0.3)} /><path d="M346 -200 L356 20 Q404 168 540 176 Q676 168 722 20 L734 -200 Z" fill={sk(GAINES)} {...st(15)} /><path d="M492 98 Q540 112 590 96" fill="none" {...st(10)} /><path d="M446 72 Q480 14 540 26 Q602 12 634 68 Q590 82 540 62 Q492 86 446 72 Z" fill="#b9b2a6" {...st(10)} /><path d="M400 236 L540 372 L452 470 L330 300 Z M682 236 L544 372 L630 470 L752 300 Z" fill={mix(sh, p.paper, 0.14)} {...st(13)} /><path d="M540 372 L540 1180" {...st(10)} />{[420, 540, 660, 980].map((q) => <circle key={q} cx={556} cy={q} r={13} fill={p.paper} {...st(6)} />)}<path d="M270 470 L460 464 L456 610 L366 650 L276 614 Z M620 464 L810 470 L804 614 L714 650 L624 610 Z" fill={mix(sh, p.paper, 0.12)} {...st(10)} /><path d="M270 510 L460 506 M620 506 L810 510" {...st(8)} />
          <path d={`M60 ${y + 90} L${lx} ${y}`} {...st(96)} /><path d={`M60 ${y + 90} L${lx} ${y}`} stroke={mix(p.ink, p.paper, 0.2)} strokeWidth={72} /><path d={`M1020 ${y + 90} L${rx} ${y}`} {...st(96)} /><path d={`M1020 ${y + 90} L${rx} ${y}`} stroke={mix(p.ink, p.paper, 0.2)} strokeWidth={72} />
          <g transform={`translate(${lx} ${y}) rotate(${lerp(-18, 0, k)})`}><rect x={-60} y={-66} width={130} height={132} rx={16} fill={K.STEEL} {...st(13)} /><rect x={-20} y={-30} width={54} height={60} rx={8} fill={mix(K.STEEL, p.shade, 0.5)} {...st(8)} /></g><g transform={`translate(${rx} ${y}) rotate(${lerp(18, 0, k)})`}>{k < 0.9 && <rect x={-90} y={-30} width={80} height={60} rx={8} fill={p.paper} {...st(10)} />}<rect x={-30} y={-54} width={90} height={108} rx={14} fill={K.DARK} {...st(12)} /></g>
          <path d="M150 1180 L930 1170 L1000 2000 L80 2000 Z" fill={GAINES.pants ?? '#4a4438'} {...st(15)} /><path d="M540 1330 L530 2000" {...st(11)} />
          {th > 0 && th < 0.34 && [-70, -35, 0, 35, 70].map((a, i) => <path key={i} transform={`translate(540 ${y - 30}) rotate(${a})`} d={`M0 ${-90 - th * 260} l0 -70`} stroke={p.paper} strokeWidth={19} strokeLinecap="round" />)}</g>,
        <g>{tip(lx - 20, y + 76, -52, 1.75, GAINES, sh, 'pinch', 1)}{tip(rx + 30, y + 76, -128, 1.75, GAINES, sh, 'pinch', -1)}</g>)}</g>);
    }
    // ============ s10-b: the question, pressed into the dirt
    case 'ask':
    default: {
      const k = ease(clamp01((shot_s - 0.04) / 0.42)), z = lerp(2.0, 0.64, k), gy = lerp(2230, 716, k), sip = go(shot_s - 0.95, 0.3) * (1 - go(shot_s - 1.5, 0.25)), L: [string, number, number][] = [['WHAT JOB ON', 824, 88], ['YOUR CREW DOES', 916, 84], ['NOBODY WANT?', 1012, 94]];
      const rider = (() => {const r = act('ak', GAINES, {hip: [0, -520], sc: 1.14, turn: 0.12, front: true, lean: 0, emotion: shot_s > 1.02 ? 'happy' : 'determined', near: [-74, -590], far: [lerp(122, 62, sip), lerp(-640, -700, sip)], nearBend: -1, farBend: 1, armK: 0.74}); return <g>{K.seatFront(0, -560, 1.25)}{r.body}<path d="M-60 -642 L62 -636" {...st(30)} /><path d="M-60 -642 L62 -636" stroke={mix(p.ink, p.paper, 0.3)} strokeWidth={17} /><rect x={-15} y={-656} width={32} height={32} rx={5} fill={K.STEEL} {...st(7)} />{[-1, 1].map((q) => <path key={q} d={`M${q * 30} -500 L${q * 44} -566 Q${q * 62} -622 ${q * 108} -606 Q${q * 150} -590 ${q * 142} -500 Z`} fill={mix(GAINES.pants ?? '#4a4438', p.paper, q > 0 ? 0.1 : 0.2)} {...st(8)} />)}{K.cup(lerp(130, 30, sip), lerp(-612, -672, sip), 0.66, 1, {steam: sip > 0.1 ? 0 : 1})}{r.near}{r.far}</g>;})();
      return svg(<g>{cam(540, 800, 1.0, 1.02,
        <g>{K.dawn(440, [900, 330, 54])}{K.edge(440, 0.44, 161)}{K.oak(150, 470, 0.8, 7)}{K.pad(450)}<path d="M330 470 L750 468 L1240 1420 L-160 1430 Z" fill={K.PACK} {...st(10)} />
          <clipPath id="er-ask"><rect x={-100} y={gy - 30} width={1300} height={1600} /></clipPath><g clipPath="url(#er-ask)">{L.map(([l, y, f]) => <g key={l}><text x={515} y={y + 7} textAnchor="middle" fontFamily={disp} fontWeight={800} fontSize={f} fill={p.paper} stroke={p.paper} strokeWidth={12} strokeLinejoin="round">{l}</text><text x={515} y={y} textAnchor="middle" fontFamily={disp} fontWeight={800} fontSize={f} fill={p.ink}>{l}</text></g>)}</g>
          {K.shadow(540, gy, 420 * z)}{K.rollFront(540, gy + rum(2) * (1 - k), z, -k * 1.4, {seat: rider})}{k > 0 && k < 1 && [-1, 1].map((g) => <g key={g}>{K.puff(540 + g * 400 * z, gy, 80 * z, (t * 1.7 + (g > 0 ? 0.4 : 0)) % 1)}</g>)}</g>)}
        <g>{K.shadow(946, 1716, 120)}<g transform="translate(940 0) scale(-1 1)">{K.stake(0, 1720, 1.65, {rot: -3})}</g>{K.tufts(1900, 15, 140)}{K.grit(1560, 1860, 22, 17)}</g></g>);
    }
  }
};
/** plain graded ground seen from above */
const fillPad = (K: ReturnType<typeof makeKit>, p: {ground: string; shade: string}) => <g>{K.fill(K.DIRT)}{Array.from({length: 16}).map((_, i) => <ellipse key={i} cx={hash01(i * 4.1) * 1200 - 60} cy={i * 126 + 20} rx={120 + hash01(i * 2.3) * 190} ry={26 + hash01(i) * 30} fill={mix(p.ground, p.shade, i % 2 ? 0.28 : 0.1)} opacity={0.6} />)}</g>;
