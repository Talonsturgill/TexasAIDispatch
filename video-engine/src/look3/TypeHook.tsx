import React from 'react';
import {DEFAULT_ART, useArtV3, type ArtV3} from './art';
import {voiceFor} from './fonts';
import {wrapFace} from './Plate';
import {clamp01, contrast, mix, rgba} from './paint';

/**
 * THE V3 HOOK. Replaces HookTitle on a v3 board.
 *
 * The film's question set as an editorial headline: the display face of the film's type voice on a
 * paper band across the top of frame (an ink band when the light is dark). Words set in one after
 * another over the first ~0.8 s, the first word already down on frame zero because the first frame is
 * the thumbnail. A small accent caret runs ahead of the type while it sets. The band holds to 3.0 s
 * and slides away up by HOOK_V3_S. No slam, no shake, no blur.
 */
export const HOOK_V3_HOLD = 3.0;
export const HOOK_V3_S = 3.4;
/** the reveal: every word is down by this time */
const SET_S = 0.8;
const TOP = 190, PAD_X = 72, PAD_Y = 30, MAX_W = 1080 - PAD_X * 2;

const DARK_LIGHTS = new Set(['night', 'dusk', 'lamplit']);

export const layoutHook = (text: string, art: ArtV3) => {
  const v = voiceFor(art.type);
  const set = v.uppercase ? text.trim().toUpperCase() : text.trim();
  const sizes = v.displayMono ? [70, 62, 56] : v.uppercase ? [108, 96, 86] : [92, 84, 76];
  for (const size of sizes) {
    const lines = wrapFace(set, MAX_W, size, v.widthScale, v.displayTracking * size / 100, true, v.displayMono);
    if (lines.length <= 3) return {lines, size};
  }
  const size = sizes[sizes.length - 1];
  return {lines: wrapFace(set, MAX_W, size, v.widthScale, v.displayTracking * size / 100, true, v.displayMono).slice(0, 4), size};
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
  const {lines, size} = layoutHook(text, art);
  const lead = Math.round(size * (v.displayMono ? 1.2 : 1.06));
  const dark = DARK_LIGHTS.has(art.light);
  const band = dark ? pal.ink : pal.paper;
  const fg = dark ? pal.paper : pal.ink;
  const rule = contrast(pal.accent, band) >= 2 ? pal.accent : mix(pal.accent, fg, 0.4);
  const words = lines.flatMap((l, li) => l.split(/\s+/).map((tok) => ({tok, li})));
  const step = words.length > 1 ? (SET_S - 0.05) / (words.length - 1) : 0;
  // the first word is fully down on frame zero (the thumbnail), the rest set in one by one
  const landAt = (i: number) => (i === 0 ? -0.2 : 0.05 + (i - 1) * step);
  const outU = clamp01((time - HOOK_V3_HOLD) / (HOOK_V3_S - HOOK_V3_HOLD));
  const out = outU * outU * (3 - 2 * outU);
  const h = lines.length * lead + PAD_Y * 2;
  const shown = words.filter((_, i) => time >= landAt(i)).length;
  const setting = shown < words.length;
  const caretOn = setting || Math.floor(time * 2.2) % 2 === 0;
  const tracking = v.displayTracking * size / 100;
  let n = -1;
  return (
    <div aria-label="Hook" style={{position: 'absolute', left: 0, right: 0, top,
      transform: `translateY(${-out * (h + top + 20)}px)`}}>
      <div style={{position: 'relative', background: rgba(band, 0.97), padding: `${PAD_Y}px ${PAD_X}px`,
        borderBottom: `5px solid ${rule}`, boxShadow: `0 8px 0 ${rgba(pal.shade, 0.35)}`}}>
        {lines.map((line, li) => (
          <div key={li} style={{display: 'flex', flexWrap: 'nowrap', gap: Math.round(size * (v.displayMono ? 0.6 : 0.26)),
            height: lead, alignItems: 'center'}}>
            {line.split(/\s+/).map((tok) => {
              n++;
              const s = time - landAt(n);
              const k = clamp01((s * fps) / 3);   // three frames to set
              const last = n === shown - 1;
              return (
                <span key={n} style={{position: 'relative', fontFamily: v.display, fontWeight: v.displayWeight,
                  fontSize: size, lineHeight: `${lead}px`, letterSpacing: tracking, whiteSpace: 'pre', color: fg,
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
