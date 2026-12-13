import {artFrom, lookV3} from './art';
import {plateFrame, plateLayout, PLATE_Y, splitSource} from './Plate';
import {HOOK_V3_HOLD, HOOK_V3_S, hookBox} from './TypeHook';
import {propFit, stageLayout, propPointToFrame} from '../stage/layout';
import {propText} from '../stage/props';
import type {StageSpec} from '../stage/StageShot';
import type {Word} from '../stage/perform';

/**
 * THE PICTURE'S OWN WORDS, MEASURED (December 10th, 2026). The render manifest listed only the board's
 * `labels`, so on December 9th it carried no text at all and the gate measured nothing but captions,
 * while the judge measured the hook at x 76, the plates at x 56 and 37 px, and a monitor's lines at 10 to
 * 12 px. This lists every word the film itself sets, from the same layouts that draw them: the hook band
 * (TypeHook.hookBox), each plate (Plate.plateLayout), and every word a stage prop sets (props.propText,
 * placed by stage/layout.ts at three moments of its shot). Each entry is a box on the 1080x1920 frame,
 * its smallest font size in frame px and its time on screen, which is what scripts/video_gate.py reads.
 * Words a prop greeks (too far to read) are not words on screen and are not listed.
 *
 * Measurement only: nothing here changes a frame. scripts/text-boxes.mjs runs it for lean.py.
 */
export type TextBox = {text: string; x: number; y: number; w: number; h: number; px: number; start: number; end: number;
  shot?: string; source: 'hook' | 'plate' | 'prop'};

type Scene = {start_s: number; duration_s: number; visual_events?: {at_s: number; label?: string}[]};
type Shot = {id?: string; start_s: number; duration_s: number; stage?: StageSpec};
type Board = {look?: string; art?: unknown; hook?: string; scenes?: Scene[]; shots?: Shot[]; words?: Word[];
  stage_env?: number[]; stage_accents?: number[]};

const r1 = (x: number) => Math.round(x * 10) / 10;

export const textBoxes = (board: Board): TextBox[] => {
  const out: TextBox[] = [];
  const v3 = lookV3(board);
  const art = artFrom(board.art);
  const hook = String(board.hook ?? '').trim();
  if (v3 && hook) {
    const b = hookBox(hook, art);
    out.push({text: hook, ...b.text, px: b.minPx, start: 0, end: HOOK_V3_S, source: 'hook'});
  }
  if (v3) {
    const hold = hook ? HOOK_V3_HOLD + 0.1 : 0;
    for (const scene of board.scenes ?? []) {
      const end = scene.start_s + scene.duration_s;
      const evs = (scene.visual_events ?? []).filter((e) => String(e.label ?? '').trim())
        .map((e) => ({label: String(e.label), land: Math.max(hold, scene.start_s + e.at_s)}))
        .filter((e) => e.land < end).sort((a, b) => a.land - b.land);
      evs.forEach((e, i) => {
        const {main, source} = splitSource(e.label);
        const fr = plateFrame(art.plate);
        const L = plateLayout(art.plate, main, source, fr.maxW);
        const sizes = [L.size, ...(L.figure ? [L.figureSize] : []), ...(L.srcLines.length ? [L.srcSize] : [])];
        out.push({text: e.label, x: fr.x + L.inset.left, y: PLATE_Y + L.inset.top, w: L.textW, h: L.textH,
          px: Math.min(...sizes), start: e.land, end: i + 1 < evs.length ? evs[i + 1].land : end, source: 'plate'});
      });
    }
  }
  const words = (board.words ?? []) as Word[];
  for (const shot of board.shots ?? []) {
    const st = shot.stage;
    if (!st || !(st.props ?? []).length) continue;
    const spec: StageSpec = {...st, env: st.env ?? board.stage_env, env_t0: st.env ? st.env_t0 : 0, accents: st.accents ?? board.stage_accents};
    const t0 = spec.t0, t1 = spec.t1;
    const seen = new Map<string, TextBox>();
    for (const t of [t0 + Math.min(0.2, (t1 - t0) / 4), (t0 + t1) / 2, t1 - Math.min(0.2, (t1 - t0) / 4)]) {
      const lay = stageLayout(spec, t, words);
      for (const pp of lay.props) {
        propText(pp.prop, propFit(lay, pp)).forEach((block, bi) => {
          if (block.greek) return;
          for (const run of block.runs) {
            const pts = [[run.x, run.y], [run.x + run.w, run.y], [run.x + run.w, run.y + run.size * 1.05], [run.x, run.y + run.size * 1.05]]
              .map(([x, y]) => propPointToFrame(lay, pp, x, y));
            const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
            const box = {x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys)};
            // off the frame entirely: not on screen
            if (box.x > 1080 || box.x + box.w < 0 || box.y > 1920 || box.y + box.h < 0) continue;
            const key = `${pp.prop.id ?? pp.prop.kind}|${bi}|${run.line}|${run.from}`;
            const px = run.size * pp.scale;
            const have = seen.get(key);
            if (!have) {
              seen.set(key, {text: run.text, ...box, px, start: t0, end: t1, shot: shot.id, source: 'prop'});
            } else {
              const x0 = Math.min(have.x, box.x), y0 = Math.min(have.y, box.y);
              const x1 = Math.max(have.x + have.w, box.x + box.w), y1 = Math.max(have.y + have.h, box.y + box.h);
              Object.assign(have, {x: x0, y: y0, w: x1 - x0, h: y1 - y0, px: Math.min(have.px, px)});
            }
          }
        });
      }
    }
    out.push(...seen.values());
  }
  return out.map((b) => ({...b, x: r1(b.x), y: r1(b.y), w: r1(b.w), h: r1(b.h), px: r1(b.px),
    start: Math.round(b.start * 1000) / 1000, end: Math.round(b.end * 1000) / 1000}));
};
