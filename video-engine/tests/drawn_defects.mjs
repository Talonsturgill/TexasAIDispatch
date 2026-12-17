/* Drawn defects stay fixed (December 17th, 2026). That night's film shipped three kinds of drawn fault,
 * and each is checked here on the engine every film shares, not on one night's episode:
 *
 *  1. FLOATING ARMS. A tablet held by two flat orange tubes that ended in mitten blobs, with no wrist,
 *     fingers or body (s1-o, s10-b). First-person arms now come from daily/pov.tsx: a sleeved forearm
 *     from a shoulder below the frame to a hand with a thumb and four fingers round the device.
 *  2. TYPE ON FACES. The name tag sat at one fixed spot and landed on hair or a headwrap (s1-c, s1-d,
 *     s5-a, s9-b), and closes let the chin fall behind the captions (s4-b, s9-b). The tag now goes
 *     beside the head, measured from the rig's face landmarks, and face looks keep the chin above the
 *     caption band for the whole camera move.
 *  3. BLANK BACKDROPS. Face looks on the high-eyed refinery coast framed one patch of ground behind the
 *     person, a smear of one colour ("purple curtain", "blurred void"). Face looks now stand at the
 *     subject's eye line and widen until the painted place fills the backdrop; a mark the engine
 *     cannot fix (against an interior's back wall) is refused by scripts/shot_plan.py.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const engine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = path.resolve(engine, '..');
const require = createRequire(import.meta.url);

let api;
let folder;
if (process.env.DRAWN_DEFECTS_API) {
  api = require(process.env.DRAWN_DEFECTS_API);
} else {
  const {build} = await import('esbuild');
  folder = fs.mkdtempSync(path.join(engine, '.drawn-defects-test-'));
  const outfile = path.join(folder, 'probe.cjs');
  await build({stdin: {contents: [
    "export * as L from './src/stage/layout';",
    "export * as P from './src/look3/Plate';",
    "export * as V from './src/daily/pov';",
    "export {renderToStaticMarkup} from 'react-dom/server';",
    "export {createElement} from 'react';"].join('\n'),
  resolveDir: engine, loader: 'tsx'}, outfile, bundle: true, platform: 'node', format: 'cjs', packages: 'external',
  logLevel: 'silent', loader: {'.json': 'json'}, jsx: 'automatic'});
  api = require(outfile);
}

try {
  const {L, P, V} = api;
  const overlap = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0))
    * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

  // ------------------------------------------------------------- 2 and 3 on the December 17th board
  const board = JSON.parse(fs.readFileSync(path.join(repo, 'runs/2026-12-17/storyboard.json'), 'utf8'));
  const style = board.art?.plate ?? 'tag';
  const voice = {env: board.stage_env, accents: board.stage_accents};
  const staged = board.shots.filter((s) => s.stage);
  assert.ok(staged.length >= 10, `the December 17th board has ${staged.length} stage shots`);
  let tags = 0, closes = 0, worstChin = 0;
  const shownIn = new Set();
  for (const sh of staged) {
    const spec = sh.stage;
    const scene = board.scenes.find((s) => s.id === sh.scene_id);
    const live = {...spec, env: spec.env ?? voice.env, env_t0: spec.env ? spec.env_t0 : 0, accents: spec.accents ?? voice.accents};
    const heads = L.stageHeadsOver(spec, board.words, voice);
    // the scene's other shots, as DailyFilm hands them to the plate
    const elsewhere = board.shots.filter((s) => s !== sh && s.scene_id === sh.scene_id)
      .map((s) => ({end: s.start_s + s.duration_s, heads: s.stage ? L.stageHeadsOver(s.stage, board.words, voice) : []}));
    for (let i = 0; i <= 10; i++) {
      const t = spec.t0 + (spec.t1 - spec.t0) * i / 10 - (i === 10 ? 1e-3 : 0);
      const now = L.stageHeads(live, t, board.words);
      // the chin of the person the look is on stays above the caption band, camera moves included
      if (L.FACE_LOOKS.includes(spec.look)) {
        for (const h of now.filter((x) => x.subject)) {
          worstChin = Math.max(worstChin, h.chin);
          assert.ok(h.chin <= L.CAPTION_TOP, `${sh.id} ${spec.look} at ${t.toFixed(2)} s: ${h.char}'s chin at y ${h.chin.toFixed(0)} is under the captions (top ${L.CAPTION_TOP})`);
          // a bust's cut edge never shows: a close crops the crown before it floats the chest in the air
          if (h.edge != null) {
            assert.ok(h.edge >= 1920, `${sh.id} ${spec.look} at ${t.toFixed(2)} s: ${h.char}'s painting ends at y ${h.edge.toFixed(0)}, a cut edge in frame`);
          } else {
            assert.ok(h.head.y0 >= 0, `${sh.id} at ${t.toFixed(2)} s: ${h.char}'s head is cut by the top of the frame`);
          }
          closes++;
        }
      }
      // every head the shot draws is whole on the board (no person cut to dodge a fault)
      assert.ok(now.length >= 1 || spec.look === 'insert', `${sh.id} at ${t.toFixed(2)} s draws nobody`);
      // the tag, wherever it shows, covers no head and no face, and does not sit on the hair above one
      const at = P.plateOnFrame(style, scene, t, undefined, 3.2, heads, elsewhere);
      if (at) {
        const box = {x0: at.x - 40, y0: at.y, x1: at.x + at.w, y1: at.y + at.h};
        assert.ok(box.x0 >= 0 && box.x1 <= 1080 && box.y0 >= 0 && box.y1 <= L.CAPTION_TOP,
          `${sh.id}: the tag ${JSON.stringify(box)} leaves the frame or meets the captions`);
        for (const h of now) {
          const column = {x0: h.head.x0, x1: h.head.x1, y0: -1e4, y1: h.head.y1};
          assert.equal(overlap(box, column), 0, `${sh.id} at ${t.toFixed(2)} s: the tag ${JSON.stringify(box)} is on or above ${h.char}'s head ${JSON.stringify(h.head)}`);
        }
        // narrowed to fit beside a head, it still carries every word
        assert.ok(at.maxW >= P.PLATE_MAX_W || P.plateFits(style, at.main, at.source, at.maxW),
          `${sh.id}: the tag narrowed to ${at.maxW} px drops words of ${JSON.stringify(at.main)}`);
        tags++;
        shownIn.add(sh.scene_id);
      }
    }
    // the backdrop is the place, never a smear of one colour
    if (spec.look !== 'insert') {
      for (const t of [spec.t0, spec.t1 - 1e-3]) {
        const span = L.backdropSpan(L.stageLayout(live, t));
        assert.ok(!L.isVoid(span), `${sh.id} ${spec.look} at ${t.toFixed(2)} s: the backdrop shows only ${(span.u * 100).toFixed(0)}% x ${(span.v * 100).toFixed(0)}% of the painting, a blank void`);
      }
    }
  }
  assert.ok(tags > 0 && closes > 0, 'the December 17th board was not exercised');
  // no label is lost to keep it off a face: every labelled scene shows its tag on some stage frame or wall view
  for (const sc of board.scenes) {
    const labelled = (sc.visual_events ?? []).some((e) => String(e.label ?? '').trim());
    const stagedHere = staged.some((s) => s.scene_id === sc.id);
    const wallHere = board.shots.some((s) => s.scene_id === sc.id && !s.stage);
    if (labelled && stagedHere && !wallHere) assert.ok(shownIn.has(sc.id), `scene ${sc.id}'s label never shows`);
  }

  // the old fixed tag spot is what landed on the hair: replay it, so this test is known to see the fault
  {
    const sh = staged.find((s) => s.stage.look === 'close' && s.stage.t0 > 3 && s.stage.t0 < 6) ?? staged[0];
    const scene = board.scenes.find((s) => s.id === sh.scene_id);
    const heads = L.stageHeadsOver(sh.stage, board.words, voice);
    const lab = P.plateAt(scene, (sh.stage.t0 + sh.stage.t1) / 2, undefined, 3.2);
    if (lab && heads.length) {
      const size = P.plateSize(style, lab.main, lab.source);
      const home = P.placePlate(size, [], style);
      const box = {x0: home.x - 40, y0: home.y, x1: home.x + size.w, y1: home.y + size.h};
      const placed = P.placePlate(size, heads, style);
      assert.ok(placed.x !== home.x || placed.y !== home.y || heads.every((h) => overlap(box, h.head) === 0),
        `${sh.id}: the tag stays on its home spot over a head`);
    }
  }

  // ------------------------------------------------------------- 3 on every place the stage can draw
  const places = JSON.parse(fs.readFileSync(path.join(engine, 'src/stage/places.json'), 'utf8')).places;
  const library = JSON.parse(fs.readFileSync(path.join(repo, 'config/library.json'), 'utf8'));
  const plates = new Set((library.items ?? []).map((i) => i.id));
  let swept = 0;
  for (const [id, g] of Object.entries(places)) {
    assert.ok(plates.has(`${id}--bg`), `${id} has no painted plate in config/library.json`);
    // the same wall the shot plan holds marks off (scripts/shot_plan.py back_wall_z, WALL_CLEAR)
    const wall = g.kind === 'interior' && g.back ? g.eye_m * 1.2 / Math.max(0.02, g.back[3] - g.vp[1]) : Infinity;
    // and in front of the painted ground nobody can stand (shot_plan.py near_ground_z)
    const edge = g.eye_m * 1.2 / Math.max(0.02, 1 - g.vp[1]);
    const far = g.kind === 'interior' ? wall * 0.86 - 1.5 : (g.far_m ?? 300) * 0.25;
    for (const z of [1, 1.25, 1.6, 2.2, 3, 4.5, 7, 10].map((k) => edge * k).filter((z) => z <= far)) {
      for (const look of ['close', 'ots', 'medium', 'two']) {
        const spec = {place: id, look, t0: 0, t1: 3, camera: {move: 'hold'}, subject: 'teacher-banks', props: [],
          cast: [{char: 'teacher-banks', pose: 'stand', mark: [-0.9, z], faces: 'right', cues: []},
                 {char: 'commissioner-pham', pose: 'stand', mark: [0.6, z + 1.5], faces: 'left', cues: []}]};
        const span = L.backdropSpan(L.stageLayout(spec, 1.5));
        assert.ok(!L.isVoid(span), `${id} ${look} with marks at z ${z}: the backdrop shows only ${(span.u * 100).toFixed(0)}% x ${(span.v * 100).toFixed(0)}% of the painting`);
        if (L.FACE_LOOKS.includes(look)) {
          for (const h of L.stageHeads(spec, 1.5, []).filter((x) => x.subject)) {
            assert.ok(h.chin <= L.CAPTION_TOP, `${id} ${look} at z ${z}: the chin at y ${h.chin.toFixed(0)} is under the captions`);
            assert.ok(h.edge == null || h.edge >= 1920, `${id} ${look} at z ${z}: the painting's cut edge is in frame at y ${h.edge?.toFixed(0)}`);
          }
        }
        swept++;
      }
    }
  }

  // ------------------------------------------------------------- 1 the arms that hold a device
  const grips = [{left: 4, right: 1076, top: 674, bottom: 1106}, {left: 240, right: 840, top: 900, bottom: 1300},
    {left: 360, right: 720, top: 1100, bottom: 1340}];
  for (const g of grips) {
    for (const tap of [0, 1]) {
      const arms = V.povArms(g, tap);
      assert.equal(arms.length, 2, 'two arms');
      for (const a of arms) {
        const tag = `grip ${JSON.stringify(g)} arm ${a.side}`;
        // the body is under the lens: the shoulder and the elbow are below the frame, never in it
        assert.ok(a.shoulder[1] > V.FRAME_H && a.elbow[1] > V.FRAME_H, `${tag}: the shoulder or elbow is in the frame, an arm with no body`);
        // the forearm is a forearm: it tapers from elbow to wrist and is as wide as one
        assert.ok(a.wWrist >= Math.max(36, 0.09 * (g.right - g.left)) && a.wElbow > a.wWrist, `${tag}: forearm widths ${a.wElbow}/${a.wWrist} are a tube, not an arm`);
        const fore = Math.hypot(a.wrist[0] - a.elbow[0], a.wrist[1] - a.elbow[1]);
        assert.ok(fore > 3 * a.wWrist, `${tag}: a forearm ${fore.toFixed(0)} px long is a stub`);
        // the hand is at the device: the wrist under its corner, the palm round it
        const corner = [a.side < 0 ? g.left : g.right, g.bottom];
        assert.ok(Math.hypot(a.wrist[0] - corner[0], a.wrist[1] - corner[1]) < 200, `${tag}: the wrist is not at the device's corner`);
        assert.ok(a.palm.length >= 5, `${tag}: a palm of ${a.palm.length} points is a blob`);
        // a thumb and four fingers, the fingers wrapped onto the device's edge
        assert.equal(a.fingertips.length, 4, `${tag}: ${a.fingertips.length} fingers`);
        for (const f of a.fingertips) {
          assert.ok(f[1] >= g.top - 40 && f[1] <= g.bottom + 40, `${tag}: a finger at y ${f[1].toFixed(0)} is off the device`);
          assert.ok(Math.abs(f[0] - corner[0]) < 140, `${tag}: a finger at x ${f[0].toFixed(0)} is not round the edge`);
        }
        assert.ok(a.thumb.width >= 0.5 * a.wWrist, `${tag}: thumb width ${a.thumb.width}`);
        assert.ok(a.thumb.tip[1] < a.thumb.base[1], `${tag}: the thumb does not reach up onto the device`);
      }
    }
  }
  // and the drawing draws all of it
  const svg = api.renderToStaticMarkup(api.createElement('svg', null,
    api.createElement(V.PovHands, {grip: grips[0], skin: '#6b4430', sleeve: '#a8502c', ink: '#1a1410', tap: 0.5, id: 't'})));
  const count = (part) => (svg.match(new RegExp(`data-part="${part}"`, 'g')) ?? []).length;
  assert.ok(svg.includes('data-pov-hands'), 'PovHands drew nothing');
  for (const [part, n] of [['forearm', 2], ['sleeve', 2], ['cuff', 2], ['palm', 2], ['finger', 8], ['thumb', 2]]) {
    assert.equal(count(part), n, `PovHands draws ${count(part)} ${part}(s), not ${n}`);
  }

  console.log(`drawn defects: ${staged.length} December 17th stage shots, ${tags} tag frames clear of heads, ` +
    `${closes} face frames with the chin at most y ${worstChin.toFixed(0)} (captions at ${L.CAPTION_TOP}), ` +
    `${swept} place sweeps with a painted backdrop, arms with hands on ${grips.length} grips`);
} finally {
  if (folder) fs.rmSync(folder, {recursive: true, force: true});
}
