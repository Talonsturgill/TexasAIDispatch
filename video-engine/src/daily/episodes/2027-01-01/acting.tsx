import React from 'react';
import {ActingContext} from '../../../look/studio';
import type {FigureEmotion} from '../../../look/Figure';
import {FigureV3, type FigureV3Props} from '../../../look3/FigureV3';
import {mix} from '../2026-12-07/parts';

/**
 * empty-roller-0101 acting rig (carried from bat-falls-1231). The same two-bone actor the December 23rd film used (its helper lives inside that
 * film's component, so it is carried here unchanged): the v3 figure gives the head and body, leaned about the hip,
 * and the arms and legs are solved from where the fists and feet ARE, in the rig's own line, width and cloth.
 * It also hands back where the head is (`head`, `hh`, `put`) so a hat, a respirator or a tank can ride the body.
 */
export type Pt = [number, number];
export type Who = Partial<FigureV3Props>;
export type ActOpts = {hip: Pt; sc: number; turn: number; front?: boolean; lean?: number; emotion: FigureEmotion;
  near: Pt; far: Pt; nearBend?: 1 | -1; farBend?: 1 | -1; nearOpen?: boolean; farOpen?: boolean; feet?: [Pt, Pt]; knees?: [1 | -1, 1 | -1]; kneeling?: boolean; armK?: number; glove?: string; cuff?: string; handK?: number; nearPoint?: boolean; farPoint?: boolean};
type Pal = {ink: string; shade: string; paper: string};

export const makeAct = (frame: number, p: Pal) => {
  const act = (id: string, who: Partial<FigureV3Props>, o: {hip: Pt; sc: number; turn: number; front?: boolean; lean?: number; emotion: FigureEmotion;
    near: Pt; far: Pt; nearBend?: 1 | -1; farBend?: 1 | -1; nearOpen?: boolean; farOpen?: boolean; feet?: [Pt, Pt]; knees?: [1 | -1, 1 | -1]; kneeling?: boolean; armK?: number; glove?: string; cuff?: string; handK?: number; nearPoint?: boolean; farPoint?: boolean}) => {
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
    const arm = (side: 1 | -1, q: Pt, want: 1 | -1 | undefined, open?: boolean, pt?: boolean) => {
      // with no bend asked for, the elbow hangs: whichever of the two solutions is lower
      const s0 = put(side * (swp - b.arm * 0.55), SY), hang = q[0] >= s0[0] ? -1 : 1, bend = want ?? (hang as 1 | -1);
      const a = put(side * (swp - b.arm * 0.55), SY), [e, w] = ik(a, q, 0.18 * H * sc * (o.armK ?? 1), 0.165 * H * sc * (o.armK ?? 1), -bend);  // bend -1 drops the elbow when reaching screen right
      const hc = o.glove ?? skin, dark = side * dir === 1, col = dark ? mix(cloth, p.shade, 0.12) : cloth, sk = dark ? mix(hc, p.shade, 0.2) : hc;
      const aw = b.arm * sc, fw = (b.arm - 3) * sc, an = Math.atan2(w[1] - e[1], w[0] - e[0]) / D, hs = (b.arm / 20) * sc * (o.handK ?? (o.glove ? 1.35 : 1.12));
      return {w, el: (
        <g strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d={L(a, e)} stroke={p.ink} strokeWidth={aw + 2 * LW} /><path d={L(e, w)} stroke={p.ink} strokeWidth={fw + 2 * LW} />
          {(() => {const c = put(side * (swp - b.arm * 0.55 - 5), SY + 5); return <circle cx={c[0]} cy={c[1]} r={aw / 2 + LW * 0.5} fill={col} />;})()}
          <path d={L(e, w)} stroke={col} strokeWidth={fw} /><path d={L(a, e)} stroke={col} strokeWidth={aw} />
          {/* a crease at the elbow, on the inside of the bend */}
          <path d={`M${e[0] - 5 * sc} ${e[1] - 1 * sc} q${5 * sc} ${3 * sc} ${9 * sc} ${-2 * sc}`} stroke={p.ink} strokeWidth={1.3 * sc} opacity={0.5} />
          <g transform={`translate(${w[0]} ${w[1]}) rotate(${an}) scale(${hs})`} fill={sk} stroke={p.ink} strokeWidth={2.4}>
            {open ? <g>
              <path d="M10 -5 L27 -8 M12 -1 L31 -1 M11 4 L28 6" stroke={p.ink} strokeWidth={8.6} /><path d="M10 -5 L27 -8 M12 -1 L31 -1 M11 4 L28 6" stroke={sk} strokeWidth={4.6} />
              <path d={`M4 ${-6 * bend} L15 ${-15 * bend}`} stroke={p.ink} strokeWidth={9} /><path d={`M4 ${-6 * bend} L15 ${-15 * bend}`} stroke={sk} strokeWidth={5} />
              <path d="M-2 -7 Q8 -10 15 -7 L15 7 Q6 9 -2 7 Z" /><path d="M11 -5 L15 -5.4 M11 -1 L16 -1 M11 4 L15 4" stroke={sk} strokeWidth={4} />
            </g> : <g>
              {/* a hand closed on something: the back of it, four fingers folded over the edge, the thumb across */}
              <path d="M-3 -7.6 Q6 -11 14 -8.6 L16 8.4 Q6 11 -3 7.6 Z" />
              {[-7.2, -2.5, 2.2, 6.9].map((y, i) => <g key={i}><path d={`M12.5 ${y} L${[20, 22, 21.4, 19][i]} ${y * 1.06}`} stroke={p.ink} strokeWidth={7.2} /><path d={`M12.5 ${y} L${[20, 22, 21.4, 19][i]} ${y * 1.06}`} stroke={sk} strokeWidth={3.9} /></g>)}
              <path d={`M3 ${-5 * bend} Q9 ${-12.5 * bend} 17.5 ${-11.6 * bend}`} fill="none" stroke={p.ink} strokeWidth={8} /><path d={`M2 ${-4 * bend} Q9 ${-12.5 * bend} 17.5 ${-11.6 * bend}`} fill="none" stroke={sk} strokeWidth={4.6} />
            </g>}
            {pt && !open && <g><path d="M12 -6.5 L40 -8" stroke={p.ink} strokeWidth={10} /><path d="M12 -6.5 L40 -8" stroke={sk} strokeWidth={6} /></g>}
            {o.glove && <g><path d="M-11 -9.6 L-2 -8.6 L-2 8.6 L-11 9.6 Z" fill={mix(o.cuff ?? '#2f4a7a', p.shade, dark ? 0.2 : 0)} /><path d="M-6.6 -8.6 L-6.6 8.6" strokeWidth={1.4} opacity={0.6} /></g>}
          </g>
        </g>
      )};
    };
    const far = arm(1, o.far, o.farBend, o.farOpen, o.farPoint), near = arm(-1, o.near, o.nearBend, o.nearOpen, o.nearPoint);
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
        <clipPath id={`er-act-${id}`}><path d={clip} transform={`scale(${dir} 1)`} /></clipPath>
        <g clipPath={`url(#er-act-${id})`}>
          <ActingContext.Provider value={null}>
            <FigureV3 frame={frame} x={0} y={0} scale={1} {...who} body={{...who.body, ...(o.front ? {view: 'front' as const} : {})}} pose="reach" fromPose="panic" poseBlend={0.157} emotion={o.emotion} turn={o.turn} />
          </ActingContext.Provider>
          {/* the base figure's own shoulder shows through as a blob: cover it in the same cloth */}
          {[1, -1].map((q) => <circle key={q} cx={q * dir * (swp - b.arm * 0.8)} cy={SY + 3} r={b.arm * 0.72} fill={q === 1 ? mix(cloth, p.shade, 0.12) : cloth} />)}
        </g>
      </g>
    );
    return {legs: <g>{legs}</g>, body, far: far.el, near: near.el, n: near.w, f: far.w, el: <g>{legs}{body}{far.el}{near.el}</g>,
      head: put(0, -H + hh), sh: put(0, SY), back: put(-(swp + 6), SY + 70), put, dir, lean, sc, hh};
  };
  return act;
};
