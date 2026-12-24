import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {FilmRenderProps} from '../../../modern/types';
import {actionWindows, type DirectedScene} from '../../../lib/direction';
import type {FigureEmotion, FigurePose} from '../../../look/Figure';
import {ActingContext} from '../../../look/studio';
import {FigureV3, HAIR_V3, SKIN_V3, figureHandsV3, personFromSpec, type FigureV3Props} from '../../../look3/FigureV3';
import {Txt, clamp01, ease, hash01, jolt, lerp, mix, pop, rgba, usePaint} from '../2026-12-07/parts';
import {Above, Cased, Desk, DipNet, Dunes, Floor, Ledger, Pelican, Shallows, Skiff, TurtleSide, TurtleTop, Under, forecastAt, pastAt, pathOf, usePal} from './world';

/**
 * cold-stun-1223 (filed December 23rd, 2026): "Five days before the cold". The Coastal Dynamics Lab at Texas
 * A&M-Corpus Christi runs an AI model that predicts Laguna Madre water temperature up to five days ahead, so
 * agencies can ready rescue teams before cold water stuns green sea turtles. Every shot is a coded drawing in
 * look v3: ledger plate, slab type, overcast light. The lead is THE FORECAST LINE (cobalt, cased in paper): it
 * runs ahead of the last reading, fans into a range, and in `dip` it is the lagoon's own surface. It has no
 * face. Throughline: the dip net, dry on the skiff's rack (depth), pulled down (rack), bowed with a turtle
 * (scoop), empty and dripping (empty). People are new role ids for this story, unnamed and nobody's likeness.
 * BANDS: plate chips top left (y 250 to 400), captions from y 1250 down. The action sits between.
 */

const GARZA = personFromSpec('rescuer-garza', {
  skin: SKIN_V3[4], hair: 'bun', hairColor: HAIR_V3[1], hat: 'none',
  top: 'coveralls', shirt: '#b9a57c', pants: '#b9a57c', trim: '#55606a',
  face: {head: 'square', jaw: 'strong', age: 'wrinkles', glasses: 'none', facialHair: 'none', brows: 'straight', hairline: 'low'},
  body: {build: 'broad', posture: 'upright', height: 0.95, shoulders: 'wide'},
});
const GARZA_WARM = {...GARZA, top: 'tee' as const, shirt: '#6f7f86', pants: '#b9a57c'};
const TRAN = personFromSpec('rescuer-tran', {
  skin: SKIN_V3[2], hair: 'short', hairColor: HAIR_V3[0], hat: 'none',
  top: 'coveralls', shirt: '#2f5560', pants: '#2f5560', trim: '#e9e1cc',
  face: {head: 'long', jaw: 'strong', age: 'none', glasses: 'none', facialHair: 'stubble', brows: 'thin', hairline: 'low'},
  body: {build: 'slim', posture: 'upright', height: 1.07, shoulders: 'average'},
});
const CANTU = personFromSpec('forecaster-cantu', {
  skin: SKIN_V3[3], hair: 'short', hairColor: HAIR_V3[0], hat: 'none',
  top: 'jacket', shirt: '#e6dcc4', pants: '#3b4a52', trim: '#2f5560',
  face: {head: 'round', jaw: 'soft', age: 'none', glasses: 'round', facialHair: 'none', brows: 'thick', hairline: 'low'},
  body: {build: 'heavy', posture: 'upright', height: 0.98, shoulders: 'average'},
});

const svg = (children: React.ReactNode) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

export const ColdStunFilm: React.FC<FilmRenderProps> = ({board, shot, time_s, shot_s}) => {
  const frame = useCurrentFrame();
  const P = usePaint();
  const C = usePal(P);
  const p = C.p;
  const t = time_s;
  const W = actionWindows(board.scenes as DirectedScene[]);
  const since = (id: string) => (W[id] ? time_s - W[id].start : -1e9);
  const up = (s: number, d = 0.5) => ease(clamp01(s / d));
  const spoken = ((board as unknown as {words?: {word: string; start: number}[]}).words ?? []);
  /** seconds since the voice said a word inside this shot (negative before it), or since a fallback share of the shot */
  const said = (word: string, fallback: number) => {
    const hit = spoken.find((q) => q.start >= shot.start_s - 0.25 && q.start <= shot.start_s + shot.duration_s + 0.25
      && q.word.toLowerCase().replace(/[^a-z0-9']/g, '').startsWith(word));
    return hit ? time_s - hit.start : shot_s - fallback * shot.duration_s;
  };
  const beat = (s: number, before: FigurePose, after: FigurePose, d = 0.35) =>
    s < 0 ? {pose: before} : {pose: after, fromPose: before, poseBlend: clamp01(s / d)};
  const person = (who: Partial<FigureV3Props>, x: number, y: number, scale: number, pose: object, emotion: FigureEmotion,
    turn: number, lean = 0, extra: Partial<FigureV3Props> = {}) => (
    <g transform={`rotate(${lean} ${x} ${y - 250 * scale})`}>
      <FigureV3 frame={frame} x={x} y={y} scale={scale} {...who} {...pose} emotion={emotion} turn={turn} {...extra} />
    </g>
  );
  type Pt = [number, number];
  /**
   * An actor whose arms and legs are posed by where the fists and feet ARE. The rig gives the head and body,
   * leaned about the hip. Its own limbs are clipped away, and two-bone limbs in the rig's line, width and cloth are
   * solved from the same shoulders and hips. `near` is the arm on the viewer's side, `far` the other one.
   */
  const act = (id: string, who: Partial<FigureV3Props>, o: {hip: Pt; sc: number; turn: number; front?: boolean; lean?: number; emotion: FigureEmotion;
    near: Pt; far: Pt; nearBend?: 1 | -1; farBend?: 1 | -1; nearOpen?: boolean; farOpen?: boolean; feet?: [Pt, Pt]; knees?: [1 | -1, 1 | -1]; kneeling?: boolean; armK?: number}) => {
    const D = Math.PI / 180, dir = o.turn < 0 ? -1 : 1, k = who.body?.height ?? 1, H = 560 * k, sc = o.sc, lean = o.lean ?? 0;
    const yaw = (o.front ? 0 : 0.36 + 0.64 * Math.abs(o.turn)) * 84 * D, sn = Math.sin(yaw), cs = Math.cos(yaw);
    const hh = {oval: 44, round: 42, long: 47, square: 44, heart: 44}[who.face?.head ?? 'oval'];
    const W0 = {oval: 33, round: 36, long: 31, square: 34, heart: 34}[who.face?.head ?? 'oval'];
    const b = {slim: {sw: 50, chest: 44, waist: 36, hip: 40, depth: 28, belly: 0, arm: 18, thigh: 42, calf: 29}, average: {sw: 56, chest: 50, waist: 43, hip: 45, depth: 32, belly: 3, arm: 20, thigh: 47, calf: 32},
      broad: {sw: 64, chest: 58, waist: 48, hip: 48, depth: 36, belly: 4, arm: 23, thigh: 50, calf: 35}, heavy: {sw: 62, chest: 60, waist: 60, hip: 56, depth: 44, belly: 14, arm: 24, thigh: 56, calf: 39}}[who.body?.build ?? 'average'];
    const pw = (q: number, d: number) => q * cs + d * sn;
    const swp = pw(b.sw * {narrow: 0.92, average: 1, wide: 1.08}[who.body?.shoulders ?? 'average'], b.depth * 0.5);
    const chinY = -H + 2 * hh, shTop = chinY + 10, SY = shTop + 25, hipY = -0.49 * H, hem = hipY + (who.top === 'jacket' ? 23 : 12);
    const put = (lx: number, ly: number): Pt => {
      const dx = lx * dir * sc, dy = (ly - hipY) * sc, a = lean * D;
      return [o.hip[0] + dx * Math.cos(a) - dy * Math.sin(a), o.hip[1] + dx * Math.sin(a) + dy * Math.cos(a)];
    };
    const cW = pw(b.chest, b.depth) + 5, wW = pw(b.waist, b.depth) + 5, hW = pw(b.hip, b.depth * 0.9) + 5, S = swp + 4;
    const clip = `M-18 ${shTop - 2} L-18 ${chinY + 3} L${-W0 - 6} ${chinY + 1} L${-W0 - 15} ${chinY - 16} L${-W0 - 16} ${-H - 50} L${W0 + 20} ${-H - 50} L${W0 + 20} ${chinY - 14} L${W0 + 9} ${chinY + 4} L18 ${chinY + 5} L18 ${shTop - 2} L${swp * 0.66} ${shTop} L${S - 5} ${shTop + 8} L${S} ${shTop + 20} L${cW + 3 * sn} ${SY + 36} L${wW + b.belly * sn} ${hipY - 0.075 * H} L${hW} ${hipY - 4} L${hW} ${hem} L${-hW} ${hem} L${-hW} ${hipY - 4} L${-wW + b.belly * 0.3 * sn} ${hipY - 0.075 * H} L${-cW} ${SY + 36} L${-S} ${shTop + 20} L${-S + 5} ${shTop + 8} L${-swp * 0.66} ${shTop} Z`;
    const tame = (c: string) => {
      const n = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
      const l = Math.round(0.299 * n[0] + 0.587 * n[1] + 0.114 * n[2]).toString(16).padStart(2, '0');
      return mix(mix(c, `#${l}${l}${l}`, 0.3), p.paper, 0.06);
    };
    const cloth = tame(who.shirt ?? '#888888'), leg = tame(who.pants ?? '#888888'), skin = who.skin ?? '#aa7744', LW = 3.2 * sc;
    const ik = (a: Pt, q: Pt, l1: number, l2: number, bend: number): [Pt, Pt] => {
      const d0 = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1, d = Math.min(d0, (l1 + l2) * 0.998), ux = (q[0] - a[0]) / d0, uy = (q[1] - a[1]) / d0;
      const m = (d * d + l1 * l1 - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - m * m)) * bend;
      return [[a[0] + ux * m - uy * h, a[1] + uy * m + ux * h], [a[0] + ux * d, a[1] + uy * d]];
    };
    const L = (...q: Pt[]) => 'M' + q.map((v) => `${v[0].toFixed(1)} ${v[1].toFixed(1)}`).join(' L');
    const arm = (side: 1 | -1, q: Pt, bend: 1 | -1, open?: boolean) => {
      const a = put(side * (swp - b.arm * 0.55), SY), [e, w] = ik(a, q, 0.18 * H * sc * (o.armK ?? 1), 0.165 * H * sc * (o.armK ?? 1), bend);
      const dark = side * dir === 1, col = dark ? mix(cloth, p.shade, 0.24) : cloth, sk = dark ? mix(skin, p.shade, 0.26) : skin;
      const aw = b.arm * sc, fw = (b.arm - 3) * sc, an = Math.atan2(w[1] - e[1], w[0] - e[0]) / D, hs = (b.arm / 20) * sc;
      return {w, el: (
        <g strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d={L(a, e)} stroke={p.ink} strokeWidth={aw + 2 * LW} /><path d={L(e, w)} stroke={p.ink} strokeWidth={fw + 2 * LW} />
          <circle cx={a[0]} cy={a[1]} r={aw / 2 + LW + 1} fill={col} />
          <path d={L(e, w)} stroke={col} strokeWidth={fw} /><path d={L(a, e)} stroke={col} strokeWidth={aw} />
          {/* a crease at the elbow, on the inside of the bend */}
          <path d={`M${e[0] - 5 * sc} ${e[1] - 1 * sc} q${5 * sc} ${3 * sc} ${9 * sc} ${-2 * sc}`} stroke={p.ink} strokeWidth={1.3 * sc} opacity={0.5} />
          <g transform={`translate(${w[0]} ${w[1]}) rotate(${an}) scale(${hs})`} fill={sk} stroke={p.ink} strokeWidth={2.4}>
            {open ? <g>
              <path d="M10 -5 L27 -8 M12 -1 L31 -1 M11 4 L28 6" stroke={p.ink} strokeWidth={8.6} /><path d="M10 -5 L27 -8 M12 -1 L31 -1 M11 4 L28 6" stroke={sk} strokeWidth={4.6} />
              <path d={`M4 ${-6 * bend} L15 ${-15 * bend}`} stroke={p.ink} strokeWidth={9} /><path d={`M4 ${-6 * bend} L15 ${-15 * bend}`} stroke={sk} strokeWidth={5} />
              <path d="M-2 -7 Q8 -10 15 -7 L15 7 Q6 9 -2 7 Z" /><path d="M11 -5 L15 -5.4 M11 -1 L16 -1 M11 4 L15 4" stroke={sk} strokeWidth={4} />
            </g> : <g><ellipse cx={7} cy={0} rx={10} ry={7.6} /><ellipse cx={6} cy={-6} rx={4.4} ry={3} strokeWidth={2} /></g>}
          </g>
        </g>
      )};
    };
    const far = arm(1, o.far, o.farBend ?? 1, o.farOpen), near = arm(-1, o.near, o.nearBend ?? 1, o.nearOpen);
    const legs = o.feet && [1, -1].map((side, i) => {
      const q = o.feet![i], a = put(side * b.hip * 0.46 * cs, hipY + 2);
      const [kn, an] = ik(a, [q[0], q[1] - 18 * sc], 0.225 * H * sc, (0.265 * H - 20) * sc, (o.knees ?? [-1, -1])[i] * dir);
      const col = side * dir === 1 ? mix(leg, p.shade, 0.24) : leg, d = dir * sc;
      const shoe = o.kneeling && i === 1 ? `translate(${an[0]} ${an[1]}) rotate(${dir * 70})` : `translate(${an[0]} ${an[1]})`;
      return (
        <g key={side} strokeLinecap="round" fill="none">
          <path d={L(a, kn)} stroke={p.ink} strokeWidth={b.thigh * sc + 2 * LW} /><path d={L(kn, an)} stroke={p.ink} strokeWidth={b.calf * sc + 2 * LW} />
          <path d={L(kn, an)} stroke={col} strokeWidth={b.calf * sc} /><path d={L(a, kn)} stroke={col} strokeWidth={b.thigh * sc} />
          <path transform={shoe} d={`M${-13 * d} ${18 * sc} L${-14 * d} ${2 * sc} Q${2 * d} ${-6 * sc} ${13 * d} ${3 * sc} Q${30 * d} ${8 * sc} ${28 * d} ${18 * sc} Z`} fill={mix(p.ink, '#5a4634', 0.45)}
            stroke={p.ink} strokeWidth={LW} strokeLinejoin="round" />
        </g>
      );
    });
    const body = (
      <g transform={`translate(${o.hip[0]} ${o.hip[1]}) rotate(${lean}) scale(${sc}) translate(0 ${-hipY})`}>
        <clipPath id={`cs-act-${id}`}><path d={clip} transform={`scale(${dir} 1)`} /></clipPath>
        <g clipPath={`url(#cs-act-${id})`}>
          <ActingContext.Provider value={null}>
            <FigureV3 frame={frame} x={0} y={0} scale={1} {...who} body={{...who.body, ...(o.front ? {view: 'front' as const} : {})}} pose="reach" fromPose="panic" poseBlend={0.157} emotion={o.emotion} turn={o.turn} />
          </ActingContext.Provider>
        </g>
      </g>
    );
    return {legs: <g>{legs}</g>, body, far: far.el, near: near.el, n: near.w, f: far.w, el: <g>{legs}{body}{far.el}{near.el}</g>};
  };
  const shadow = (x: number, y: number, w: number) => <ellipse cx={x} cy={y} rx={w} ry={w * 0.12} fill={rgba(p.ink, 0.24)} />;
  const between = (a: Pt, b: Pt, u: number): Pt => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  /** a closed fist drawn over whatever it grips; `rot` lays the knuckles along the prop */
  const grip = ([x, y]: [number, number], who: Partial<FigureV3Props>, sc: number, rot = 0) => (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${sc})`}>
      <rect x={-10} y={-11} width={20} height={22} rx={7} fill={who.skin} stroke={p.ink} strokeWidth={2.6} />
      <path d="M-3 -5.5 L9 -5.5 M-3 0 L9 0 M-3 5.5 L9 5.5" stroke={p.ink} strokeWidth={1.6} strokeLinecap="round" />
      <path d="M-10 -4 Q-3 -9 1 -3" fill="none" stroke={p.ink} strokeWidth={1.8} strokeLinecap="round" />
    </g>
  );
  /** a pointer held in a fist at a, its tip at b, its butt sticking out behind the fist */
  const pointer = (a: [number, number], b: [number, number], total: number) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, back = Math.max(26, total - d);
    const q = `M${a[0] - ((b[0] - a[0]) / d) * back} ${a[1] - ((b[1] - a[1]) / d) * back} L${b[0]} ${b[1]}`;
    return <g><path d={q} stroke={p.ink} strokeWidth={15} strokeLinecap="round" /><path d={q} stroke={C.woodLt} strokeWidth={8} strokeLinecap="round" /></g>;
  };
  const degOf = (a: [number, number], b: [number, number]) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  /** slab lettering inside a drawing, on a paper tab so it reads on water and sky */
  const tab = (text: string, x: number, y: number, size = 52, on = 1, accent = false) => on > 0 && (
    <g transform={`translate(${x} ${y}) scale(${pop(on)})`}>
      <rect x={-(text.length * size * 0.33 + 22)} y={-size * 0.8} width={text.length * size * 0.66 + 44} height={size * 1.16} fill={p.paper}
        stroke={accent ? p.accent : p.ink} strokeWidth={5} />
      <Txt P={P} x={0} y={size * 0.12} size={size} fill={accent ? p.accent : p.ink} spacing={2}>{text}</Txt>
    </g>
  );
  const rings = (x: number, y: number, s: number, col: string, n = 3) => s > 0 && (
    <g>
      {Array.from({length: n}).map((_, i) => {
        const q = clamp01((s - i * 0.18) / 1.1);
        return q > 0 && q < 1 && <ellipse key={i} cx={x} cy={y} rx={20 + q * 120} ry={5 + q * 26} fill="none" stroke={col} strokeWidth={5 * (1 - q) + 1}
          opacity={1 - q} />;
      })}
    </g>
  );
  const bubbles = (x: number, y: number, k: number, n = 6) => (
    <g opacity={k}>
      {Array.from({length: n}).map((_, i) => {
        const ph = (t * 0.7 + i / n) % 1;
        return <circle key={i} cx={x + Math.sin(t * 3 + i * 2) * 14 + (hash01(i) - 0.5) * 60} cy={y - ph * 260} r={5 + hash01(i * 3) * 7} fill="none"
          stroke={p.paper} strokeWidth={3.5} opacity={1 - ph} />;
      })}
    </g>
  );

  // ---- the lab's chart, shared by lab, fan, five and call. A box (x, y, w, h); temperature 44 to 66.
  type Box = {x: number; y: number; w: number; h: number};
  const ty = (b: Box, temp: number) => b.y + b.h - ((temp - 44) / 22) * b.h;
  const chart = (b: Box, o: {now?: number; reach?: number; fan?: number; sag?: number; days?: boolean; past?: number; fifty?: boolean; tag?: [number, number]}) => {
    const now = o.now ?? 0.36;
    const nx = b.x + b.w * now;
    const [tgx, tgy] = o.tag ?? [64, -66]; // where the 50 label sits off its line, clear of an arm
    const pastPts: [number, number][] = [];
    const pastTo = o.past ?? 1;
    for (let i = 0; i <= 40 * pastTo; i++) pastPts.push([b.x + 16 + ((nx - b.x - 16) * i) / 40, ty(b, pastAt(i / 40))]);
    const reach = clamp01(o.reach ?? 0);
    const linePts: [number, number][] = [];
    for (let i = 0; i <= 40 * reach; i++) linePts.push([nx + ((b.x + b.w - 24 - nx) * i) / 40, ty(b, forecastAt(i / 40, o.sag ?? 0) + (pastAt(1) - forecastAt(0, o.sag ?? 0)) * Math.max(0, 1 - i / 8))]);
    const fan = clamp01(o.fan ?? 0);
    const members = [];
    if (fan > 0) {
      for (let m = 0; m < 11; m++) {
        const off = (m - 5) / 5;
        const pts: [number, number][] = [];
        for (let i = 0; i <= 40 * fan; i++) {
          const u = i / 40;
          const spread = off * (0.6 + 5.2 * u) + 1.1 * Math.sin(u * 13 + m * 2.1) * u;
          pts.push([nx + ((b.x + b.w - 24 - nx) * i) / 40, ty(b, forecastAt(u, o.sag ?? 0) + spread + (pastAt(1) - forecastAt(0, o.sag ?? 0)) * Math.max(0, 1 - u * 5))]);
        }
        members.push(<path key={m} d={pathOf(pts)} fill="none" stroke={p.accent} strokeWidth={3.2} opacity={0.5} strokeLinejoin="round" />);
      }
    }
    return (
      <g>
        <Ledger C={C} x={b.x} y={b.y} w={b.w} h={b.h} rows={6} />
        {o.days && [1, 2, 3, 4, 5].map((d) => {
          const dx = nx + ((b.x + b.w - 24 - nx) * (d - 0.5)) / 5;
          return (
            <g key={d}>
              <path d={`M${nx + ((b.x + b.w - 24 - nx) * d) / 5} ${b.y + 8} l0 ${b.h - 16}`} stroke={C.rule} strokeWidth={3} strokeDasharray="10 10" />
              <Txt P={P} x={dx} y={b.y - 16} size={52} fill={p.ink}>{String(d)}</Txt>
            </g>
          );
        })}
        {o.fifty !== false && (
          <g>
            <path d={`M${b.x + 10} ${ty(b, 50)} L${b.x + b.w - 10} ${ty(b, 50)}`} stroke={p.accent} strokeWidth={5} strokeDasharray="18 12" />
            <rect x={b.x + tgx} y={ty(b, 50) + tgy} width={130} height={58} fill={p.paper} stroke={p.accent} strokeWidth={4} />
            <Txt P={P} x={b.x + tgx + 65} y={ty(b, 50) + tgy + 46} size={48} fill={p.accent}>50°F</Txt>
          </g>
        )}
        <path d={`M${nx} ${b.y + 8} L${nx} ${b.y + b.h - 8}`} stroke={p.ink} strokeWidth={4} />
        {pastPts.length > 1 && <path d={pathOf(pastPts)} fill="none" stroke={p.ink} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" />}
        <clipPath id="cs-fan"><rect x={b.x} y={b.y} width={b.w} height={b.h} /></clipPath>
        <g clipPath="url(#cs-fan)">{members}</g>
        {linePts.length > 1 && <Cased C={C} d={pathOf(linePts)} w={13} />}
        {pastTo >= 1 && <circle cx={nx} cy={ty(b, pastAt(1))} r={13} fill={p.paper} stroke={p.ink} strokeWidth={6} />}
      </g>
    );
  };

  /** the lab room: a wall, a window on the flat bay, a desk */
  const labRoom = (win: Box | null) => (
    <g>
      <rect x={-180} y={-20} width={1440} height={1960} fill={C.wall} />
      <path d="M-180 236 L1260 236" stroke={C.wallDk} strokeWidth={10} />
      {win && (
        <g>
          <clipPath id="cs-win"><rect x={win.x} y={win.y} width={win.w} height={win.h} /></clipPath>
          <g clipPath="url(#cs-win)">
            <rect x={win.x} y={win.y} width={win.w} height={win.h} fill={C.sky} />
            <path d={`M${win.x} ${win.y + 60} q90 -20 190 0 q-90 14 -190 0 Z`} fill={C.skyLt} />
            <rect x={win.x} y={win.y + win.h * 0.52} width={win.w} height={win.h} fill={mix(C.warm, C.cold, 0.5)} />
            <rect x={win.x} y={win.y + win.h * 0.52} width={win.w} height={22} fill={mix(C.cold, C.sky, 0.6)} />
            <Dunes C={C} y={win.y + win.h * 0.52} s={0.5} seed={3} wind={16} />
            {Array.from({length: 16}).map((_, i) => {
              const d = (i % 4) / 3, w = lerp(16, 40, d), x = win.x + ((hash01(i * 3.3) * win.w + t * 12) % win.w);
              return <path key={i} d={`M${x} ${win.y + win.h * (0.6 + d * 0.34)} q${w / 4} -7 ${w / 2} -3 q${w / 4} 2 ${w / 2} 4`} fill="none" stroke={i % 3 ? p.paper : C.coldDk} strokeWidth={3} strokeLinecap="round" />;
            })}
            <Pelican C={C} x={win.x + 60 + ((t * 26) % 260)} y={win.y + 52} s={0.42} flap={Math.sin(t * 5)} />
          </g>
          <rect x={win.x} y={win.y} width={win.w} height={win.h} fill="none" stroke={p.ink} strokeWidth={7} />
          <path d={`M${win.x + win.w * 0.5} ${win.y} l0 ${win.h}`} stroke={p.ink} strokeWidth={6} />
          <rect x={win.x - 14} y={win.y + win.h} width={win.w + 28} height={18} fill={C.wallDk} stroke={p.ink} strokeWidth={4} />
        </g>
      )}
    </g>
  );
  /** his desk chair, its back behind him */
  const chair = (x: number, y: number) => (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-132 -330 Q-150 -350 -118 -356 L36 -350 Q62 -346 60 -320 L54 60 L-116 60 Z" fill={mix(p.shade, p.ink, 0.25)} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
      <path d="M-132 -330 L-116 60 L-88 60 L-104 -344 Z" fill={mix(p.shade, p.paper, 0.12)} />
      <path d="M-70 -190 l60 8" stroke={p.ink} strokeWidth={4} opacity={0.4} strokeLinecap="round" />
    </g>
  );

  // ---- s8-a: a bare hand in grey water. A function, so the shot after it can hold the picture until the voice moves on
  const testShot = (q: number) => {
    const WL = 960, floor = 1640;
    const dipk = ease(clamp01((q - 0.12) / 0.7)), known = up(said('warms', 0.5), 0.5), bob = Math.sin(t * 1.5) * 4;
    const px: Pt = [lerp(560, 700, dipk), lerp(800, 1006, dipk) + known * 8];
    const his = act('tran-test', TRAN, {hip: [255, 925 + bob], sc: 1.95, turn: 0.04, lean: lerp(14, 33, dipk) + known * 4, emotion: 'worried', armK: 1.13, near: px, far: [470, 868 + bob], nearBend: 1, farBend: -1, nearOpen: true});
    return svg(
      <g>
        <Above C={C} t={t} H={600} cold={1} front={1} marker={930} island={null} seed={10} />
        {his.body}{his.far}
        {/* the gunwale he leans over, and the glove he pulled off */}
        <g transform={`translate(0 ${bob})`}>
          <path d={`M-180 866 L470 866 Q540 864 580 836 L540 ${WL + 60} Q520 ${WL + 90} 450 ${WL + 90} L-180 ${WL + 90} Z`} fill={C.hull} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
          <path d={`M-180 ${WL - 4} L552 ${WL - 4} L540 ${WL + 60} Q520 ${WL + 90} 450 ${WL + 90} L-180 ${WL + 90} Z`} fill={C.hullDk} />
          <path d="M-180 866 L470 866 Q540 864 580 836 L574 868 Q540 900 470 902 L-180 902 Z" fill={C.wood} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
          <g transform="translate(120 862) rotate(-5)">
            <path d="M-60 0 Q-62 -34 -30 -40 L30 -42 Q46 -62 60 -52 Q66 -44 54 -34 L92 -34 Q104 -26 92 -18 L98 -12 Q100 -2 86 0 Z" fill={mix(p.ground, p.accent2, 0.25)} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
            <path d="M-32 -40 L-34 0 M54 -34 L40 -26 M92 -18 L56 -16" stroke={p.ink} strokeWidth={3.5} strokeLinecap="round" />
          </g>
        </g>
        {grip(his.f, TRAN, 1.95, 90)}
        {/* one of them already hanging in the grey, over grass gone grey */}
        <Floor C={C} y={floor} t={t} cold={() => 1} seed={9} />
        <TurtleSide C={C} x={560 + Math.sin(t * 0.8) * 14} y={1440 + Math.sin(t * 1.1) * 10} s={1.5} rot={9 + Math.sin(t * 0.9) * 3} limp={1} grey={0.75} />
        <Shallows C={C} y={WL} floor={floor - 20} t={t} cold={1} o={0.5} />
        {/* his bare arm, in front of the surface it breaks */}
        {his.near}
        <clipPath id="cs-dunk"><rect x={-180} y={WL + 8} width={1440} height={400} /></clipPath>
        <rect x={-180} y={WL + 8} width={1440} height={140} fill={C.cold} opacity={0.42 * dipk} clipPath="url(#cs-dunk)" />
        {rings(his.n[0] - 10, WL + 10, dipk >= 1 ? (q % 1.1) : -1, p.paper, 3)}
        {dipk > 0.8 && <path d={`M${his.n[0] - 74} ${WL + 6} q60 -16 128 2`} fill="none" stroke={p.paper} strokeWidth={8} strokeLinecap="round" />}
      </g>,
    );
  };

  switch (shot.view) {
    // ================================================================= s1-a: the turtle strokes toward the lens and the cold comes down
    case 'stroke': {
      const s = since('s1-stall');
      // the cold leans on the surface, then drops through the whole frame on the word
      const cold = 0.1 * ease(clamp01(shot_s / 1.2)) + 0.92 * Math.pow(clamp01((s + 0.42) / 0.62), 2.2);
      const hit = jolt(s - 0.18);
      const ph = shot_s * 7.4;
      const halt = up(s, 0.28);
      const go = Math.sin(ph) * (1 - halt), go2 = Math.sin(ph - 0.35) * (1 - halt);
      // stopped, the flippers go slack and hang straight down past the head, one after the other
      const slack = halt + 0.1 * jolt(s - 0.25), late = up(s - 0.14, 0.34) + 0.1 * jolt(s - 0.42);
      const grow = ease(clamp01(shot_s / 1.9));
      return svg(
        <g>
          <Under C={C} t={t} top={300} floor={1610} cold={cold} seed={1} />
          <ellipse cx={560} cy={1690} rx={lerp(200, 280, grow)} ry={30} fill={rgba(p.ink, 0.22)} />
          {bubbles(250, 1180, 1 - halt, 6)}
          {halt < 1 && [-1, 1].map((d) => <path key={d} d={`M${540 + d * 330} ${1010 - go * 50} q${d * 40} -70 ${d * 10} -150`} fill="none" stroke={p.paper} strokeWidth={6} strokeLinecap="round"
            opacity={0.7 * Math.abs(Math.cos(ph)) * (1 - halt)} />)}
          <TurtleTop C={C} x={535 + Math.sin(ph * 0.5) * 12 * (1 - halt)} y={lerp(985, 1030, grow) + go * 16 + up(s, 1.2) * 26 + hit * 18} s={lerp(1.72, 2.08, grow)}
            rot={180 + Math.sin(ph * 0.5) * 4 * (1 - halt) - halt * 9} stroke={go * 0.8} aims={[lerp(-14 + go * 40, -84, slack), lerp(-14 + go2 * 40, -72, late)]} grey={halt * 0.5} />
        </g>,
      );
    }
    // ================================================================= s2-a: four feet, at a rescuer's chest
    case 'depth': {
      const s = said('averages', 0.3), four = said('four', 0.65);
      const WL = 930, floor = 1660;
      // she lifts the pole, drives it down with both fists and her back, then looks up its length
      const wind = up(s + 0.75, 0.4), plant = ease(clamp01((s + 0.12) / 0.2)), read = up(four + 0.1, 0.45);
      const poleY = -120 * wind * (1 - plant) + jolt(s - 0.08) * 12;
      const px = 775, lean = lerp(lerp(8, 1, wind), 24, plant) - read * 11;
      const her = act('garza-pole', GARZA, {hip: [385 + plant * 14, 1118 + plant * 34 - read * 16], sc: 2.05, turn: 0.04, lean, emotion: read > 0.4 ? 'thinking' : 'determined',
        near: [px, 850 + poleY - read * 18], far: [px, 745 + poleY - read * 18], nearBend: 1, farBend: 1, feet: [[470, floor + 26], [300, floor + 34]], knees: [-1, -1]});
      return svg(
        <g>
          <Above C={C} t={t} H={600} cold={0} front={0} marker={940} island={150} seed={1} birds={[[600, 470, 0.7], [720, 440, 0.55]]} />
          <Skiff C={C} x={250} y={WL + 6} s={0.92} bob={Math.sin(t * 1.6) * 6} rackX={-90}>
            <DipNet C={C} x={-12} y={-336} rot={4 + Math.sin(t * 1.3) * 2} s={0.8} len={250} />
          </Skiff>
          <Floor C={C} y={floor} t={t} seed={2} />
          {shadow(385, floor + 34, 190)}
          {her.legs}{her.body}{her.far}
          {/* the pole, banded by the foot */}
          <g transform={`translate(${px} ${poleY})`}>
            <rect x={-13} y={520} width={26} height={floor - 500} fill={p.paper} stroke={p.ink} strokeWidth={5} />
            {[0, 1, 2, 3].map((i) => <rect key={i} x={-13} y={floor - (i + 1) * ((floor - WL) / 4)} width={26} height={(floor - WL) / 8} fill={p.ink} />)}
            <rect x={-13} y={520} width={26} height={60} fill={C.wood} stroke={p.ink} strokeWidth={5} />
          </g>
          {grip(her.f, GARZA, 2.05)}{her.near}{grip(her.n, GARZA, 2.05)}
          <Shallows C={C} y={WL} floor={floor - 26} t={t} o={0.52} />
          {rings(390, WL + 4, t % 1.6, p.paper, 2)}
          {rings(px, WL + 4, s - 0.05, p.paper)}
          {/* silt off the bottom where the pole lands */}
          {s > 0 && s < 1.2 && [-1, 1, -0.5, 0.6].map((d, i) => <circle key={i} cx={px + d * (30 + s * 90)} cy={floor - 6 - s * (26 + i * 8)} r={(14 + s * 22) * (1 - s / 1.2)} fill={C.sandLt} stroke={C.sandDk} strokeWidth={3} />)}
          {/* the measure */}
          {four > 0 && (
            <path d={`M880 ${WL + 20} L920 ${WL + 20} M900 ${WL + 20} L900 ${lerp(WL + 20, floor - 8, up(four, 0.35))} M880 ${lerp(WL + 20, floor - 8, up(four, 0.35))} l40 0`} stroke={p.ink} strokeWidth={8} strokeLinecap="round" />
          )}
        </g>,
      );
    }
    // ================================================================= s2-b: a front crosses, and a thin slab of water chills top to bottom
    case 'chill': {
      const sf = said('front', 0.2), sc = since('s2-chill');
      const front = clamp01((sf + 0.5) / 1.6);
      const chill = up(sc + 0.15, 0.9);
      const top = 860, floor = 1440;
      const sweep = lerp(1200, -260, chill);
      const isCold = (x: number) => clamp01((x - sweep - 60) / 120);
      const brace = up(sf + 0.05, 0.4), bob = Math.sin(t * 2) * 5 * (1 + front);
      return svg(
        <g>
          <Above C={C} t={t} H={620} cold={chill * 0.9} front={front} marker={330} island={150} seed={4} />
          {Array.from({length: 9}).map((_, i) => <path key={i} d={`M${1180 - ((t * 900 + i * 190) % 1300)} ${470 + (i % 5) * 74} l${-110 - i * 8} 14`} stroke={p.paper} strokeWidth={5} strokeLinecap="round" opacity={0.65 * front} />)}
          <g transform={`translate(0 ${bob}) rotate(${front * 1.6} 700 ${top})`}>
            <Skiff C={C} x={690} y={top + 4} s={0.86} bob={0}>
              <DipNet C={C} x={-228} y={-336} rot={8 + front * 16 + Math.sin(t * 6) * 4 * front} s={0.8} len={250} />
            </Skiff>
            {/* she turns into the wind and hugs her arms in */}
            {person(GARZA, 822, top - 76, 1.02, beat(sf + 0.05, 'stand', 'crossed', 0.4), sf > 0.05 ? 'worried' : 'neutral', 0.04, -brace * 7 + Math.sin(t * 7) * front)}
          </g>
          {/* the lagoon cut in section: shallow water on sand */}
          <rect x={-180} y={top} width={1440} height={floor - top + 60} fill={C.warm} />
          {[100, 420, 760].map((x, i) => <path key={i} d={`M${x} ${top} l110 0 l-70 ${floor - top} l-120 0 Z`} fill={mix(C.warm, p.paper, 0.3)} opacity={0.5} />)}
          <path d={`M${sweep} ${top} L1260 ${top} L1260 ${floor + 50} L${sweep + 210} ${floor + 50} Q${sweep + 70} ${(top + floor) / 2} ${sweep} ${top} Z`} fill={C.cold} />
          <path d={`M${sweep} ${top} Q${sweep + 70} ${(top + floor) / 2} ${sweep + 210} ${floor + 50}`} fill="none" stroke={C.coldLt} strokeWidth={12} strokeLinecap="round" />
          <Floor C={C} y={floor} t={t} cold={isCold} seed={3} />
          <path d={`M-180 ${top} ${Array.from({length: 18}).map((_, i) => `Q${-140 + i * 80} ${top + Math.sin(t * 3 + i) * (6 + front * 12)} ${-100 + i * 80} ${top}`).join(' ')}`} fill="none" stroke={p.paper} strokeWidth={9} strokeLinecap="round" />
          <TurtleSide C={C} x={lerp(420, 380, clamp01(shot_s / 1.5))} y={1318 + up(sc - 0.5, 0.8) * 22} s={0.86} stroke={Math.sin(t * 6) * (1 - isCold(360))} face={-1} grey={isCold(360) * 0.5} limp={isCold(360) * 0.7} />
          {/* the depth, measured */}
          <path d={`M60 ${top + 16} L60 ${floor - 14} M38 ${top + 16} L82 ${top + 16} M38 ${floor - 14} L82 ${floor - 14}`} stroke={p.ink} strokeWidth={8} strokeLinecap="round" />
        </g>,
      );
    }
    // ================================================================= s3-a: the thermometer falls through 50
    case 'fifty': {
      const s = since('s3-fifty');
      const fall = ease(clamp01((shot_s - 0.1) / 1.1));
      const temp = lerp(58, 46.5, fall);
      const WL = 1330, tx = 330;
      const yOf = (v: number) => 905 - ((v - 40) / 30) * 430;
      const crossed = temp < 50;
      const liquid = crossed ? C.coldDk : C.warmDk;
      const dip = up(shot_s - 0.05, 0.7), wince = up(s - 0.1, 0.25), bob = Math.sin(t * 1.8) * 5;
      const her = act('garza-read', GARZA, {hip: [905, 1130 + bob], sc: 1.95, turn: -0.04, lean: lerp(-14, -27, dip) + wince * 7, emotion: crossed ? 'worried' : 'thinking',
        near: [560, lerp(1010, 1026, dip) + bob], far: [lerp(620, 498, dip), lerp(760, 716, dip) + wince * 6], nearBend: -1, farBend: -1});
      return svg(
        <g>
          <Above C={C} t={t} H={560} cold={0.35 + fall * 0.6} front={1} marker={null} island={960} seed={5} />
          {/* the stake, standing in the water */}
          <rect x={tx - 160} y={420} width={40} height={1500} fill={C.wood} stroke={p.ink} strokeWidth={5} />
          <rect x={tx - 158} y={422} width={13} height={1500} fill={C.woodLt} />
          {her.body}{her.far}
          {/* the thermometer on its board */}
          <g>
            <rect x={tx - 118} y={424} width={286} height={600} fill={p.paper} stroke={p.ink} strokeWidth={6} />
            <rect x={tx + 146} y={427} width={20} height={594} fill={mix(p.paper, p.shade, 0.3)} />
            <circle cx={tx - 96} cy={446} r={6} fill={C.steel} stroke={p.ink} strokeWidth={3} /><circle cx={tx + 128} cy={1002} r={6} fill={C.steel} stroke={p.ink} strokeWidth={3} />
            {/* 50 is the only sourced mark, so it is the only one that carries a number */}
            {[40, 45, 50, 55, 60, 65, 70].map((v) => <path key={v} d={`M${tx - 10} ${yOf(v)} l${v % 10 ? 28 : 46} 0`} stroke={v === 50 ? p.accent : p.ink} strokeWidth={v === 50 ? 10 : v % 10 ? 4 : 6} />)}
            <Txt P={P} x={tx + 88} y={yOf(50) + 28} size={80} fill={p.accent}>50</Txt>
            <rect x={tx - 65} y={452} width={40} height={490} rx={20} fill={mix(p.paper, p.shade, 0.18)} stroke={p.ink} strokeWidth={5} />
            <rect x={tx - 56} y={yOf(temp)} width={22} height={950 - yOf(temp)} fill={liquid} />
            <circle cx={tx - 45} cy={958} r={40} fill={liquid} stroke={p.ink} strokeWidth={5} />
            <path d={`M${tx - 60} 944 q8 -14 22 -12`} fill="none" stroke={p.paper} strokeWidth={5} strokeLinecap="round" opacity={0.7} />
            <path d={`M${tx - 104} ${yOf(50)} L${tx - 70} ${yOf(50)}`} stroke={p.accent} strokeWidth={10} />
            {crossed && <circle cx={tx - 45} cy={yOf(50)} r={24 + jolt(s) * 6 + up(shot_s - 0.9, 0.3) * 24} fill="none" stroke={p.accent} strokeWidth={8} />}
          </g>
          {grip(her.f, GARZA, 1.95, -20)}
          {/* the skiff's side, close, and her fist on the rail */}
          <g transform={`translate(0 ${bob})`}>
            <path d={`M430 1010 Q470 1024 560 1024 L1260 1016 L1260 ${WL + 90} L590 ${WL + 90} Q470 1260 430 1010 Z`} fill={C.hull} stroke={p.ink} strokeWidth={7} strokeLinejoin="round" />
            <path d={`M484 1200 Q540 1290 580 ${WL + 90} L1260 ${WL + 90} L1260 1190 Z`} fill={C.hullDk} />
            <path d="M430 1010 Q470 1024 560 1024 L1260 1016 L1260 1056 L560 1066 Q470 1064 430 1010 Z" fill={C.wood} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
            <path d="M760 1070 l-4 120 M960 1066 l0 120" stroke={C.hullDk} strokeWidth={6} /><path d="M690 1130 q26 10 58 0" stroke={p.ink} strokeWidth={4} fill="none" opacity={0.5} />
          </g>
          {her.near}{grip(her.n, GARZA, 1.95, 90)}
          <Floor C={C} y={1690} t={t} cold={() => fall} seed={6} grass={0.8} />
          <Shallows C={C} y={WL} floor={1670} t={t} cold={0.35 + fall * 0.6} o={0.66} />
          {rings(tx - 140, WL + 6, (t % 1.8), p.paper, 2)}
        </g>,
      );
    }
    // ================================================================= s3-b: it stops, half way through a stroke
    case 'stall': {
      const s = said("can't", 0.6);
      const stop = up(s, 0.5);
      const ph = Math.min(shot_s, shot_s - Math.max(0, s)) * 6.4;
      return svg(
        <g>
          <Under C={C} t={t} top={260} floor={1540} cold={0.94} base={0.25} />
          {bubbles(820, 640, 1 - stop, 5)}
          <ellipse cx={540} cy={1570} rx={230} ry={24} fill={rgba(p.ink, 0.18)} />
          <TurtleSide C={C} x={lerp(330, 420, ease(clamp01(shot_s / 1.3)))} y={760 + Math.sin(ph * 0.5) * 12 * (1 - stop) - stop * 26} s={2.0}
            rot={-6 + stop * 13} stroke={Math.sin(ph)} limp={stop} grey={stop * 0.55} />
        </g>,
      );
    }
    // ================================================================= s3-c: it floats up, and a hull comes over
    case 'hull': {
      const sf = said('floats', 0.15), hit = said('hit', 0.7);
      const rise = ease(clamp01((sf + 0.5) / 1.4));
      const top = 500;
      const k = up(hit, 0.3);
      const hx = lerp(1370, 740, clamp01((hit + 1.25) / 1.25)) - k * 26;
      const knock = hit > 0 ? Math.exp(-hit * 3.2) * Math.sin(Math.min(1, hit / 0.12) * Math.PI * 0.5) : 0;
      const txx = 252 + Math.sin(t * 0.9) * 6 * (1 - k) - k * 34, tyy = lerp(830, top + 44, rise) + knock * 44;
      return svg(
        <g>
          <Under C={C} t={t} top={top} floor={1600} cold={1} base={0.3} />
          {/* the hull, from below */}
          <g transform={`translate(${hx} ${top}) scale(0.75)`}>
            <path d="M-360 -30 L420 -30 L420 90 Q200 150 -120 110 Q-300 80 -360 -30 Z" fill={mix(p.ink, p.shade, 0.25)} stroke={p.ink} strokeWidth={6}
              strokeLinejoin="round" />
            <path d="M-300 20 Q-100 90 420 60 L420 90 Q200 150 -120 110 Q-250 86 -300 20 Z" fill={p.ink} opacity={0.5} />
            <rect x={330} y={90} width={26} height={120} fill={mix(p.ink, p.shade, 0.25)} stroke={p.ink} strokeWidth={5} />
            <g transform={`translate(343 220) rotate(${t * 900})`}>
              <path d="M0 0 Q30 -40 0 -64 Q-18 -30 0 0 M0 0 Q30 40 0 64 Q-18 30 0 0" fill={mix(p.ink, p.shade, 0.4)} stroke={p.ink} strokeWidth={4} />
            </g>
            {Array.from({length: 5}).map((_, i) => (
              <path key={i} d={`M${-380 - i * 14} ${-6 + (i % 2) * 12} q-40 -18 -80 0`} fill="none" stroke={p.paper} strokeWidth={6} strokeLinecap="round"
                opacity={0.8 - i * 0.12} />
            ))}
          </g>
          {/* the long shadow it drags */}
          <path d={`M${hx - 225} ${top + 82} L${hx + 315} ${top + 68} L${hx + 200} 1600 L${hx - 390} 1600 Z`} fill={rgba(p.ink, 0.16)} />
          <TurtleSide C={C} x={txx} y={tyy} s={1.2} rot={lerp(8, -3, rise) + Math.sin(t * 1.2) * 2 - knock * 24} limp={1} grey={0.6} />
          {rings(txx, top + 4, sf > 0 && hit < 0 ? (sf - 0.9) % 1.4 : -1, p.paper, 2)}
          {/* the bow meets it: one burst where they touch */}
          {hit > 0 && hit < 0.4 && [-150, -115, -80, -45, 100, 135].map((a, i) => {
            const r0 = 30 + hit * 260, r1 = r0 + 60 * (1 - hit / 0.4), ca = Math.cos((a * Math.PI) / 180), sa = Math.sin((a * Math.PI) / 180);
            return <path key={i} d={`M${530 + ca * r0} ${top + 50 + sa * r0} L${530 + ca * r1} ${top + 50 + sa * r1}`} stroke={p.paper} strokeWidth={11}
              strokeLinecap="round" />;
          })}
        </g>,
      );
    }
    // ================================================================= s4-a: the lab, and the forecaster rolling to his chart
    case 'lab': {
      const on = said('texas', 0.35), lab = said('lab', 0.85);
      // he rolls in, leans at the page, and runs a pencil along the record as it draws
      const roll = 1 - Math.pow(1 - clamp01((shot_s + 0.12) / 0.75), 3), lean = lerp(-6, 13, up(on + 0.5, 0.6)) + up(lab, 0.3) * 6;
      const b: Box = {x: 430, y: 470, w: 600, h: 560};
      const pt = clamp01(0.3 + 0.7 * ease(clamp01((shot_s - 0.3) / 2.0))), nx = b.x + b.w * 0.55;
      const tip: Pt = [b.x + 16 + (nx - b.x - 16) * pt, ty(b, pastAt(pt)) + 6];
      const x = lerp(-60, 215, roll), hold: Pt = [tip[0] - 104, tip[1] + 118];
      const him = act('cantu-lab', CANTU, {hip: [x, 1240], sc: 2.0, turn: 0.04, lean, emotion: lab > 0 ? 'determined' : 'thinking', near: [x + 40, 1300], far: hold, nearBend: 1, farBend: 1, nearOpen: true});
      return svg(
        <g>
          {labRoom({x: 50, y: 424, w: 320, h: 250})}
          {chart(b, {now: 0.55, past: pt, reach: 0, fifty: true, tag: [346, -68]})}
          {chair(x - 20, 1230)}
          {him.body}
          <Desk C={C} y={1290} />
          {him.far}{pointer(him.f, tip, 210)}{grip(him.f, CANTU, 2.0, degOf(him.f, tip) + 90)}{him.near}
        </g>,
      );
    }
    // ================================================================= s4-b: a gauge post in the lagoon sends one more reading
    case 'gauge': {
      const s = since('s4-watch');
      const WL = 1040, floor = 1560;
      const fly = ease(clamp01((s + 0.1) / 0.6));
      const blink = Math.sin(t * 9) > 0.2 ? 1 : 0.25;
      const b: Box = {x: 560, y: 470, w: 460, h: 380};
      const nx = b.x + b.w * 0.8;
      const dotY = ty(b, pastAt(1));
      const fx = lerp(330, nx, fly), fy = lerp(560, dotY, fly) - Math.sin(fly * Math.PI) * 130;
      const probe = 330 + Math.sin(t * 1.4) * 8;
      return svg(
        <g>
          <Above C={C} t={t} H={720} cold={0.25} front={0} marker={null} island={930} seed={7} birds={[[-60, 640, 0.6]]} />
          <Floor C={C} y={floor} t={t} seed={5} />
          {/* the post: a piling, a box, a panel, a mast */}
          <g transform={`translate(300 ${WL})`}>
            <ellipse cx={0} cy={floor - WL + 20} rx={70} ry={12} fill={rgba(p.ink, 0.25)} />
            <rect x={-26} y={-330} width={52} height={floor - WL + 350} fill={C.wood} stroke={p.ink} strokeWidth={6} />
            <rect x={-24} y={-327} width={17} height={floor - WL + 344} fill={C.woodLt} />
            <path d="M-26 -60 l52 12 M-26 60 l52 -8 M-26 260 l52 10" stroke={p.ink} strokeWidth={3} opacity={0.5} />
            {/* barnacles at the tide line */}
            {[[-14, 30], [6, 44], [-4, 66], [15, 22], [12, 78], [-18, 88]].map(([bx, by], i) => <path key={i} d={`M${bx - 8} ${by + 6} l5 -12 l7 0 l5 12 Z`} fill={C.hull} stroke={p.ink} strokeWidth={2.5} />)}
            {/* the sensor line, off the side of the box and clear of the plate */}
            <path d="M80 -396 Q168 -390 152 -240 Q134 -60 116 20 Q104 120 112 300" fill="none" stroke={p.ink} strokeWidth={7} strokeLinecap="round" />
            <rect x={94} y={290} width={38} height={92} rx={14} fill={C.steel} stroke={p.ink} strokeWidth={5} />
            <rect x={-80} y={-470} width={160} height={150} fill={C.steel} stroke={p.ink} strokeWidth={6} />
            <rect x={40} y={-467} width={37} height={144} fill={mix(C.steel, p.shade, 0.4)} />
            <g>{tab('GAUGE', 0, -240, 48, 1)}</g>
            <path d="M-62 -360 q6 20 -2 34" stroke={mix(C.wood, p.ink, 0.2)} strokeWidth={4} fill="none" />
            <circle cx={-40} cy={-430} r={13} fill={mix(p.paper, p.ink, 1 - blink)} stroke={p.ink} strokeWidth={4} />
            <path d="M-150 -560 L-10 -600 L-10 -500 L-150 -470 Z" fill={mix(p.ink, p.shade, 0.4)} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
            <path d="M-104 -574 l0 94 M-56 -586 l0 92" stroke={C.steel} strokeWidth={3} />
            <path d="M40 -470 L40 -625" stroke={p.ink} strokeWidth={7} strokeLinecap="round" />
            <path d="M40 -625 l-22 -16 M40 -625 l24 -18 M40 -590 l-20 -14 M40 -590 l22 -16" stroke={p.ink} strokeWidth={5} strokeLinecap="round" />
          </g>
          <TurtleSide C={C} x={lerp(980, 690, ease(clamp01(shot_s / 2.8)))} y={1410 + Math.sin(t * 3) * 10} s={1.05} face={-1} stroke={Math.sin(t * 6.2)} />
          <Shallows C={C} y={WL} floor={floor - 26} t={t} cold={0.25} o={0.42} />
          {rings(300, WL + 4, t % 1.5, p.paper, 2)}
          {rings(probe + 86, WL + 4, (t * 1.2) % 1.4, p.paper, 2)}
          {/* the lab's chart, far away at the other end of the signal */}
          {chart(b, {now: 0.8, reach: 0, fifty: false, past: fly >= 1 ? 1 : 0.97})}
          {s > -0.1 && fly < 1 && <circle cx={fx} cy={fy} r={16} fill={p.paper} stroke={p.ink} strokeWidth={6} />}
          {s > -0.1 && [0.15, 0.3, 0.45].map((d, i) => {
            const q = clamp01(fly - d);
            return q > 0 && fly < 1 && <circle key={i} cx={lerp(330, nx, q)} cy={lerp(560, dotY, q) - Math.sin(q * Math.PI) * 130} r={8 - i * 2} fill={p.ink}
              opacity={0.5 - i * 0.12} />;
          })}
          {fly >= 1 && <circle cx={nx} cy={dotY} r={16 + jolt(s - 0.5) * 10} fill="none" stroke={p.ink} strokeWidth={5} />}
          {/* signal arcs off the mast */}
          {[0, 1, 2].map((i) => {
            const q = ((t * 1.4 + i / 3) % 1);
            return <path key={i} d={`M${340 + 34 + q * 60} ${WL - 650 - q * 24} q${20 + q * 18} 26 0 ${52 + q * 26}`} fill="none" stroke={p.ink} strokeWidth={5}
              strokeLinecap="round" opacity={1 - q} />;
          })}
        </g>,
      );
    }
    // ================================================================= s5-a: in. Years of water and air readings feed the page
    case 'learn': {
      const s = since('s5-in');
      const scroll = shot_s * 420 + 200;
      const rowY = [590, 740];
      const rec = (row: number) => {
        const pts: [number, number][] = [];
        for (let i = 0; i <= 120; i++) {
          const x = 1010 - i * 9;
          const v = (scroll + (120 - i) * 9) / 260;
          const front = Math.exp(-Math.pow(((v % 1) - 0.5) / 0.09, 2));
          const y = rowY[row] + Math.sin(v * 5 + row) * 14 + Math.sin(v * 17) * 6 + front * (row ? 60 : 44);
          if (x >= 420) pts.push([x, y]);
        }
        return pathOf(pts);
      };
      // both fists shove the strip in, in two hard pushes
      const feed = 0.45 * ease(clamp01((s + 0.62) / 0.4)) + 0.55 * ease(clamp01((s + 0.02) / 0.42));
      const sx = lerp(330, 520, feed), sy = 885;
      const him = act('cantu-feed', CANTU, {hip: [lerp(165, 235, feed), 1240], sc: 2.0, turn: 0.04, lean: lerp(-4, 21, feed), emotion: 'determined', near: [sx + 6, sy + 66], far: [sx + 64, sy + 40], nearBend: 1, farBend: 1});
      return svg(
        <g>
          {labRoom(null)}
          <Ledger C={C} x={390} y={440} w={640} h={590} rows={8} rot={0} />
          <Txt P={P} x={530} y={520} size={50} anchor="start">WATER</Txt>
          <Txt P={P} x={530} y={690} size={50} anchor="start">AIR</Txt>
          <path d={rec(0)} fill="none" stroke={p.ink} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" />
          <path d={rec(1)} fill="none" stroke={mix(p.ink, p.shade, 0.6)} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" />
          {/* winters ticked along the foot of the page */}
          {Array.from({length: 7}).map((_, i) => {
            const x = 1010 - ((scroll * 1 + i * 260) % 1820) * 0.36 - 6;
            return x > 470 && x < 1010 && <path key={i} d={`M${x} 1004 l0 20 M${x - 14} 988 l28 0 M${x - 10} 977 l20 22 M${x + 10} 977 l-20 22`} stroke={mix(p.shade, p.ink, 0.3)} strokeWidth={4} strokeLinecap="round" />;
          })}
          {chair(him.n[0] - sx + 130, 1230)}
          {him.body}
          {/* the air forecast, a third strip he pushes onto the page */}
          {him.far}
          <g transform={`translate(${sx} ${sy}) rotate(${lerp(3, 0, feed)})`}>
            <rect x={8} y={10} width={430} height={92} fill={rgba(p.ink, 0.2)} />
            <rect x={0} y={0} width={430} height={92} fill={p.paper} stroke={p.ink} strokeWidth={5} />
            <path d="M104 34 q50 -22 90 4 q50 28 96 26 q50 2 116 -12" fill="none" stroke={mix(p.ink, p.shade, 0.6)} strokeWidth={8} strokeDasharray="14 11" strokeLinecap="round" />
          </g>
          {grip([him.f[0], him.f[1]], CANTU, 2.0)}
          {him.near}{grip(him.n, CANTU, 2.0)}
          <Desk C={C} y={1290} v={1} />
        </g>,
      );
    }
    // ================================================================= s5-b: the AI. Many lines run ahead, disagree, and spread
    case 'fan': {
      const s = since('s5-ai');
      const grow = ease(clamp01((s + 0.25) / 1.1));
      const b: Box = {x: 50, y: 440, w: 980, h: 600};
      const nx = b.x + b.w * 0.26;
      const m: Box = {x: 372, y: 1352, w: 336, h: 190};
      return svg(
        <g>
          {labRoom(null)}
          {chart(b, {now: 0.26, reach: clamp01(grow * 1.05), fan: grow, days: false, sag: 0, tag: [84, -68]})}
          {/* the leading tips, still moving */}
          {grow < 1 && <circle cx={nx + (b.x + b.w - 24 - nx) * grow} cy={ty(b, forecastAt(grow) + (pastAt(1) - forecastAt(0, 0)) * Math.max(0, 1 - grow * 5))} r={18} fill={p.accent} stroke={p.paper} strokeWidth={6} />}
          <Desk C={C} y={1270}>
            {/* the machine the models run on, its lid scuffed, the same runs racing on it */}
            <ellipse cx={546} cy={1748} rx={330} ry={26} fill={rgba(p.ink, 0.26)} />
            <path d="M300 1310 Q300 1294 318 1294 L764 1290 Q782 1290 783 1308 L792 1610 L292 1612 Z" fill={mix(p.ink, p.shade, 0.35)} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
            <rect x={332} y={1320} width={418} height={262} fill={p.paper} stroke={p.ink} strokeWidth={4} />
            {Array.from({length: 9}).map((_, i) => {
              const pts: [number, number][] = [];
              for (let q = 0; q <= 24 * grow; q++) pts.push([m.x + (m.w * q) / 24, m.y + 46 + (i - 4) * q * 1.15 + Math.pow(q / 24, 2) * 74 + Math.sin(q * 0.7 + i * 2) * q * 0.22]);
              return pts.length > 1 && <path key={i} d={pathOf(pts)} fill="none" stroke={p.accent} strokeWidth={i === 4 ? 8 : 3.5} opacity={i === 4 ? 1 : 0.6} strokeLinecap="round" strokeLinejoin="round" />;
            })}
            <path d="M292 1612 L792 1610 L856 1726 Q858 1744 838 1744 L250 1746 Q230 1746 234 1728 Z" fill={C.steel} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
            {[0, 1, 2].map((r) => Array.from({length: 11}).map((_, i) => <rect key={`${r}-${i}`} x={308 - r * 12 + i * (43 + r * 2)} y={1626 + r * 26} width={34 + r * 2} height={18} rx={4} fill={mix(p.ink, p.shade, 0.45)} />))}
            <path d="M470 1708 l154 -1 l8 26 l-170 1 Z" fill={mix(C.steel, p.shade, 0.35)} stroke={p.ink} strokeWidth={3} />
          </Desk>
        </g>,
      );
    }
    // ================================================================= s5-c: out. He traces the line across five days
    case 'five': {
      const s = said('ahead', 0.62);
      const trace = ease(clamp01((shot_s - 0.05) / Math.max(0.5, shot_s - s - 0.05)));
      const b: Box = {x: 330, y: 470, w: 600, h: 560};
      const nx = b.x + b.w * 0.2;
      const tipX = nx + (b.x + b.w - 24 - nx) * trace;
      const tipY = ty(b, forecastAt(trace) + (pastAt(1) - forecastAt(0, 0)) * Math.max(0, 1 - trace * 5));
      // the end of the line stops him: he rocks back and faces us, brows up
      const back = up(s - 0.03, 0.22), done = s > 0.03;
      const lean = done ? lerp(12, -5, back) - jolt(s - 0.1) * 5 : lerp(2, 19, trace);
      const aim: Pt = [tipX - 12, tipY + 8], fist: Pt = [tipX - lerp(150, 212, trace), tipY + lerp(112, 62, trace)];
      const hipX = lerp(170, 215, trace) + back * 14;
      const him = act('cantu-five', CANTU, {hip: [hipX, 1240], sc: 1.95, turn: done ? 0.3 : 0.04, front: done, lean, emotion: done ? 'surprised' : 'thinking',
        near: done ? [lerp(hipX + 150, hipX - 30, back), 1282] : [hipX + 150, 1268], far: fist, nearBend: done ? 1 : -1, farBend: 1, nearOpen: true});
      const len = 270;
      return svg(
        <g>
          {labRoom(null)}
          {chart(b, {now: 0.2, reach: 1, fan: 1, days: true, sag: 0, tag: [190, -68]})}
          {chair(hipX - 10, 1230)}
          {him.body}
          {him.far}{pointer(him.f, aim, len)}
          {grip(him.f, CANTU, 1.95, degOf(him.f, aim) + 90)}
          <circle cx={tipX} cy={tipY} r={24 + (done ? 10 + jolt(s) * 16 : 0)} fill="none" stroke={p.ink} strokeWidth={7} />
          <circle cx={tipX} cy={tipY} r={9} fill={p.ink} />
          <Desk C={C} y={1290} v={1} />
          {him.near}
        </g>,
      );
    }
    // ================================================================= s6-a: the line is the lagoon's surface, and day five goes cold
    case 'dip': {
      const s = said('dips', 0.4);
      const sag = 1 - Math.pow(1 - clamp01((s + 0.12) / 0.4), 2);
      const drain = up(s + 0.04, 0.2);
      // five equal columns, all inside the frame
      const x0 = 90, x1 = 950, floor = 1560, colW = (x1 - x0) / 5;
      const Y = (temp: number) => 770 - (temp - 50) * 16;
      const at = (x: number) => Y(forecastAt((x - x0) / (x1 - x0), sag)) + Math.sin(t * 2.4 + x * 0.03) * 3;
      const surf: [number, number][] = [];
      for (let x = -180; x <= 1260; x += 16) surf.push([x, at(Math.max(x0, Math.min(x1, x)))]);
      const surfD = pathOf(surf);
      const coldFrom = x0 + colW * 4;
      return svg(
        <g>
          <rect x={-180} y={-20} width={1440} height={1960} fill={C.sky} />
          <path d={`M${lerp(1200, 800, sag)} 450 L1400 450 L1400 -40 L${lerp(1400, 960, sag)} -40 Q${lerp(1300, 850, sag)} 120 ${lerp(1260, 860, sag)} 250 Q${lerp(1180, 760, sag)} 300 ${lerp(1200, 800, sag)} 450 Z`} fill={C.cloud} stroke={p.ink} strokeWidth={5} />
          {/* the water hangs from the forecast line, and the fifth day's share of it goes cold on the word */}
          <path d={`${surfD} L1260 ${floor + 60} L-180 ${floor + 60} Z`} fill={C.warm} />
          {[60, 260, 500].map((x, i) => <path key={i} d={`M${x} 640 l110 0 l-60 ${floor - 640} l-120 0 Z`} fill={mix(C.warm, p.paper, 0.3)} opacity={0.4} />)}
          <clipPath id="cs-col5"><rect x={coldFrom} y={0} width={600} height={lerp(560, 1920, drain)} /></clipPath>
          <g clipPath="url(#cs-col5)"><path d={`${surfD} L1260 ${floor + 60} L-180 ${floor + 60} Z`} fill={drain > 0 ? C.cold : C.warm} /></g>
          <Floor C={C} y={floor} t={t} cold={(x) => (x > coldFrom ? drain : 0)} seed={4} />
          {[0, 1, 2, 3, 4, 5].map((d) => <path key={d} d={`M${x0 + colW * d} 560 L${x0 + colW * d} ${floor - 10}`} stroke={p.paper} strokeWidth={d === 4 ? 8 : 5} strokeDasharray="16 14" />)}
          {['1', '2', '3', '4', '5'].map((d, i) => (
            <g key={d} transform={`translate(${x0 + colW * (i + 0.5)} 500)`}>
              <rect x={-42} y={-52} width={84} height={70} fill={i === 4 && drain > 0.3 ? p.ink : p.paper} stroke={p.ink} strokeWidth={5} />
              <Txt P={P} x={0} y={1} size={52} spacing={0} fill={i === 4 && drain > 0.3 ? p.paper : p.ink}>{d}</Txt>
            </g>
          ))}
          {/* the turtles' threshold */}
          <path d={`M${x0} ${Y(50)} L${x1} ${Y(50)}`} stroke={p.paper} strokeWidth={12} />
          <path d={`M${x0} ${Y(50)} L${x1} ${Y(50)}`} stroke={p.accent} strokeWidth={6} strokeDasharray="18 12" />
          <rect x={124} y={Y(50) + 16} width={136} height={60} fill={p.paper} stroke={p.accent} strokeWidth={4} />
          <Txt P={P} x={192} y={Y(50) + 63} size={48} fill={p.accent}>50°F</Txt>
          {/* the forecast line, as the surface */}
          <Cased C={C} d={surfD} w={17} />
          {/* one swims under today, one stalls under day five */}
          <TurtleSide C={C} x={lerp(230, 430, clamp01(shot_s / 2.5))} y={1345 + Math.sin(t * 3) * 12} s={1.1} stroke={Math.sin(t * 6.2)} />
          <TurtleSide C={C} x={x0 + colW * 4.5 + 8 + (1 - drain) * 26} y={930 + drain * 20 + jolt(s) * 14} s={0.6} face={-1} stroke={Math.sin(t * 6.2) * (1 - drain)} limp={drain} grey={drain * 0.75}
            rot={drain * 13} />
          {sag > 0.6 && <circle cx={x0 + colW * 4.5} cy={Y(forecastAt(0.9, sag))} r={34 + jolt(s - 0.2) * 14} fill="none" stroke={p.ink} strokeWidth={7} />}
        </g>,
      );
    }
    // ================================================================= s6-b: the phone is already in his fist
    case 'call': {
      const al = said('alerts', 0.45), ag = said('agencies', 0.7);
      const push = up(al + 0.1, 0.25), again = up(ag, 0.25);
      const b: Box = {x: 560, y: 470, w: 470, h: 560};
      const dip: Pt = [b.x + b.w * 0.1 + (b.w * 0.9 - 24) * 0.92, ty(b, forecastAt(0.92, 1))];
      // the handset jammed to his ear, the other palm slapped on the low end of the line
      const lean = lerp(-3, 5, push) + again * 3 + jolt(al) * 3;
      const him = act('cantu-call', CANTU, {hip: [300, 1262], sc: 2.15, turn: 0.3, front: true, lean, emotion: 'determined', near: [212 + lean * 7, 752], far: [lerp(560, 700, push), lerp(860, 800, push) + jolt(al - 0.12) * 10], nearBend: -1, farBend: 1, armK: 0.92, farOpen: true});
      const [hx, hy] = him.n;
      return svg(
        <g>
          {labRoom(null)}
          <g transform="rotate(2 830 750)">{chart(b, {now: 0.1, reach: 1, fan: 1, days: false, sag: 1, fifty: false})}
            <circle cx={dip[0]} cy={dip[1]} r={36 + Math.abs(Math.sin(t * 5)) * 12} fill="none" stroke={p.ink} strokeWidth={8} />
          </g>
          {him.body}
          {him.far}
          {/* the handset in his fist, and its cord down to the desk */}
          {him.near}
          <path d={`M${hx - 24} ${hy + 70} q-90 60 -60 150 q34 60 -40 120 q-50 70 10 140 q30 70 -4 ${1330 - hy - 480}`} fill="none" stroke={p.ink} strokeWidth={8} strokeLinecap="round" />
          <g transform={`translate(${hx} ${hy}) rotate(${-10 + lean})`}>
            <path d="M-26 -108 Q-30 -122 -8 -122 L22 -118 Q34 -112 30 -84 L8 -66 L6 44 L30 62 Q34 92 20 96 L-10 98 Q-30 98 -28 82 Z" fill={mix(p.ink, p.shade, 0.35)} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
            <path d="M-22 -104 L-24 84 L-12 84 L-10 -108 Z" fill={mix(p.ink, p.shade, 0.65)} />
          </g>
          {grip([hx, hy], CANTU, 2.5, -10 + lean)}
          {/* speech marks off the mouthpiece */}
          {[0, 1, 2].map((i) => {
            const q = (t * 1.8 + i / 3) % 1;
            return <path key={i} d={`M${440 + q * 60} ${716 - q * 8} q${18 + q * 14} 26 0 ${52 + q * 24}`} fill="none" stroke={p.ink} strokeWidth={6}
              strokeLinecap="round" opacity={(1 - q) * 0.8} />;
          })}
          <Desk C={C} y={1290}>
            {/* the phone's base, its handset gone */}
            <g transform="translate(300 1330)">
              <ellipse cx={0} cy={148} rx={168} ry={20} fill={rgba(p.ink, 0.28)} />
              <path d="M-112 10 Q0 -8 112 10 L160 132 Q160 148 140 148 L-140 148 Q-160 148 -160 132 Z" fill={mix(p.ink, p.shade, 0.4)} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
              <path d="M-112 10 L-118 -18 L-86 -20 L-80 4 M80 4 L86 -20 L118 -18 L112 10" fill={mix(p.ink, p.shade, 0.55)} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
              {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={-58 + c * 42 - r * 2} y={36 + r * 32} width={30} height={20} rx={4} fill={C.hull} stroke={p.ink} strokeWidth={3} />))}
            </g>
          </Desk>
        </g>,
      );
    }
    // ================================================================= s6-c: the net comes off the rack while the water is still green
    case 'rack': {
      const ready = said('ready', 0.08);
      const crouch = up(ready + 0.12, 0.3), yank = ease(clamp01((ready - 0.22) / 0.24));
      const shove = 0.35 * ease(clamp01((ready + 0.1) / 0.45)) + 0.65 * ease(clamp01((ready - 0.45) / 0.6));
      const WL = 1040, floor = 1560;
      const sx = lerp(368, 306, shove), bob = Math.sin(t * 2) * 4 + jolt(ready - 0.3) * 8;
      // the net stands on the rack, then two fists tear it off and up
      const top: Pt = [lerp(sx + 128, sx + 60, yank), lerp(640, 470, yank) + bob + crouch * (1 - yank) * 8], rot = lerp(3, 26, yank) + jolt(ready - 0.42) * 7, a = (rot * Math.PI) / 180;
      const on = (d: number): Pt => [top[0] - Math.sin(a) * d, top[1] + Math.cos(a) * d];
      const her = act('garza-yank', GARZA, {hip: [sx - 44 - yank * 18, 772 + bob + crouch * 22 - yank * 26], sc: 1.42, turn: 0.04, lean: lerp(lerp(4, 24, crouch), -13, yank), emotion: 'determined', near: on(190), far: on(78), nearBend: 1, farBend: 1,
        feet: [[sx + 22, 968 + bob], [sx - 130, 972 + bob]], knees: [-1, -1]});
      const push = lerp(-22, -37, shove), bowX = sx + 306;
      const his = act('tran-shove', TRAN, {hip: [lerp(925, 905, shove), lerp(1112, 1146, shove)], sc: 1.42, turn: -0.04, lean: push, emotion: 'determined', armK: 0.78, near: [bowX + 24, 984 + bob], far: [bowX + 30, 944 + bob], nearBend: -1, farBend: -1,
        nearOpen: false, feet: [[830, floor + 20], [985, floor + 40]], knees: [-1, -1]});
      return svg(
        <g>
          <Above C={C} t={t} H={620} cold={0} front={0.2} marker={null} island={930} seed={9} birds={[[230, 500, 0.7], [360, 540, 0.55]]} />
          <Floor C={C} y={floor} t={t} seed={8} />
          {shadow(890, floor + 40, 150)}
          {his.legs}{his.body}
          {her.legs}
          <Skiff C={C} x={sx} y={WL} s={0.86} bob={bob} rackX={70} rackH={360} />
          {her.body}{her.far}
          <DipNet C={C} x={top[0]} y={top[1]} rot={rot} s={0.92} len={300} />
          {grip(her.f, GARZA, 1.42, rot)}{her.near}{grip(her.n, GARZA, 1.42, rot)}
          {/* the gunwale in front of her feet */}
          <g transform={`translate(${sx} ${WL + bob}) scale(0.86)`}>
            <path d="M-378 -90 L330 -90 Q372 -90 398 -110 L386 -34 L-376 -34 Z" fill={C.hull} />
            <path d="M-380 -92 L330 -92 Q372 -92 400 -112 L396 -92 Q372 -72 330 -72 L-380 -72 Z" fill={C.wood} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
          </g>
          {his.far}{his.near}
          <Shallows C={C} y={WL + 6} floor={floor - 26} t={t} o={0.46} />
          {/* the wash his shove throws */}
          {shove > 0.2 && [0, 1, 2].map((i) => <path key={i} d={`M${lerp(640, 560 - i * 40, shove)} ${WL + 26 + i * 16} q-60 -26 -130 -4`} fill="none" stroke={p.paper} strokeWidth={8 - i * 2} strokeLinecap="round" opacity={0.9 - i * 0.2} />)}
          {rings(880, WL + 12, (t * 1.1) % 1.3, p.paper, 2)}
        </g>,
      );
    }
    // ================================================================= s7-a: she scoops one, and the net bows
    case 'scoop': {
      const s = since('s7-scoop');
      const lift = 1 - Math.pow(1 - clamp01((shot_s - 0.05) / 0.85), 3), tremble = Math.sin(t * 22) * 2.4 * lift;
      const WL = 1190, sc = 1.95;
      // the hoop comes up out of the water, the handle bows between it and her fists, the bag hangs under it
      const hoop: Pt = [lerp(716, 706, lift), lerp(1010, 770, lift) + tremble], butt: Pt = [206, lerp(842, 958, lift)], rim: Pt = [hoop[0] - 116, hoop[1] + 6];
      const mid: Pt = [(butt[0] + rim[0]) / 2 + 40, (butt[1] + rim[1]) / 2 - 30 - lift * 96];
      const on = (u: number): Pt => [(1 - u) * (1 - u) * butt[0] + 2 * u * (1 - u) * mid[0] + u * u * rim[0], (1 - u) * (1 - u) * butt[1] + 2 * u * (1 - u) * mid[1] + u * u * rim[1]];
      const her = act('garza-scoop', GARZA, {hip: [178 - lift * 16, 1130 - lift * 18], sc, turn: 0.04, lean: lerp(37, 13, lift), emotion: lift < 0.97 ? 'determined' : 'worried', near: on(0.2), far: on(0.58), nearBend: 1, farBend: 1});
      const pole = `M${butt[0]} ${butt[1]} Q${mid[0]} ${mid[1]} ${rim[0]} ${rim[1]}`;
      return svg(
        <g>
          <Above C={C} t={t} H={600} cold={1} front={1} marker={null} island={960} seed={11} />
          {Array.from({length: 7}).map((_, i) => <path key={i} d={`M${1100 - ((i * 190 + t * 620) % 1250)} ${640 + (i % 3) * 60} l-70 12`} stroke={p.paper} strokeWidth={4}
            strokeLinecap="round" opacity={0.6} />)}
          {her.body}{her.far}
          {/* the skiff's side, close */}
          <g transform={`translate(0 ${Math.sin(t * 2) * 5 + lift * 8})`}>
            <path d={`M-180 ${WL - 150} L470 ${WL - 150} Q540 ${WL - 150} 574 ${WL - 178} L530 ${WL + 60} Q500 ${WL + 92} 430 ${WL + 92} L-180 ${WL + 92} Z`} fill={C.hull} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
            <path d={`M-180 ${WL - 30} L546 ${WL - 30} L530 ${WL + 60} Q500 ${WL + 92} 430 ${WL + 92} L-180 ${WL + 92} Z`} fill={C.hullDk} />
            <path d={`M-180 ${WL - 150} L470 ${WL - 150} Q540 ${WL - 150} 574 ${WL - 178} L568 ${WL - 146} Q540 ${WL - 116} 470 ${WL - 116} L-180 ${WL - 116} Z`} fill={C.wood} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
            <path d={`M-180 ${WL + 96} q180 -12 330 0 t300 -2 q90 -4 130 -40`} fill="none" stroke={p.paper} strokeWidth={8} strokeLinecap="round" />
          </g>
          {/* the net, bowed, the turtle's weight in the bag */}
          <path d={pole} fill="none" stroke={p.ink} strokeWidth={25} strokeLinecap="round" />
          <path d={pole} fill="none" stroke={C.wood} strokeWidth={15} strokeLinecap="round" />
          <DipNet C={C} x={hoop[0]} y={hoop[1]} rot={lerp(-10, 5, lift) + Math.sin(t * 5) * 1.5} s={1.36} len={2} load={lift} wet={lift} t={t}>
            <g transform={`translate(4 ${62 + lift * 34})`}><TurtleSide C={C} x={0} y={0} s={0.6} limp={1} grey={0.5} rot={7} /></g>
          </DipNet>
          {grip(her.f, GARZA, sc, degOf(on(0.5), on(0.66)) + 90)}{her.near}{grip(her.n, GARZA, sc, degOf(on(0.12), on(0.28)) + 90)}
          {/* more of them drifting on the cold water, down to the foot of the frame */}
          {([[770, 1420, 1.1, -64, 1], [280, 1640, 1.5, 98, -1], [850, 1790, 1.35, -110, 1]] as [number, number, number, number, 1 | -1][]).map(([x, y, k, ro, d], i) => (
            <g key={i} transform={`translate(${Math.sin(t + i) * 8 * d} ${Math.sin(t * 1.6 + i * 2) * 7})`}>
              <ellipse cx={x} cy={y + 22 * k} rx={190 * k} ry={92 * k} fill={mix(C.cold, p.ink, 0.12)} opacity={0.6} />
              <TurtleTop C={C} x={x} y={y} s={k} rot={ro + Math.sin(t * 0.9 + i) * 4} grey={0.5} aims={[58, 66]} flat={0.62} />
              <path d={`M${x - 196 * k} ${y + 34 * k} q${30 * k} ${58 * k} ${120 * k} ${74 * k} M${x + 90 * k} ${y + 104 * k} q${80 * k} ${-16 * k} ${104 * k} ${-64 * k}`} fill="none" stroke={p.paper} strokeWidth={6} strokeLinecap="round" opacity={0.8} />
            </g>
          ))}
          {rings(706, 1110, s > 0.05 ? (s - 0.05) % 1.2 : -1, p.paper, 3)}
        </g>,
      );
    }
    // ================================================================= s7-b: both hands on the shell
    case 'hands': {
      const s = since('s7-hands');
      // he heaves it over the rail, arms shaking, and lets the breath go once it is in
      const heave = 1 - Math.pow(1 - clamp01((shot_s + 0.1) / 0.5), 3), ease2 = up(s - 0.32, 0.35);
      const sc = 2.15, shake = Math.sin(t * 24) * 3 * (1 - ease2), ty0 = lerp(1010, 905, heave) + ease2 * 34 + shake;
      const roll = lerp(-9, 3, heave) + Math.sin(t * 2) * 1.5, tk = 1.12, rr = (roll * Math.PI) / 180;
      const edge = (d: number): Pt => [540 + d * 128 * tk * Math.cos(rr) - 34 * tk * Math.sin(rr), ty0 + d * 128 * tk * Math.sin(rr) + 34 * tk];
      const his = act('tran-hold', TRAN, {hip: [540, 1180 + (1 - heave) * 26 + ease2 * 16], sc, turn: 0.3, front: true, lean: lerp(-7, 2, heave) + ease2 * 2, emotion: ease2 > 0.45 ? 'happy' : 'determined', near: edge(-1), far: edge(1), nearBend: 1, farBend: -1, armK: 0.74});
      return svg(
        <g>
          <Above C={C} t={t} H={600} cold={1} front={1} marker={910} island={130} seed={12} />
          {/* inside the skiff: the far rail behind him, the deck under him */}
          <path d="M-180 1010 L1260 990 L1260 1940 L-180 1940 Z" fill={C.hull} stroke={p.ink} strokeWidth={6} />
          <path d="M-180 1010 L1260 990 L1260 1030 L-180 1052 Z" fill={C.wood} stroke={p.ink} strokeWidth={4} />
          <path d="M-180 1290 L1260 1270 L1260 1940 L-180 1940 Z" fill={mix(C.hull, p.shade, 0.2)} stroke={p.ink} strokeWidth={5} />
          {[110, 330, 760, 970].map((rx, i) => <path key={i} d={`M${rx} 1050 l${(rx - 540) * 0.06} 230`} stroke={C.hullDk} strokeWidth={5} />)}
          {[1400, 1560, 1760].map((yy, i) => <path key={i} d={`M-180 ${yy} L1260 ${yy - 14}`} stroke={C.hullDk} strokeWidth={6} />)}
          <path d="M700 1330 q60 -20 120 6 M640 1850 q80 24 170 -4" fill="none" stroke={C.cold} strokeWidth={12} strokeLinecap="round" />
          {shadow(545, 1750, 200)}
          {/* his legs, braced wide */}
          {act('tran-legs', TRAN, {hip: [540, 1180 + (1 - heave) * 26 + ease2 * 16], sc, turn: 0.3, front: true, emotion: 'neutral', near: [0, 0], far: [0, 0], feet: [[655, 1744], [432, 1756]], knees: [-1, 1]}).legs}
          {his.body}{his.far}{his.near}
          {/* the shell in front of him, a fist under each end */}
          <TurtleSide C={C} x={540} y={ty0} s={tk} rot={roll} limp={0.82 - 0.25 * Math.abs(Math.sin(t * 3))} grey={0.45} stroke={Math.sin(t * 3) * 0.25} />
          {grip(edge(-1), TRAN, sc, 72)}{grip(edge(1), TRAN, sc, -72)}
          {/* water running off it */}
          {[0, 1, 2, 3, 4].map((i) => {const q = (t * 1.3 + i * 0.23) % 1; return <path key={i} d="M0 -12 Q9 4 0 11 Q-9 4 0 -12 Z" transform={`translate(${440 + i * 48} ${ty0 + 70 + q * q * 420})`} fill={C.coldLt} stroke={p.ink} strokeWidth={3} opacity={1 - q * 0.7} />;})}
          <TurtleTop C={C} x={165} y={1600} s={1.4} rot={-70} grey={0.4} aims={[40 + Math.sin(t * 2.2) * 8, 52]} flat={0.62} />
          <TurtleTop C={C} x={905} y={1560} s={1.3} rot={112} grey={0.4} aims={[50, 40 + Math.sin(t * 2.2 + 2) * 8]} flat={0.62} />
        </g>,
      );
    }
    // ================================================================= s7-c: the deck fills, in depth
    case 'deck': {
      const s = said('1300', 0.06), tu = said('turtles', 0.45);
      const rows = 6;
      const items = [];
      let n = 0;
      for (let r = 0; r < rows; r++) {
        const d = r / (rows - 1);
        const y = lerp(905, 1800, d * d * 0.55 + d * 0.45);
        const sc = lerp(0.5, 1.42, d);
        for (let c = 0; c < 4; c++) {
          const x = 530 + (c - 1.5) * lerp(150, 330, d) + (hash01(n * 3) - 0.5) * 30;
          const k = clamp01((s - (n * 0.032 - 0.5)) / 0.2);
          const alive = Math.sin(t * 2.4 + n * 1.7);
          // the back right corner is left for the one he is setting down
          if (k > 0 && !(r === 0 && c === 3)) items.push(<TurtleTop key={n} C={C} x={x} y={y - (1 - pop(k * 0.35)) * 40} s={sc * pop(k * 0.35)} rot={(hash01(n * 7) - 0.5) * 70 + (c % 2 ? 180 : 0)}
            grey={0.34} aims={[46 + alive * 12, 54 - alive * 10]} flat={0.56} />);
          n++;
        }
      }
      // down on one knee he lowers one more, then sits back and drags a wrist over his brow
      const set = ease(clamp01((shot_s + 0.05) / 0.62)), rest = up(tu + 0.05, 0.4);
      const tx0 = 702, tz = lerp(740, 868, set);
      const hold = (d: number): Pt => [tx0 + d * 56, tz + 10];
      const his = act('tran-set', TRAN, {hip: [890 + rest * 6, lerp(800, 836, set)], sc: 1.42, turn: -0.04, lean: lerp(-12, -30, set) + rest * 26, emotion: rest > 0.3 ? 'happy' : 'determined',
        near: rest > 0 ? between(hold(1), [846, 846], rest) : hold(1), far: rest > 0 ? between(hold(-1), [800, 850], rest) : hold(-1), nearBend: -1, farBend: -1, feet: [[800, 965], [975, 985]], knees: [-1, -1], kneeling: true});
      return svg(
        <g>
          <Above C={C} t={t} H={640} cold={1} front={1} marker={null} island={null} seed={13} />
          {/* the deck, seen low along the gunwale, running away to the bow */}
          <path d="M-180 1940 L-180 1231 L300 760 L820 760 L1260 1131 L1260 1940 Z" fill={C.hull} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
          {[0, 0.16, 0.36, 0.6, 0.9].map((d, i) => <path key={i} d={`M${lerp(300, -180, d)} ${lerp(800, 1880, d)} L${lerp(840, 1260, d)} ${lerp(800, 1880, d)}`} stroke={C.hullDk} strokeWidth={5} />)}
          <path d="M-180 1231 L300 760 L344 760 L20 1160 L20 1940 L-180 1940 Z" fill={C.wood} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
          <path d="M1260 1131 L820 760 L782 760 L1050 1040 L1050 1940 L1260 1940 Z" fill={mix(C.wood, p.shade, 0.3)} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
          {items.slice(0, 3)}
          {shadow(890, 984, 150)}
          {his.legs}{his.body}{his.far}
          {shadow(tx0, 908, 84 * set)}
          <TurtleTop C={C} x={tx0} y={tz} s={0.56} rot={-78} grey={0.34} aims={[46, 40 + Math.sin(t * 3) * 14]} flat={lerp(0.8, 0.58, set)} />
          {his.near}
          {items.slice(3)}
          {/* the sourced count, over open water, clear of him */}
          {s > -0.03 && (
            <g transform={`translate(334 548) scale(${pop(s + 0.05)}) rotate(-1.2)`}>
              <rect x={-206} y={-104} width={424} height={212} fill={rgba(p.ink, 0.22)} />
              <rect x={-214} y={-114} width={424} height={212} fill={p.paper} stroke={p.ink} strokeWidth={6} />
              <path d="M-214 -114 l18 0 l0 212 l-18 0 Z" fill={p.ink} />
              <Txt P={P} x={8} y={-46} size={50}>MORE THAN</Txt>
              <Txt P={P} x={8} y={70} size={124} spacing={1}>1,300</Txt>
            </g>
          )}
        </g>,
      );
    }
    // ================================================================= s8-a: he tests the water with a bare hand
    case 'test':
      return testShot(shot_s);
    // ================================================================= s8-b and s8-d: one hundred shells, and the 32 that stay green
    case 'shells': {
      const second = shot.id === 's8-d';
      // his hand stays in the cold water until the voice starts "In February"
      if (!second && said('in', 0.06) < 0) return testShot(shot_s + 2.84);
      const s = since(second ? 's8-32' : 's8-shells');
      const cell = 54, gx = 130, gy = 480;
      const KEEP = 89;
      const kx = gx + 9 * cell + cell / 2, ky = gy + 8 * cell + cell / 2;
      const order = Array.from({length: 100}).map((_, i) => ({i, k: hash01(i * 12.9898 + 4.1)})).sort((a, b) => a.k - b.k);
      const stays = new Set<number>([KEEP, ...order.filter((o) => o.i !== KEEP).slice(0, 31).map((o) => o.i)]);
      const greyOrder = order.filter((o) => !stays.has(o.i)).map((o) => o.i);
      const rank = new Map<number, number>();
      greyOrder.forEach((i, r) => rank.set(i, r));
      const drainT = second ? clamp01((shot_s - 0.2) / Math.max(0.6, (W['s8-32'] ? W['s8-32'].start - shot.start_s : 1.4) - 0.1)) : 0;
      const cells = [];
      for (let i = 0; i < 100; i++) {
        const r = Math.floor(i / 10), c = i % 10;
        const x = gx + c * cell + cell / 2, y = gy + r * cell + cell / 2;
        const born = second ? 1 : clamp01((shot_s - 0.13 - r * 0.1 - c * 0.012) / 0.16);
        if (born <= 0) continue;
        const gr = stays.has(i) ? 0 : clamp01((drainT * 68 - (rank.get(i) ?? 0)) / 1.5);
        const bump = stays.has(i) && second && s > 0 ? 1 + jolt(s) * 0.12 + (i === KEEP ? Math.max(0, jolt(shot_s - (shot.duration_s - 0.9))) * 0.35 : 0) : 1;
        cells.push(
          <g key={i} transform={`translate(${x} ${y - (1 - pop(born * 0.35)) * 30}) scale(${pop(born * 0.35) * bump * 0.56}) rotate(${(hash01(i * 5) - 0.5) * 30})`}>
            <path d="M0 -40 Q10 -30 8 -24 L-8 -24 Q-10 -30 0 -40 Z M-22 -16 L-40 -8 L-22 2 Z M22 -16 L40 -8 L22 2 Z M-16 20 L-30 30 L-12 30 Z M16 20 L30 30 L12 30 Z"
              fill={mix(C.flesh, C.fleshGrey, gr)} stroke={p.ink} strokeWidth={3} strokeLinejoin="round" />
            <path d="M0 -28 Q26 -24 28 0 Q28 22 0 32 Q-28 22 -28 0 Q-26 -24 0 -28 Z" fill={mix(C.shell, C.shellGrey, gr)} stroke={p.ink} strokeWidth={4} />
            <path d="M0 -18 L12 -8 L12 8 L0 18 L-12 8 L-12 -8 Z" fill="none" stroke={mix(C.shellDk, C.shellGreyDk, gr)} strokeWidth={3} />
          </g>,
        );
      }
      // she sinks onto one knee and reaches for one that stayed green
      const kneel = up(shot_s + 0.15, 0.9), reach = up(shot_s - 0.7, 0.6), bow = up(said('alive', 0.8), 0.5);
      const her = second && act('garza-kneel', GARZA, {hip: [958, lerp(1130, 1240, kneel)], sc: 1.62, turn: -0.04, lean: lerp(-2, -9, reach) - bow * 4, emotion: 'worried', near: between([850, 1230], [kx + 40, ky + 14], reach), far: [856, 1345], nearBend: -1, farBend: 1,
        nearOpen: true, feet: [[838, 1520], [1040, 1500]], knees: [-1, -1], kneeling: true});
      return svg(
        <g>
          <rect x={-180} y={-20} width={1440} height={1500} fill={C.wall} />
          <path d="M-180 236 L1260 236" stroke={C.wallDk} strokeWidth={10} />
          {/* a rescue room floor, turtles laid out on towels */}
          <path d="M-180 1330 L1260 1318 L1260 1940 L-180 1940 Z" fill={C.wallDk} stroke={p.ink} strokeWidth={5} />
          <path d="M-180 1330 L1260 1318 L1260 1346 L-180 1358 Z" fill={mix(C.wallDk, p.ink, 0.25)} />
          {[[-180, 1480, 1260, 1470], [-180, 1690, 1260, 1676]].map((q, i) => <path key={i} d={`M${q[0]} ${q[1]} L${q[2]} ${q[3]}`} stroke={mix(C.wallDk, p.ink, 0.15)} strokeWidth={4} />)}
          <path d="M240 1350 L60 1940 M560 1350 L540 1940 M850 1350 L1010 1940" stroke={mix(C.wallDk, p.ink, 0.15)} strokeWidth={4} />
          {([[190, 1520, 1.12, -76, C.sandLt], [560, 1580, 1.2, 86, C.hull], [260, 1780, 1.45, 104, C.coldLt], [800, 1790, 1.5, -82, C.sandLt]] as [number, number, number, number, string][]).map(([x, y, k, ro, col], i) => (
            <g key={i}>
              <path d={`M${x - 165 * k} ${y + 74 * k} L${x - 150 * k} ${y - 64 * k} Q${x} ${y - 78 * k} ${x + 158 * k} ${y - 66 * k} L${x + 172 * k} ${y + 70 * k} Q${x} ${y + 88 * k} ${x - 165 * k} ${y + 74 * k} Z`} fill={col} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
              <path d={`M${x - 152 * k} ${y + 52 * k} Q${x} ${y + 66 * k} ${x + 162 * k} ${y + 48 * k}`} fill="none" stroke={mix(col, p.shade, 0.45)} strokeWidth={8} />
              <TurtleTop C={C} x={x} y={y} s={k * 0.86} rot={ro} grey={0.8} aims={[60, 54]} flat={0.6} />
            </g>
          ))}
          <Ledger C={C} x={60} y={430} w={680} h={612} rows={1} />
          {cells}
          {second && said('32', 0.6) > 0 && (
            <g>{tab('32%', 786, 600, 92, said('32', 0.6))}</g>
          )}
          {her && <g>{shadow(945, 1512, 150)}{her.legs}{her.body}{her.far}{her.near}</g>}
        </g>,
      );
    }
    // ================================================================= s8-c: a shoreline of them, and two people carrying one
    case 'shore': {
      const walk = shot_s * 9.5, cx = lerp(470, 540, clamp01(shot_s / 1.6));
      const st = Math.abs(Math.sin(walk)) * 7, y0 = 880, sc = 1.42;
      const tk = 0.98, ro = 3 + Math.sin(walk) * 1.6, rr = (ro * Math.PI) / 180, my = 822 - st;
      const end = (d: number): Pt => [cx + d * 122 * tk * Math.cos(rr) - 36 * tk * Math.sin(rr), my + d * 122 * tk * Math.sin(rr) + 36 * tk];
      const foot = (x: number, ph: number): Pt => [x + Math.sin(ph) * 44, 1250 - Math.max(0, Math.cos(ph)) * 22];
      const g = act('garza-carry', GARZA, {hip: [cx - 262, y0 + 32 - st], sc, turn: 0.04, lean: 9, emotion: 'determined', near: end(-1), far: end(-0.72), nearBend: 1, farBend: 1,
        feet: [foot(cx - 262, walk), foot(cx - 262, walk + Math.PI)], knees: [-1, -1]});
      const r = act('tran-carry', TRAN, {hip: [cx + 268, y0 - 4 - st], sc, turn: -0.04, lean: -11, emotion: 'worried', near: end(1), far: end(0.72), nearBend: -1, farBend: -1,
        feet: [foot(cx + 268, walk + 1.4), foot(cx + 268, walk + 1.4 + Math.PI)], knees: [-1, -1]});
      const shells = [];
      for (let i = 0; i < 16; i++) {
        const d = i / 15;
        const dd = d * d;
        const x = lerp(640, 300, dd) + (hash01(i * 3) - 0.5) * lerp(40, 260, dd) + (i % 2 ? 330 * dd : 0);
        const y = lerp(650, 1700, dd);
        shells.push(<TurtleTop key={i} C={C} x={x} y={y} s={lerp(0.16, 1.35, dd)} rot={(hash01(i * 9) - 0.5) * 160} grey={0.85} aims={[62, 54]} flat={0.52} />);
      }
      return svg(
        <g>
          <Above C={C} t={t} H={600} cold={1} front={1} marker={null} island={null} seed={14} />
          {/* the bay beach running to the horizon */}
          <path d="M700 600 L1260 600 L1260 1940 L-180 1940 L-180 1500 Q300 1200 520 840 Q620 690 700 600 Z" fill={C.sand} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
          <path d="M700 600 Q620 690 520 840 Q300 1200 -20 1500 L-180 1660 Q340 1240 560 860 Q650 700 720 600 Z" fill={C.sandLt} />
          <path d="M900 600 L1260 600 L1260 1940 L700 1940 Q900 1200 900 600 Z" fill={C.sandDk} opacity={0.35} />
          <path d={`M690 612 Q600 704 498 852 Q282 1208 -180 ${1496 + Math.sin(t * 2) * 10}`} fill="none" stroke={p.paper} strokeWidth={9} strokeLinecap="round" />
          {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${800 + i * 60} ${640 + i * 26} q${10 + i * 6} ${-30 - i * 8} ${26 + i * 10} ${-44 - i * 12}`} fill="none" stroke={C.grass}
            strokeWidth={4 + i} strokeLinecap="round" />)}
          {shells.slice(0, 11)}
          {/* the two of them, carrying one between them */}
          {shadow(cx - 262, 1252, 110)}{shadow(cx + 268, 1252, 105)}
          {g.legs}{r.legs}{g.body}{r.body}{g.far}{r.far}
          <TurtleSide C={C} x={cx} y={my} s={tk} rot={ro} limp={1} grey={0.6} />
          {g.near}{r.near}
          {grip(g.n, GARZA, sc, 70)}
          {grip(r.n, TRAN, sc, -70)}
          {shells.slice(11)}
        </g>,
      );
    }
    // ================================================================= s9-a: underwater again, in green, and it never knew
    case 'unaware': {
      const grow = ease(clamp01(shot_s / 2.0));
      const ph = shot_s * 6.8, go = Math.sin(ph);
      const let_go = up(shot_s - 0.05, 0.7);
      const arm = (x: number, d: number) => (
        <g transform={`translate(${x + d * let_go * 60} ${470 - let_go * 120}) rotate(${d * (10 + let_go * 7)})`} strokeLinecap="round" fill="none">
          <path d="M0 -640 L0 -64" stroke={p.ink} strokeWidth={70} /><path d="M0 -640 L0 -64" stroke={mix(TRAN.shirt ?? '#2f5560', p.paper, 0.12)} strokeWidth={57} />
          <path d="M-20 -4 L-26 62 M0 2 L-3 78 M20 -4 L20 66" stroke={p.ink} strokeWidth={27} /><path d={`M${d * 24} -30 L${d * 52} 18`} stroke={p.ink} strokeWidth={29} />
          <path d={`M${d * 24} -30 L${d * 52} 18`} stroke={TRAN.skin} strokeWidth={17} />
          <path d="M-30 -58 L30 -58 L32 2 Q0 22 -32 2 Z" fill={TRAN.skin} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
          <path d="M-20 -4 L-26 62 M0 2 L-3 78 M20 -4 L20 66" stroke={TRAN.skin} strokeWidth={16} />
        </g>
      );
      return svg(
        <g>
          <Under C={C} t={t} top={330} floor={1560} cold={0} seed={1} />
          {/* the skiff above, and the open palms it left */}
          <path d="M-180 300 L250 300 Q330 330 356 372 Q200 420 -20 400 Z" fill={mix(p.ink, p.shade, 0.3)} stroke={p.ink} strokeWidth={5} />
          {arm(430, -1)}{arm(650, 1)}
          {rings(540, 336, shot_s % 1.3, p.paper, 3)}
          {bubbles(700, 800 + grow * 60, 0.9, 7)}
          <ellipse cx={560} cy={1650} rx={lerp(170, 290, grow)} ry={30} fill={rgba(p.ink, 0.2)} />
          <TurtleTop C={C} x={540 + Math.sin(ph * 0.5) * 14} y={lerp(800, 1115, grow) + go * 14} s={lerp(1.15, 2.0, grow)} rot={178 + Math.sin(ph * 0.5) * 5}
            stroke={go} aims={[-14 + go * 42, -14 + Math.sin(ph - 0.3) * 42]} />
        </g>,
      );
    }
    // ================================================================= s9-b: the net, empty and dripping, and the turtle going
    case 'empty':
    default: {
      const people = said('people', 0.2), ask = said('people', 0.2) + 0.12;
      const WL = 1010, floor = 1690;
      const away = clamp01(shot_s / 2.6), look = people > 0.15, tq = up(people - 0.15, 0.45);
      const bob = Math.sin(t * 1.7) * 5, nrot = 2 + Math.sin(t * 1.4) * 2.5, nr = (nrot * Math.PI) / 180;
      const top: Pt = [196, 560 + bob], fist: Pt = [top[0] - Math.sin(nr) * 150, top[1] + Math.cos(nr) * 150];
      // she sits on the rail, one fist on the net, and her head comes round after the turtle
      const her = act('garza-watch', GARZA, {hip: [430, 912 + bob], sc: 1.34, turn: look ? 0.04 : 0.3, front: !look, lean: look ? lerp(3, 13, tq) : 0, emotion: people > 0.5 ? 'happy' : 'neutral',
        near: fist, far: [lerp(560, 612, tq), 884 + bob], nearBend: 1, farBend: -1});
      const txx = lerp(470, 640, away), tyy = lerp(1490, 1420, away), go = Math.sin(shot_s * 6.4);
      const lines = ['What would you do', "with five days'", 'warning?'];
      return svg(
        <g>
          <Above C={C} t={t} H={700} cold={0} front={0} clear={1} marker={990} island={760} seed={16} birds={[[560, 610, 0.62], [680, 580, 0.5]]} />
          <g transform={`translate(0 ${bob})`}>
            <rect x={122} y={526} width={32} height={404} fill={C.wood} stroke={p.ink} strokeWidth={5} />
            <rect x={124} y={529} width={11} height={398} fill={C.woodLt} />
            <path d="M154 540 L196 540 L196 566" fill="none" stroke={p.ink} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
          </g>
          {her.body}{her.far}
          {/* the skiff's side, and the net large in front, empty, dripping */}
          <g transform={`translate(0 ${bob})`}>
            <path d={`M-180 880 L640 880 Q720 878 760 846 L716 ${WL + 40} Q690 ${WL + 66} 620 ${WL + 66} L-180 ${WL + 66} Z`} fill={C.hull} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
            <path d={`M-180 966 L734 966 L716 ${WL + 40} Q690 ${WL + 66} 620 ${WL + 66} L-180 ${WL + 66} Z`} fill={C.hullDk} />
            <path d="M-180 880 L640 880 Q720 878 760 846 L752 878 Q720 912 640 914 L-180 914 Z" fill={C.wood} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
          </g>
          {grip(her.f, GARZA, 1.34, 90)}
          <DipNet C={C} x={top[0]} y={top[1]} rot={nrot} s={1.2} len={235} load={0} wet={1} t={t} />
          {her.near}{grip(her.n, GARZA, 1.34, nrot)}
          {/* under the surface, the turtle going out over the grass */}
          <Floor C={C} y={floor} t={t} seed={7} />
          <Shallows C={C} y={WL + 30} floor={floor - 20} t={t} o={0.5} />
          {[0, 1, 2].map((i) => {
            const x = txx - 210 - i * 26, y = tyy - 46 + i * 52, w = 120 + away * 130 - i * 14;
            return <path key={i} d={`M${x} ${y} q${-w * 0.28} ${-22 - i * 4} ${-w * 0.52} ${2} q${-w * 0.22} ${22} ${-w * 0.48} ${6}`} fill="none" stroke={p.paper} strokeWidth={9 - i * 2} strokeLinecap="round" opacity={0.85 - i * 0.18} />;
          })}
          <ellipse cx={txx} cy={floor + 66} rx={230} ry={22} fill={rgba(p.ink, 0.2)} />
          <TurtleSide C={C} x={txx} y={tyy + go * 8} s={1.42} rot={-7 + go * 2} stroke={go} />
          {bubbles(txx + 330, tyy - 40, 0.8, 4)}
          {rings(196, WL + 40, (t * 0.9) % 1, p.paper, 2)}
          {/* the question, over open sky, held to the last frame */}
          {ask > 0 && (
            <g transform={`translate(${lerp(-60, 0, up(ask, 0.3))} 0)`} opacity={clamp01(ask / 0.14)}>
              <rect x={128} y={250} width={726} height={240} fill={rgba(p.ink, 0.22)} />
              <rect x={120} y={240} width={722} height={240} fill={p.paper} stroke={p.ink} strokeWidth={5} />
              <rect x={120} y={240} width={16} height={240} fill={p.accent} />
              {lines.map((l, i) => <Txt key={l} P={P} x={166} y={314 + i * 71} size={70} anchor="start" spacing={0}>{l}</Txt>)}
            </g>
          )}
        </g>,
      );
    }
  }
};

export default ColdStunFilm;
