#!/usr/bin/env node
// =============================================================================
// text-boxes.mjs: list every word the film sets on screen, with its box and px.
//
//   node scripts/text-boxes.mjs <board.json>     prints a JSON array to stdout
//
// The hook band, each plate and every word a stage prop sets (monitor, phone,
// chart, paper, strip, tablet, clipboard), measured from the same layout code
// that draws them (src/look3/textBoxes.ts). lean.py's render manifest folds the
// result into its "text" list so video_gate.py measures these words the way it
// already measures captions. Measurement only: it changes no frame, and lean.py
// treats any failure here as "no extra boxes", never as a reason to stop.
// =============================================================================
import {build} from 'esbuild';
import {mkdir, mkdtemp, rm, readFile} from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const engine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const loadTextBoxes = async () => {
  // The bundle leaves its packages (react, remotion) external, so it must sit inside the engine
  // for require() to find node_modules.
  const cache = path.join(engine, 'node_modules', '.cache');
  await mkdir(cache, {recursive: true});
  const dir = await mkdtemp(path.join(cache, 'text-boxes-'));
  const outfile = path.join(dir, 'tb.cjs');
  try {
    await build({stdin: {contents: "export {textBoxes} from './src/look3/textBoxes';", resolveDir: engine, loader: 'tsx'},
      outfile, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', packages: 'external',
      logLevel: 'silent', loader: {'.json': 'json'}});
    return createRequire(import.meta.url)(outfile).textBoxes;
  } finally {
    await rm(dir, {recursive: true, force: true}).catch(() => {});
  }
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) { console.error('usage: node scripts/text-boxes.mjs <board.json>'); process.exit(2); }
  const board = JSON.parse(await readFile(file, 'utf8'));
  const textBoxes = await loadTextBoxes();
  process.stdout.write(JSON.stringify(textBoxes(board)));
}
