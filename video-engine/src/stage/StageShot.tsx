import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {cancelRender, continueRender, delayRender, staticFile} from 'remotion';
import {type Move} from './camera';
import {type Look, pieceFor, type StagePerformer} from './coverage';
import {type DrawCall, imageNow, loadImage, renderer, shadowImage, softSampler, type Tex} from './gl';
import {propFit, stageLayout, propPointToFrame} from './layout';
import {STAGE_LOOK} from './look';
import {type Word} from './perform';
import {drawProp, PROP_GEOMETRY, type PropSpec} from './props';
import {CAVITY, drawPuppet, EXPRESSIONS, hasPiece} from './puppet';
import {type Camera, defocus, FRAME_H, FRAME_W, type Place, project, projectPlate} from './set';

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

const plateSrc = (id: string) => `library/raw/${id}--bg.jpg`;

/** Every picture a shot can need: the plate, each person's paintings and their five faces. */
export const stageSources = (spec: StageSpec): string[] => {
  const out = new Set<string>([plateSrc(spec.place)]);
  for (const p of spec.cast) {
    // every painting a look this shot can be taken as reads (actingLook may take a wide as a two or a medium)
    for (const look of ['wide', 'two', 'medium', 'close', spec.look] as Look[]) {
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
  const bright = clamp(0.62 + mean * 0.7, 0.7, 1.0) + glow * 0.08 * STAGE_LOOK.glow;
  const tint = a.map((v) => clamp(bright * (1 + 0.35 * (v / Math.max(0.05, mean) - 1)), 0.4, 1.15)) as [number, number, number];
  return {tint, wrap: [a[0] * 1.3, a[1] * 1.3, a[2] * 1.3, 0.55] as [number, number, number, number]};
};

export const stageFrame = (spec: StageSpec, t: number, words: Word[]): {calls: DrawCall[]; cam: Camera} => {
  const lay = stageLayout(spec, t, words);
  const {pl, cam} = lay;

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

  const light = lightOf(pl);
  // the house material adds no rim light (stage/look.ts)
  const wrap = light.wrap.map((v, i) => (i === 3 ? v * STAGE_LOOK.rim : v)) as [number, number, number, number];
  type Item = {z: number; draw: () => void};
  const items: Item[] = [];

  for (const p of lay.people) {
    if (!p.shown || !p.controls || !p.toWorld || p.depth === undefined) continue;
    const toWorld = p.toWorld, controls = p.controls, depth = p.depth;
    const place2 = (x: number, y: number): [number, number] => {
      const sp = project(cam, toWorld(x, y));
      return [sp[0], sp[1]];
    };
    const blur = p.near ? 22 * STAGE_LOOK.depth : defocus(cam, depth);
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
        {tint, wrap: p.near ? [0, 0, 0, 0] : wrap, blur, flip: p.flip, sample: (src) => softSampler(staticFile(src))}));
    }});
  }

  for (const pp of lay.props) {
    const pf = drawProp(pp.prop, t, {...propFit(lay, pp), skin: pp.skin, hand: pp.hand});
    // a held prop sits just in front of the hand that holds it
    items.push({z: pp.held ? pp.z - 0.05 : pp.z, draw: () => {
      if (!pp.held && (pp.prop.kind === 'stretcher' || pp.prop.kind === 'monitor')) {
        const w: [number, number, number] = [pp.world[0] + pf.shift[0], pp.world[1] + pf.shift[1], pp.world[2] + pf.shift[2]];
        const sh = renderer().texture('stage:shadow', shadowImage());
        const half = pp.prop.kind === 'stretcher' ? 1.1 : 0.4;
        const corners = [[w[0] - half, w[2] - 0.3], [w[0] + half, w[2] - 0.3], [w[0] + half, w[2] + 0.3], [w[0] - half, w[2] + 0.3]]
          .map(([x, zz]) => { const q = project(cam, [x, pl.floorY, zz]); return [q[0], q[1]] as [number, number]; });
        calls.push({tex: sh, pos: new Float32Array(corners.flat()), uv: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
          alpha: new Float32Array([0.7, 0.7, 0.7, 0.7]), index: new Uint32Array([0, 1, 2, 0, 2, 3]), blur: defocus(cam, pp.z)});
      }
      const tex = renderer().texture(`prop:${pp.prop.kind}:${pp.prop.id ?? ''}`, pf.canvas, true);
      const g = PROP_GEOMETRY[pp.prop.kind];
      const corners = [[0, 0], [g.W, 0], [g.W, g.H], [0, g.H]].map(([x, y]) => propPointToFrame(lay, pp, x, y, pf.shift));
      const lt = lightOf(pl, pf.glow);
      // a lit screen is its own light: grade it less
      const k = pf.glow;
      const tint: [number, number, number] = [lt.tint[0] * (1 - k) + k, lt.tint[1] * (1 - k) + k, lt.tint[2] * (1 - k) + k];
      calls.push({tex, pos: new Float32Array(corners.flat()), uv: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
        alpha: new Float32Array([1, 1, 1, 1]), index: new Uint32Array([0, 1, 2, 0, 2, 3]), tint, blur: defocus(cam, pp.z)});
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
