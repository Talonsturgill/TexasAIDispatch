import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {cancelRender, continueRender, delayRender, staticFile} from 'remotion';
import {frameCamera, type Move, moveCamera} from './camera';
import {blockSet, eyesOf, type Look, lookFrame, mppOf, pieceFor, scaleOf, type StagePerformer} from './coverage';
import {type DrawCall, imageNow, loadImage, renderer, shadowImage, softSampler, type Tex} from './gl';
import {perform, type Word} from './perform';
import {drawProp, type PropSpec} from './props';
import {buildRig, CAVITY, drawPuppet, EXPRESSIONS, hasPiece, locate, type Rig} from './puppet';
import {type Camera, coverFrame, defocus, FRAME_H, FRAME_W, place, type Place, project, projectPlate, restCamera} from './set';

/**
 * THE STAGE SHOT (December 9th, 2026). One shot of the shot plan, drawn: the painted room as a depth
 * mesh under a real camera, the set's people as rigged puppets standing on its floor, the props acting,
 * each at its own depth and focus, all in one WebGL pass per frame.
 *
 * The spec comes from the shot plan (scripts/lean.py plan, then time): a look at a blocked set, a
 * subject, a camera move motivated by a word, and every performer's cues against the words.
 */

export type StageSpec = {
  place: string;
  look: Look;
  subject?: string;
  over?: string;
  mirror?: boolean;
  cast: StagePerformer[];
  props?: PropSpec[];
  camera?: Move;
  /** film seconds the shot covers */
  t0: number; t1: number;
  /** voice loudness, 30 a second from film second env_t0 */
  env?: number[]; env_t0?: number;
  /** film seconds of the stressed words */
  accents?: number[];
  transition_in?: string; transition_out?: string;
};

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const A = FRAME_W / FRAME_H;

const plateSrc = (id: string) => `library/raw/${id}--bg.jpg`;

/** Every picture a shot can need: the plate, each person's paintings and their five faces. */
export const stageSources = (spec: StageSpec): string[] => {
  const out = new Set<string>([plateSrc(spec.place)]);
  for (const p of spec.cast) {
    for (const look of ['wide', 'close'] as Look[]) {
      const id = pieceFor(p, look, p.char === spec.subject);
      if (hasPiece(id)) out.add(`library/${id}.png`);
    }
    if (hasPiece(`${p.char}--${p.pose ?? 'stand'}`)) out.add(`library/${p.char}--${p.pose ?? 'stand'}.png`);
    for (const e of EXPRESSIONS) if (hasPiece(`${p.char}--face-${e}`)) out.add(`library/${p.char}--face-${e}.png`);
  }
  return [...out];
};

let cavity: HTMLCanvasElement | null = null;
const cavityCanvas = () => {
  if (cavity) return cavity;
  cavity = document.createElement('canvas');
  cavity.width = cavity.height = 8;
  const g = cavity.getContext('2d')!;
  g.fillStyle = '#3b1416';
  g.fillRect(0, 0, 8, 8);
  return cavity;
};

const texOf = (src: string): Tex | null => {
  if (src === CAVITY) return renderer().texture(CAVITY, cavityCanvas());
  const img = imageNow(staticFile(src));
  return img ? renderer().texture(src, img) : null;
};

/** The room's light on a person: a tint toward the plate's ambient and a wrap of it on their edges. */
const lightOf = (pl: Place, glow = 0) => {
  const a = pl.ambient.map((v) => v / 255);
  const mean = (a[0] + a[1] + a[2]) / 3;
  const bright = clamp(0.62 + mean * 0.7, 0.7, 1.02) + glow * 0.08;
  const tint = a.map((v) => clamp(bright * (1 + 0.35 * (v / Math.max(0.05, mean) - 1)), 0.4, 1.15)) as [number, number, number];
  return {tint, wrap: [a[0] * 1.3, a[1] * 1.3, a[2] * 1.3, 0.55] as [number, number, number, number]};
};

type Placed = {perf: StagePerformer; rig: Rig; mark: [number, number]; faces: 'left' | 'right'; flip: boolean; near?: boolean};

/** Unproject a frame point at a camera depth (the camera's small heading ignored). */
const unproject = (cam: Camera, u: number, v: number, z: number): [number, number, number] =>
  [cam.x + ((u - cam.cu) * A * z) / cam.f, cam.y + ((cam.cv - v) * z) / cam.f, cam.z + z];

export const stageFrame = (spec: StageSpec, t: number, words: Word[]): {calls: DrawCall[]; cam: Camera} => {
  const pl = place(spec.place);
  const blocking = blockSet(pl, spec.cast);
  const marks = spec.cast.map((p, i) => {
    let m = blocking[i].mark;
    if (p.walk_to && p.walk_t) {
      const k = clamp((t - p.walk_t[0]) / Math.max(0.1, p.walk_t[1] - p.walk_t[0]), 0, 1);
      const e = k * k * (3 - 2 * k);
      m = [m[0] + (p.walk_to[0] - m[0]) * e, m[1] + (p.walk_to[1] - m[1]) * e];
    }
    return m;
  });
  const look = spec.look;
  const subjIdx = spec.cast.findIndex((p) => p.char === spec.subject);
  const subjProp = (spec.props ?? []).find((q) => q.id === spec.subject || q.kind === spec.subject);

  // the people this look shows, each in the painting that reads at this size
  const placed: Placed[] = spec.cast.map((p, i) => {
    const rig = buildRig(pieceFor(p, look, i === subjIdx));
    const faces = blocking[i].faces;
    const flip = (faces === 'right' && rig.yaw < -0.1) || (faces === 'left' && rig.yaw > 0.1);
    return {perf: p, rig, mark: marks[i], faces, flip};
  });

  // the subject's point and the frame built on it
  let at: [number, number, number];
  let size: number | undefined;
  let facing: 'left' | 'right' = 'right';
  if (subjProp) {
    const pf = drawProp(subjProp, t);
    const base = subjProp.at ?? [0, pl.floorY, 4];
    const fo = pf.focus ?? {at: [0.5, 0.5] as [number, number], size_m: pf.size_m};
    // the focus point of the prop's picture, in the world
    const left = base[0] + pf.shift[0] - pf.size_m[0] * pf.anchor[0];
    const top = base[1] + pf.shift[1] + pf.size_m[1] * pf.anchor[1];
    at = [left + fo.at[0] * pf.size_m[0], top - fo.at[1] * pf.size_m[1], base[2] + pf.shift[2]];
    if (subjProp.held_by) {
      const holder = placed.find((q) => q.perf.char === subjProp.held_by);
      if (holder) at = [holder.mark[0], pl.floorY + scaleOf(holder.perf.char).eyeUp * 0.72, holder.mark[1]];
    }
    // fill the frame's height unless the width would spill: a portrait frame is narrow
    size = Math.max(fo.size_m[1], fo.size_m[0] * 0.95);
  } else if (subjIdx >= 0) {
    at = eyesOf(pl, spec.cast[subjIdx].char, marks[subjIdx]);
    facing = placed[subjIdx].faces;
  } else {
    // no subject: the middle of the set
    const xs = marks.map((m) => m[0]), zs = marks.map((m) => m[1]);
    at = [xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length), pl.floorY + 1.5, zs.reduce((a, b) => a + b, 0) / Math.max(1, zs.length)];
  }
  if (look === 'two' && subjIdx < 0) facing = 'right';
  const faceH = subjIdx >= 0 ? scaleOf(spec.cast[subjIdx].char).faceM * 1.25 : 0.26;
  if (look === 'two') {
    // a portrait frame is narrow: hold everyone across it, with a little air
    const xs = marks.map((m) => m[0]);
    const spread = xs.length ? Math.max(...xs) - Math.min(...xs) : 0;
    size = Math.max(2.0, (spread + 1.1) * (FRAME_H / FRAME_W) * 0.92);
    at = [(Math.max(...xs) + Math.min(...xs)) / 2, at[1], at[2]];
  }
  let base: Camera;
  let pivot: [number, number] = [0.5, 0.45];
  if (look === 'wide') {
    base = coverFrame(pl, {...restCamera(pl), mirror: !!spec.mirror, aperture: 0.12, focus: at[2]});
  } else {
    const fr = lookFrame(look, at, facing, {size_m: size, mirror: spec.mirror || look === 'reverse', faceH_m: faceH});
    base = frameCamera(pl, fr);
    pivot = [fr.u, fr.v];
  }
  const cam = moveCamera(pl, base, spec.camera ?? {move: 'hold'}, t, spec.t0, spec.t1, at, pivot);

  const r = renderer();
  r.beginFrame();
  const calls: DrawCall[] = [];
  // the room
  const plateTex = texOf(plateSrc(pl.id));
  if (plateTex) {
    const pp = projectPlate(pl, cam);
    // focus: the plate draws in bands by depth so near floor and far wall blur differently
    const n = pp.depth.length;
    const alpha = new Float32Array(n).fill(1);
    const idx = pp.index;
    const bands: number[][] = [[], [], [], []];
    const camZ = (k: number) => pp.depth[k] - cam.z;
    for (let i = 0; i < idx.length; i += 3) {
      const z = (camZ(idx[i]) + camZ(idx[i + 1]) + camZ(idx[i + 2])) / 3;
      const b = defocus(cam, Math.max(0.2, z));
      const band = b < 1.5 ? 0 : b < 5 ? 1 : b < 11 ? 2 : 3;
      bands[band].push(idx[i], idx[i + 1], idx[i + 2]);
    }
    const blurs = [0, 3, 8, 15];
    bands.forEach((tris, bi) => {
      if (!tris.length) return;
      calls.push({tex: plateTex, pos: pp.pos, uv: pp.uv, alpha, index: new Uint32Array(tris), blur: blurs[bi]});
    });
  }

  // over the shoulder: the other person, near the lens, dark and soft at the frame's edge
  if (look === 'ots' && spec.over) {
    const oi = spec.cast.findIndex((p) => p.char === spec.over);
    if (oi >= 0) {
      const p = placed[oi];
      p.rig = buildRig(`${p.perf.char}--face-neutral`);
      p.flip = (p.faces === 'right' && p.rig.yaw < -0.1) || (p.faces === 'left' && p.rig.yaw > 0.1);
      p.near = true;
    }
  }

  const light = lightOf(pl);
  type Item = {z: number; draw: () => void};
  const items: Item[] = [];
  const ppm = (z: number) => (cam.f * FRAME_H) / Math.max(0.05, z);   // frame pixels per metre at depth z

  for (const p of placed) {
    const isSubj = p.perf.char === spec.subject;
    // a close look shows only its subject (and the shoulder in an ots); a body look shows everyone
    if ((look === 'close' || look === 'ots') && !isSubj && !p.near) continue;
    if (p.rig.kind === 'face' && !isSubj && !p.near) continue;
    const s = scaleOf(p.perf.char);
    const mpp = mppOf(p.rig);
    const fs = p.flip ? -1 : 1;
    let toWorld: (x: number, y: number) => [number, number, number];
    let depth: number;
    if (p.near) {
      // the shoulder sits a third of the way to the subject, at the frame's edge opposite the subject
      const d = Math.hypot(at[0] - cam.x, at[2] - cam.z);
      const zc = d * 0.36;
      const u = p.faces === 'right' ? 0.08 : 0.92;
      const w = unproject(cam, u, 0.7, zc);
      const nose = p.rig.nose;
      toWorld = (x, y) => [w[0] + (x - nose[0]) * mpp * fs, w[1] + (nose[1] - y) * mpp, w[2]];
      depth = zc;
    } else if (p.rig.kind === 'face') {
      const nose = p.rig.nose;
      const ny = pl.floorY + s.noseUp;
      toWorld = (x, y) => [p.mark[0] + (x - nose[0]) * mpp * fs, ny + (nose[1] - y) * mpp, p.mark[1]];
      depth = project(cam, [p.mark[0], ny, p.mark[1]])[2];
    } else {
      const [fx, fy] = p.rig.feet;
      toWorld = (x, y) => [p.mark[0] + (x - fx) * mpp * fs, pl.floorY + (fy - y) * mpp, p.mark[1]];
      depth = project(cam, [p.mark[0], pl.floorY + 1, p.mark[1]])[2];
    }
    if (depth < 0.15) continue;
    // where they look: toward the set's other people by default, or a cue's target
    const others = placed.filter((q) => q !== p);
    const restLook = others.length
      ? clamp(Math.sign(others[0].mark[0] - p.mark[0]) * 0.75, -0.75, 0.75)
      : (p.faces === 'right' ? 0.5 : -0.5);
    const cues = (p.perf.cues ?? []).map((c) => {
      const m = c.do.match(/^look:(.+)$/);
      if (!m) return c;
      const target = m[1];
      const who = placed.find((q) => q.perf.char === target);
      const prop = (spec.props ?? []).find((q) => q.id === target || q.kind === target);
      const tx = who ? who.mark[0] : prop ? (prop.at?.[0] ?? p.mark[0]) : null;
      if (tx === null) return c;
      const dir = clamp((tx - p.mark[0]) * 0.9, -1, 1);
      return {...c, do: `look:${(Math.abs(dir) < 0.15 ? Math.sign(dir || 1) * 0.15 : dir).toFixed(3)}`};
    });
    const controls = perform({char: p.perf.char, says: p.perf.speaks ?? [], cues, rest_look: restLook,
      painted_yaw: p.rig.yaw, flip: p.flip, expr: (p.perf.expr as never) ?? 'neutral', env: spec.env, env_t0: spec.env_t0,
      accents: spec.accents}, words, t);
    const place2 = (x: number, y: number): [number, number] => {
      const sp = project(cam, toWorld(x, y));
      return [sp[0], sp[1]];
    };
    const blur = p.near ? 22 : defocus(cam, depth);
    const tint: [number, number, number] = p.near ? [light.tint[0] * 0.32, light.tint[1] * 0.3, light.tint[2] * 0.3] : light.tint;
    const rig = p.rig;
    items.push({z: depth, draw: () => {
      if (rig.kind === 'pose' && !p.near) {
        // a contact shadow on the floor under the feet
        const sh = renderer().texture('stage:shadow', shadowImage());
        const cx = p.mark[0], cz = p.mark[1];
        const corners = [[cx - 0.42, cz - 0.16], [cx + 0.42, cz - 0.16], [cx + 0.42, cz + 0.16], [cx - 0.42, cz + 0.16]]
          .map(([x, z]) => { const q = project(cam, [x, pl.floorY, z]); return [q[0], q[1]] as [number, number]; });
        calls.push({tex: sh, pos: new Float32Array(corners.flat()), uv: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
          alpha: new Float32Array([0.8, 0.8, 0.8, 0.8]), index: new Uint32Array([0, 1, 2, 0, 2, 3]), blur});
      }
      calls.push(...drawPuppet(rig, controls, place2, (src) => texOf(src),
        {tint, wrap: p.near ? [0, 0, 0, 0] : light.wrap, blur, flip: p.flip, sample: (src) => softSampler(staticFile(src))}));
    }});
    // props held by this performer ride on their hand
    for (const prop of (spec.props ?? []).filter((q) => q.held_by === p.perf.char)) {
      if (rig.kind === 'face') continue;
      const hand = locate(rig, controls, p.faces === 'right' ? (p.flip ? 'wrist-left' : 'wrist-right') : (p.flip ? 'wrist-right' : 'wrist-left'));
      const hw = toWorld(hand[0], hand[1]);
      items.push({z: depth - 0.05, draw: () => drawPropAt(prop, [hw[0], hw[1] + 0.02, hw[2] - 0.08], 0.5)});
    }
  }

  const drawPropAt = (prop: PropSpec, w: [number, number, number], anchorY?: number) => {
    const pf = drawProp(prop, t);
    const tex = renderer().texture(`prop:${prop.kind}:${prop.id ?? ''}`, pf.canvas, true);
    const [sw, sh] = pf.size_m;
    const ay = anchorY ?? pf.anchor[1];
    const x0 = w[0] - sw * pf.anchor[0], y1 = w[1] + sh * ay, y0 = y1 - sh;
    const corners = [[x0, y1], [x0 + sw, y1], [x0 + sw, y0], [x0, y0]]
      .map(([x, y]) => { const q = project(cam, [x, y, w[2]]); return [q[0], q[1]] as [number, number]; });
    const z = project(cam, w)[2];
    if (z < 0.1) return;
    const lt = lightOf(pl, pf.glow);
    // a lit screen is its own light: grade it less
    const g = pf.glow;
    const tint: [number, number, number] = [lt.tint[0] * (1 - g) + g, lt.tint[1] * (1 - g) + g, lt.tint[2] * (1 - g) + g];
    calls.push({tex, pos: new Float32Array(corners.flat()), uv: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
      alpha: new Float32Array([1, 1, 1, 1]), index: new Uint32Array([0, 1, 2, 0, 2, 3]), tint, blur: defocus(cam, z)});
  };

  for (const prop of spec.props ?? []) {
    if (prop.held_by) continue;
    const pf = drawProp(prop, t);
    const base = prop.at ?? [0, pl.floorY, 4];
    const w: [number, number, number] = [base[0] + pf.shift[0], base[1] + pf.shift[1], base[2] + pf.shift[2]];
    const z = project(cam, w)[2];
    if (z < 0.1) continue;
    items.push({z, draw: () => {
      if (prop.kind === 'stretcher' || prop.kind === 'monitor') {
        const sh = renderer().texture('stage:shadow', shadowImage());
        const half = prop.kind === 'stretcher' ? 1.1 : 0.4;
        const corners = [[w[0] - half, w[2] - 0.3], [w[0] + half, w[2] - 0.3], [w[0] + half, w[2] + 0.3], [w[0] - half, w[2] + 0.3]]
          .map(([x, zz]) => { const q = project(cam, [x, pl.floorY, zz]); return [q[0], q[1]] as [number, number]; });
        calls.push({tex: sh, pos: new Float32Array(corners.flat()), uv: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
          alpha: new Float32Array([0.7, 0.7, 0.7, 0.7]), index: new Uint32Array([0, 1, 2, 0, 2, 3]), blur: defocus(cam, z)});
      }
      drawPropAt(prop, w);
    }});
  }

  items.sort((a, b) => b.z - a.z).forEach((it) => it.draw());
  return {calls, cam};
};

const allReady = (srcs: string[]) => srcs.every((s) => !!imageNow(staticFile(s)));

export const StageShot: React.FC<{spec: StageSpec; time_s: number; words: Word[]}> = ({spec, time_s, words}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const srcs = React.useMemo(() => stageSources(spec), [spec]);
  const [ready, setReady] = useState(() => allReady(srcs));
  const [handle] = useState(() => (allReady(srcs) ? null : delayRender(`stage: loading ${srcs.length} paintings`, {timeoutInMilliseconds: 120000})));
  useEffect(() => {
    if (handle === null) return;
    Promise.all(srcs.map((s) => loadImage(staticFile(s))))
      .then(() => { setReady(true); continueRender(handle); })
      .catch((e) => cancelRender(e));
  }, [handle, srcs]);
  useLayoutEffect(() => {
    if (!ready || !ref.current) return;
    const {calls} = stageFrame(spec, time_s, words);
    renderer().render(ref.current, FRAME_W, FRAME_H, 1, calls);
  }, [ready, spec, time_s, words]);
  return <canvas ref={ref} width={FRAME_W} height={FRAME_H}
    style={{position: 'absolute', left: 0, top: 0, width: FRAME_W, height: FRAME_H}} />;
};
