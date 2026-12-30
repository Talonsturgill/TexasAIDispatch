import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {FilmRenderProps} from '../../../modern/types';
import {HAIR_V3, SKIN_V3, personFromSpec} from '../../../look3/FigureV3';
import {Txt, clamp01, ease, hash01, jolt, lerp, mix, pop, rgba, usePaint} from '../2026-12-07/parts';
import {makeAct, type Pt} from './acting';
import {GLOVE, makeKit, type Cell} from './kit';

/**
 * cell-mix-1230 (filed December 30th, 2026): "The mix told the truth". A Texas A&M veterinary team's AI misread some single
 * cells and still called every test sample right, because lymphoma is read from the mix. Every shot is a coded drawing in look v3.
 * THE RULE OF THE PICTURE: a cell's body colour is what it IS (small blue, larger red). Its ring is what the AI CALLED it
 * (thin white for small, thick red for larger). The planted error is a big red cell in a thin white ring, in the blue pan.
 * The balance is brass and carries no scale and no number. The dog in this film has no result. People are role ids, no likenesses.
 * BANDS: hook y 190 to 595 to 3 s, chips top left (y 250 to 400), captions y 1050 to 1250. The action sits between.
 */
const IBARRA = personFromSpec('pathologist-ibarra', {skin: SKIN_V3[3], hair: 'curly', hairColor: HAIR_V3[1], hat: 'none', top: 'labcoat', shirt: '#fdfaf0', pants: '#2b56b8', trim: '#2b56b8',
  face: {head: 'square', jaw: 'strong', nose: 'aquiline', age: 'smile', glasses: 'none', facialHair: 'none', brows: 'thick', hairline: 'mid', ears: 'medium'}, body: {build: 'broad', posture: 'upright', height: 0.96, shoulders: 'wide'}});
const LIND = personFromSpec('vet-lindqvist', {skin: SKIN_V3[0], hair: 'short', hairColor: '#c79a56', hat: 'none', top: 'scrubs', shirt: '#2f9a72', pants: '#2f9a72', trim: '#fbf7ec',
  face: {head: 'long', jaw: 'defined', nose: 'straight', age: 'none', glasses: 'none', facialHair: 'none', brows: 'straight', hairline: 'mid', ears: 'large'}, body: {build: 'slim', posture: 'upright', height: 1.1, shoulders: 'average'}});
const BATTLE = personFromSpec('dog-owner-battle', {skin: SKIN_V3[6], hair: 'buzz', hairColor: '#d9d8d4', hat: 'none', top: 'jacket', shirt: '#4b7cc0', pants: '#4a4a6a', trim: '#f6ecd4',
  face: {head: 'round', jaw: 'soft', nose: 'broad', age: 'wrinkles', glasses: 'round', facialHair: 'none', brows: 'arched', hairline: 'mid', ears: 'small'}, body: {build: 'average', posture: 'upright', height: 0.9, shoulders: 'narrow'}});
const ODOM = personFromSpec('labeler-odom', {skin: SKIN_V3[6], hair: 'short', hairColor: HAIR_V3[0], hat: 'none', top: 'tee', shirt: '#159a94', pants: '#3b4252', trim: '#fbf7ec',
  face: {head: 'round', jaw: 'defined', nose: 'broad', age: 'none', glasses: 'none', facialHair: 'goatee', brows: 'thick', hairline: 'low', ears: 'medium'}, body: {build: 'heavy', posture: 'upright', height: 1.02, shoulders: 'wide'}});
const MARSH = personFromSpec('labeler-marsh', {skin: SKIN_V3[1], hair: 'long', hairColor: '#a8482a', hat: 'none', top: 'snap', shirt: '#4c8a52', pants: '#5a4a3a', trim: '#f6ecd4',
  face: {head: 'heart', jaw: 'defined', nose: 'straight', age: 'smile', glasses: 'rect', facialHair: 'none', brows: 'thin', hairline: 'high', ears: 'small'}, body: {build: 'slim', posture: 'upright', height: 0.98, shoulders: 'average'}});
const COATC = '#fdfaf0', COAT2 = '#dfe6ea';

const svg = (children: React.ReactNode) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

export const MixFilm: React.FC<FilmRenderProps> = ({board, shot, time_s, shot_s}) => {
  const frame = useCurrentFrame();
  const P = usePaint();
  const p = P.p, t = time_s, disp = P.voice.display;
  const act0 = makeAct(frame, p);
  // everyone has legs, so no coat ever ends in the air
  const act = ((id: string, who: Parameters<typeof act0>[1], o: Parameters<typeof act0>[2]) => act0(id, who, {...o, feet: o.feet ?? [[o.hip[0] - 34 * (o.sc ?? 1), o.hip[1] + 288 * (o.sc ?? 1)], [o.hip[0] + 34 * (o.sc ?? 1), o.hip[1] + 288 * (o.sc ?? 1)]]})) as typeof act0;
  const K = makeKit(p, t);
  const spoken = ((board as unknown as {words?: {word: string; start: number}[]}).words ?? []);
  const said = (word: string, fallback: number) => {
    const hit = spoken.find((q) => q.start >= shot.start_s - 0.25 && q.start <= shot.start_s + shot.duration_s + 0.25 && q.word.toLowerCase().replace(/[^a-z0-9']/g, '').startsWith(word));
    return hit ? time_s - hit.start : shot_s - fallback * shot.duration_s;
  };
  const u = clamp01(shot_s / Math.max(0.5, shot.duration_s));
  const cam = (cx: number, cy: number, z0: number, z1: number, children: React.ReactNode, dx = 0, dy = 0, near: React.ReactNode = null) => (
    <g><g transform={`translate(${cx + dx * ease(u)} ${cy + dy * ease(u)}) scale(${lerp(z0, z1, ease(u))}) translate(${-cx} ${-cy})`}>{children}</g>{near}</g>
  );
  const st = K.st;
  const go = (s: number, d: number) => ease(clamp01(s / d));
  const fall = (s: number, d: number) => {const q = clamp01(s / d); return q * q;};
  /** a specimen jar of dog cells: the near layer that carries "cells" */
  const jar = (x: number, y: number, s: number) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-120 -110 Q-140 -90 -140 -60 L-140 230 L140 230 L140 -60 Q140 -90 120 -110 Z" fill={mix(p.sky, '#ffffff', 0.72)} {...st(11)} />{K.scatter(26, 32, 8.4, (i) => i % 7 === 2, 24, 40).filter((c) => Math.abs(c.x) < 96 && c.y > -60 && c.y < 190).map((c, i) => K.cell({...c, y: c.y + 20, ring: null}, i))}<path d="M-104 -40 L-104 150" stroke="#ffffff" strokeWidth={14} strokeLinecap="round" opacity={0.8} /><rect x={-134} y={-168} width={268} height={62} rx={14} fill={p.shade} {...st(11)} /></g>;
  /** the dog's red bowl: the near layer that carries "dogs" and "dog" */
  const bowl = (x: number, y: number) => <g transform={`translate(${x} ${y})`}>{K.shadow(0, 118, 230)}<path d="M-200 110 L-150 -40 L150 -40 L200 110 Z" fill={p.accent} {...st(12)} /><ellipse cx={0} cy={-40} rx={152} ry={34} fill={mix(p.ink, p.shade, 0.3)} {...st(11)} /><g transform="translate(0 38) rotate(-3)"><path d="M-62 -14 a20 20 0 1 1 -20 18 a20 20 0 1 1 24 14 L58 18 a20 20 0 1 1 22 -12 a20 20 0 1 1 -22 -20 Z" fill={p.paper} {...st(8)} /></g></g>;
  /** her silver streak, curls to the jaw and a brass-free hoop: drawn over the head so she is the same woman in every shot */
  const streak = (r: {head: Pt; dir: number; sc: number; lean: number}, front = false) => {
    const curl = (x: number, y: number, q: number, c: string) => <circle key={`${x}${y}`} cx={x} cy={y} r={q} fill={c} stroke={p.ink} strokeWidth={2.6} />;
    const dk = '#2b1f18', lt = '#3d2c1e';
    return (
      <g transform={`translate(${r.head[0]} ${r.head[1]}) rotate(${r.lean}) scale(${r.sc * r.dir} ${r.sc})`} strokeLinecap="round" fill="none">
        {front ? <g>{[[-43, -4, 13], [-46, 14, 13], [-42, 31, 12]].map(([x, y, q], i) => curl(x, y, q, i % 2 ? lt : dk))}{[[43, -4, 13], [46, 14, 13], [42, 31, 12]].map(([x, y, q], i) => curl(x, y, q, i % 2 ? lt : dk))}<path d="M8 -47 Q-6 -52 -20 -42 Q-32 -34 -36 -20" stroke="#e9e6e0" strokeWidth={5} /><circle cx={-43} cy={49} r={6} stroke="#ffffff" strokeWidth={3} /><circle cx={43} cy={49} r={6} stroke="#ffffff" strokeWidth={3} /></g>
          : <g>{[[-42, 2, 13], [-45, 19, 14], [-38, 35, 13], [-24, 44, 11]].map(([x, y, q], i) => curl(x, y, q, i % 2 ? lt : dk))}<path d="M14 -46 Q2 -54 -14 -48 Q-30 -42 -38 -24" stroke="#e9e6e0" strokeWidth={5} /><path d="M2 -40 Q-14 -40 -28 -26" stroke="#e9e6e0" strokeWidth={3} /><circle cx={-13} cy={26} r={6.5} stroke="#ffffff" strokeWidth={3.2} /></g>}
      </g>
    );
  };
  /** the braid down her back */
  const braid = (r: {put: (a: number, b: number) => Pt; sc: number}) => <g>{[0, 1, 2, 3, 4].map((i) => {const q = r.put(-34 - i * 2, -430 + i * 26); return <ellipse key={i} cx={q[0]} cy={q[1]} rx={(15 - i) * r.sc} ry={16 * r.sc} fill={i % 2 ? '#a8482a' : '#8f3b22'} {...st(3 * r.sc)} />;})}</g>;
  const wrongCell = (x: number, y: number, r: number, rot = 0, k = 1) => K.cell({x, y, r, big: true, ring: 'thin', seed: 42, rot}, 'wrong', k);

  /** a faint dashed mark on the wall where the beam already sat, so the eye can see it has not moved */
  const mark = (x: number, y: number, k: number, deg: number) => <g transform={`translate(${x + 6 * k} ${y - 480 * k}) rotate(${deg})`}><path d={`M${-430 * k} 0 L${430 * k} 0`} stroke={p.shade} strokeWidth={9} strokeDasharray="20 18" opacity={0.75} /></g>;
  /** the near edge of the bench we are looking across, so a close object always stands on something */
  const ledge = (y: number) => <g><path d={`M-300 ${y + 14} L1400 ${y - 14} L1400 2500 L-300 2500 Z`} fill={mix(p.ground, p.paper, 0.18)} {...st(13)} /><path d={`M-300 ${y + 40} L1400 ${y + 12}`} stroke={mix(p.ground, p.paper, 0.5)} strokeWidth={14} /></g>;

  /** the rooms: each has its own wall, so no two neighbours share a picture */
  const MINT = '#a5dcc0', PEACH = '#ffcb9c', CREAMW = '#ffe9bd', DUSK = '#8e92d8', LILAC = '#cdbcf0', WOOD = mix(p.ground, p.ink, 0.12), IVORY = '#f3e6cb';

  switch (shot.view) {
    // ============ s1-a: the ring is drawn on the wrong kind of cell, and flagged SMALL
    case 'ring': {
      const m = said('misread', 0.7), k = clamp01((m + 0.55) / 0.5), hit = jolt(m) * 12, fl = pop(m - 0.02, 0.24);
      const cells = K.scatter(74, 74, 1.4, () => false, 38).filter((c) => Math.hypot(c.x + 10, c.y + 60) > 215 && Math.hypot(c.x, c.y) < 660).map((c, i) => ({...c, x: c.x + Math.sin(t * 2.6 + i) * 9 + hit * (c.x > 0 ? 1.2 : -1.2), y: c.y + Math.cos(t * 2.2 + i * 1.7) * 9}));
      return svg(cam(540, 830, 1.0, 1.07,
        <g>
          <rect x={-300} y={-300} width={1700} height={2600} fill={mix(p.shade, p.ink, 0.45)} />
          {K.field(540, 870, 610, 'rg', cells, {edge: 26})}
          <circle cx={540} cy={870} r={655} fill="none" stroke={mix(p.shade, p.ink, 0.2)} strokeWidth={26} />
          <g transform={`translate(530 810) scale(${1 + hit * 0.004})`}>{wrongCell(0, 0, 150, Math.sin(t * 2) * 4, k)}</g>
          {k > 0 && k < 1 && (() => {const a = (-100 + 360 * k) * Math.PI / 180; return <g transform={`translate(${530 + Math.cos(a) * 182} ${810 + Math.sin(a) * 182}) rotate(38)`}><path d="M0 0 L16 -46 L16 -420 L-16 -420 L-16 -46 Z" fill={p.paper} {...st(8)} /><path d="M0 0 L7 -20 L-7 -20 Z" fill={p.ink} /></g>;})()}
          {K.flag(690, 950, 'SMALL', fl, disp, {size: 66, rot: -5})}
        </g>));
    }
    // ============ s1-b and s6-a: the big one in its thin ring thuds down among the small ones, wrong pan
    case 'wrong-pan': {
      const first = shot.start_s < 20, b = first ? said('some', 0.1) - 0.04 : said('wrong', 0.75), T = first ? 0.34 : 0.5, y0 = first ? 610 : 380, y1 = first ? 800 : 770, q = fall(b + T, T), j = jolt(b), x = first ? 560 : 500;
      const w = first ? 430 : 470, py = (first ? 850 : 830) + j * 26, R = first ? 132 : 150;
      const pile = K.heap(first ? 24 : 30, 44, w * 1.9, false, first ? 3 : 9).map((c, i) => ({...c, y: c.y + 6 - Math.max(0, j) * (40 + hash01(i) * 70) * (Math.abs(c.x - (x - 540)) < 300 ? 1 : 0.4), x: c.x + (c.x > x - 540 ? 1 : -1) * clamp01((b + 0.06) / 0.1) * (Math.abs(c.x - (x - 540)) < 190 ? 72 : 12)}));
      const tee = clamp01((b + T) / T), rock = Math.cos((shot_s - 0.51) * 11.6) * (1 - tee), cx = first ? x - 540 : lerp(322, x - 540, q), cy = first ? lerp(y0, y1, q) - py + j * 14 : lerp(-128, y1 - py, q) - Math.sin(q * Math.PI) * 110 + j * 14;
      const r = !first && act('peer', IBARRA, {hip: [560, 1010], sc: 2.1, turn: 0.55, lean: b > 0 ? 6 : 10, emotion: b > 0 ? 'surprised' : 'thinking', near: [900, 1000], far: [660, 1000]});
      const back = first ? K.lab(1180, 1) : K.lab(1180, 3);
      return svg(cam(540, 840, first ? 1.02 : 1.06, first ? 1.08 : 1.0,
        <g>
          {back}{r && <g>{r.legs}{r.body}{streak(r)}</g>}
          <g transform={`rotate(${first ? -1.5 : 2} 540 860)`}>
            <path d={`M${540 - w} ${py} L${540 - 60} -400 M${540 + w} ${py} L${540 + 60} -400`} stroke={p.ink} strokeWidth={26} /><path d={`M${540 - w} ${py} L${540 - 60} -400 M${540 + w} ${py} L${540 + 60} -400`} stroke={K.brass} strokeWidth={13} strokeDasharray="26 14" />
            {K.pan(540, py, w, <g>{pile.map((c, i) => K.cell(c, i))}{(q > 0 || !first) && wrongCell(cx + rock * 14, cy, R, first ? lerp(-60, 8, q) : lerp(40, 8, q) + rock * 9)}</g>, 'blue')}
          </g>
          {K.bench(first ? 1330 : 1130, {drawers: true})}
          {ledge(1640)}{first ? jar(170, 1600, 1.1)
            : <g transform="translate(900 1560)">{K.slide(0, 0, 150, 330, 14, {seed: 4})}{K.slide(-110, 60, 150, 330, -8, {seed: 7})}</g>}
        </g>));
    }
    // ============ s1-c: the whole balance slams to the red side anyway
    case 'tip': {
      const c = said('called', 0.75), q = fall(shot_s - 0.02, 0.36), tilt = lerp(-8, 11, q) + 3.5 * fall(c + 0.12, 0.12) + jolt(c) * 6, back = go(c - 0.02, 0.18), wide = lerp(0.66, 0.9, ease(clamp01((time_s - 2.86) / 0.42)));
      const b = K.balance(520, 1190, 1.16, tilt, K.load(17, false, 3), K.load(8, true, 6), {sway: jolt(c) * 12});
      const r = act('tip', IBARRA, {hip: [lerp(760, 790, back), 1060], sc: 2.5, turn: -0.3, lean: lerp(10, -6, back), emotion: c > -0.05 ? 'surprised' : 'thinking', near: [lerp(980, 1010, back), lerp(1010, 960, back)], far: [lerp(580, 610, back), lerp(1010, 930, back)], nearBend: 1, farBend: -1, nearOpen: back > 0.4, farOpen: back > 0.4});
      const L = b.L;
      return svg(cam(540, 860, 1.0, 1.05,
        <g transform={`translate(540 1300) scale(${wide}) translate(-540 -1300)`}>
          {K.lab(1130, 0, {wall: MINT})}{r.legs}{r.body}{streak(r)}{r.far}{r.near}
          {K.bench(1160, {col: WOOD})}{b.el}
          {wrongCell(L[0] + 14, L[1] - 74, 54, 10)}
          
        </g>, 0, 0, <g>{ledge(1680)}{jar(170, 1640, 1.15)}</g>));
    }
    // ============ s1-d: one slide after another taped and ticked, right along the bench
    case 'slides': {
      const beats = [said('every', 0.08), said('test', 0.3), said('sample', 0.52), said('right', 0.72)], shift = beats.reduce((a, b) => a + go(b + 0.2, 0.22), 0) * 0.25, sx = (i: number) => 262 + (i - shift) * 250;
      const n = Math.max(0, beats.filter((b) => b > -0.22).length - 1), b = beats[n], tr = go(b + 0.22, 0.17), hxs = lerp(sx(n - 1), sx(n), tr), press = b < 0.0 ? go(b + 0.14, 0.14) : 1 - go(b - 0.08, 0.14);
      return svg(cam(540, 760, 1.12, 0.94,
        <g>
          <rect x={-300} y={-300} width={1700} height={2600} fill={mix(p.sky, '#ffffff', 0.1)} />{Array.from({length: 9}).map((_, i) => <path key={i} d={`M-300 ${120 + i * 230} L1400 ${90 + i * 230}`} stroke={mix(p.sky, p.shade, 0.25)} strokeWidth={8} />)}
          <path d="M-300 1140 L1400 1120 L1400 1190 L-300 1210 Z" fill={p.ground} {...st(10)} />
          {Array.from({length: 11}).map((_, i) => {const k = i - 3, idx = k, lag = idx < 4 ? 0 : 0.1 + (idx - 4) * 0.07, bt = beats[Math.max(0, Math.min(3, idx))] + (idx < 4 ? 0 : 0.42) - lag, done = idx < 0 || idx > 3 ? 1 : clamp01((bt + 0.02) / 0.09), tk = idx < 0 || idx > 3 ? 1 : clamp01((bt - 0.07) / 0.16); return <g key={i}>{K.slide(sx(k), 770 + (hash01(i) - 0.5) * 22 + (idx === n ? jolt(b) * 10 : 0), 196, 560, (hash01(i * 3) - 0.5) * 5, {tape: done, tick: tk, seed: i * 3 + 1, smear: 1})}</g>;})}
          {K.hand(hxs + 40 + (1 - press) * 40, 730 - (1 - press) * -70, -108, 1.55, GLOVE, COATC, 'flat', -1, '#dbe6f5')}
          {ledge(1480)}<g transform="translate(150 1640)">{K.slide(0, 0, 190, 420, -12, {seed: 21, tape: 1, tick: 1})}{K.slide(190, 60, 190, 420, 7, {seed: 24, tape: 1, tick: 1})}</g>
        </g>));
    }
    // ============ s2-a: the dog, its worried owner and a tall vet
    case 'exam': {
      const l = said('lymphoma', 0.6), wag = Math.sin(t * 17), reach = go(l + 0.3, 0.32);
      const pw = time_s - 6.565, up = pw < 0 ? go(pw + 0.27, 0.14) * (1 - fall(pw, 0.12)) : 0, th = jolt(pw);
      const o = act('own', BATTLE, {hip: [126, 1010], sc: 1.8, turn: 0.5, lean: 1, emotion: 'worried', near: [330, 838], far: [420, 800], nearOpen: true, farOpen: true, feet: [[170, 1474], [84, 1482]]});
      const v = act('vet', LIND, {hip: [lerp(1000, 972, reach), 1000], sc: 1.72, turn: -0.66, lean: lerp(-2, -11, reach), emotion: l > 0 ? 'thinking' : 'neutral', near: [lerp(880, 752, reach), lerp(960, 838, reach)], far: [lerp(850, 706, reach), lerp(930, 850, reach)], nearOpen: true, farOpen: true, glove: GLOVE, cuff: '#4a7fd0', handK: 1.15, feet: [[930, 1474], [1010, 1482]]});
      return svg(cam(560, 840, 1.0, 1.05,
        <g>
          {K.exam(1290)}{K.shadow(130, 1472, 150)}{K.shadow(975, 1484, 150)}{o.legs}{o.body}{o.far}{v.legs}{v.body}
          {K.table(1012)}<g transform={`rotate(${-10 * up} 330 1016) translate(0 ${th * 4})`}>{K.dogStand(514, 1016, 1.0, 1, {wag, nod: -4 * reach + Math.sin(t * 5) * 1.5 + th * 6 - up * 4, brow: 0.6})}</g>
          {o.near}{v.far}{v.near}
          {bowl(230, 1640)}
        </g>));
    }
    // ============ s2-b: the fingers stop on a lump and so does the tail
    case 'node': {
      const c = said('dogs', 0.73), f = go(c + 0.95, 0.5), stop = clamp01(1 - (c + 0.02) / 0.12), wag = Math.sin(t * 17) * stop + (1 - stop) * -0.5, j = jolt(c) * 6;
      const feel = Math.sin(t * 9) * 3 * (1 - clamp01(c / 0.1));
      return svg(cam(600, 850, 1.0, 1.1,
        <g>
          {K.exam(1290)}
          <g transform="translate(120 1000)">{K.limb(`M-10 -200 Q-70 -300 ${-60 + wag * 60} -440 Q${-50 + wag * 110} -500 ${-6 + wag * 130} -530`, '#d99a5b', 58)}</g>
          <path d="M-300 2500 L-260 900 Q20 740 220 770 L420 720 Q560 830 520 1060 Q560 1300 520 1560 L560 2500 Z" fill="#d99a5b" {...st(13)} /><path d="M470 960 Q560 1080 520 1300 Q520 1460 500 1600 Q380 1480 370 1250 Q380 1060 470 960 Z" fill={mix(p.paper, '#ffffff', 0.4)} {...st(9)} />
          <g transform={`translate(0 ${j})`}>{K.dogHead(420, 690, 2.05, -5, 1, {brow: c > 0 ? 1 : 0.2})}
            <path d="M440 846 Q444 906 508 914 Q576 908 584 838" fill="#e2a86b" {...st(12)} /><path d="M468 868 Q478 890 502 892" stroke="#ffffff" strokeWidth={12} fill="none" strokeLinecap="round" opacity={0.7} /></g>
          {K.hand(lerp(1010, 798, f) + feel, lerp(1200, 1066, f) + j, -158, 1.7, GLOVE, '#2f9a72', 'point', -1, '#4a7fd0')}
        </g>));
    }
    // ============ s2-c: the needle comes in level while she holds the dog's head
    case 'needle': {
      const d = said('draw', 0.36), inn = go(d + 0.66, 0.42), pull = go(d, 0.9), off = go(said('node', 0.94) - 0.1, 0.3);
      const tip: Pt = [lerp(720, 588, inn * (1 - off * 0.7)), lerp(1000, 966, inn)];
      const o = act('hold', BATTLE, {hip: [196, 1080], sc: 2.1, turn: 0.5, lean: 8, emotion: d > 0.3 ? 'worried' : 'thinking', near: [372, 1010], far: [420, 1040], nearOpen: true, farOpen: true, feet: [[270, 1622], [150, 1630]]});
      const v = act('draw', LIND, {hip: [1010, 1080], sc: 1.95, turn: -0.75, lean: -14, emotion: 'determined', near: [tip[0] + 330, tip[1] - 6], far: [tip[0] + 232, tip[1] + 6], glove: GLOVE, cuff: '#4a7fd0', handK: 1.1, nearBend: 1, farBend: 1, feet: [[960, 1616], [1060, 1624]]});
      return svg(cam(560, 860, 1.0, 1.07,
        <g>
          <g transform="translate(0 -120)">{K.exam(1360, false)}{K.shadow(210, 1606, 170)}{K.shadow(1010, 1620, 170)}{o.legs}{o.body}{v.legs}{v.body}
          {K.table(1200)}
          {K.limb('M330 1020 Q300 1120 340 1196 L390 1206', '#d99a5b', 70)}
          <path d="M300 1210 Q260 1060 340 950 L440 880 L560 940 Q600 1060 560 1210 Z" fill="#d99a5b" {...st(12)} /><path d="M530 950 Q586 1060 552 1204 L480 1206 Q440 1080 480 1000 Z" fill={mix(p.paper, '#ffffff', 0.4)} {...st(8)} />{K.limb('M520 1080 L524 1196 L566 1204', '#d99a5b', 50)}
          {K.dogHead(452, 856, 1.36, 3, 1, {lump: 0, closed: d > 0 && d < 1.2, brow: 1})}<path d="M508 936 Q506 990 560 998 Q606 992 602 932" fill="#e2a86b" {...st(10)} /><path d="M524 958 Q532 976 552 979" stroke="#ffffff" strokeWidth={9} fill="none" strokeLinecap="round" opacity={0.7} />{o.far}{o.near}
          {K.syringe(tip[0], tip[1], 180 + 2, 0.95, pull)}{v.far}{v.near}</g>
        </g>));
    }
    // ============ s2-d: one drop, and it fans out into cells
    case 'drop': {
      const n = said('thin', 0.35), q = fall(n + 0.24, 0.24), sp = clamp01(n / 0.34), spread = 1 - Math.pow(1 - sp, 3);
      const cells = K.scatter(58, 40, 2.2, (i) => i % 9 === 4, 20, 38);
      return svg(cam(540, 860, 1.0, 1.08,
        <g>
          <rect x={-300} y={-300} width={1700} height={2600} fill={mix(p.sky, '#ffffff', 0.1)} />{Array.from({length: 9}).map((_, i) => <path key={i} d={`M-300 ${60 + i * 230} L1400 ${100 + i * 230}`} stroke={mix(p.sky, p.shade, 0.25)} strokeWidth={8} />)}
          <g transform="rotate(-3 540 900)"><rect x={34} y={694} width={1040} height={380} rx={14} fill={rgba(p.ink, 0.25)} /><rect x={20} y={676} width={1040} height={380} rx={14} fill={mix(p.sky, '#ffffff', 0.82)} {...st(12)} /><rect x={26} y={682} width={170} height={368} fill={p.paper} stroke={p.ink} strokeWidth={7} /><path d="M230 706 L980 706" stroke="#ffffff" strokeWidth={14} strokeLinecap="round" />
            {sp > 0 && <path d={K.blob(1, 6, 0.12)} transform={`translate(600 866) scale(${lerp(60, 390, spread)} ${lerp(30, 168, spread)})`} fill={mix(p.accent, p.paper, 0.72)} stroke={p.ink} strokeWidth={0.02} />}
            {sp > 0 && cells.map((c, i) => K.cell({...c, x: 600 + c.x * 1.18 * spread, y: 866 + c.y * 0.47 * spread, r: c.r * (0.4 + 0.6 * spread)}, i))}
          </g>
          {n < 0.02 && <path d={`M${604} ${lerp(612, 830, q) - 46} Q${640} ${lerp(612, 830, q)} 604 ${lerp(612, 830, q) + 22} Q568 ${lerp(612, 830, q)} 604 ${lerp(612, 830, q) - 46} Z`} fill={mix(p.accent, p.paper, 0.45)} {...st(8)} />}
          <g transform={`translate(${-go(n - 0.1, 0.4) * 90} ${-go(n - 0.1, 0.4) * 130})`}>{K.syringe(600, 566, 56, 1.9, 0.6 - go(n + 0.3, 0.3) * 0.4)}</g>
          <g transform="translate(930 1640) rotate(10)"><rect x={-240} y={-150} width={480} height={330} rx={16} fill={p.ground} {...st(12)} />{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={-200 + i * 84} y={-200} width={54} height={300} fill={mix(p.sky, '#ffffff', 0.7)} {...st(8)} />)}</g>
        </g>));
    }
    // ============ s3-a: one eye screwed to the scope, focus back and forth
    case 'squint': {
      const h = said('hard', 0.55), stp = said('judge', 0.86), turn = Math.min(0, stp), kn = Math.sin(turn * 9) * 46 + (stp > 0 ? jolt(stp) * 8 : 0), near = K.scope(620, 1186, 1.12, 1, kn), e = near.eye, dip = go(shot_s, 0.3), doubt = h > 0;
      const sq = (fx: number, fy: number) => act('sq', IBARRA, {hip: [208, 1160 + dip * 8], sc: 2.25, turn: 0.92, lean: 13 + dip * 5 + Math.sin(turn * 9) * 0.8, emotion: doubt ? 'worried' : 'determined', near: [e[0] - 40, 1030], far: [fx, fy], farOpen: false}), h0 = sq(600, 1000).head, mx = e[0] - (h0[0] + 58 * 2.25), my = e[1] - h0[1] - 8, r = sq(near.knob[0] - 20 - mx, near.knob[1] + 6 - my);
      return svg(cam(480, 780, 1.02, 1.12,
        <g transform="translate(0 -100)">
          {K.lab(1160, 4, {wall: CREAMW})}{K.map(640, 370, 0.8, 1.5)}
          <g transform={`translate(${mx} ${my})`}>{r.legs}{r.body}{streak(r)}</g>
          {K.bench(1150, {col: IVORY})}{near.el}<g transform={`translate(${mx} ${my})`}>{r.far}</g>
          {ledge(1540)}<g transform="translate(860 1580)">{K.slide(0, 0, 170, 360, 22, {seed: 11})}{K.slide(-130, 40, 170, 360, -6, {seed: 13})}</g>
        </g>));
    }
    // ============ s3-b: the thumb hammers the clicker
    case 'clicker': {
      const hz = 7.2, ph = (shot_s * hz) % 1, pr = Math.max(0, Math.sin(ph * Math.PI * 2)), n = Math.floor(shot_s * hz + 0.5), kick = pr * 10;
      const fin = (d: string, w: number) => <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke={p.ink} strokeWidth={w + 18} /><path d={d} stroke={IBARRA.skin} strokeWidth={w} /></g>;
      return svg(cam(540, 800, 1.0, 1.1,
        <g>
          {K.lab(1300, 2)}
          <g transform={`translate(0 ${kick})`}>
            <path d="M560 2300 L520 1270 L860 1190 L1090 2300 Z" fill={COATC} {...st(13)} /><path d="M880 1600 L860 1190 L790 1206 L840 2300 L1090 2300 Z" fill={COAT2} /><path d="M506 1290 L880 1200 L872 1120 L498 1206 Z" fill="#2b56b8" {...st(11)} />
            <path d="M470 1190 Q400 1020 470 860 L760 760 Q900 830 890 980 L850 1140 Q660 1240 470 1190 Z" fill={IBARRA.skin} {...st(13)} />
            {K.clicker(520, 800, 1.75, pr, n, -8)}
            {fin('M800 850 Q680 800 560 900', 74)}{fin('M830 930 Q690 900 580 980', 72)}{fin('M830 1010 Q700 1000 600 1052', 68)}
            {fin(`M740 1010 Q820 760 690 ${640 + pr * 34} L${520} ${540 + pr * 48}`, 82)}<path d={`M${536} ${512 + pr * 48} q-34 6 -44 34`} stroke={mix(IBARRA.skin ?? '#c98c5e', '#ffffff', 0.55)} strokeWidth={22} fill="none" strokeLinecap="round" />
          </g>
          {pr > 0.6 && [0, 1, 2].map((i) => <path key={i} d={`M${300 - i * 14} ${520 + i * 62} l-70 ${-34 + i * 26}`} stroke={p.ink} strokeWidth={13} strokeLinecap="round" />)}
        </g>));
    }
    // ============ s3-c: cells file past and the strokes pile up
    case 'tally': {
      const total = 58, f = ease(clamp01(shot_s / (shot.duration_s * 0.94))), n = Math.floor(3 + f * (total - 3)), slot = (i: number): Pt => {const g = Math.floor(i / 5), row = Math.floor(g / 4), c = g % 4, k = i % 5; return k < 4 ? [156 + c * 200 + k * 32, 690 + row * 130] : [150 + c * 200, 690 + row * 130];};
      const q = slot(Math.min(total - 1, n)), run = shot_s * 620;
      return svg(cam(540, 830, 1.0, 1.06,
        <g>
          <rect x={-300} y={-300} width={1700} height={2600} fill={p.ground} />{Array.from({length: 12}).map((_, i) => <path key={i} d={`M-300 ${i * 170} q500 ${20 - i * 5} 1700 ${i * 3}`} stroke={mix(p.ground, p.ink, 0.22)} strokeWidth={7} fill="none" />)}
          <g><rect x={-80} y={420} width={1240} height={190} fill="#fff6df" {...st(12)} />{Array.from({length: 13}).map((_, i) => {const x = 1220 - ((run + i * 104) % 1352); return K.cell({x, y: 516 + Math.sin(i * 2 + t * 6) * 12, r: i % 4 === 1 ? 58 : 32, big: i % 4 === 1, seed: i + 2, rot: -run * 0.5}, i);})}</g>
          <g transform="rotate(-2 540 960)"><rect x={74} y={634} width={900} height={760} fill={rgba(p.ink, 0.25)} /><rect x={60} y={620} width={900} height={760} fill={p.paper} {...st(10)} />
            {Array.from({length: n}).map((_, i) => {const [x, y] = slot(i), w = (hash01(i * 3.1) - 0.5) * 10; return i % 5 < 4 ? <path key={i} d={`M${x + w} ${y - 40} L${x - w * 0.4} ${y + 38}`} stroke={p.ink} strokeWidth={12} strokeLinecap="round" /> : <path key={i} d={`M${x - 18} ${y + 26} L${x + 128} ${y - 24 + w}`} stroke={p.ink} strokeWidth={12} strokeLinecap="round" />;})}
          </g>
          <g transform={`translate(${q[0] + Math.sin(t * 40) * 5} ${q[1] + 20 + Math.sin(t * 50) * 14})`}><g transform="rotate(38)"><path d="M0 0 L16 -46 L16 -300 L-16 -300 L-16 -46 Z" fill={p.accent2} {...st(9)} /><path d="M0 0 L16 -46 L-16 -46 Z" fill={p.paper} {...st(7)} /></g>{K.hand(250, 60, 205, 1.35, IBARRA.skin ?? '#c98c5e', COATC, 'pinch', -1, '#2b56b8')}</g>
        </g>));
    }
    // ============ s4-a: the lab, a post oak in the window, the team coming in with two phones
    case 'lab': {
      const a = said('a&m', 0.7) , into = lerp(0.72, 1, go(shot_s, 0.7)), up = go(said('texas', 0.47) + 0.26, 0.3), step = Math.sin(shot_s * 11) * (1 - into) * 14;
      const sc0 = K.scope(600, 1140, 0.74); void a;
      const ma = act('ma', MARSH, {hip: [lerp(-60, 190, into), 1060 + step], sc: 1.72, turn: 0.62, lean: 6, emotion: up > 0.5 ? 'determined' : 'happy', near: [lerp(170, 372, into), lerp(990, 850, up)], far: [lerp(200, 424, into), lerp(960, 800, up)]});
      const od = act('od', ODOM, {hip: [lerp(1150, 930, into), 1050 - step], sc: 1.7, turn: -0.6, lean: -6, emotion: 'excited', near: [lerp(980, 748, into), lerp(980, 830, up)], far: [lerp(930, 690, into), lerp(950, 780, up)]});
      return svg(cam(540, 860, 1.06, 1.0,
        <g>
          {K.lab(1120, 0, {beam: false})}
          <clipPath id="cm-win"><rect x={96} y={420} width={880} height={410} /></clipPath><g clipPath="url(#cm-win)"><rect x={90} y={410} width={900} height={430} fill={mix(p.sky, '#ffffff', 0.62)} /><path d="M90 752 Q300 728 560 750 Q800 768 990 744 L990 850 L90 850 Z" fill="#d9b872" stroke={p.ink} strokeWidth={6} />{K.oak(250, 780, 1.02, 2)}{K.oak(760, 768, 0.84, 5)}{K.oak(940, 772, 0.6, 9)}{Array.from({length: 22}).map((_, i) => <path key={i} d={`M${104 + i * 42} ${800 + hash01(i) * 26} l-7 -22 m12 22 l5 -26`} stroke="#a5813e" strokeWidth={5} strokeLinecap="round" />)}</g>
          <rect x={96} y={420} width={880} height={410} fill="none" stroke={p.ink} strokeWidth={34} /><rect x={96} y={420} width={880} height={410} fill="none" stroke={p.paper} strokeWidth={18} /><path d="M536 424 L536 826" stroke={p.ink} strokeWidth={28} /><path d="M536 424 L536 826" stroke={p.paper} strokeWidth={13} />
          {ma.legs}{ma.body}{braid(ma)}{od.legs}{od.body}
          {K.bench(1120)}{sc0.el}
          {ma.near}{K.phone(ma.f[0] + 22, ma.f[1] - 52, 96, 176, 8, 'la', <rect width={60} height={140} fill={mix(p.sky, '#ffffff', 0.7)} />, 12)}{ma.far}
          {od.near}{K.phone(od.f[0] - 22, od.f[1] - 52, 96, 176, -8, 'lb', <rect width={60} height={140} fill={mix(p.sky, '#ffffff', 0.7)} />, 12)}{od.far}
        </g>));
    }
    // ============ s4-b: two phones swing onto the eyepiece and the circle jumps onto both screens
    case 'phones': {
      const s = said('two', 0.3), sw = go(s + 0.44, 0.4), on = clamp01(s / 0.07), fl = s > 0 ? Math.max(0, 1 - s / 0.16) : 0, j = jolt(s) * 8;
      const cells = K.scatter(40, 46, 3.3, (i) => i % 3 === 0, 24, 50);
      const screen = (id: string) => <g><rect width={300} height={560} fill={on ? '#fff6df' : mix(p.ink, p.shade, 0.5)} />{on > 0 && <g><rect width={300} height={560} fill={mix(p.ink, p.shade, 0.3)} />{K.field(142, 250, 138, id, cells, {z: 0.72, edge: 7})}<circle cx={142} cy={474} r={34} fill="#ffffff" {...st(7)} /></g>}{fl > 0 && <rect width={300} height={560} fill="#ffffff" opacity={fl} />}</g>;
      const tube = (x: number) => <g><path d={`M${x} 1330 L${x} 1000`} stroke={p.ink} strokeWidth={170} /><path d={`M${x} 1330 L${x} 1000`} stroke={'#f6ecd4'} strokeWidth={148} /><path d={`M${x + 48} 1330 L${x + 48} 1000`} stroke={K.sh('#f6ecd4', 0.34)} strokeWidth={46} /><path d={`M${x} 1020 L${x} 930`} stroke={p.ink} strokeWidth={204} /><path d={`M${x} 1012 L${x} 938`} stroke={mix(p.ink, p.shade, 0.45)} strokeWidth={180} /><ellipse cx={x} cy={930} rx={92} ry={26} fill="#fff6df" {...st(9)} /></g>;
      const La: Pt = [lerp(40, 296, sw), lerp(1010, 660, sw) + j], Lb: Pt = [lerp(1060, 784, sw), lerp(940, 650, sw) + j];
      return svg(cam(540, 780, 1.0, 1.07,
        <g>
          {K.lab(1300, 1)}
          <path d="M120 1900 L170 1350 Q540 1220 910 1350 L960 1900 Z" fill="#f6ecd4" {...st(13)} />{tube(320)}{tube(760)}
          {K.hand(La[0] - 210, La[1] + 330, -52, 1.5, MARSH.skin ?? '#eec39f', '#4c8a52', 'grip', 1)}{K.hand(Lb[0] + 220, Lb[1] + 330, -128, 1.5, ODOM.skin ?? '#6f4326', '#159a94', 'grip', -1)}
          {K.phone(La[0], La[1], 324, 560, lerp(-34, -5, sw), 'pa', screen('pa'), 20)}{K.phone(Lb[0], Lb[1], 324, 560, lerp(38, 4, sw), 'pb', screen('pb'), 20)}
          {s > 0 && s < 0.35 && <g>{K.ticks(La[0], La[1], 330, s / 0.35, p.paper, 12, 13)}{K.ticks(Lb[0], Lb[1], 330, s / 0.35, p.paper, 12, 13)}</g>}
        </g>));
    }
    // ============ s4-c: two people race to mark cells on one screen
    case 'marking': {
      const cells = K.scatter(34, 66, 0.7, (i) => i % 3 === 1, 30, 56).filter((c) => Math.abs(c.x) < 270 && Math.abs(c.y) < 262), rate = 0.066, hop = (a: number, b: number) => ease(clamp01((time_s - a) / (b - a))), done = 4 + (time_s < 20.61 ? 0 : 2 * hop(20.68, 21.1) + 2 * hop(21.2, 21.7)) + clamp01((time_s - 21.75) / 0.05) * 2;
      const by = cells.map((c, i) => ({c, i})).sort((a, b) => hash01(a.i * 5.3) - (a.c.big ? 0.3 : 0) - hash01(b.i * 5.3) + (b.c.big ? 0.3 : 0)), lf = by.filter((o) => o.c.x < 0), rt = by.filter((o) => o.c.x >= 0), order = by.flatMap((_, k) => [lf[k], rt[k]].filter(Boolean)), rank = new Map(order.map((o, k) => [o.i, k]));
      const cur = (side: number): Pt => {const mine = order.filter((o) => (side < 0 ? o.c.x < 0 : o.c.x >= 0)), k = Math.min(mine.length - 1, Math.floor(done / 2)), a = mine[k].c, b = mine[Math.min(mine.length - 1, k + 1)].c, f = (done / 2) % 1; return [540 + lerp(a.x, b.x, ease(f)), 700 + lerp(a.y, b.y, ease(f))];};
      const A = cur(-1), B = cur(1);
      const ma = act('mm', MARSH, {hip: [92, 1150], sc: 1.8, turn: 0.8, lean: 8, emotion: 'determined', near: [150, 1000], far: [A[0] - 74, A[1] + 104]});
      const od = act('mo', ODOM, {hip: [1010, 1170], sc: 1.8, turn: -0.8, lean: -8, emotion: 'excited', near: [930, 1000], far: [B[0] + 96, B[1] + 150]});
      const pen = (h: Pt, q: Pt) => <g><path d={`M${h[0]} ${h[1]} L${lerp(h[0], q[0], 1)} ${q[1]}`} stroke={p.ink} strokeWidth={34} strokeLinecap="round" /><path d={`M${h[0]} ${h[1]} L${lerp(h[0], q[0], 0.8)} ${lerp(h[1], q[1], 0.8)}`} stroke="#ffffff" strokeWidth={17} strokeLinecap="round" /></g>;
      return svg(cam(540, 760, 1.0, 1.05,
        <g>
          {K.lab(1160, 0, {wall: DUSK, tile: false})}
          <rect x={214} y={392} width={652} height={616} rx={22} fill={mix(p.ink, p.shade, 0.25)} {...st(12)} /><clipPath id="cm-scr"><rect x={244} y={422} width={592} height={556} rx={8} /></clipPath><g clipPath="url(#cm-scr)"><rect x={244} y={422} width={592} height={556} fill="#fff6df" /><g transform="translate(540 700)">{cells.map((c, i) => {const k = clamp01(done - (rank.get(i) ?? 99)); return K.cell({...c, ring: k > 0 ? (c.big ? 'red' : 'thin') : null}, i, k);})}</g></g>
          {ma.legs}{ma.body}{braid(ma)}{od.legs}{od.body}{pen(ma.f, A)}{pen(od.f, B)}{ma.far}{od.far}{ma.near}{od.near}
          {K.bench(1150, {col: WOOD})}
        </g>));
    }
    // ============ s4-d: the labeled cells bury the bench and rise into the big screen
    case 'flood': {
      const th = said('thousand', 0.52), rise = ease(clamp01(shot_s / 1.25)), lift = go(th + 0.08, 0.26), suck = clamp01((th - 0.32) / 0.9);
      const r = act('fl', IBARRA, {hip: [440, 1130], sc: 1.95, turn: 0.2, front: false, lean: -3 - lift * 5, emotion: th > -0.05 ? 'surprised' : 'worried', near: [lerp(300, 190, lift), lerp(1010, 640, lift)], far: [lerp(590, 640, lift), lerp(1010, 660, lift)], nearBend: lift > 0.12 ? 1 : -1, farBend: lift > 0.12 ? -1 : 1, nearOpen: true, farOpen: true});
      const N = 210, H = lerp(120, 640, rise) * (1 - suck * 0.2);
      return svg(cam(540, 860, 1.0, 1.04,
        <g>
          {K.lab(1140, 2, {wall: DUSK, tile: false})}
          <g transform="translate(-140 40) translate(970 574) scale(0.86) translate(-970 -574)"><rect x={770} y={410} width={400} height={330} rx={18} fill={mix(p.ink, p.shade, 0.25)} {...st(12)} /><rect x={796} y={436} width={400} height={278} fill="#fff6df" {...st(6)} />{K.scatter(18 + Math.floor(suck * 20), 34, 4, (i) => i % 3 === 0, 14, 27, true).map((c, i) => K.cell({...c, x: 950 + c.x, y: 574 + c.y * 0.74}, i))}</g>
          {r.legs}{r.body}{streak(r)}{r.far}{r.near}
          {K.bench(1180, {col: WOOD})}
          {Array.from({length: N}).map((_, i) => {const h = hash01(i * 1.31), row = i / N, x = -40 + hash01(i * 2.7) * 1160, hump = Math.sin(clamp01((x + 100) / 1300) * Math.PI) * 0.45 + 0.75, y = lerp(1500, 1500 - H * hump, 1 - row) + Math.sin(t * 9 + i) * 5 * (1 - rise * 0.6), big = i % 4 === 1, rr = big ? 54 : 31; return K.cell({x, y: y + (1 - rise) * h * 260, r: rr, big, ring: big ? 'red' : 'thin', seed: i, rot: h * 300 + shot_s * (h - 0.5) * 160}, i);})}
          {suck > 0 && Array.from({length: 26}).map((_, i) => {const f = (suck * 2.2 + i / 26) % 1; if (suck < 0.08 && f > suck * 10) return null; const big = i % 4 === 0, x = lerp(560 + hash01(i) * 260, 830, f), y = lerp(960, 620, f) - Math.sin(f * Math.PI) * 120; return K.cell({x, y, r: (big ? 48 : 28) * lerp(1, 0.5, f), big, ring: big ? 'red' : 'thin', seed: i + 300, rot: f * 260}, `s${i}`);})}
        </g>));
    }
    // ============ s5-a: ONE. a phone photo slaps down and each cell gets a ring
    case 'photo': {
      const a = said('ai', 0.4), f = said('finds', 0.6), f2 = said('cells', 0.84), dn = fall(shot_s + 0.26, 0.31), j = jolt(shot_s - 0.1) + jolt(a) * 0.5;
      const cells = K.scatter(30, 72, 5.1, (i) => i % 3 === 0, 34, 62, true).filter((c) => Math.hypot(c.x, c.y) < 300);
      return svg(cam(540, 780, 1.0, 1.06,
        <g>
          <rect x={-300} y={-300} width={1700} height={2600} fill={mix(p.paper, p.sky, 0.35)} />{Array.from({length: 10}).map((_, i) => <path key={i} d={`M-300 ${i * 220} L1400 ${i * 220}`} stroke={mix(p.sky, p.paper, 0.35)} strokeWidth={7} />)}
          {/* the phone that took it, at the edge */}
          {K.phone(130, 1300, 330, 600, -24, 'pp', <g><rect width={300} height={560} fill={mix(p.ink, p.shade, 0.3)} />{K.field(142, 230, 134, 'pq', K.scatter(30, 46, 3.3, (i) => i % 3 === 0, 24, 48), {z: 0.72, edge: 7})}<circle cx={142} cy={470} r={34} fill="#ffffff" {...st(7)} /></g>)}
          <g transform={`translate(560 ${lerp(-500, 745, dn) + j * 14}) rotate(${lerp(-22, 2.5, dn) + j * 2}) scale(${lerp(1.3, 1, dn)})`}>
            <rect x={-390} y={-330} width={800} height={700} fill={rgba(p.ink, 0.26)} /><rect x={-410} y={-350} width={800} height={700} fill="#ffffff" {...st(10)} /><rect x={-376} y={-318} width={732} height={636} fill={mix(p.ink, p.shade, 0.3)} />
            {K.field(-10, 0, 300, 'ph', cells, {edge: 9, ringK: (i) => i === 0 ? clamp01((f + 0.16) / 0.16) : i === 1 ? clamp01((f2 + 0.16) / 0.16) : clamp01((f2 + 0.02 - i * 0.012) / 0.1)})}
            {(() => {const ks = [-0.75, -0.5, -0.25, 0, 0.36, 0.46, 0.55, 0.64], tgt = [6, 9, 3, 0, 1, 2, 4, 7]; let n = 0; while (n < ks.length - 1 && f >= ks[n + 1] - 0.1) n++; const a0 = cells[tgt[Math.max(0, n - 1)] % cells.length], a1 = cells[tgt[n] % cells.length], k = ease(clamp01((f - ks[n] + 0.1) / 0.1)), x = lerp(a0.x, a1.x, k) - 10, y = lerp(a0.y, a1.y, k), q = a1.r + 34; return <g transform={`translate(${x} ${y})`} fill="none" strokeLinejoin="round" strokeLinecap="round">{[[p.ink, 24], [p.accent2, 12]].map(([c, w]) => <path key={String(c)} d={[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => `M${sx * q} ${sy * (q - 30)} L${sx * q} ${sy * q} L${sx * (q - 30)} ${sy * q}`).join(' ')} stroke={String(c)} strokeWidth={Number(w)} />)}</g>;})()}
          </g>
        </g>));
    }
    // ============ s5-b: TWO. small, or larger
    case 'two-cells': {
      const a = said('small', 0.45), b = said('larger', 0.85);
      return svg(cam(540, 780, 1.03, 1.0,
        <g>
          <rect x={-300} y={-300} width={1700} height={2600} fill="#fff6df" /><path d="M-300 1380 Q540 1300 1400 1380 L1400 2300 L-300 2300 Z" fill={mix('#fff6df', p.sky, 0.45)} />
          {K.scatter(26, 150, 8, () => false, 26).filter((c) => Math.abs(c.y) > 420).map((c, i) => K.cell({...c, x: 540 + c.x, y: 760 + c.y + Math.sin(t * 2 + i) * 8}, i))}
          <g transform={`translate(232 800) scale(${0.92 + 0.08 * pop(shot_s + 0.1, 0.3) + jolt(a) * 0.05})`}>{K.cell({x: 0, y: 0, r: 122, ring: 'thin', seed: 12, rot: Math.sin(t * 2) * 5}, 0, clamp01((a - 0.06) / 0.22))}</g>
          <g transform={`translate(712 720) scale(${0.92 + 0.08 * pop(shot_s, 0.3) + jolt(b) * 0.06})`}>{K.cell({x: 0, y: 0, r: 222, big: true, ring: 'red', seed: 31, rot: Math.sin(t * 1.7) * 4}, 1, clamp01((b + 0.2) / 0.26))}</g>
          {K.flag(236, 966, 'SMALL', pop(a - 0.2, 0.22), disp, {size: 58, rot: -3})}{K.flag(690, 968, 'LARGER', pop(b, 0.22), disp, {size: 62, rot: 3, red: true})}
        </g>));
    }
    // ============ s5-c: THREE. ringed cells drop into the pans and the beam goes over
    case 'pour': {
      const m = said('mix', 0.72), f = clamp01((shot_s + 0.25) / (shot.duration_s * 0.9)), tilt = lerp(-9, 15, ease(clamp01((m + 0.42) / 0.46))) + jolt(m) * 5;
      const b = K.balance(520, 1190, 1.08, tilt, K.load(Math.floor(5 + f * 14), false, 3), K.load(Math.floor(2 + f * 11), true, 6), {sway: Math.sin(shot_s * 14) * 4});
      return svg(cam(540, 830, 1.0, 1.04,
        <g>
          {K.lab(1140, 0, {wall: PEACH})}
          {Array.from({length: 24}).map((_, i) => {const big = i % 2 === 0, q = (shot_s * 2.1 + i / 24 * 2.4) % 1, to = big ? b.R : b.L, x0 = big ? 760 : 330, x = lerp(x0 + (hash01(i) - 0.5) * 90, to[0] + (hash01(i * 3) - 0.5) * 120, q), y = lerp(260, to[1] - 90, q * q); return i / 24 * 1.4 < shot_s * 2 + 0.6 && K.cell({x, y, r: big ? 58 : 31, big, ring: big ? 'red' : 'thin', seed: i + 40, rot: q * 300}, `f${i}`);})}
          {K.bench(1160, {col: IVORY})}{b.el}
        </g>));
    }
    // ============ s5-d: over the red pan as it sinks, she bends down to read it
    case 'over-pan': {
      const c = said('can', 0.48), l = said('lymphoma', 0.7), cl = said('can', 0.53), sink = fall(cl + 1.49, 1.49), bend = sink, y = lerp(700, 880, sink) + jolt(cl) * 16;
      const cells = K.scatter(44, 62, 2.6, (i) => i % 7 !== 3, 32, 64, true).filter((q) => Math.hypot(q.x, q.y) < 385);
      const r = act('op', IBARRA, {hip: [622, y + lerp(-64, -34, bend) + go(l + 0.3, 0.3) * 40], sc: 2.15, turn: 0.12, front: true, lean: 0, emotion: l > -0.1 ? 'worried' : 'surprised', armK: 0.8, near: [336, y - 170], far: [908, y - 170], nearBend: 1, farBend: -1, nearOpen: false, farOpen: false});
      return svg(cam(540, 820, 1.0, 1.08,
        <g>
          {K.lab(1300, 3, {wall: PEACH})}{r.body}{streak(r, true)}
          <path d={`M90 ${y} L470 -400 M990 ${y} L610 -400`} stroke={p.ink} strokeWidth={26} /><path d={`M90 ${y} L470 -400 M990 ${y} L610 -400`} stroke={K.brass} strokeWidth={13} strokeDasharray="26 14" />{K.bench(1130, {col: IVORY})}
          <ellipse cx={540} cy={y + 70} rx={500} ry={270} fill={rgba(p.ink, 0.28)} /><ellipse cx={540} cy={y + 34} rx={492} ry={258} fill={p.accent} {...st(13)} /><ellipse cx={540} cy={y} rx={490} ry={250} fill={K.brass} {...st(13)} /><ellipse cx={540} cy={y + 8} rx={436} ry={212} fill={K.brassD} {...st(8)} />
          <g transform={`translate(540 ${y - 6}) scale(1 0.5)`}>{cells.sort((a, b) => a.y - b.y).map((q, i) => <g key={i} transform={`translate(${q.x} ${q.y}) scale(1 1.75)`}>{K.cell({...q, x: 0, y: Math.sin(shot_s * 11 + i) * 4 * (1 - sink) - Math.max(0, jolt(cl - 0.02)) * (30 + hash01(i) * 60)}, i)}</g>)}</g>
          {[[90, y], [990, y], [540, y + 252]].map(([a, b], i) => <circle key={i} cx={a} cy={b} r={24} fill={K.brassL} {...st(9)} />)}
          {r.near}{r.far}
          {/* the blue pan riding up light, close to us */}
          <g transform={`translate(${130} ${lerp(1560, 1430, sink)})`}>{K.pan(0, 0, 300, <g>{K.heap(16, 34, 520, false, 5).map((q, i) => K.cell(q, i))}</g>, 'blue')}</g>
        </g>));
    }
    // ============ s6-b: she eyes the wrong one from an inch away
    case 'tweezers': {
      const w = said('why', 0.35), s6 = clamp01((time_s - 33.38) / 0.9) * 6, up = Math.min(1, (Math.floor(s6) + ease(clamp01((s6 % 1) * 2.2))) / 6), c: Pt = [lerp(740, 690, go(time_s - 33.9, 0.44)), lerp(900, 720, up) + Math.sin(shot_s * 4) * 6 * clamp01((34.34 - time_s) / 0.2)], tr = said('trust', 0.5), lean = go(tr + 0.3, 0.3), sq = 1 - 0.5 * jolt(time_s - 34.6) - 0.35 * ease(clamp01((time_s - 34.5) / 0.1));
      const r = act('tw', IBARRA, {hip: [280 + lean * 30, 1500], sc: 3.2, turn: 0.55, lean: 3 + lean * 5, emotion: w > 0 ? 'angry' : 'thinking', near: [230, 1420], far: [c[0] - 6, c[1] + 410], handK: 1.25});
      return svg(cam(500, 740, 1.0, 1.08,
        <g>
          <g transform="translate(0 -80)">{K.lab(1400, 1, {wall: MINT})}{K.win(560, 330, 640, 520, 'tw')}{r.legs}{r.body}{r.near}{streak(r)}
          {wrongCell(c[0], c[1], 118, Math.sin(shot_s * 3) * 10)}
          {[p.ink, '#bcd3df'].map((col, i) => <path key={col} d={`M${c[0] - 30} ${c[1] + 420} L${c[0] - 112 - 30 * sq} ${c[1] + 150} L${c[0] - 80 - 18 * sq} ${c[1] + 74} M${c[0] + 20} ${c[1] + 420} L${c[0] + 100 + 28 * sq} ${c[1] + 170} L${c[0] + 76 + 18 * sq} ${c[1] + 78}`} stroke={col} strokeWidth={i ? 17 : 33} strokeLinecap="round" strokeLinejoin="round" fill="none" />)}
          {r.far}{K.bench(1330, {col: WOOD})}</g>
        </g>));
    }
    // ============ s7-a: one cell shrinks to a speck among hundreds
    case 'speck': {
      const s = said('single', 0.35), z = Math.exp(lerp(Math.log(6.4), Math.log(1.12), ease(clamp01((shot_s - 0.12) / 0.94))) - 0.44 * clamp01((shot_s - 0.95) / 1.32));
      const cells = K.scatter(720, 28.5, 0.4, (i) => i === 0 || hash01(i * 9.7 + 2) < 0.4, 14, 25);
      cells[0] = {...cells[0], x: 0, y: 0, r: 27, big: true, seed: 42};
      return svg(
        <g>
          <rect x={-300} y={-300} width={1700} height={2600} fill={mix(p.shade, p.ink, 0.45)} />
          {K.field(540, 800, 520, 'sp', cells.filter((c) => Math.hypot(c.x, c.y) * z < 600), {z, edge: 24})}
          <circle cx={540} cy={800} r={562} fill="none" stroke={mix(p.shade, p.ink, 0.2)} strokeWidth={24} />
          {z < 1.6 && shot_s < 1.5 && <g opacity={clamp01((1.5 - shot_s) / 0.25)} transform={`translate(540 800)`}><circle r={27 * z + 24} fill="none" stroke={p.ink} strokeWidth={9} strokeDasharray="16 11" /></g>}
          {s < -9 && null}
        </g>);
    }
    // ============ s7-b: hundreds sweep into two heaps
    case 'heaps': {
      const m = said('mix', 0.35), d = said('does', 0.7), q = ease(clamp01((m + 0.42) / 0.46)), drop = fall(d + 0.12, 0.14), j = jolt(m) * 10;
      const sm = K.heap(30, 23, 285, false, 2), bg = K.heap(11, 47, 300, true, 9), tilt = lerp(-3, 14, drop) + jolt(d) * 5 + (m > -0.4 && m < 0.1 ? Math.sin(shot_s * 40) * 1.2 : 0);
      const fly = (c: Cell, i: number): Cell => {const g = clamp01(q * 1.4 - hash01(i * 1.3) * 0.4); return {...c, x: lerp((hash01(i * 1.9) - 0.5) * 330, c.x, g), y: lerp(-150 - hash01(i * 3.7) * 380 + Math.min(0.5, shot_s) * 90, c.y, g), rot: (c.rot ?? 0) + g * 200};};
      const pile = (cs: Cell[], o: number) => () => <g>{cs.map((c, i) => K.cell(fly(c, i + o), i))}</g>;
      const b = K.balance(540, 1230, 1.24, tilt, pile(sm, 0), pile(bg, 60), {chain: 230});
      return svg(cam(540, 900, 0.86, 0.9,
        <g transform={`translate(0 ${j})`}>
          {K.lab(1160, 0, {wall: CREAMW, tile: false})}{K.bench(1200, {col: WOOD, drawers: false})}{b.el}{ledge(1640)}{jar(860, 1610, 1.15)}
        </g>));
    }
    // ============ s7-c: SIGNATURE. she sets one red cell in the wrong pan herself. the beam shivers and stays
    case 'set-one': {
      const a = said('wrong', 0.66), low = go(a + 0.95, 0.95), away = go(a + 0.12, 0.35), shv = a > 0 ? Math.exp(-a * 3.2) * Math.sin(a * 34) : 0, tilt = 13 - shv * 4.5;
      const b = K.balance(500, 1190, 1.1, tilt, K.load(95, false, 3, 11), K.load(30, true, 6, 22), {sway: shv * 10});
      const c: Pt = a < 0 ? [lerp(330, b.L[0] + 12, low), lerp(530, b.L[1] - 122, low)] : [b.L[0] + 12, b.L[1] - 122];
      const h: Pt = [lerp(c[0] + 84, 500, away), lerp(c[1] + 34, 800, away)];
      const r = act('so', IBARRA, {hip: [lerp(812, 826, away), 1040], sc: 2.5, turn: -0.5, lean: lerp(-9, -2, away), emotion: a > 0 ? 'surprised' : 'determined', far: h, farOpen: away > 0.3, near: [975, 1180], farBend: 1, nearBend: -1, handK: 1.1});
      return svg(cam(480, 800, 1.0, 1.07,
        <g>
          {K.lab(1130, 0, {wall: MINT})}{K.win(-60, 410, 540, 380, 'so')}{r.legs}{r.body}{streak(r)}{r.near}{mark(500, 1190, 1.1, 13)}
          {K.bench(1160, {col: WOOD, drawers: false})}{b.el}
          {K.cell({x: c[0], y: c[1], r: 46, big: true, ring: null, seed: 17, rot: 12}, 'one')}
          {r.far}
          {ledge(1640)}<g transform="translate(880 1600)">{K.clicker(0, 0, 1.3, 0, 3, 14)}</g>
        </g>));
    }
    // ============ s7-d: between the chains, the shiver dies and she grins
    case 'holds': {
      const h = said('holds', 0.5), d = Math.exp(-shot_s * 3.2) * Math.sin(shot_s * 30) * (h > -0.05 ? 0 : 1), grin = h > -0.5, nod = jolt(h) * 9;
      const b = K.balance(520, 1240, 1.12, 13 + d * 4, K.load(95, false, 3, 11), K.load(30, true, 6, 22), {sway: d * 12});
      const r = act('ho', IBARRA, {hip: [850, 1068 + nod + go(h + 0.06, 0.2) * 20], sc: 2.95, turn: grin ? -0.22 : -0.4, lean: grin ? -4 : -9, emotion: h > -0.12 ? 'excited' : grin ? 'happy' : 'surprised', near: [985, 1230], far: [672, 1215], farBend: -1});
      return svg(cam(480, 800, 0.92, 0.92,
        <g transform={`translate(480 800) scale(${1 + 0.085 * go(h, 0.6)}) translate(-480 -800)`}>
          {K.lab(1180, 0, {wall: MINT})}{K.win(-60, 400, 540, 400, 'ho')}{r.far}{r.legs}{r.body}{streak(r)}{r.near}{mark(520, 1240, 1.12, 13)}{K.bench(1210, {col: WOOD, drawers: false})}{b.el}
          {K.cell({x: b.L[0] + 10, y: b.L[1] - 124, r: 46, big: true, ring: null, seed: 17, rot: 12}, 'one')}
          {ledge(1640)}<g transform="translate(850 1600)">{K.clicker(0, 0, 1.3, 0, 3, 14)}</g>
        </g>));
    }
    // ============ s8-a: the rack comes at us, one row filled
    case 'rack': {
      const n = said('testing', 0.45), q = fall(shot_s, 0.85), j = jolt(n) * 9, y = lerp(760, 900, q), s = lerp(0.8, 1.0, q);
      const r = act('ra', IBARRA, {hip: [540, 950 + (y - 900) * 0.9 + j], sc: 1.8, turn: 0.1, front: true, lean: 0, emotion: 'surprised', near: [540 - 292 * s, y - 142 * s + j], far: [540 + 292 * s, y - 142 * s + j], nearBend: 1, farBend: -1, armK: 0.77});
      return svg(cam(540, 820, 1.0, 1.05,
        <g>
          {K.lab(1080, 4, {wall: LILAC})}{K.map(728, 330, 0.72, 2)}{r.legs}{r.body}{streak(r, true)}
          {K.bench(1000, {depth: 330, col: IVORY})}
          <g transform={`translate(540 ${y + j}) scale(${s})`}>
            <path d="M-350 -150 L350 -150 L450 250 L-450 250 Z" fill={p.ground} {...st(12)} /><path d="M-450 250 L450 250 L450 330 L-450 330 Z" fill={K.sh(p.ground, 0.4)} {...st(12)} />
            {[0, 1, 2, 3].map((row) => {const yy = -104 + row * 96, w = 330 + row * 25; return <g key={row}>{Array.from({length: 7}).map((_, i) => {const x = -w * 0.86 + (i * w * 1.72) / 6; return <g key={i}><path d={`M${x - 36} ${yy + 26} L${x + 36} ${yy + 26}`} stroke={mix(p.ground, p.ink, 0.72)} strokeWidth={17} strokeLinecap="round" />{row === 0 && <g><rect x={x - 32} y={yy - 78 + (n > 0 ? jolt(n - i * 0.02) * 6 : 0)} width={64} height={104} fill={mix(p.sky, '#ffffff', 0.78)} {...st(7)} /><rect x={x - 32} y={yy - 78} width={64} height={28} fill={p.paper} stroke={p.ink} strokeWidth={5} />{[[-11, -20, 1], [9, -26, 0], [2, -8, 0], [14, -10, (i + 1) % 2], [-12, -4, 0]].map(([dx, dy, h], k) => <circle key={k} cx={x + dx} cy={yy + dy} r={6} fill={h ? mix(p.accent, p.paper, 0.15) : p.shade} />)}</g>}</g>;})}</g>;})}
          </g>
          {r.near}{r.far}
        </g>));
    }
    // ============ s8-b: empty slots march away, each with a blank tape waiting
    case 'slots': {
      const mu = said('multiple', 0.05), ins = said('institutions', 0.25), mo = said('more', 0.56), slam = fall(mo + 0.36, 0.36), hit = jolt(mo) * 16;
      const hues = [p.accent2, '#7b5bb0', '#3f9d6b', '#e07aa0', p.accent];
      const tag = (x: number, y: number, k: number, icon: React.ReactNode, i: number) => <g key={i} transform={`translate(${x} ${y})`}><path d="M-118 0 L118 0" stroke={mix(p.ground, p.ink, 0.75)} strokeWidth={48} strokeLinecap="round" /><path d="M-110 -8 L110 -8" stroke={p.ink} strokeWidth={18} strokeLinecap="round" />{k > 0 && <g transform={`translate(0 ${20 - (1 - k) * 160}) rotate(${(hash01(i * 3) - 0.5) * 9})`}><path d="M-104 -150 L102 -156 L108 22 L-100 28 Z" fill={p.paper} {...st(10)} />{icon}</g>}</g>;
      const hall = (v: number) => <g stroke={p.ink} strokeWidth={7} strokeLinejoin="round">{v === 0 && <g><path d="M-66 0 L-66 -70 L66 -70 L66 0 Z" fill={p.sky} /><path d="M-78 -70 L0 -122 L78 -70 Z" fill={p.shade} />{[-40, -6, 28].map((q) => <path key={q} d={`M${q} -6 L${q} -62 L${q + 14} -62 L${q + 14} -6 Z`} fill={p.paper} />)}</g>}{v === 1 && <g><path d="M-50 0 L-50 -122 L18 -122 L18 0 Z" fill={p.shade} /><path d="M18 0 L18 -78 L70 -78 L70 0 Z" fill={p.sky} />{[-34, -4].map((q) => [-104, -70, -36].map((r) => <rect key={`${q}${r}`} x={q} y={r} width={14} height={16} fill={p.paper} strokeWidth={4} />))}</g>}{v === 2 && <g><path d="M-72 0 L-72 -62 L72 -62 L72 0 Z" fill={p.ground} /><path d="M-34 -62 A34 48 0 0 1 34 -62 Z" fill={p.accent2} /><path d="M0 -108 L0 -132" /><path d="M-14 0 L-14 -40 L14 -40 L14 0 Z" fill={p.paper} /></g>}</g>;
      const ill = (v: number) => <g>{[[-42, -64, 34], [30, -92, 28], [36, -28, 32]].map(([x, y, r], n) => <g key={n} transform={`translate(${x} ${y}) rotate(${n * 50 + v * 30})`}><path d={K.blob(r, v * 5 + n, 0.14 + v * 0.05)} fill={hues[v % 5]} {...st(6)} /><circle r={r * 0.42} fill={mix(hues[v % 5], p.ink, 0.45)} /></g>)}</g>;
      const cols = [220, 540, 860];
      return svg(cam(540, 800, 1.0, 1.05,
        <g transform={`translate(0 ${hit})`}>
          {K.lab(560, 0, {wall: LILAC})}{K.bench(420, {depth: 720})}
          <path d="M60 470 L1020 470 L1090 1010 L-10 1010 Z" fill={p.ground} {...st(12)} /><path d="M-10 1010 L1090 1010 L1090 1080 L-10 1080 Z" fill={K.sh(p.ground, 0.4)} {...st(12)} />
          {cols.map((x, i) => tag(x, 700, pop((i === 0 ? mu : ins + 0.3 - i * 0.16) + 0.08, 0.26), hall(i), i))}
          {cols.map((x, i) => tag(540 + (x - 540) * 1.1, 940, 0, null, i + 10))}
          <g transform={`translate(${lerp(1500, 0, slam)} 0)`}><path d="M-60 1120 L1140 1120 L1250 1920 L-170 1920 Z" fill={mix(p.ground, p.accent2, 0.3)} {...st(13)} /><path d="M-170 1920 L1250 1920 L1250 2100 L-170 2100 Z" fill={K.sh(p.ground, 0.4)} {...st(12)} />
            {[0, 1, 2, 3].map((i) => tag(120 + i * 280, 1440, 1, ill(i), i + 20))}{[0, 1, 2, 3].map((i) => tag(100 + i * 294, 1750, pop(mo + 0.1 - i * 0.05, 0.26), ill(i + 1), i + 30))}</g>
        </g>));
    }
    // ============ s9-a: the pans are tipped out and level, then the chin lands
    default: {
      const e = shot_s, tip = 0, lev = 1, dg = said('dog', 0.5), chin = go(dg + 0.34, 0.34), land = jolt(dg) * 9, wag = Math.sin(t * 16) * go(dg, 0.2);
      const tilt = (1 - lev) + (time_s < 48.05 ? Math.sin((48.05 - time_s) * 13 + 1.57) * (2 + 1.6 * clamp01((48.05 - time_s) / 0.6)) : 0), happy = dg > 0;
      const b = K.balance(810, 905, 0.6, tilt, () => null, () => null, {tipL: -tip});
      const pet = go(dg + 0.52, 0.3), rest = go(dg - 0.02, 0.18);
      const r = act('ch', IBARRA, {hip: [300, 1030], sc: 1.8, turn: 0.62, lean: happy ? 8 : 3, emotion: happy ? 'excited' : 'happy', near: [400, 1072], far: [lerp(520, 574, pet), lerp(1050, 836, pet) + 76 * rest + land], nearOpen: true, farOpen: true, feet: [[450, 1345], [400, 1330]], knees: [-1, -1]});
      const words = ['Would you trust', 'it with your dog?'];
      const hx = lerp(690, 500, chin), hy = lerp(870, 990, chin) + land;
      return svg(cam(440, 900, 0.92, 0.95,
        <g transform="translate(0 -52)">
          {K.lab(1160, 0)}{K.win(-120, 560, 330, 340, 'ch', 0)}
          <path d="M520 905 L1300 905 L1300 955 L520 955 Z" fill="#fbf4e2" {...st(9)} /><path d="M540 955 L1300 955 L1300 1330 L540 1330 Z" fill={p.shade} {...st(9)} /><rect x={580} y={1000} width={250} height={290} rx={8} fill={mix(p.shade, p.sky, 0.18)} {...st(8)} />
          {b.el}
          {K.shadow(360, 1372, 220)}<path d="M150 1110 L450 1096 L450 1146 L150 1160 Z" fill={p.ground} {...st(10)} />{[p.ink, p.ground].map((c, i) => <path key={c} d="M196 1156 L168 1366 M410 1146 L440 1366" stroke={c} strokeWidth={i ? 20 : 38} strokeLinecap="round" />)}
          {r.legs}{r.body}{streak(r)}{r.near}
          {/* the dog, sitting, chin to her knee */}
          {K.shadow(840, 1392, 190)}<g transform="translate(-60 0)">{K.limb(`M990 1350 Q1080 1330 ${1060 + wag * 34} 1200 Q${1050 + wag * 60} 1140 ${1020 + wag * 80} 1110`, '#d99a5b', 34)}
          <path d={`M790 1390 Q750 1160 ${hx + 120} ${hy + 50} L${hx + 210} ${hy} Q960 1010 1010 1180 Q1050 1320 1000 1390 Z`} fill="#d99a5b" {...st(11)} /><path d={`M790 1240 Q760 1110 ${hx + 120} ${hy + 76} Q850 1060 850 1220 Z`} fill={mix(p.paper, '#ffffff', 0.4)} {...st(7)} />{K.limb('M836 1200 L826 1370 L796 1376', '#d99a5b', 40)}{K.limb('M910 1210 L908 1378 L876 1382', '#d99a5b', 42)}</g>
          {K.dogHead(hx + 110, hy, 1.2, lerp(-4, 4, chin), -1, {closed: dg > 0.35, brow: 0.8, ear: land * 0.05})}
          {r.far}{bowl(250, 1680)}
        </g>, 0, 0, <g>{words.map((w, i) => <g key={w} opacity={clamp01((e - i * 0.12 + 0.05) / 0.08)} transform={`translate(0 ${(1 - pop(e - i * 0.12 + 0.05, 0.3)) * 14})`}><Txt P={P} x={540} y={366 + i * 90} size={82} weight={800} fill={p.ink}>{w}</Txt></g>)}</g>));
    }
  }
};
