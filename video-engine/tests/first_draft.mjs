// =============================================================================
// first_draft.mjs: the judge's December notes, held as generation rules.
//
// Eleven editions and 75 review rounds kept finding the same faults in first drafts:
// hands and props that did not act, a hook and plates outside the safe area and
// under 48 px, captions over the hands, a count-up that showed figures the story
// never said, words the gate never measured, and a glossy 3D look. Each rule below
// is one the engine now follows when it draws, so the first render is right. This
// file checks the drawing code itself (the same functions the frames come from),
// never a late gate on a finished film.
//
//   node tests/first_draft.mjs
// =============================================================================
import {build} from 'esbuild';
import {mkdir, mkdtemp, readFile, rm} from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const engine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = path.resolve(engine, '..');
let failures = 0, passes = 0;
const ok = (label, cond, detail = '') => {
  if (cond) { passes++; console.log(`  ok   ${label}`); }
  else { failures++; console.log(`  FAIL ${label}${detail ? `\n       ${detail}` : ''}`); }
};

const cache = path.join(engine, 'node_modules', '.cache');
await mkdir(cache, {recursive: true});
const dir = await mkdtemp(path.join(cache, 'first-draft-'));
const outfile = path.join(dir, 'fd.cjs');
await build({stdin: {contents: `
  export * from './src/look3/TypeHook';
  export {plateLayout, plateFrame, splitSource, PLATE_MIN_PX, PLATE_FIGURE_PX, PLATE_X, PLATE_Y} from './src/look3/Plate';
  export {CAPTION_TOP_MIN} from './src/look3/CaptionBar';
  export {artFrom, PLATE_STYLES, TYPE_VOICES} from './src/look3/art';
  export {CountUp, countUpText} from './src/look/studio';
  export {actingFrame, insertFrame, actingLook, lookFrame, ACT_TOP_PX, ACT_BOTTOM_PX, CROWN_M, HANDS_M} from './src/stage/coverage';
  export {perform} from './src/stage/perform';
  export {setText, propText, gripOf, HELD_KINDS, PROP_KINDS, PROP_GEOMETRY, PROP_TEXT_PX, isHeldKind} from './src/stage/props';
  export {stageLayout, holderAt, propFit, propPointToFrame, PROP_TEXT_SAFE} from './src/stage/layout';
  export {project} from './src/stage/set';
  export {STAGE_LOOK} from './src/stage/look';
  export {textBoxes} from './src/look3/textBoxes';
  export {renderToStaticMarkup} from 'react-dom/server';
  export {createElement} from 'react';
`, resolveDir: engine, loader: 'tsx'}, outfile, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic',
  packages: 'external', logLevel: 'silent', loader: {'.json': 'json'}});
const E = createRequire(import.meta.url)(outfile);
await rm(dir, {recursive: true, force: true});

const SAFE = {x0: 120, x1: 900, y0: 240, y1: 1248};
const inSafe = (b) => b.x >= SAFE.x0 && b.x + b.w <= SAFE.x1 && b.y >= SAFE.y0 && b.y + b.h <= SAFE.y1;
const html = (el) => E.renderToStaticMarkup(el);

// ------------------------------------------------------------------ 2. the hook band
console.log('hook band (T4 safe area, T5 48 px, key figure 90 px, fades out)');
const HOOKS = ['37% of missing, corrupted data restored in testing',
  'A Fort Worth lab taught a computer to read broken flight records',
  '25 of 27 agencies missed their goals', 'Texas Tech engineers rebuilt the maintenance record of the Army\'s helicopters from scraps'];
for (const type of E.TYPE_VOICES) {
  const art = E.artFrom({type});
  for (const h of HOOKS) {
    const b = E.hookBox(h, art);
    ok(`${type}: "${h.slice(0, 26)}" sits in the safe area`, inSafe(b.text) && inSafe(b.band), JSON.stringify(b.band));
    ok(`${type}: "${h.slice(0, 26)}" is set at 48 px or more`, b.minPx >= 48, `min ${b.minPx}`);
    if (/^\$?\d/.test(h)) ok(`${type}: its leading figure is set at 90 px or more`, b.rows[0].size >= 90, `${b.rows[0].size}`);
  }
}
{
  const art = E.artFrom({});
  const at = (time) => html(E.createElement(E.TypeHookFace, {text: HOOKS[0], time, fps: 30, art}));
  const early = at(1), late = at(E.HOOK_V3_S - 0.05);
  const top = (s) => Number(/top:\s*(\d+)px/.exec(s)?.[1]);
  const opacity = (s) => Number(/opacity:\s*([\d.]+)/.exec(s)?.[1]);
  ok('the hook stays at its top as it leaves (no slide off the frame)', top(early) === top(late) && top(late) >= 240, `${top(early)} ${top(late)}`);
  ok('the hook fades out instead', opacity(early) === 1 && opacity(late) < 0.2, `${opacity(early)} ${opacity(late)}`);
  ok('the hook never sets a translate on its band', !/translate\(/.test(late.slice(0, 200)));
}

// ------------------------------------------------------------------ 3. plates
console.log('plates (safe area, 48 px floor, figures at 90 px, wrap rather than shrink)');
const LABELS = ['AI-ENABLED FSUI PLANNING TOOL · PER TEXAS TECH', '25 OF 27 MISSED FY 2024 GOALS · GAO TESTIMONY',
  'MORE THAN 18 STUDENTS HELPED · PER TEXAS TECH', '37% RESTORED IN TESTING · PER TEXAS TECH UNIVERSITY',
  'A VERY LONG CLAIM THAT RUNS WELL PAST ANY ONE LINE OF ANY PLATE STYLE THIS ENGINE KNOWS HOW TO DRAW · PER A SOURCE'];
for (const style of E.PLATE_STYLES) {
  const fr = E.plateFrame(style);
  ok(`${style}: the plate's frame sits inside x 120 to 900`, fr.x >= 120 && fr.x + fr.maxW <= 900, JSON.stringify(fr));
  for (const lab of LABELS) {
    const {main, source} = E.splitSource(lab);
    const L = E.plateLayout(style, main, source, fr.maxW);
    const sizes = [L.size, ...(L.figure ? [L.figureSize] : []), ...(L.srcLines.length ? [L.srcSize] : [])];
    const box = {x: fr.x + L.inset.left, y: E.PLATE_Y + L.inset.top, w: L.textW, h: L.textH};
    ok(`${style}: "${lab.slice(0, 22)}" every word at 48 px or more`, Math.min(...sizes) >= 48, sizes.join(','));
    ok(`${style}: "${lab.slice(0, 22)}" in the safe area`, inSafe(box) && box.x + box.w + L.inset.right <= 900, JSON.stringify(box));
    if (/^\d/.test(lab)) ok(`${style}: "${lab.slice(0, 22)}" key figure at 90 px or more`, L.figureSize >= 90 && !!L.figure);
  }
}

// ------------------------------------------------------------------ 5. count-up
console.log('count-up (the final figure from the word, never an in-between one)');
{
  const cu = (t) => html(E.createElement(E.CountUp, {value: 1480, t, at: 2}));
  ok('before its word the figure is hidden', /visibility:\s*hidden/.test(cu(1.9)));
  for (const t of [2, 2.03, 2.1, 3]) {
    const s = cu(t);
    ok(`at ${t} s it shows 1,480 and nothing else`, /1,480/.test(s) && /visibility:\s*visible/.test(s), s.slice(0, 160));
  }
  ok('countUpText keeps the decimals asked for', E.countUpText(3.5, 1) === '3.5' && E.countUpText(1234567) === '1,234,567');
}

// ------------------------------------------------------------------ 4. framing above the caption band
console.log('framing (the acting region above the caption band)');
ok('the acting band ends above the caption band', E.ACT_BOTTOM_PX < E.CAPTION_TOP_MIN && E.ACT_BOTTOM_PX <= 1040, `${E.ACT_BOTTOM_PX} ${E.CAPTION_TOP_MIN}`);
for (const minH of [0.6, 0.9, 1.3, 2.2]) {
  const f = E.actingFrame(minH);
  const crown = (f.v - E.CROWN_M / f.H) * 1920, hands = (f.v + E.HANDS_M / f.H) * 1920;
  ok(`acting frame ${minH} m: crown at the top of the band, hands above y 1040`, Math.abs(crown - E.ACT_TOP_PX) < 1 && hands <= E.ACT_BOTTOM_PX + 0.5,
    `crown ${crown.toFixed(0)} hands ${hands.toFixed(0)}`);
}
for (const focus of [[0.2, 0.26], [0.1, 0.12], [0.56, 0.34]]) {
  const f = E.insertFrame(focus);
  const top = (f.v - focus[1] / 2 / f.H) * 1920, bot = (f.v + focus[1] / 2 / f.H) * 1920, half = focus[0] / 2 / f.H * 1920;
  ok(`insert on a ${focus.join('x')} m face: inside the band and the safe width`, top >= E.ACT_TOP_PX - 0.5 && bot <= E.ACT_BOTTOM_PX + 0.5 && 540 - half >= 120,
    `${top.toFixed(0)} ${bot.toFixed(0)} ${half.toFixed(0)}`);
}
{
  const cast = [{char: 'a', cues: [{t: 2, do: 'hand-over'}]}, {char: 'b', cues: []}];
  ok('a wide with a hand cue is taken closer', E.actingLook('wide', cast, [], 0, 4) !== 'wide');
  ok('a wide with a held prop is taken closer', E.actingLook('wide', [{char: 'a', cues: []}], [{held_by: 'a'}], 0, 4) !== 'wide');
  ok('a wide with no hand work stays wide', E.actingLook('wide', [{char: 'a', cues: [{t: 1, do: 'nod'}]}], [], 0, 4) === 'wide');
}

// ------------------------------------------------------------------ 1. hands and props
console.log('hands and held props');
ok('five held kinds', ['paper', 'strip', 'tablet', 'clipboard', 'tool'].every((k) => E.HELD_KINDS.includes(k) && E.PROP_KINDS.includes(k) && E.isHeldKind(k)));
ok('monitor and phone are not held kinds', !E.isHeldKind('monitor') && !E.isHeldKind('phone'));
for (const k of E.HELD_KINDS) {
  const l = E.gripOf(k, 'left'), r = E.gripOf(k, 'right');
  ok(`${k}: the right hand's grip mirrors the left`, Math.abs(l[0] + r[0] - 1) < 1e-6 && l[1] === r[1], `${l} ${r}`);
}
{
  const base = {char: 'x', says: [], cues: [], rest_look: 0.5, painted_yaw: 0, flip: false};
  const rest = E.perform(base, [], 0.5), arm = (c) => Math.max(c.armL[0], c.armR[0]);
  const give = E.perform({...base, cues: [{t: 1, do: 'hand-over'}]}, [], 1.4);
  ok('hand-over reaches the arm out', arm(give) > arm(rest) + 20, `${arm(rest)} -> ${arm(give)}`);
  const tap = [1.3, 1.45, 1.6].map((t) => E.perform({...base, cues: [{t: 1, do: 'tap', hold: 1.2}]}, [], t));
  ok('tap raises the hand and beats the forearm', tap.every((c) => arm(c) > arm(rest) + 8) &&
    new Set(tap.map((c) => Math.round(Math.max(c.armL[1], c.armR[1])))).size > 1);
  const held = E.perform({...base, holding: 'left'}, [], 0.5);
  ok('holding carries the forearm up at rest', held.armL[1] >= 40 || held.armR[1] >= 40, JSON.stringify([held.armL, held.armR]));
}
console.log('words on props (48 px floor, greeked when they cannot read, never outside the safe area)');
{
  const box = {x: 0, y: 0, w: 700, h: 400};
  const far = E.setText(['CAN FIND WEAK PARTS'], box, 40, {scale: 0.05});
  ok('a block too far to read is greeked, not set small', far.greek && far.runs.length === 0);
  const near = E.setText(['CAN FIND WEAK PARTS'], box, 40, {scale: 0.8});
  ok('a block that can read is set at 52 frame px or more', !near.greek && near.runs.every((r) => r.size * 0.8 >= E.PROP_TEXT_PX - 1e-9));
  const off = E.setText(['CAN FIND WEAK PARTS'], box, 40, {scale: 0.8, safe: () => false});
  ok('a block outside the safe area is greeked', off.greek);
  for (const kind of ['paper', 'strip', 'tablet', 'clipboard', 'monitor', 'phone', 'chart']) {
    const prop = {kind, label: 'Per Texas Tech', lines: ['CAN FIND WEAK PARTS', 'CAN SCHEDULE REPAIRS'], values: [3, 5]};
    for (const scale of [0.1, 0.4, 0.9]) {
      const blocks = E.propText(prop, {scale});
      const bad = blocks.flatMap((b) => b.runs).filter((r) => r.size * scale < E.PROP_TEXT_PX - 1e-9);
      ok(`${kind} at scale ${scale}: every set word reads at 52 px`, bad.length === 0, bad.map((r) => r.text).join('|'));
    }
  }
}

// ------------------------------------------------------------------ the stage, end to end on the December 9th board
console.log('stage layout (a paper handed between two people, from the 12-09 board)');
const board = JSON.parse(await readFile(path.join(repo, 'runs', '2026-12-09', 'storyboard.json'), 'utf8'));
{
  const two = board.shots.find((s) => s.stage && (s.stage.cast ?? []).length >= 2) ?? board.shots.find((s) => s.stage);
  const st = two.stage;
  const a = st.cast[0].char, b = (st.cast[1] ?? st.cast[0]).char;
  const mid = (st.t0 + st.t1) / 2;
  const spec = {...st, look: 'wide', env: board.stage_env, env_t0: 0, accents: board.stage_accents,
    props: [{kind: 'paper', id: 'p', held_by: a, pass_to: b, label: 'Per Texas Tech', lines: ['37% RESTORED'], cues: [{t: mid, do: 'pass'}]}]};
  const t0 = st.t0 + 0.1, t1 = st.t1 - 0.1;
  const L0 = E.stageLayout(spec, t0, board.words), L1 = E.stageLayout(spec, t1, board.words);
  ok('a wide with a held prop is taken closer', L0.look !== 'wide', L0.look);
  ok('the paper starts in the first hand and ends in the second', E.holderAt(spec.props[0], t0) === a && E.holderAt(spec.props[0], t1) === b);
  const p0 = L0.props.find((p) => p.prop.id === 'p'), p1 = L1.props.find((p) => p.prop.id === 'p');
  ok('the paper is held', !!p0?.held && !!p1?.held);
  if (p0 && p1) {
    const f0 = E.project(L0.cam, p0.world), f1 = E.project(L1.cam, p1.world);
    console.log(`       (${two.id}: ${a} to ${b}, ${L0.look}, hand y ${f0[1].toFixed(0)} then ${f1[1].toFixed(0)})`);
    ok('the hand holding it sits above the caption band', f0[1] <= E.CAPTION_TOP_MIN && f1[1] <= E.CAPTION_TOP_MIN, `${f0[1].toFixed(0)} ${f1[1].toFixed(0)}`);
    const moved = Math.hypot(p0.world[0] - p1.world[0], p0.world[1] - p1.world[1], p0.world[2] - p1.world[2]);
    ok('it moves with the hands (from one hand to the other)', a === b || moved > 0.05, moved.toFixed(3));
  }
}

// ------------------------------------------------------------------ 6. the manifest measures the picture's own words
console.log('manifest text boxes (the hook, plates and prop words the gate now measures)');
{
  const boxes = E.textBoxes(board);
  const by = (s) => boxes.filter((b) => b.source === s);
  ok('the 12-09 board lists its hook', by('hook').length === 1);
  ok('the 12-09 board lists its plates', by('plate').length >= 5, `${by('plate').length}`);
  ok('the 12-09 board lists the monitor words it sets', by('prop').length >= 1, `${by('prop').length}`);
  const out = boxes.filter((b) => !inSafe(b) || b.px < 48);
  ok('every listed word sits in the safe area at 48 px or more', out.length === 0, out.slice(0, 3).map((b) => JSON.stringify(b)).join(' '));
  ok('prop words stay above the caption band', by('prop').every((b) => b.y + b.h <= E.CAPTION_TOP_MIN + 0.5));
  ok('every box has a time on screen', boxes.every((b) => b.end > b.start));
}

// ------------------------------------------------------------------ 7. the look
console.log('the look (matte painted library, no gloss)');
ok('matte on, rim light off, sheen off', E.STAGE_LOOK.matte === 1 && E.STAGE_LOOK.rim === 0 && E.STAGE_LOOK.sheen === 0);
ok('depth blur and glow turned down', E.STAGE_LOOK.depth < 0.5 && E.STAGE_LOOK.glow < 0.5);

console.log(`\nfirst_draft: ${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
