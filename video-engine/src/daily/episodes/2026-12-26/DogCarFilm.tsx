import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {FilmRenderProps} from '../../../modern/types';
import {HAIR_V3, SKIN_V3, personFromSpec} from '../../../look3/FigureV3';
import {Txt, clamp01, ease, hash01, jolt, lerp, mix, pop, rgba, usePaint} from '../2026-12-07/parts';
import {makeAct, type Pt} from './acting';
import {COATS, makeKit} from './kit';

/**
 * dog-car-1226 (filed December 26th, 2026): "The dog under the car". San Antonio's loose dog survey puts phones with a
 * dog detector on car windows. Every shot is a coded drawing in look v3 under a cool overcast sky. The lead is THE WINDOW
 * PHONE. It has no face. Teal is what the phone finds (its square, the edge round a found dog) and nothing else. Marigold is
 * belonging (the edge round dogs that appeared to have owners, then the gate latch) and is held back to s7-b. Hollow dogs are
 * the estimate, solid dogs were seen. The dog under the pickup is never given an owner. People are role ids, no likenesses.
 * BANDS: hook y 190 to 595 to 3 s, chips top left (y 250 to 400), captions y 1050 to 1250. The action sits between.
 */
const RIDER = personFromSpec('rider-arredondo', {skin: SKIN_V3[3], hair: 'bun', hairColor: HAIR_V3[0], hat: 'none', top: 'polo', shirt: '#7f98b0', pants: '#4a4b50', trim: '#5b7393',
  face: {head: 'oval', jaw: 'soft', age: 'smile', glasses: 'rect', facialHair: 'none', brows: 'thick', hairline: 'low'}, body: {build: 'average', posture: 'upright', height: 0.98, shoulders: 'average'}});
const MCGEE = personFromSpec('volunteer-mcgee', {skin: SKIN_V3[0], hair: 'short', hairColor: HAIR_V3[6], hat: 'none', top: 'snap', shirt: '#8a9a7b', pants: '#3f4a5e', trim: '#e8e4da',
  face: {head: 'round', jaw: 'soft', age: 'wrinkles', glasses: 'round', facialHair: 'none', brows: 'thin', hairline: 'low'}, body: {build: 'broad', posture: 'upright', height: 0.95, shoulders: 'average'}});
const ZUNIGA = personFromSpec('neighbor-zuniga', {skin: SKIN_V3[4], hair: 'short', hairColor: HAIR_V3[6], hat: 'none', top: 'jacket', shirt: '#565d66', pants: '#6b5b45', trim: '#cfd6d8',
  face: {head: 'square', jaw: 'strong', age: 'wrinkles', glasses: 'none', facialHair: 'none', brows: 'thick', hairline: 'low'}, body: {build: 'broad', posture: 'upright', height: 0.99, shoulders: 'wide'}});
const OKAFOR = personFromSpec('spotter-okafor', {skin: SKIN_V3[7], hair: 'buzz', hairColor: HAIR_V3[0], hat: 'none', top: 'tee', shirt: '#8d4a42', pants: '#8c7f68', trim: '#e8e4da',
  face: {head: 'long', jaw: 'defined', age: 'none', glasses: 'none', facialHair: 'none', brows: 'straight', hairline: 'low'}, body: {build: 'slim', posture: 'upright', height: 1.04, shoulders: 'average'}});
const GAINES = personFromSpec('reviewer-gaines', {skin: SKIN_V3[6], hair: 'short', hairColor: HAIR_V3[0], hat: 'none', top: 'snap', shirt: '#e2dccb', pants: '#3f4a5e', trim: '#8a8d8c',
  face: {head: 'oval', jaw: 'defined', age: 'none', glasses: 'none', facialHair: 'goatee', brows: 'straight', hairline: 'low'}, body: {build: 'slim', posture: 'upright', height: 1.0, shoulders: 'average'}});

const svg = (children: React.ReactNode) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);
/** the small brown dog who goes home */
const BROWN = '#8a5f45';

export const DogCarFilm: React.FC<FilmRenderProps> = ({board, shot, time_s, shot_s}) => {
  const frame = useCurrentFrame();
  const P = usePaint();
  const p = P.p, t = time_s;
  const act = makeAct(frame, p);
  const K = makeKit(p, t);
  const spoken = ((board as unknown as {words?: {word: string; start: number}[]}).words ?? []);
  const said = (word: string, fallback: number) => {
    const hit = spoken.find((q) => q.start >= shot.start_s - 0.25 && q.start <= shot.start_s + shot.duration_s + 0.25 && q.word.toLowerCase().replace(/[^a-z0-9']/g, '').startsWith(word));
    return hit ? time_s - hit.start : shot_s - fallback * shot.duration_s;
  };
  const u = clamp01(shot_s / Math.max(0.5, shot.duration_s));
  const cam = (cx: number, cy: number, z0: number, z1: number, children: React.ReactNode, dx = 0, dy = 0) => (
    <g transform={`translate(${cx + dx * ease(u)} ${cy + dy * ease(u)}) scale(${lerp(z0, z1, ease(u))}) translate(${-cx} ${-cy})`}>{children}</g>
  );
  const wood = mix('#a88a6a', p.shade, 0.25), steel = mix('#a9b0b4', p.shade, 0.2), black = mix(p.ink, '#000000', 0.35), cabin = mix(p.ink, p.shade, 0.3), cabinLt = mix(p.ink, p.shade, 0.52);
  const st = {stroke: p.ink, strokeWidth: 6, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const};
  const ticks = (x: number, y: number, r: number, on: number, col = p.ink, n = 7) => on > 0 && on < 1 && (
    <g stroke={col} strokeWidth={9} strokeLinecap="round">{Array.from({length: n}).map((_, i) => {const a = (i / n) * Math.PI * 2 + 0.3; return <path key={i} d={`M${x + Math.cos(a) * r * (1 + on * 0.3)} ${y + Math.sin(a) * r * (1 + on * 0.3)} L${x + Math.cos(a) * r * (1.18 + on * 0.5)} ${y + Math.sin(a) * r * (1.18 + on * 0.5)}`} />;})}</g>
  );

  /** the picture the phone took: a dog in the black under the pickup. ear 0 to 1. Drawn in a 900 by 700 space */
  const underClip = (ear: number, detail: number) => {
    const c = mix(black, COATS[0], 0.2 + detail * 0.3), c2 = mix(black, COATS[0], 0.12 + detail * 0.2);
    return (
      <g>
        <rect x={-200} y={-200} width={1300} height={1900} fill={p.ground} />
        <rect x={-200} y={-200} width={1300} height={350} fill={mix('#7a3b3b', p.shade, 0.25)} /><rect x={-200} y={118} width={1300} height={44} fill={steel} stroke={p.ink} strokeWidth={6} />
        <path d="M-200 160 L1100 160 L1100 560 Q440 640 -200 550 Z" fill={black} />
        <g transform="translate(-40 340)"><circle r={250} fill={mix(p.ink, p.shade, 0.12)} stroke={p.ink} strokeWidth={14} /><circle r={130} fill={mix(steel, p.shade, 0.4)} stroke={p.ink} strokeWidth={9} /></g>
        {/* a lying dog, hardly lighter than the dark */}
        <path d="M300 520 Q290 420 400 404 Q520 380 600 420 Q640 350 716 366 Q770 376 776 430 Q800 452 776 474 Q740 486 706 480 Q690 520 640 528 L320 534 Z" fill={c} />
        <path d={`M640 392 Q${622 - ear * 6} ${380 - ear * 80} ${606 + ear * 18} ${396 - ear * 100} Q${650 + ear * 16} ${372 - ear * 70} ${690} 372 Z`} fill={ear > 0.05 ? mix(c, COATS[0], 0.5) : c} stroke={ear > 0.05 ? p.ink : 'none'} strokeWidth={5} />
        <path d="M712 380 Q738 368 748 392 L730 410 Z" fill={c2} />
        <g fill={p.paper} opacity={0.35 + ear * 0.65}><ellipse cx={724} cy={424} rx={7} ry={6} /></g><ellipse cx={782} cy={456} rx={9} ry={7} fill={mix(black, p.paper, 0.25)} />
        <path d="M-200 700 Q300 664 1100 716" stroke={mix(p.ground, p.ink, 0.25)} strokeWidth={8} fill="none" /><path d="M120 860 l60 40 l-10 60 l70 50" stroke={mix(p.ground, p.ink, 0.3)} strokeWidth={6} fill="none" />
        {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${60 + i * 160} ${760 + hash01(i) * 500} q60 -14 130 4`} stroke={mix(p.ground, i % 2 ? p.paper : p.ink, 0.2)} strokeWidth={7} fill="none" strokeLinecap="round" />)}
      </g>
    );
  };
  /** the car window from inside: the opening is y 330 to 1050, a dark sill and door below */
  const doorInside = (openL = -80, openR = 1160) => (
    <g>
      <path d={`M-700 -600 L1800 -600 L1800 2600 L-700 2600 Z M${openL} 1066 L${openR} 1080 L${openR - 70} 330 Q${openR - 90} 286 ${openR - 180} 284 L${openL + 170} 284 Q${openL + 90} 286 ${openL + 70} 330 Z`} fill={cabin} fillRule="evenodd" />
      <path d={`M${openL} 1066 L${openR} 1080 L${openR - 70} 330 Q${openR - 90} 286 ${openR - 180} 284 L${openL + 170} 284 Q${openL + 90} 286 ${openL + 70} 330 Z`} fill="none" stroke={p.ink} strokeWidth={16} />
      <path d="M-700 1072 L1800 1086 L1800 1140 L-700 1126 Z" fill={cabinLt} stroke={p.ink} strokeWidth={6} />
      <path d="M-100 1330 Q500 1290 1200 1336 L1200 1450 Q520 1410 -100 1446 Z" fill={cabinLt} stroke={p.ink} strokeWidth={6} /><path d="M700 1368 l190 6" stroke={p.ink} strokeWidth={30} strokeLinecap="round" /><path d="M700 1366 l190 6" stroke={steel} strokeWidth={16} strokeLinecap="round" />
      <circle cx={210} cy={1650} r={150} fill={mix(cabin, p.ink, 0.35)} stroke={p.ink} strokeWidth={8} />{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${110} ${1586 + i * 32} l200 0`} stroke={cabinLt} strokeWidth={6} />)}
      <path d="M560 1560 Q820 1530 1130 1566 L1120 1800 Q820 1770 570 1800 Z" fill={mix(cabin, p.ink, 0.35)} stroke={p.ink} strokeWidth={8} />
    </g>
  );
  /** the phone's clamp, on a window edge */
  const clamp = (x: number, y: number, s: number, k: number) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-60 0 L60 0 L52 46 L-52 46 Z" fill={steel} {...st} /><rect x={-18} y={40} width={36} height={56} fill={mix(steel, p.ink, 0.35)} {...st} /><g transform={`translate(0 108) scale(1 ${1}) rotate(${k * 170})`}><path d="M-46 -12 L46 -12 L46 12 L-46 12 Z" fill={mix(p.ink, p.shade, 0.4)} {...st} /><circle r={16} fill={steel} {...st} /></g></g>
  );
  /** the big window phone the mechanism happens on, with the street sliding behind the glass */
  const device = (screen: React.ReactNode, id: string, w = 620, h = 690, y = 760) => (
    <g>
      {K.sky(700, 3)}{K.row(760, 0.9, 5, t * 260)}{K.road(760, 800, 850, t * 330)}
      <rect x={-600} y={-500} width={2280} height={2900} fill={rgba(p.paper, 0.32)} />
      <path d="M-120 330 L330 -60 M820 1000 L1200 640" stroke={p.paper} strokeWidth={34} opacity={0.45} />
      <path d="M-700 1192 L1800 1206 L1800 2600 L-700 2600 Z" fill={cabin} stroke={p.ink} strokeWidth={14} /><path d="M-700 1192 L1800 1206 L1800 1262 L-700 1248 Z" fill={cabinLt} stroke={p.ink} strokeWidth={6} />
      <path d="M-100 1480 Q500 1440 1200 1486 L1200 1600 Q520 1560 -100 1596 Z" fill={cabinLt} stroke={p.ink} strokeWidth={6} /><path d="M200 1518 l190 -6" stroke={p.ink} strokeWidth={30} strokeLinecap="round" /><path d="M200 1516 l190 -6" stroke={steel} strokeWidth={16} strokeLinecap="round" />
      {K.phone(540, y, w, h, 0, id, screen, 24)}{clamp(540, y + h / 2 - 8, 1.5, 1)}
    </g>
  );
  /** a street picture for a clip, 0..w by 0..h, with whatever is in it */
  const scene = (w: number, h: number, seed: number, what: React.ReactNode) => (
    <g><g transform={`scale(${h / 620})`}><g transform={`translate(${-60 - hash01(seed) * 300} -330)`}>{K.sky(620, seed)}{K.row(690, 0.72, seed, 0)}{K.road(690, 740, 780)}</g></g>{what}</g>
  );
  /** a framed clip card */
  const clip = (x: number, y: number, w: number, h: number, rot: number, id: string, inner: React.ReactNode, edge: string | null = null, k = 1) => (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-w / 2 + 12} y={-h / 2 + 16} width={w} height={h} fill={rgba(p.ink, 0.28)} />
      {edge && <rect x={-w / 2 - 16 * k} y={-h / 2 - 16 * k} width={w + 32 * k} height={h + 32 * k} rx={8} fill={edge} stroke={p.ink} strokeWidth={6} />}
      <clipPath id={`dc-clip-${id}`}><rect x={-w / 2} y={-h / 2} width={w} height={h} /></clipPath>
      <g clipPath={`url(#dc-clip-${id})`}><g transform={`translate(${-w / 2} ${-h / 2})`}>{inner}</g></g>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="none" stroke={p.ink} strokeWidth={7} />
    </g>
  );
  /** the dog shape the machine draws. wob 1 is a wobbly guess, 0 is clean */
  const outline = (x: number, y: number, s: number, wob: number, col: string, lw = 14) => {
    const base: Pt[] = [[-150, -60], [-168, -150], [-120, -128], [-60, -132], [30, -136], [66, -190], [80, -240], [104, -200], [150, -184], [196, -160], [186, -136], [120, -128], [104, -70], [104, 60], [78, 60], [64, -20], [-20, -22], [-70, -36], [-84, 60], [-110, 60], [-116, -10]];
    const q = base.map(([a, b], i) => [a + (hash01(i * 3.7 + Math.floor(t * 9)) - 0.5) * 130 * wob, b + (hash01(i * 7.1 + Math.floor(t * 9)) - 0.5) * 120 * wob]);
    const d = 'M' + q.map((v) => v.map((n) => n.toFixed(1)).join(' ')).join(' L') + ' Z';
    return <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" strokeLinejoin="round"><path d={d} stroke={p.ink} strokeWidth={lw + 10} /><path d={d} stroke={col} strokeWidth={lw} /></g>;
  };
  /** the crowd of a hundred, back rows first, everyone at curb height */
  const CROWD = React.useMemo(() => {
    const list: {x: number; y: number; s: number; i: number; row: number; col: string}[] = [];
    const rows = [15, 14, 13, 13, 12, 11, 9, 7, 5, 1];
    let i = 0;
    rows.forEach((n, r) => {
      const y = [540, 568, 602, 642, 690, 748, 822, 916, 1034, 1850][r], s = [0.22, 0.26, 0.3, 0.36, 0.43, 0.52, 0.64, 0.8, 0.98, 1.86][r];
      for (let k = 0; k < n; k++, i++) list.push({x: r === 9 ? 560 : 540 + ((k + 0.5) / n - 0.5) * (1120 + r * 34) + (r % 2 ? 18 : -18) + (hash01(i * 3.3) - 0.5) * 24, y: y + (hash01(i * 7.7) - 0.5) * 16, s: s * (0.92 + hash01(i * 1.9) * 0.16), i, row: r, col: COATS[Math.floor(hash01(i * 5.7) * COATS.length)]});
    });
    list[list.length - 1].col = BROWN;
    return list;
  }, []);
  const PLAIN = [6, 22, 47, 63, 75, 84, 92];

  switch (shot.view) {
    // ============ s1-a: from the back seat she taps the glass at a porch while a tail lies in plain sight under a pickup
    case 'window': {
      const m = said('missed', 0.6), tap = clamp01((m + 0.16) / 0.16), hit = jolt(m) * 10, flick = Math.sin(shot_s * 7) * 0.9;
      const r = act('window', RIDER, {hip: [500, 1212], sc: 1.62, turn: -0.42, lean: -8 - tap * 3, emotion: 'determined', near: [lerp(280, 188, tap) + hit, lerp(1000, 912, tap)], far: [610, 1130], nearBend: -1, farBend: -1});
      return svg(cam(700, 900, 1.0, 1.05,
        <g>
          {K.sky(560, 1)}{K.tree(980, 640, 0.9, true)}{K.house(20, 800, 1.6, 0, 3)}{K.road(800, 850, 900)}
          {K.pickup(880, 976, 0.92, 1, K.tail(50, -8, 1.15, 1, flick))}
          {doorInside()}
          {r.body}{r.near}{r.far}
          {tap > 0.9 && m < 0.45 && ticks(r.n[0] - 40, r.n[1] - 6, 44, clamp01(m / 0.4), p.paper, 6)}
          {/* the back of her seat, between us and her */}
          <path d="M330 1190 Q340 1130 420 1126 L640 1130 Q716 1140 720 1200 L770 2000 L280 2000 Z" fill={cabinLt} stroke={p.ink} strokeWidth={9} /><path d="M380 1210 Q520 1180 670 1212 L704 1980 M380 1210 L346 1980" fill="none" stroke={cabin} strokeWidth={9} />
        </g>));
    }
    // ============ s1-b: bumper height. The tail whips back in and leaves only black
    case 'tail': {
      const s = said('under', 0.15), out = 1 - ease(clamp01((s - 0.12) / 0.2)), flick = Math.sin(shot_s * 11), leaf = clamp01((s - 0.1) / 0.6);
      return svg(cam(560, 850, 1.04, 1.12,
        <g>
          <rect x={-600} y={-500} width={2280} height={1100} fill={mix('#7a3b3b', p.shade, 0.25)} /><path d="M-600 420 L1680 420" stroke={mix('#7a3b3b', p.ink, 0.5)} strokeWidth={10} />
          <rect x={-600} y={596} width={2280} height={110} rx={30} fill={steel} stroke={p.ink} strokeWidth={10} /><path d="M-600 624 L1680 624" stroke={p.paper} strokeWidth={14} opacity={0.7} />
          <rect x={-600} y={704} width={2280} height={2000} fill={p.ground} />
          <path d="M-600 704 L1680 704 L1680 980 Q620 1040 -600 976 Z" fill={black} />
          {K.wheel(120, 800, 236)}
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <path key={i} d={`M${-80 + i * 150 + hash01(i) * 60} ${1060 + hash01(i * 2.7) * 800} q70 -16 150 6`} stroke={mix(p.ground, i % 2 ? p.paper : p.ink, 0.22)} strokeWidth={9} fill="none" strokeLinecap="round" />)}
          <path d="M-100 1420 Q400 1380 1200 1450" stroke={mix(p.ground, p.ink, 0.35)} strokeWidth={10} fill="none" />
          {K.tail(760, 950, 1.75, out, flick)}
          <g transform={`translate(${lerp(420, 210, leaf)} ${lerp(1010, 1000, leaf) - Math.sin(leaf * Math.PI) * 90}) rotate(${leaf * 320})`}><path d="M-34 0 Q0 -26 36 0 Q0 24 -34 0 Z" fill={mix('#7d6a48', p.shade, 0.2)} stroke={p.ink} strokeWidth={5} /><path d="M-48 2 L30 0" stroke={p.ink} strokeWidth={4} /></g>
          {s > 0.14 && s < 0.5 && <g stroke={p.paper} strokeWidth={9} strokeLinecap="round"><path d="M470 930 l130 -10 M500 966 l110 -4 M450 892 l100 -12" opacity={1 - clamp01((s - 0.14) / 0.36)} /></g>}
          {K.fore(3, 'right')}
        </g>));
    }
    // ============ s1-c: the square hunts, snaps shut, and an ear pops up inside it
    case 'snap': {
      const s = said('ai', 0.42), q = said("didn't", 0.72), shut = ease(clamp01((s + 0.12) / 0.14)), hunt = clamp01((shot_s) / 0.42);
      const hx = lerp(lerp(230, 640, ease(hunt)) + Math.sin(shot_s * 13) * 40, 548, shut), hy = lerp(400 + Math.sin(shot_s * 9) * 60, 446, shut), ear = pop(q + 0.06, 0.24);
      const z = lerp(1.0, 1.1, ease(clamp01((s + 0.1) / 0.5)));
      return svg(
        <g>
          <rect x={-600} y={-500} width={2280} height={3000} fill={mix(p.sky, p.shade, 0.25)} />{K.row(760, 1.5, 9, t * 60, false)}<rect x={-600} y={-500} width={2280} height={3000} fill={rgba(p.paper, 0.3)} />
          <g transform={`translate(560 840) scale(${z}) translate(-560 -840)`}>
            {K.phone(540, 1010, 980, 1500, 0, 'snap', <g transform="translate(18 130)">{underClip(ear, clamp01(s / 0.3))}{K.square(hx, hy, lerp(300, 560, shut), lerp(260, 330, shut) * (1 + jolt(s) * 0.05), shut, 20)}</g>, 34)}
            {ticks(586, 840, 330, clamp01(s / 0.35), p.paper, 10)}
          </g>
          <g transform="translate(540 1740)">{clamp(0, 0, 2.4, 1)}</g>
        </g>);
    }
    // ============ s1-d: the clip on a laptop at a city desk, and a uniformed sleeve taps the ear
    case 'desk': {
      const s = said('animal', 0.47), go = ease(clamp01((s + 0.55) / 0.42)), press = clamp01((s + 0.08) / 0.08) * (1 - clamp01((s - 0.16) / 0.2)), again = clamp01((s - 0.42) / 0.1) * (1 - clamp01((s - 0.56) / 0.16));
      const tip: Pt = [lerp(960, 612, go) + (press + again) * -8, lerp(1010, 700, go) + (press + again) * 14];
      return svg(cam(600, 740, 1.02, 1.12,
        <g>
          <rect x={-600} y={-500} width={2280} height={1700} fill={mix(p.sky, p.shade, 0.22)} />
          <rect x={690} y={260} width={330} height={300} fill={p.sky} {...st} /><clipPath id="dc-offwin"><rect x={690} y={260} width={330} height={300} /></clipPath><g clipPath="url(#dc-offwin)"><g transform="translate(600 20) scale(0.6)">{K.sky(760, 4)}{K.row(860, 0.8, 11, 0)}</g></g><path d="M855 260 l0 300 M690 410 l330 0" stroke={p.ink} strokeWidth={9} /><rect x={690} y={260} width={330} height={300} fill="none" {...st} strokeWidth={10} />
          <rect x={-90} y={470} width={230} height={560} fill={mix(steel, p.shade, 0.35)} {...st} />{[500, 640, 780].map((y) => <g key={y}><rect x={-60} y={y} width={176} height={120} fill={mix(steel, p.shade, 0.2)} {...st} strokeWidth={5} /><path d={`M6 ${y + 46} l54 0`} stroke={p.ink} strokeWidth={12} strokeLinecap="round" /></g>)}
          {/* the laptop */}
          <path d="M228 482 L846 482 L858 922 L216 922 Z" fill={mix(p.ink, p.shade, 0.2)} {...st} strokeWidth={8} />
          <clipPath id="dc-lap"><rect x={250} y={506} width={574} height={392} /></clipPath><g clipPath="url(#dc-lap)"><g transform="translate(206 420) scale(0.66)">{underClip(1, 1)}{K.square(548, 446, 560, 330, 1, 20)}</g></g><rect x={250} y={506} width={574} height={392} fill="none" stroke={p.ink} strokeWidth={6} />
          <rect x={-600} y={990} width={2280} height={1500} fill={wood} stroke={p.ink} strokeWidth={8} /><path d="M-600 1300 L1680 1310 M-600 1560 L1680 1548" stroke={mix(wood, p.ink, 0.25)} strokeWidth={6} />
          <path d="M176 926 L896 926 L960 1026 L112 1026 Z" fill={mix(steel, p.shade, 0.2)} {...st} strokeWidth={8} /><path d="M236 944 L836 944 L864 990 L208 990 Z" fill={mix(p.ink, p.shade, 0.35)} />{[0, 1, 2].map((i) => <path key={i} d={`M${226 - i * 6} ${954 + i * 13} L${846 + i * 6} ${954 + i * 13}`} stroke={steel} strokeWidth={3} strokeDasharray="26 7" />)}
          {/* a dog's collar and its tag, waiting on the desk */}
          <g transform="translate(330 1400) rotate(-6)"><ellipse cx={0} cy={10} rx={196} ry={74} fill="none" stroke={p.ink} strokeWidth={46} /><ellipse cx={0} cy={10} rx={196} ry={74} fill="none" stroke={mix('#9c5548', p.shade, 0.15)} strokeWidth={32} /><rect x={-150} y={36} width={74} height={62} rx={8} fill={steel} {...st} /><circle cx={40} cy={122} r={34} fill={mix(steel, p.paper, 0.3)} {...st} /><circle cx={40} cy={102} r={7} fill={p.ink} /></g>
          {K.mug(860, 1420, 3.0)}
          {ticks(tip[0], tip[1], 60, clamp01((s) / 0.3), p.paper, 8)}
          {K.hand(tip[0] + 214, tip[1] + 136, 212, 1.28, SKIN_V3[5], mix('#a39a78', p.shade, 0.2), 'point', -1)}
        </g>));
    }
    // ============ s2-a: he sips on his step and looks straight through the hollow dogs at his shins
    case 'porch': {
      const s = said('2019', 0.32), low = ease(clamp01((s + 0.26) / 0.3)), sip = 1 - low, look = ease(clamp01((s - 0.5) / 0.3));
      const hip: Pt = [330, 772 + low * 8];
      const hd: Pt = [hip[0] + 6, hip[1] - 232];
      const cup: Pt = [lerp(hd[0] + 72, 470, low), lerp(hd[1] + 70, 668, low)];
      const r = act('porch', ZUNIGA, {hip, sc: 1.0, turn: 0.34, lean: lerp(-4, 12, low) + look * 3, emotion: low > 0.5 ? 'thinking' : 'happy', near: [262, 800], far: cup, nearBend: 1, farBend: 1, feet: [[372, 1040], [296, 1042]], knees: [-1, -1]});
      const dogs = Array.from({length: 11}).map((_, i) => ({x: -270 - i * 170 - hash01(i) * 80 + shot_s * 960, y: 1046 + (i % 3) * 52, s: 0.72 + (i % 3) * 0.13, ph: shot_s * 2.6 + i * 0.27, i}));
      return svg(cam(420, 780, 1.12, 1.0,
        <g>
          {K.sky(500, 6)}
          <rect x={-600} y={-300} width={2280} height={1310} fill={mix('#7f98a8', p.shade, 0.18)} />{Array.from({length: 26}).map((_, i) => <path key={i} d={`M-600 ${-280 + i * 50} l2280 0`} stroke={mix('#7f98a8', p.ink, 0.28)} strokeWidth={4} />)}
          <rect x={120} y={360} width={250} height={640} fill={mix('#8d4a42', p.shade, 0.2)} {...st} strokeWidth={9} /><rect x={152} y={400} width={186} height={250} fill={mix(p.ink, p.sky, 0.3)} {...st} /><path d="M152 700 l186 0 M152 780 l186 0" stroke={p.ink} strokeWidth={5} /><circle cx={344} cy={720} r={11} fill={steel} {...st} strokeWidth={4} />
          <rect x={560} y={440} width={330} height={330} fill={mix(p.ink, p.sky, 0.36)} {...st} strokeWidth={9} /><path d="M725 440 l0 330 M560 600 l330 0" stroke={p.paper} strokeWidth={10} /><rect x={616} y={650} width={218} height={150} fill={mix(p.paper, p.shade, 0.2)} {...st} />{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M632 ${676 + i * 24} l186 0`} stroke={p.shade} strokeWidth={6} />)}
          <g transform="translate(720 1000)"><path d="M-90 0 L-70 -120 L90 -120 L104 0 M-70 -120 L-84 -260 Q0 -290 90 -262 L90 -120" fill={mix('#8b9a86', p.shade, 0.1)} {...st} strokeWidth={8} /></g>
          <rect x={960} y={-300} width={50} height={1320} fill={p.paper} {...st} strokeWidth={8} />
          <rect x={-600} y={1000} width={2280} height={66} fill={mix(wood, p.shade, 0.2)} {...st} strokeWidth={8} /><rect x={-600} y={1066} width={2280} height={1600} fill={mix('#8f9572', p.shade, 0.22)} /><path d="M80 1066 L580 1066 L600 1140 L60 1140 Z M40 1140 L620 1140 L646 1226 L14 1226 Z" fill={mix(p.paper, p.shade, 0.3)} {...st} strokeWidth={7} />
          {K.shadow(334, 1044, 110)}{r.legs}{r.body}{r.near}{r.far}{K.mug(r.f[0] + 14, r.f[1] - 10, 1.15, sip * -26)}
          {sip < 0.6 && [0, 1].map((i) => <path key={i} d={`M${cup[0] + 6 + i * 16} ${cup[1] - 44} q-10 -20 0 -38 q10 -16 0 -32`} stroke={p.paper} strokeWidth={5} fill="none" opacity={0.7} />)}
          {dogs.sort((a, b) => a.y - b.y).map((d) => K.dog(d.x, d.y, d.s, {hollow: true, phase: d.ph, key: d.i}))}
          {Array.from({length: 7}).map((_, i) => K.dog(-130 - i * 330 + shot_s * 1150, 1420 + (i % 2) * 240, 1.35 + (i % 2) * 0.35, {hollow: true, phase: shot_s * 2.3 + i * 0.4, key: `n${i}`}))}
        </g>));
    }
    // ============ s2-b: hollow dogs pour round the corner and fill the street from curb to curb
    case 'flood': {
      const s = said('thirty', 0.55), fill = clamp01((shot_s + 0.2) / 1.6), z = lerp(1.1, 1.0, ease(u));
      const dogs = Array.from({length: 150}).map((_, i) => {
        const d = Math.pow(hash01(i * 4.7), 0.75), y = 600 + d * d * 1330, s0 = lerp(0.16, 1.55, d * d), half = lerp(120, 1000, d * d);
        const tx = 540 + (hash01(i * 9.3) * 2 - 1) * half, late = d * 0.75 + hash01(i * 2.1) * 0.2, k = ease(clamp01((fill - late * 0.8) / 0.24));
        return {x: lerp(tx + 560 + (1 - d) * 200, tx, k) - Math.sin(t * 2 + i) * 6 - Math.max(0, s) * 50 * s0, y, s: s0, k, i};
      }).filter((q) => q.k > 0).sort((a, b) => a.y - b.y);
      const G = mix(p.ground, p.paper, 0.12), con = mix(p.paper, p.shade, 0.26), lawn = mix('#8f9572', p.shade, 0.22);
      return svg(
        <g transform={`translate(540 ${760 + (1 - ease(u)) * -20}) scale(${z}) translate(-540 -760)`}>
          {K.sky(600, 8)}
          {K.tower(748, 600, 1.7)}
          <rect x={-600} y={590} width={2280} height={2200} fill={lawn} />
          <path d="M380 592 L700 592 L2300 2300 L-1220 2300 Z" fill={con} stroke={p.ink} strokeWidth={5} /><path d="M420 592 L660 592 L1900 2300 L-820 2300 Z" fill={G} stroke={p.ink} strokeWidth={5} />
          {[0, 1, 2, 3].map((i) => {const f = [0.34, 0.52, 0.86, 1.5][i]; return <g key={i}>{K.house(420 - 330 * f - 60, 596 + 130 * f, f, i % 3, i + 2)}{K.house(660 + 360 * f + 40, 596 + 130 * f, f, (i + 1) % 3, i + 9)}</g>;})}
          {K.pole(880, 900, 1.0)}{K.tree(140, 860, 0.7, true)}
          {dogs.filter((d) => d.y < 880).map((d) => K.dog(d.x, d.y, d.s, {hollow: true, dir: -1, phase: t * 2.4 + d.i * 0.31, key: d.i}))}
          {K.car(560, 916, 0.52, 1, 0, false, null, '#8b9a86')}
          {dogs.filter((d) => d.y >= 880).map((d) => K.dog(d.x, d.y, d.s, {hollow: true, dir: -1, phase: t * 2.4 + d.i * 0.31, key: d.i}))}
          {/* the front of the flood, close to the lens from the first frame */}
          {Array.from({length: 7}).map((_, i) => K.dog(250 + i * 470 - shot_s * 560, 1660 + (i % 2) * 190, 1.32 + (i % 2) * 0.5, {hollow: true, dir: -1, phase: shot_s * 2.3 + i * 0.37, key: `n${i}`}))}
        </g>);
    }
    // ============ s2-c: he looks up and down the street, sees nobody and shrugs
    case 'looks': {
      const s = said('loose', 0.12), right = s > 0.2, shrug = ease(clamp01((s - 0.34) / 0.16));
      const turn = right ? 0.36 : -0.36, hip: Pt = [560, 1010 + shrug * 4];
      const r = act('looks', ZUNIGA, {hip, sc: 1.75, turn, lean: right ? 5 : -5, emotion: shrug > 0.4 ? 'thinking' : 'neutral', near: right ? [360, lerp(950, 800, shrug)] : [770, 920], far: right ? [790, lerp(930, 830, shrug)] : [350, 950], nearBend: right ? -1 : 1, farBend: right ? 1 : -1, nearOpen: shrug > 0.3 && right});
      const cupAt = right ? r.f : r.n;
      return svg(cam(560, 700, 1.0, 1.05,
        <g>
          {K.sky(560, 12)}{K.row(690, 0.8, 21, 0)}{K.road(690, 730, 770)}
          {Array.from({length: 16}).map((_, i) => K.dog(((i * 197 + shot_s * 210) % 1500) - 200, 790 + (i % 4) * 46, 0.5 + (i % 4) * 0.12, {hollow: true, phase: t * 2 + i * 0.3, key: i}))}
          <rect x={-90} y={-300} width={96} height={1800} fill={p.paper} {...st} strokeWidth={9} />
          {r.body}{r.near}{r.far}{K.mug(cupAt[0], cupAt[1] - 14, 1.9, shrug * 8)}
          <rect x={-600} y={1000} width={2280} height={56} fill={p.paper} {...st} strokeWidth={9} />{Array.from({length: 12}).map((_, i) => <rect key={i} x={-40 + i * 104} y={1056} width={34} height={300} fill={mix(p.paper, p.shade, 0.12)} {...st} />)}<rect x={-600} y={1330} width={2280} height={50} fill={p.paper} {...st} strokeWidth={9} />
          {Array.from({length: 6}).map((_, i) => K.dog(((i * 420 + shot_s * 330) % 2100) - 400, 1660 + (i % 2) * 190, 1.5 + (i % 2) * 0.3, {hollow: true, phase: t * 2 + i * 0.4, key: `f${i}`}))}
        </g>));
    }
    // ============ s3-a: one man at a quiet curb points at each solid dog, and there is a last one
    case 'tally': {
      const s = said('just', 0.68), n = 4;
      const adv = Math.min(shot_s, 1.72) * 150;
      const dogs = Array.from({length: n}).map((_, i) => ({x: 1250 - i * 270 + adv, i}));
      const last = dogs[n - 1], stop = clamp01((s + 0.1) / 0.12);
      const beat = Math.abs(Math.sin(shot_s * 7.4)) * (1 - stop) * 26;
      const aim: Pt = [lerp(372, 392, stop), 640 - beat + stop * 26];
      const r = act('tally', OKAFOR, {hip: [178, 744], sc: 1.05, turn: 0.5, lean: 3 + stop * 3, emotion: stop > 0.5 ? 'surprised' : 'thinking', near: [250, 700], far: aim, nearBend: 1, farBend: 1, farOpen: false, feet: [[228, 1036], [132, 1042]], knees: [-1, -1]});
      // the count sheet in his lap, close: one stroke as each dog goes by, the last one as he stops
      const marks = 11 + Math.min(3, Math.floor(shot_s / 0.36)) + (stop > 0.5 ? 1 : 0), fiveAt = (i: number): Pt => [300 + (i % 5) * 46 + (Math.floor(i / 5) % 2) * 300, 1530 + Math.floor(i / 10) * 190];
      const pen = fiveAt(marks - 1), dip = Math.abs(Math.sin(shot_s * 8.7)) * 26 * (1 - stop);
      return svg(
        <g>
          {cam(520, 800, 1.0, 1.05, <g>
            {K.sky(600, 14)}{K.row(690, 0.86, 31, 0)}{K.road(690, 960, 1052)}
            {K.fence(420, 1500, 850, 110, 'tally')}
            {K.shadow(186, 1046, 110)}{r.legs}{r.body}{r.near}
            <g transform={`translate(${r.n[0] + 26} ${r.n[1] - 6}) rotate(-8)`}><rect x={-50} y={-62} width={100} height={120} rx={6} fill={wood} {...st} /><rect x={-40} y={-46} width={80} height={96} fill={p.paper} stroke={p.ink} strokeWidth={4} /></g>
            {r.far}
            <g transform={`translate(${r.f[0] + 10} ${r.f[1] + 4}) rotate(26)`}><path d="M0 -9 L46 -10 Q56 -2 46 6 L0 9 Z" fill={OKAFOR.skin} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" /></g>
            {dogs.map((d) => K.dog(d.x, 1028, 0.8, {col: [COATS[1], COATS[2], COATS[5], COATS[0]][d.i], saddle: d.i === 3, phase: shot_s * 1.7 + d.i * 0.3, still: d.i === 3 && stop >= 1, key: d.i, stubby: d.i === 1}))}
            {stop > 0 && s < 0.4 && ticks(last.x + 30, 850, 110, clamp01((s + 0.1) / 0.4), p.ink, 7)}
          </g>)}
          <g transform="translate(540 1600) rotate(-3) translate(-540 -1600)"><rect x={150} y={1330} width={780} height={900} rx={22} fill={wood} {...st} strokeWidth={11} /><rect x={196} y={1400} width={688} height={900} fill={p.paper} {...st} strokeWidth={7} /><rect x={410} y={1296} width={260} height={84} rx={16} fill={steel} {...st} strokeWidth={9} />
            {[0, 1, 2].map((i) => <path key={i} d={`M230 ${1626 + i * 190} L850 ${1626 + i * 190}`} stroke={p.shade} strokeWidth={5} />)}
            {Array.from({length: marks}).map((_, i) => {const q = fiveAt(i); return i % 5 === 4 ? <path key={i} d={`M${q[0] - 200} ${q[1] + 66} L${q[0] - 6} ${q[1] - 40}`} stroke={p.ink} strokeWidth={15} strokeLinecap="round" /> : <path key={i} d={`M${q[0]} ${q[1] - 52} l-8 116`} stroke={p.ink} strokeWidth={15} strokeLinecap="round" />;})}
            <g transform={`translate(${pen[0]} ${pen[1] + 60 - dip})`}><path d="M0 0 L26 -46 L176 -190 L206 -160 L58 -16 Z" fill={mix('#5c8cb0', p.shade, 0.15)} {...st} strokeWidth={8} /><path d="M0 0 L26 -46 L58 -16 Z" fill={p.paper} {...st} strokeWidth={6} />{K.hand(258, 24, 212, 1.35, OKAFOR.skin!, OKAFOR.shirt!, 'grip', -1)}</g>
          </g>
        </g>);
    }
    // ============ s3-b: a knot of 139 solid dogs stamps hollow copies out past every edge
    case 'spread': {
      const s = said('thirty', 0.22), d1 = said('dogs', 0.4), land = Math.pow(clamp01((shot_s + 0.3) / (shot_s - s + 0.28)), 2.2), grow = clamp01((d1 + 0.12) / 1.05), z = lerp(1.5, 0.92, ease(clamp01((d1 + 0.2) / 1.3)));
      const mini = 'M-15 -8 Q-15 -14 -8 -14 L10 -14 L14 -21 L16 -26 L20 -21 L28 -18 L27 -14 L18 -12 L16 -5 L16 4 L12 4 L11 -3 L-8 -4 L-10 4 L-14 4 L-15 -4 L-22 -16 Z';
      const pts: Pt[] = [];
      const G = 41;
      for (let a = -32; a <= 32; a++) for (let b = -34; b <= 44; b++) pts.push([(a + (((b % 2) + 2) % 2) * 0.5) * G * 1.08, b * G * 0.84]);
      pts.sort((A, B) => Math.hypot(A[0], A[1]) - Math.hypot(B[0], B[1]));
      const ring = (v: Pt) => Math.hypot(v[0], v[1]);
      const front = 236 + grow * 1500;
      const block = mix(p.paper, p.shade, 0.16);
      return svg(
        <g transform={`translate(540 740) scale(${z}) translate(-540 -740)`}>
          <rect x={-900} y={-900} width={2900} height={3900} fill={mix(p.ground, p.paper, 0.38)} />
          {Array.from({length: 9}).map((_, i) => Array.from({length: 12}).map((__, j) => <g key={`${i}-${j}`}><rect x={-820 + i * 310} y={-860 + j * 300} width={250} height={240} rx={10} fill={(i * 5 + j * 3) % 7 === 0 ? mix('#8f9572', p.paper, 0.35) : block} stroke={mix(p.shade, p.ink, 0.2)} strokeWidth={4} />{(i * 5 + j * 3) % 7 !== 0 && [0, 1, 2, 3].map((k) => <rect key={k} x={-804 + i * 310 + (k % 2) * 122} y={-846 + j * 300 + (k > 1 ? 120 : 0)} width={78} height={62} fill={mix(block, p.shade, 0.22)} />)}</g>))}
          <g transform="translate(540 740)">
            {pts.slice(139).map((v, i) => {const r = ring(v), k = clamp01((front - r) / 90); return k > 0 && <path key={i} d={mini} transform={`translate(${v[0]} ${v[1]}) scale(${(k > 0.5 ? 1 : 0.6 + k) * 1.02})`} fill={p.paper} stroke={mix(p.shade, p.paper, 0.18)} strokeWidth={2.6} strokeLinejoin="round" />;})}
            {land < 1 && <ellipse cx={0} cy={20} rx={290 + land * 20} ry={250 + land * 20} fill={rgba(p.ink, 0.16 + land * 0.14)} />}
            <g transform={`translate(0 ${(1 - land) * -110}) scale(${1 + (1 - land) * 0.55 + jolt(s) * 0.06})`}>
              {pts.slice(0, 139).map((v, i) => <path key={i} d={mini} transform={`translate(${v[0]} ${v[1]}) scale(1.16)`} fill={mix(p.ink, COATS[1], 0.12)} stroke={p.paper} strokeWidth={1.2} strokeLinejoin="round" />)}
            </g>
            {s > 0 && s < 0.35 && <circle r={290 + s * 300} fill="none" stroke={p.ink} strokeWidth={10 * (1 - s / 0.35)} />}
          </g>
        </g>);
    }
    // ============ s4-a: straight above a car hood, hands turn count sheets until one is empty on both sides
    case 'sheets': {
      const b = said('blank', 0.88);
      const flips = [0.35, 0.8, 1.25].map((a) => clamp01((shot_s - a) / 0.3)), fin = clamp01((b + 0.2) / 0.3), ink2 = mix(p.shade, p.ink, 0.35);
      const sheet = (marks: number, back = false) => (
        <g><rect x={-232} y={-296} width={470} height={600} fill={rgba(p.ink, 0.22)} transform="translate(10 12)" /><rect x={-235} y={-300} width={470} height={600} fill={back ? mix(p.paper, p.shade, 0.06) : p.paper} {...st} strokeWidth={6} />
          {!back && <g><Txt P={P} x={0} y={-232} size={56}>DOG COUNT</Txt><path d="M-200 -204 L200 -204" stroke={p.ink} strokeWidth={6} />{[0, 1, 2, 3, 4].map((i) => <g key={i}><rect x={-200} y={-176 + i * 90} width={130} height={72} fill="none" stroke={ink2} strokeWidth={4} /><path d={`M-50 ${-118 + i * 90} L200 ${-118 + i * 90}`} stroke={ink2} strokeWidth={4} /></g>)}
            {Array.from({length: marks}).map((_, i) => <path key={i} d={`M${-184 + (i % 4) * 28} ${-164 + Math.floor(i / 4) * 90} l-4 46`} stroke={p.ink} strokeWidth={7} strokeLinecap="round" />)}</g>}
        </g>
      );
      const page = (k: number, marks: number, i: number) => k < 1 && <g key={i} transform={`translate(${-235 + 0} 0) scale(${Math.cos(k * Math.PI)} ${1 + Math.sin(k * Math.PI) * 0.06}) translate(235 0) rotate(${[-2, 1.5, -1][i]})`}>{sheet(marks, k > 0.5)}</g>;
      const turnHand: Pt = [lerp(330, -280, clamp01(((shot_s - 0.35) % 0.45) / 0.3)), 120];
      const flipLast = Math.cos(fin * Math.PI), inn = ease(clamp01(shot_s / 0.3));
      const hx = fin > 0 ? lerp(290, 60, Math.sin(fin * Math.PI)) : shot_s > 0.35 && shot_s < 1.6 ? turnHand[0] : 290;
      return svg(cam(540, 760, 1.0, 1.1,
        <g>
          <rect x={-600} y={-500} width={2280} height={3000} fill={mix('#8b9a86', p.shade, 0.2)} /><path d="M-100 -200 Q-20 700 -120 2100 M1180 -200 Q1090 700 1200 2100" stroke={mix('#8b9a86', p.ink, 0.4)} strokeWidth={14} fill="none" /><path d="M160 -300 Q210 700 130 2100 M920 -300 Q870 700 950 2100" stroke={mix('#8b9a86', p.paper, 0.35)} strokeWidth={12} fill="none" opacity={0.7} />
          <path d="M-600 1540 Q540 1470 1680 1540 L1680 2600 L-600 2600 Z" fill={mix(p.ink, p.sky, 0.3)} {...st} strokeWidth={12} /><path d="M260 1640 Q520 1560 900 1700 M700 1660 Q900 1600 1080 1720" stroke={p.ink} strokeWidth={18} fill="none" strokeLinecap="round" />
          <g transform={`translate(${lerp(1000, 540, inn)} 770) rotate(-3)`}>
            <g transform="translate(-486 6) rotate(-4)" opacity={flips[0] > 0.9 ? 1 : 0}>{sheet(0, true)}</g>
<g transform={`scale(${Math.abs(flipLast) < 0.02 ? 0.02 : flipLast} ${1 + Math.sin(fin * Math.PI) * 0.06})`}>{sheet(0, fin > 0.5)}</g>
            {[2, 1, 0].map((i) => page(flips[i], [9, 4, 1][i], i))}
          </g>
          {K.hand(lerp(1000, 540, inn) + hx + 160, 960 - Math.abs(Math.sin(shot_s * 6)) * 20, 196, 1.15, MCGEE.skin!, MCGEE.shirt!, 'grip', -1)}
          {K.hand(lerp(300, 236, inn), 1130, -62, 1.1, MCGEE.skin!, MCGEE.shirt!, 'flat')}
        </g>));
    }
    // ============ s4-b: she lifts a shoe and the whole walk is paw prints
    case 'prints': {
      const s = said('many', 0.68), lookD = ease(clamp01((s + 0.3) / 0.25)), lift = ease(clamp01((s + 0.12) / 0.2));
      const hip: Pt = [600, 730];
      const r = act('prints', MCGEE, {hip, sc: 1.06, turn: -0.3, lean: -2 - lookD * 9, emotion: lookD > 0.5 ? 'surprised' : 'thinking', near: [lerp(470, 480, lookD), lerp(585, 690, lookD)], far: [lerp(364, 384, lookD), lerp(585, 690, lookD)], nearBend: -1, farBend: 1, feet: [[540 - lift * 60, 974 - lift * 130], [650, 980]], knees: [1, 1]});
      const sh: Pt = [(r.n[0] + r.f[0]) / 2, (r.n[1] + r.f[1]) / 2 - 40];
      return svg(cam(560, 760, 1.12, 1.0,
        <g>
          {K.sky(560, 17)}{K.row(740, 0.95, 41, 0)}{K.road(740, 900, 1090)}
          {K.fence(-300, 1500, 890, 210, 'prints')}
          {[150, 330, 860, 1010].map((x, i) => <g key={x} transform={`translate(${x} ${912 + (i % 2) * 8})`}><ellipse cx={0} cy={0} rx={66} ry={15} fill={[mix('#7f98a8', p.shade, 0.1), steel, mix('#9c5548', p.shade, 0.1), steel][i]} {...st} strokeWidth={5} /><ellipse cx={0} cy={-5} rx={48} ry={8} fill={mix(p.sky, p.shade, 0.3)} stroke={p.ink} strokeWidth={4} /></g>)}
          {Array.from({length: 74}).map((_, i) => K.paw(((i * 137) % 1500) - 200 + hash01(i) * 40, 944 + (i % 5) * 31 + hash01(i * 3) * 14, 0.8 + (i % 5) * 0.13, -60 + hash01(i * 7) * 120, i, 0.55))}
          {K.shadow(610, 984, 130)}{r.legs}{r.body}{r.far}
          <g transform={`translate(${sh[0]} ${sh[1]}) rotate(${lerp(-6, 10, lookD)})`}><rect x={-86} y={-116} width={172} height={218} fill={p.paper} {...st} strokeWidth={6} /><path d="M-64 -80 L64 -80" stroke={p.ink} strokeWidth={7} />{[0, 1, 2, 3].map((i) => <rect key={i} x={-64} y={-60 + i * 38} width={128} height={26} fill="none" stroke={p.shade} strokeWidth={3} />)}</g>
          {r.near}
          {Array.from({length: 40}).map((_, i) => K.paw(((i * 211) % 1500) - 200, 1240 + (i % 6) * 118 + hash01(i) * 40, 1.9 + (i % 6) * 0.24, -70 + hash01(i * 5) * 140, `f${i}`, 0.42))}
          {s > -0.05 && s < 0.4 && ticks(480, 900, 90, clamp01((s + 0.05) / 0.4), p.ink, 6)}
        </g>));
    }
    // ============ s5-a: the rider lifts an ordinary phone out of a small box
    case 'phone': {
      const s = said('hired', 0.56), up = ease(clamp01((s + 0.32) / 0.32)), hold = clamp01(s / 0.3);
      const ph: Pt = [lerp(560, 752, up), lerp(880, 620, up) - jolt(s) * 10];
      const r = act('phone', RIDER, {hip: [400, 1090], sc: 1.7, turn: 0.22, lean: 2 + up * 2, emotion: hold > 0.3 ? 'happy' : 'neutral', near: [356, 950], far: [ph[0] - 26, ph[1] + 104], nearBend: 1, farBend: 1});
      return svg(cam(540, 760, 1.0, 1.08,
        <g>
          {K.sky(600, 19)}{K.row(800, 1.2, 51, 0)}{K.road(800, 860, 910)}
          <path d="M-700 -600 L1800 -600 L1800 2600 L-700 2600 Z M90 1010 L1000 1010 L1000 420 Q990 340 910 336 L240 336 Q160 340 140 420 Z" fill={cabin} fillRule="evenodd" /><path d="M90 1010 L1000 1010 L1000 420 Q990 340 910 336 L240 336 Q160 340 140 420 Z" fill="none" stroke={p.ink} strokeWidth={14} />
          <path d="M250 640 Q240 520 400 520 Q560 520 552 640 L590 1500 L210 1500 Z" fill={cabinLt} {...st} strokeWidth={8} />
          {r.body}
          <g transform={`translate(520 ${948})`}><path d="M-150 -60 L160 -60 L150 90 L-140 90 Z" fill={mix('#b88d5c', p.shade, 0.25)} {...st} strokeWidth={8} /><path d="M-150 -60 L-220 -110 L90 -110 L160 -60 M160 -60 L230 -104" fill={mix('#b88d5c', p.shade, 0.4)} {...st} strokeWidth={7} /><path d="M-120 -40 L130 -40 L130 -20 L-120 -20 Z" fill={mix(p.ink, '#b88d5c', 0.3)} /></g>
          {K.phone(ph[0], ph[1], 150, 276, lerp(-20, 6, up), 'lift', <g><g transform="translate(-60 -28) scale(0.44)">{K.sky(330, 19)}{K.row(440, 0.66, 51, 0)}{K.road(440, 480, 520)}{K.dog(300, 590, 0.7, {col: COATS[3], phase: t * 1.6})}</g><rect width={150} height={276} fill={rgba(p.paper, 0.12)} /></g>, 11)}
          {r.near}{r.far}
          <path d="M-700 1240 Q540 1180 1800 1240 L1800 2600 L-700 2600 Z" fill={cabinLt} stroke={p.ink} strokeWidth={8} /><path d="M120 1300 L560 1290 L600 1700 L80 1700 Z M640 1290 L1010 1300 L1060 1700 L650 1700 Z" fill={cabin} stroke={p.ink} strokeWidth={8} /><path d="M640 1250 q-36 130 -40 360" stroke={steel} strokeWidth={34} fill="none" /><rect x={556} y={1560} width={84} height={70} rx={10} fill={mix('#8d4a42', p.shade, 0.1)} {...st} />
        </g>));
    }
    // ============ s5-b: her hand claps it to the side glass and twists the clamp
    case 'clamp': {
      const s = said('count', 0.7), clap = ease(clamp01((shot_s - 0.12) / 0.3)), tw = ease(clamp01((s + 0.05) / 0.36)), j = jolt(shot_s - 0.42) * 12;
      const px = lerp(840, 540, clap), py = lerp(820, 700, clap);
      const hd: Pt = tw > 0 || s > -0.35 ? [lerp(px + 150, 604, clamp01((s + 0.35) / 0.18)), lerp(py + 40, 1040, clamp01((s + 0.35) / 0.18))] : [px + 150, py + 40];
      return svg(cam(540, 800, 1.02, 1.14,
        <g>
          {K.sky(600, 19)}{K.row(800, 1.2, 51, 30)}{K.road(800, 860, 910)}
          <path d="M-60 520 L360 180 M700 960 L1060 660" stroke={p.paper} strokeWidth={40} opacity={0.4} />
          {doorInside()}
          {K.phone(px + j, py, 300, 540, lerp(16, 0, clap), 'clamp', <g><g transform="scale(0.62) translate(-240 100)">{K.sky(600, 19)}{K.row(800, 1.2, 51, 30)}{K.road(800, 860, 910)}</g></g>, 18)}
          <g opacity={1}>{clamp(540, 960, 1.9, tw)}</g>
          {ticks(540, 700, 330, clamp01((shot_s - 0.42) / 0.3), p.paper, 10)}{s > 0.28 && ticks(540, 1166, 120, clamp01((s - 0.28) / 0.3), p.paper, 8)}
          {K.hand(hd[0] + 130, hd[1] + 150, 226 + tw * 26, 1.42, RIDER.skin!, RIDER.shirt!, 'grip', -1)}
        </g>));
    }
    // ============ s5-c: the car pulls out past the houses with the lens on its rear glass
    case 'roll': {
      const s = said('phones', 0.27), go = Math.pow(clamp01((shot_s + 0.1) / 1.75), 1.6), x = lerp(640, 330, go), roll = -go * 700, bump = Math.sin(shot_s * 17) * 3 * clamp01(shot_s * 2);
      const rider = <g transform="translate(-195 -267) scale(0.62)">{(() => {const r = act('roll', RIDER, {hip: [250, 300], sc: 1.0, turn: 0.4, emotion: 'happy', near: [300, 200], far: [340, 210]}); return r.body;})()}</g>;
      return svg(cam(520, 860, 1.0, 1.06,
        <g>
          {K.sky(560, 22)}{K.row(800, 1.22, 61, go * 520 + shot_s * 40)}{K.road(800, 850, 905, go * 700)}
          <g transform={`translate(0 ${bump})`}>{K.car(x, 1042, 1.18, -1, roll, true, rider)}</g>
          {go > 0.12 && [0, 1, 2].map((i) => <path key={i} d={`M${x + 460 + i * 26} ${880 + i * 54} l${90 + go * 80} 0`} stroke={p.paper} strokeWidth={9} strokeLinecap="round" opacity={0.8} />)}
          {s > -0.05 && ticks(x + 172, 780, 92, clamp01((s + 0.05) / 0.35), p.ink, 8)}
          {K.yard(1290, 23, 'hose')}{K.dog(330, 1800, 1.62, {col: COATS[2], still: true, dir: -1, headUp: 0.6 + Math.sin(shot_s * 3) * 0.4, wag: Math.sin(shot_s * 16) * 14, saddle: true})}
        </g>));
    }
    // ============ s5-d: pictures flip on its screen and each sharpens the outline until it locks
    case 'train': {
      const s = said('images', 0.89), rate = 6.4, n = Math.floor(shot_s * rate), f = (shot_s * rate) % 1, lock = clamp01((s + 0.06) / 0.1), wob = Math.max(0, 1 - Math.pow(clamp01(shot_s / (shot.duration_s - 0.42)), 0.8)) * (1 - lock);
      const pic = (i: number) => {if (i === 99) return scene(572, 642, 0, null); const k = ((i % 6) + 6) % 6, c = COATS[(i * 3) % 8]; return scene(572, 642, i, [
        K.dog(265, 560, 1.3, {col: c, still: true, saddle: i % 2 === 0}), K.dog(210, 500, 0.72, {col: c, phase: 0.2}), K.fdog(290, 620, 1.5, {col: c, ears: 0.7}),
        <g key="f">{K.dog(290, 560, 1.15, {col: c, still: true, stubby: true})}{K.fence(-40, 640, 590, 210, 'pic')}</g>, K.dog(320, 610, 1.6, {col: c, dir: -1, phase: 0.4}), <g key="d"><rect width={700} height={700} fill={rgba(p.ink, 0.45)} />{K.dog(290, 570, 1.1, {col: c, still: true, low: 1})}</g>][k]);};
      const tile = (x: number, y: number, w: number, h: number, i: number, id: string, rot = 0) => {const z = w / 572; return clip(x, y, w, h, rot, id, <g transform={`translate(0 ${-(642 * z - h) * 0.92}) scale(${z})`}>{pic(i)}</g>);};
      const strip = (y: number, i0: number, dirX: 1 | -1, h: number) => Array.from({length: 5}).map((_, i) => tile(((i * 352 + dirX * shot_s * 190 + 1760 + (dirX < 0 ? 176 : 0)) % 1760) - 176, y + (i % 2) * 8, 326, h, i0 + i, `tr${i0}-${i}`, (i % 2 ? 1 : -1) * 1.2));
      const cur = lock > 0 || s > -0.4 ? 0 : n;
      return svg(cam(540, 700, 1.0, 1.04,
        <g>
          <rect x={-600} y={-500} width={2280} height={3000} fill={mix(p.ink, p.shade, 0.3)} />
          {strip(180, 1, -1, 300)}{strip(1424, 7, 1, 330)}{strip(1788, 13, -1, 330)}
          {tile(540, 690, 940, 680, lock > 0.5 ? 99 : cur, 'big')}
          {f < 0.42 && n > 0 && s < -0.42 && <g transform={`translate(${-1100 * ease(clamp01(f * 2.6))} 0) rotate(${-8 * f})`}>{tile(540, 690, 940, 680, n - 1, 'bigp')}</g>}
          <rect x={70} y={350} width={940} height={680} fill={rgba(p.ink, 0.24 + lock * 0.22)} />
          {lock > 0.5 ? <g transform={`translate(510 760) scale(${1 + jolt(s) * 0.07}) translate(-510 -760)`}>{K.dog(510, 972, 1.7, {col: COATS[0], still: true, saddle: true, edge: p.accent})}</g> : outline(510, 870, 1.7, wob, p.paper, 20)}
          {lock > 0.5 && s < 0.4 && ticks(520, 700, 330, clamp01(s / 0.35), p.paper, 10)}
        </g>));
    }
    // ============ s5-e: the live view freezes with a blink and framed clips drop out below it
    case 'strips': {
      const s = said('five', 0.56), c2 = said('clip', 0.8), blink = clamp01((s + 0.05) / 0.07) * (1 - clamp01((s - 0.02) / 0.14)), run = Math.min(shot_s, shot_s - s) * 420;
      const drop = (a: number) => {const q = clamp01((s - a) / 0.24); return {q, y: lerp(640, 1510, q * q) + jolt(s - a - 0.24) * 22, z: lerp(0.5, 1.62, q * q)};};
      const A = drop(0.05), B = drop(0.2), C = drop(0.34), tip = ease(clamp01((c2 - 0.16) / 0.3));
      const view = (k: number, w: number, h: number) => scene(w, h, 4 + k, k === 1 ? null : K.dog(w * 0.52, h * 0.93, h / 330, {col: k === 0 ? COATS[3] : COATS[4], phase: 0.15 + k * 0.3, dir: k ? -1 : 1}));
      return svg(cam(540, 760, 1.04, 1.0,
        <g>
          {device(<g><g transform={`scale(${1.04}) translate(${0} 0)`}><g transform="translate(-60 -330)">{K.sky(620, 5)}{K.row(690, 0.8, 5, run)}{K.road(690, 740, 780, run)}</g></g>{K.dog(run * 0.55 + 90, 470, 1.0, {col: COATS[3], phase: run / 160})}
            <rect x={14} y={14} width={544} height={400 - 0} fill="none" stroke={p.paper} strokeWidth={8} opacity={s > 0 ? 1 : 0} />{blink > 0 && <g fill={p.ink}><rect y={0} width={600} height={220 * blink} /><rect y={426 - 220 * blink} width={600} height={220 * blink} /></g>}</g>, 'strips', 620, 474, 620)}
          {A.q > 0 && <g transform={`translate(${lerp(400, 236, A.q)} ${A.y}) scale(${A.z})`}>{clip(0, 0, 270, 256, -5, 's0', view(0, 270, 256))}</g>}
          {C.q > 0 && <g transform={`translate(${lerp(680, 846, C.q)} ${C.y + 24}) scale(${C.z})`}>{clip(0, 0, 270, 256, 4, 's2', view(2, 270, 256))}</g>}
          {B.q > 0 && <g transform={`translate(${540 + tip * 60} ${B.y + 60 + tip * 900}) rotate(${tip * 24}) scale(${B.z * 1.04})`}>{clip(0, 0, 270, 256, -2, 's1', view(1, 270, 256))}</g>}
        </g>));
    }
    // ============ s5-f: beside two honest finds the outline falls for a trash bag with ears
    case 'keep': {
      const s = said('thinks', 0.24), d = said('dog', 0.81), on = ease(clamp01((s + 0.2) / 0.2)), flop = pop(d + 0.04, 0.26);
      return svg(cam(540, 700, 1.0, 1.05,
        <g>
          <rect x={-600} y={-500} width={2280} height={3000} fill={mix(p.ink, p.shade, 0.12)} /><rect x={26} y={-400} width={1028} height={2800} rx={60} fill={mix(p.sky, p.shade, 0.42)} stroke={p.ink} strokeWidth={10} />
          {clip(540, 716, 860, 580, 0, 'bag', scene(860, 580, 12, K.bag(440, 552, 1.9, flop * 0.9)), on > 0.9 ? p.accent : null, pop(s + 0.02, 0.2) * 1.2)}
          {on > 0 && outline(lerp(120, 500, on), lerp(1300, 846, on), lerp(1.0, 1.42, on), 0, p.accent, 16)}
          {d > 0 && ticks(560, 640, 330, clamp01(d / 0.3), p.paper, 10)}
          {[0, 1].map((i) => <g key={i}>{clip(292 + i * 496, 1530 + i * 14, 440, 420, i ? 2 : -2, `k${i}`, scene(440, 420, 7 + i, K.dog(220, 392, 1.12, {col: COATS[i ? 4 : 3], dir: i ? -1 : 1, phase: shot_s * 1.4 + i * 0.4})), p.accent, 0.9)}</g>)}
        </g>));
    }
    // ============ s5-g: he flicks the bag clip off the desk and a real one lies under it
    case 'review': {
      const s = said('check', 0.65), fl = ease(clamp01((s + 0.06) / 0.2)), lean = ease(clamp01((s - 0.12) / 0.24));
      const fx = lerp(560, 470, clamp01((s + 0.25) / 0.16)) + fl * 190;
      const r = act('review', GAINES, {hip: [430, 905], sc: 1.62, turn: 0.16, lean: 3 + lean * 8, emotion: lean > 0.4 ? 'surprised' : 'neutral', near: [292, 912], far: [fx, 890 - fl * 40], nearBend: 1, farBend: -1, nearOpen: true, farOpen: true});
      return svg(cam(560, 760, 1.0, 1.08,
        <g>
          <rect x={-600} y={-500} width={2280} height={1500} fill={mix('#8b9a86', p.shade, 0.35)} />
          <rect x={650} y={330} width={360} height={260} fill={p.paper} {...st} strokeWidth={8} />{[0, 1, 2, 3, 4, 5].map((i) => <g key={i} transform={`translate(${716 + (i % 3) * 114} ${400 + Math.floor(i / 3) * 122}) scale(0.24)`}>{K.dog(0, 80, 1, {col: COATS[i], still: true, dir: i % 2 ? -1 : 1})}</g>)}
          <rect x={-80} y={420} width={210} height={620} fill={wood} {...st} strokeWidth={8} />{[0, 1, 2].map((i) => <g key={i}><path d={`M-80 ${600 + i * 150} l210 0`} stroke={p.ink} strokeWidth={8} />{[0, 1, 2, 3, 4].map((k) => <rect key={k} x={-66 + k * 36} y={500 + i * 150 + hash01(k + i) * 20} width={30} height={100 - hash01(k + i) * 20} fill={[steel, mix('#8d4a42', p.shade, 0.2), mix('#7f98a8', p.shade, 0.2)][(k + i) % 3]} stroke={p.ink} strokeWidth={4} />)}</g>)}
          {r.body}
          <path d="M-600 860 L1680 860 L1680 2600 L-600 2600 Z" fill={wood} stroke={p.ink} strokeWidth={9} /><path d="M-600 1300 L1680 1310 M-600 1600 L1680 1590" stroke={mix(wood, p.ink, 0.25)} strokeWidth={6} />
          {clip(620, 968, 400, 236, -2, 'real', scene(400, 236, 15, K.dog(200, 224, 0.74, {col: COATS[2], phase: 0.2, saddle: true})), p.accent, 0.8)}
          <g transform={`translate(${fl * 760} ${fl * -260}) rotate(${fl * 70} 600 960)`}>{clip(606, 962, 380, 226, 3, 'bag2', scene(380, 226, 12, K.bag(190, 216, 0.84, 1)), p.accent, 0.8)}</g>
          {r.near}{r.far}
          {fl > 0.1 && fl < 1 && [0, 1, 2].map((i) => <path key={i} d={`M${560 + i * 40} ${900 - i * 34} l120 -40`} stroke={p.paper} strokeWidth={9} strokeLinecap="round" />)}
          {K.mug(190, 1390, 3.0)}<g transform="translate(700 1440) rotate(4)"><rect x={-230} y={-90} width={470} height={150} rx={16} fill={mix(steel, p.shade, 0.2)} {...st} strokeWidth={8} />{[0, 1, 2].map((i) => <path key={i} d={`M-200 ${-56 + i * 40} l410 0`} stroke={mix(p.ink, p.shade, 0.4)} strokeWidth={24} strokeDasharray="34 9" />)}</g>
        </g>));
    }
    // ============ s6-a: the 2024 rig. A thumb squashes its suction cup onto the glass
    case 'earlier': {
      const s = said('earlier', 0.72), press = ease(clamp01((s + 0.22) / 0.22)), sw = Math.sin(t * 3.2) * 14 * (1 - 0.5 * press), run = shot_s * 240;
      const cx = 540, cy = 470;
      return svg(cam(540, 740, 1.0, 1.12,
        <g>
          {K.sky(640, 25)}{K.row(860, 1.35, 71, t * 90)}{K.road(860, 920, 980, t * 120)}
          <path d="M-100 700 L420 220 M640 1080 L1200 560" stroke={p.paper} strokeWidth={46} opacity={0.38} />
          <path d="M-700 1130 Q540 1070 1800 1130 L1800 2600 L-700 2600 Z" fill={cabinLt} stroke={p.ink} strokeWidth={12} /><path d="M100 1330 Q540 1290 980 1330 L960 1500 Q540 1460 120 1500 Z" fill={cabin} stroke={p.ink} strokeWidth={8} />{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${200 + i * 130} 1340 l-6 120`} stroke={cabinLt} strokeWidth={10} />)}<rect x={400} y={1590} width={280} height={150} rx={20} fill={cabin} stroke={p.ink} strokeWidth={8} /><circle cx={540} cy={1665} r={38} fill={p.ink} stroke={steel} strokeWidth={8} />
          {/* the cord */}
          <path d={`M600 1010 Q${640 + sw} 1180 ${570 + sw * 0.6} 1330 Q520 1470 540 1640`} stroke={p.ink} strokeWidth={24} fill="none" strokeLinecap="round" /><path d={`M600 1010 Q${640 + sw} 1180 ${570 + sw * 0.6} 1330 Q520 1470 540 1640`} stroke={p.paper} strokeWidth={11} fill="none" strokeLinecap="round" />
          {/* the suction cup, face on: a clear rubber disc flattened on the glass behind the phone */}
          <g transform={`translate(${cx} ${cy + 90})`}><circle r={lerp(214, 246, press)} fill={rgba(mix(p.paper, p.sky, 0.3), 0.82)} {...st} strokeWidth={10} /><circle r={lerp(186, 212, press)} fill="none" stroke={mix(p.shade, p.ink, 0.3)} strokeWidth={6} /><circle r={lerp(132, 150, press)} fill={rgba(mix(p.shade, p.sky, 0.4), 0.7)} stroke={p.ink} strokeWidth={8} /><circle r={78} fill={mix(p.ink, p.shade, 0.4)} {...st} strokeWidth={8} /><path d={`M-150 -110 Q-90 -180 0 -190`} stroke={p.paper} strokeWidth={14} fill="none" strokeLinecap="round" /></g>
          {K.phone(540, 830, 330, 400, sw * 0.12, 'old', scene(294, 364, 27, K.dog(((run + 60) % 520) - 90, 348, 0.62, {col: COATS[4], phase: run / 150})), 20)}
          <rect x={352} y={990} width={376} height={34} rx={12} fill={steel} {...st} strokeWidth={8} />
          {s > 0 && ticks(cx, cy + 90, 250, clamp01(s / 0.35), p.ink, 11)}
          {K.hand(cx + 196 + (1 - press) * 90, cy - 96 - (1 - press) * 70, 141, 1.2, RIDER.skin!, RIDER.shirt!, 'point', -1)}
        </g>));
    }
    // ============ s6-b: ten loose dogs. An eighth edge lights and two walk on grey out of the picture
    case 'ten': {
      const s = said('percent', 0.28), w = said('wandering', 0.6), lit = pop(s + 0.03, 0.24), go = clamp01((w + 0.2) / 1.0), face = clamp01((shot_s - 1.86) / 0.25);
      const spots: [number, number, number, 1 | -1][] = [[250, 640, 0.5, 1], [520, 610, 0.46, -1], [820, 650, 0.52, 1], [160, 800, 0.66, 1], [430, 780, 0.64, -1], [690, 830, 0.7, 1], [330, 985, 0.88, 1], [880, 975, 0.86, -1]];
      return svg(cam(520, 800, 1.1, 1.0,
        <g>
          {K.sky(440, 28)}{K.tower(742, 500, 1.7)}{K.row(500, 0.62, 81, 0)}{K.road(500, 520, 540)}
          {spots.map(([x, y, z, dir], i) => {const mv = Math.sin(t * 0.8 + i) * 14 + shot_s * 16 * dir; const near = i === 6 && face > 0;
            return near ? K.fdog(x + mv, y, 1.06, {col: BROWN, edge: p.accent, edgeK: 1, ears: face, turn: 1 - face, key: i})
              : K.dog(x + mv, y, z, {col: i === 6 ? BROWN : COATS[(i * 3 + 1) % 8], dir, edge: i < 7 ? p.accent : lit > 0.1 ? p.accent : null, phase: t * 1.7 + i * 0.37, saddle: i % 3 === 0, stubby: i % 4 === 1, key: i});})}
          {lit > 0 && ticks(880, 860, 170, clamp01(s / 0.35), p.ink, 8)}
          {[0, 1].map((i) => K.dog(lerp(250, 1350, go) + i * 520, 1690 + i * 110, 1.42 + i * 0.16, {col: COATS[4], phase: t * 1.9 + i * 0.4, dir: 1, key: `g${i}`}))}
        </g>));
    }
    // ============ s7-a: the same dog, a hundred fill in behind it and every head swings to us
    case 'faces': {
      const s = said('these', 0.42), y9 = said('2019', 0.8), a = ease(clamp01((y9 + 0.2) / 0.22));
      const r = act('faces', OKAFOR, {hip: [946, 616], sc: 0.9, turn: -0.5, lean: -4, emotion: 'determined', near: [lerp(960, 770, a), lerp(726, 526, a)], far: [1010, 716], nearBend: -1, farBend: -1, feet: [[925, 856], [985, 860]], knees: [1, 1]});
      const rowsIn = clamp01((shot_s + 0.1) / 1.0);
      return svg(cam(545, 900, 1.12, 1.0,
        <g>
          {K.sky(440, 28)}{K.tower(742, 500, 1.7)}{K.row(500, 0.62, 81, 0)}{K.road(500, 520, 540)}
          <g>{CROWD.map((d) => {const first = d.row === 9, late = (9 - d.row) * 0.075, k = first ? 1 : ease(clamp01((rowsIn * 1.5 - late * 0.9) / 0.3)); if (k <= 0) return d.row === 7 && d.i % 7 === 6 && a > 0 ? null : null;
            const turnAt = -0.62 + d.row * 0.055 + hash01(d.i * 3.9) * 0.16, h = first ? 1 : ease(clamp01((s - turnAt) / 0.2)), side = hash01(d.i * 8.3) > 0.5 ? 1 : -1;
            return <React.Fragment key={d.i}>{d.i === 79 && <g>{K.shadow(960, 866, 80)}{r.el}</g>}{K.fdog(d.x, d.y + (1 - k) * 60 * d.s, d.s * (0.6 + 0.4 * k), {col: d.col, turn: side * (1 - h) * 1.15, ears: first ? 1 : 0.15 + h * 0.85, sock: d.i % 9 === 0})}</React.Fragment>;})}</g>
        </g>));
    }
    // ============ s7-b: marigold rolls toward us edge by edge. Seven stay plain
    case 'edges': {
      const s = said('ninety', 0.31), wave = (shot_s - 0.02) / (shot_s - s + 0.34);
      return svg(cam(540, 800, 1.0, 1.09,
        <g>
          {K.sky(440, 28)}{K.tower(742, 500, 1.7)}{K.row(500, 0.62, 81, 0)}{K.road(500, 520, 540)}
          <g>{CROWD.map((d) => {const at = d.row / 10 + hash01(d.i * 2.3) * 0.1, k = PLAIN.includes(d.i) ? 0 : pop((wave - at) * 0.9, 0.24), hop = PLAIN.includes(d.i) ? 0 : Math.sin(clamp01((wave - at) * 4) * Math.PI) * 26;
            return K.fdog(d.x, d.y - hop * d.s, d.s, {col: d.col, ears: PLAIN.includes(d.i) ? 0.35 : 1, edge: p.accent2, edgeK: k * (d.row === 9 ? 0.7 : 1), sock: d.i % 9 === 0, tilt: Math.sin(t * 1.4 + d.i) * 2.5, key: d.i});})}</g>
        </g>));
    }
    // ============ s7-c: it leans on somebody's leg and a hand comes down to scratch its ear
    case 'lean': {
      const s = said('owners', 0.6), down = ease(clamp01((s + 0.42) / 0.36)), rub = down >= 1 ? Math.sin((s) * 24) * 12 : 0, tilt = lerp(-2, 13, ease(clamp01((shot_s) / 0.6))) + rub * 0.12;
      const leg = mix('#6b5b45', p.shade, 0.15);
      return svg(cam(520, 760, 1.0, 1.1,
        <g>
          {K.sky(520, 33)}{K.row(640, 1.0, 91, 0)}{K.road(640, 900, 1290)}{K.fence(-300, 640, 880, 170, 'lean')}
          {K.leash(250, 1610, 1.15, steel)}
          <g transform="translate(0 -76)"><path d="M700 -300 L700 1300 L870 1310 L880 -300 Z" fill={leg} {...st} strokeWidth={9} /><path d="M900 -300 L916 1290 L1090 1290 L1130 -300 Z" fill={mix(leg, p.shade, 0.3)} {...st} strokeWidth={9} /><path d="M760 200 Q780 700 750 1200 M980 300 Q1000 700 980 1180" stroke={mix(leg, p.ink, 0.3)} strokeWidth={7} fill="none" />
          <path d="M680 1290 L880 1296 L884 1400 L560 1400 Q566 1330 680 1290 Z M900 1286 L1100 1286 L1104 1392 L800 1396 Q800 1330 900 1286 Z" fill={mix(p.ink, '#5a4634', 0.45)} {...st} strokeWidth={9} />
          {K.fdog(500, 1392, 2.45, {col: BROWN, edge: p.accent2, edgeK: 0.5, ears: lerp(0.9, 0.35, down), tilt, closed: down > 0.8, turn: 0.15, sock: true})}
          {K.hand(lerp(960, 690, down) + rub, lerp(420, 560, down) + Math.abs(rub) * 0.4, 143 + rub * 0.6, 1.35, SKIN_V3[4], mix('#565d66', p.shade, 0.1), 'flat', -1)}
          {down >= 1 && [0, 1, 2].map((i) => <path key={i} d={`M${356 - i * 34} ${600 + i * 44} q-26 -14 -20 -42`} stroke={p.ink} strokeWidth={8} fill="none" strokeLinecap="round" opacity={clamp01((s) * 4)} />)}</g>
        </g>));
    }
    // ============ s8-a: the car pulls away and the small brown dog trots toward an open gate
    case 'survey': {
      const s = said('run', 0.64), go = Math.pow(clamp01((s + 0.55) / 1.4), 1.8), dx = lerp(210, 830, u);
      const gx = 800;
      return svg(cam(560, 820, 1.04, 1.0,
        <g>
          {K.sky(560, 37)}{K.tower(884, 720, 2.3)}{K.row(720, 1.0, 101, 0)}{K.road(720, 880, 930)}
          {K.raspas(210, 860, 1.0)}<Txt P={P} x={210} y={638} size={60}>RASPAS</Txt>{K.fence(-300, gx - 130, 868, 100, 'sa')}{K.fence(gx + 90, 1500, 868, 150, 'sb')}
          <path d={`M${gx - 130} 880 L${gx + 90} 880 L${gx + 30} 720 L${gx - 60} 720 Z`} fill={mix(p.paper, p.shade, 0.2)} stroke={p.ink} strokeWidth={5} />
          {/* the gate standing open, swung into the yard */}
          <g><path d={`M${gx + 90} 868 L${gx + 90} 706 L${gx + 40} 676 L${gx + 40} 820 Z`} fill={rgba(p.sky, 0.25)} stroke={p.ink} strokeWidth={13} strokeLinejoin="round" /><path d={`M${gx + 90} 868 L${gx + 90} 706 L${gx + 40} 676 L${gx + 40} 820 Z M${gx + 90} 780 L${gx + 40} 740`} fill="none" stroke={steel} strokeWidth={6} strokeLinejoin="round" /></g>
          <g transform={`translate(0 ${Math.sin(shot_s * 18) * 2.4 * clamp01(go * 9)})`}>{K.car(lerp(480, -520, go), 1078, 0.92, -1, -go * 1500, true)}</g>
          {go > 0.03 && [0, 1, 2].map((i) => <ellipse key={i} cx={lerp(480, -520, go) + 400 + i * 54} cy={1050 - i * 12} rx={(30 + i * 12) * clamp01(go * 6)} ry={(20 + i * 8) * clamp01(go * 6)} fill={rgba(p.paper, 0.6 - i * 0.15)} />)}
          {K.yard(1290, 37, 'bowl')}<g transform="translate(250 1800)"><circle r={96} fill={mix('#b4503e', p.shade, 0.05)} {...st} strokeWidth={9} /><path d="M-92 -20 Q0 40 92 -20 M-60 74 Q-20 0 -40 -84" stroke={p.paper} strokeWidth={11} fill="none" /></g>{K.dog(dx, 1600, 1.12, {col: BROWN, edge: p.accent2, phase: shot_s * 1.9, sock: true})}
        </g>));
    }
    // ============ s8-b: he swings the gate shut, the latch drops, and past it the tail lies in the dark
    case 'gate': {
      const c = said('check', 0.32), g = said('gate', 0.52), end = said('gate', 0.52) - 0.42;
      const sw = ease(clamp01((c + 0.72) / 0.72)), drop = clamp01((g + 0.1) / 0.1), z = ease(clamp01(end / 0.78)), bounce = jolt(g) * 10;
      const flickNow = Math.sin(t * 7) * (z > 0.05 || shot_s < 0.7 ? 0.9 : 0.15);
      const X0 = 170, W = lerp(80, 520, sw), GX = X0 + W;                       // the gate's free edge meets the post at x 860
      const ly = lerp(1080, 1030, sw);
      const r = act('gate', ZUNIGA, {hip: [938, 1210], sc: 1.6, turn: -0.4, lean: -7 + drop * 2, emotion: 'happy', near: [lerp(560, 756, sw), lerp(1050, 996, sw) + drop * 26 - bounce * 0.4], far: [980, 1230], nearBend: -1, farBend: -1, feet: [[950, 1676], [866, 1682]], knees: [-1, -1]});
      const push = `translate(540 1000) scale(${lerp(1.0, 1.07, z)}) translate(-540 ${lerp(-1000, -962, z)})`, ask = pop(g + 0.18, 0.24);
      return svg(<g>
        <g transform={push}>
          {K.sky(520, 41)}{K.row(610, 0.8, 111, 0)}{K.road(610, 630, 650)}
          {K.pickup(490, 760, 0.64, 1, K.tail(50, -8, 1.15, 1, flickNow))}
          <rect x={-600} y={826} width={2280} height={2000} fill={mix('#8f9572', p.shade, 0.18)} /><rect x={-600} y={806} width={2280} height={46} fill={mix(p.paper, p.shade, 0.26)} stroke={p.ink} strokeWidth={5} />
          <path d="M190 852 L700 852 L980 2000 L40 2000 Z" fill={mix(p.paper, p.shade, 0.22)} stroke={p.ink} strokeWidth={6} />
          <g>
            {K.fence(-300, X0 - 14, 1240, 400, 'gl')}
            {/* the gate */}
            <g><defs><pattern id="dc-gmesh" width={50} height={50} patternUnits="userSpaceOnUse"><path d="M0 0 L50 50 M50 0 L0 50" stroke={mix(p.shade, p.ink, 0.35)} strokeWidth={5} /></pattern></defs>
              <path d={`M${X0} 830 L${GX} ${lerp(890, 830, sw)} L${GX} ${lerp(1330, 1240, sw)} L${X0} 1240 Z`} fill="url(#dc-gmesh)" stroke={p.ink} strokeWidth={34} strokeLinejoin="round" /><path d={`M${X0} 830 L${GX} ${lerp(890, 830, sw)} L${GX} ${lerp(1330, 1240, sw)} L${X0} 1240 Z`} fill="none" stroke={steel} strokeWidth={18} strokeLinejoin="round" /></g>
            <path d={`M${X0 - 16} 1280 L${X0 - 16} 796`} stroke={p.ink} strokeWidth={46} strokeLinecap="round" /><path d={`M${X0 - 16} 1280 L${X0 - 16} 796`} stroke={steel} strokeWidth={28} strokeLinecap="round" />
            {K.dog(lerp(560, 430, clamp01(shot_s / 0.8)), 1672, 1.3, {col: BROWN, edge: p.accent2, dir: -1, phase: shot_s < 0.8 ? shot_s * 2 : 0, still: shot_s >= 0.8, sock: true, headUp: 1})}
            {K.shadow(910, 1682, 150)}{r.legs}{r.body}{r.far}
            <path d="M724 1300 L724 800" stroke={p.ink} strokeWidth={50} strokeLinecap="round" /><path d="M724 1300 L724 800" stroke={steel} strokeWidth={32} strokeLinecap="round" />
            {/* the latch */}
            <g transform={`translate(${GX - 14} ${ly}) rotate(${lerp(-74, 0, drop) + bounce})`}><path d="M0 -20 L120 -20 Q140 -20 140 0 L140 44 L96 44 L96 24 L0 24 Z" fill={p.accent2} stroke={p.ink} strokeWidth={9} strokeLinejoin="round" /><circle cx={6} cy={2} r={16} fill={steel} stroke={p.ink} strokeWidth={7} /></g>
            {r.near}
            {g > 0 && g < 0.35 && <g stroke={p.ink} strokeWidth={10} strokeLinecap="round" opacity={1 - g / 0.35}><path d="M610 980 l-60 -40 M600 1046 l-74 0 M616 1110 l-56 44" /></g>}
          </g>
        </g>
        {/* the ask, in the open sky over the pickup */}
        {ask > 0 && <g transform={`translate(510 480) scale(${lerp(0.7, 1, ask)}) translate(-510 -480)`} opacity={clamp01(ask * 3)}>
          <rect x={84} y={396} width={852} height={236} rx={14} fill={rgba(p.ink, 0.3)} transform="translate(9 12)" /><rect x={84} y={396} width={852} height={236} rx={14} fill={p.paper} {...st} strokeWidth={9} />
          {['Whose dog does your', 'whole street know', 'by name?'].map((q, i) => <Txt key={q} P={P} x={510} y={464 + i * 68} size={62} spacing={0.5}>{q}</Txt>)}
        </g>}
      </g>);
    }
    default:
      return svg(<rect width={1080} height={1920} fill={p.paper} />);
  }
};

export default DogCarFilm;
