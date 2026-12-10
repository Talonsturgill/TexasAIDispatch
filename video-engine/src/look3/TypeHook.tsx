import React from 'react';
import {DEFAULT_ART, useArtV3, type ArtV3} from './art';
import {voiceFor} from './fonts';
import {measureFace, wrapFace} from './Plate';
import {clamp01, contrast, mix, rgba} from './paint';

/**
 * THE V3 HOOK. Replaces HookTitle on a v3 board.
 *
 * The film's question set as an editorial headline: the display face of the film's type voice on a
 * paper band across the top of frame (an ink band when the light is dark). Words set in one after
 * another over the first ~0.8 s, the first word already down on frame zero because the first frame is
 * the thumbnail. A small accent caret runs ahead of the type while it sets. The band holds to 3.0 s
 * and fades out in place by HOOK_V3_S. No slam, no shake, no blur.
 *
 * THE BOX (December 10th, 2026, docs/video/PLAYBOOK.md T4, T5). The band and every letter on it sit
 * inside the safe area, x 120 to 900 from y 252, set at 62 px or more (never under the 48 px floor): a
 * long hook wraps to more lines before it shrinks. It used to sit at y 190 with 72 px margins, outside
 * T4, and slid up off the top on its way out, so every exit showed its words cut in half at the frame
 * edge. It fades now. `hookBox` is the same layout, for the render manifest's text list.
 */
export const HOOK_V3_HOLD = 3.0;
export const HOOK_V3_S = 3.4;
/** the reveal: every word is down by this time */
const SET_S = 0.8;
export const HOOK_LEFT = 120, HOOK_RIGHT = 900, HOOK_TOP = 252;
const TOP = HOOK_TOP, PAD_X = 28, PAD_Y = 26, MAX_W = HOOK_RIGHT - HOOK_LEFT - PAD_X * 2;
/** no letter of the hook is ever set under this (playbook T5) */
export const HOOK_MIN_PX = 48;

const DARK_LIGHTS = new Set(['night', 'dusk', 'lamplit']);

/** a figure that opens the hook ("37% of ...") is the key number: its own row at 96 px (T5's 90 px) */
export const HOOK_FIGURE_PX = 96;
const FIGURE = /^(\$?\d[\d,.]*\s?(?:%|[KMB]\b)?(?:\s+(?:of|in|out of)\s+\$?\d[\d,.]*%?)?)(?=\s|$)/i;

export type HookRow = {text: string; size: number; lead: number};

/** The hook's rows, each with its own size: the opening figure (if any) at 96 px, then the words. */
export const layoutHook = (text: string, art: ArtV3): {rows: HookRow[]; size: number} => {
  const v = voiceFor(art.type);
  const all = v.uppercase ? text.trim().toUpperCase() : text.trim();
  const m = FIGURE.exec(all);
  const fig = m && m[1].trim().length <= 12 ? m[1].trim() : '';
  const set = fig ? all.slice(m![1].length).trim() : all;
  const leadOf = (size: number) => Math.round(size * (v.displayMono ? 1.2 : 1.06));
  const width = (l: string, size: number) => measureFace(l, size, v.widthScale, v.displayTracking * size / 100, true, v.displayMono);
  const sizes = v.displayMono ? [66, 58, 52] : v.uppercase ? [96, 86, 76, 66] : [88, 78, 70, 62];
  const wrap = (size: number) => wrapFace(set, MAX_W, size, v.widthScale, v.displayTracking * size / 100, true, v.displayMono);
  // a word wider than the band at a size can't be set at it: step down (never under the floor)
  const fits = (size: number, lines: string[]) => lines.every((l) => width(l, size) <= MAX_W);
  const figRows: HookRow[] = fig ? [{text: fig, size: Math.max(HOOK_FIGURE_PX, sizes[0]), lead: leadOf(Math.max(HOOK_FIGURE_PX, sizes[0]))}] : [];
  const rows = (lines: string[], size: number) => ({rows: [...figRows, ...lines.filter((l) => l.trim())
    .map((l) => ({text: l, size, lead: leadOf(size)}))], size});
  const room = fig ? 2 : 3;
  for (const size of sizes) {
    const lines = wrap(size);
    if (lines.length <= room && fits(size, lines)) return rows(lines, size);
  }
  // wrap to one more line before shrinking further; then the floor, wrapped as far as it takes
  const last = sizes[sizes.length - 1];
  const more = wrap(last);
  if (more.length <= room + 1 && fits(last, more)) return rows(more, last);
  return rows(wrap(HOOK_MIN_PX), HOOK_MIN_PX);
};

/** The band's box and its text's box on the 1080x1920 frame, from the same layout the band draws. */
export const hookBox = (text: string, art: ArtV3) => {
  const v = voiceFor(art.type);
  const {rows} = layoutHook(text, art);
  const h = rows.reduce((a, r) => a + r.lead, 0);
  const widest = Math.max(...rows.map((r) => measureFace(r.text, r.size, v.widthScale, v.displayTracking * r.size / 100,
    true, v.displayMono)));
  return {rows, minPx: Math.min(...rows.map((r) => r.size)),
    band: {x: HOOK_LEFT, y: TOP, w: HOOK_RIGHT - HOOK_LEFT, h: h + PAD_Y * 2},
    text: {x: HOOK_LEFT + PAD_X, y: TOP + PAD_Y, w: Math.min(MAX_W, widest), h}};
};

export const TypeHookV3: React.FC<{text: string; time: number; fps: number; art?: ArtV3}> = ({text, time, fps, art}) => {
  const ctx = useArtV3();
  const a = art ?? ctx ?? DEFAULT_ART;
  if (!text.trim() || time >= HOOK_V3_S) return null;
  return <TypeHookFace text={text} time={time} fps={fps} art={a} />;
};

/** The band at film time `time`. Exported so a gallery can draw it held. */
export const TypeHookFace: React.FC<{text: string; time: number; fps: number; art: ArtV3; top?: number}> = ({
  text, time, fps, art, top = TOP,
}) => {
  const v = voiceFor(art.type);
  const pal = art.palette;
  const {rows} = layoutHook(text, art);
  const dark = DARK_LIGHTS.has(art.light);
  const band = dark ? pal.ink : pal.paper;
  const fg = dark ? pal.paper : pal.ink;
  const rule = contrast(pal.accent, band) >= 2 ? pal.accent : mix(pal.accent, fg, 0.4);
  const words = rows.flatMap((r, li) => r.text.split(/\s+/).map((tok) => ({tok, li})));
  const step = words.length > 1 ? (SET_S - 0.05) / (words.length - 1) : 0;
  // the first word is fully down on frame zero (the thumbnail), the rest set in one by one
  const landAt = (i: number) => (i === 0 ? -0.2 : 0.05 + (i - 1) * step);
  const outU = clamp01((time - HOOK_V3_HOLD) / (HOOK_V3_S - HOOK_V3_HOLD));
  const out = outU * outU * (3 - 2 * outU);
  const shown = words.filter((_, i) => time >= landAt(i)).length;
  const setting = shown < words.length;
  const caretOn = setting || Math.floor(time * 2.2) % 2 === 0;
  let n = -1;
  return (
    <div aria-label="Hook" style={{position: 'absolute', left: HOOK_LEFT, width: HOOK_RIGHT - HOOK_LEFT, top,
      opacity: 1 - out}}>
      <div style={{position: 'relative', background: rgba(band, 0.97), padding: `${PAD_Y}px ${PAD_X}px`,
        borderBottom: `5px solid ${rule}`, boxShadow: `0 8px 0 ${rgba(pal.shade, 0.35)}`}}>
        {rows.map(({text: line, size, lead}, li) => (
          <div key={li} style={{display: 'flex', flexWrap: 'nowrap', gap: Math.round(size * (v.displayMono ? 0.6 : 0.26)),
            height: lead, alignItems: 'center'}}>
            {line.split(/\s+/).map((tok) => {
              n++;
              const s = time - landAt(n);
              const k = clamp01((s * fps) / 3);   // three frames to set
              const last = n === shown - 1;
              return (
                <span key={n} style={{position: 'relative', fontFamily: v.display, fontWeight: v.displayWeight,
                  fontSize: size, lineHeight: `${lead}px`, letterSpacing: v.displayTracking * size / 100, whiteSpace: 'pre', color: fg,
                  opacity: s < 0 ? 0 : 0.25 + 0.75 * k, transform: `translateY(${(1 - k) * 8}px)`}}>
                  {tok}
                  {last && caretOn && (
                    <span style={{position: 'absolute', left: '100%', marginLeft: Math.round(size * 0.12),
                      top: Math.round(lead * 0.18), width: Math.max(6, Math.round(size * 0.09)),
                      height: Math.round(lead * 0.64), background: rule}} />
                  )}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};
