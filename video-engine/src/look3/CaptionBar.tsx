import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {DEFAULT_ART, useArtV3, type ArtV3} from './art';
import {voiceFor} from './fonts';
import {measureFace, wrapFace} from './Plate';
import {contrast, mix, rgba} from './paint';
import type {Cue, Word} from '../look/Captions';

/**
 * THE V3 CAPTION BAR. Replaces WordCaptions on a v3 board.
 *
 * A solid ink bar, the way a documentary subtitles: the film's own ink at 92 percent, a small radius,
 * never a pill. The cue is set in the film's body face in its paper colour, two lines at most, and the
 * word being spoken gets an accent underline. No stroke outline, no glow, no bounce. The same
 * forced-alignment word clock as WordCaptions: no simulated timing.
 *
 * THE BOX (December 9th, 2026, docs/video/PLAYBOOK.md T2, T4, T5). All text sits inside x 120 to 900
 * and y 240 to 1248 on the 1080x1920 frame, with the captions' bottom edge at or above y 1240 (the
 * Reels and TikTok overlays claim the bottom 35%), set 60 to 72 px in two lines at most.
 * scripts/lean.py `caption_boxes` mirrors these numbers for the render manifest and
 * scripts/video_gate.py refuses a cut whose boxes leave them, so change them together.
 */
export const CAPTION_LEFT = 120;
export const CAPTION_RIGHT = 900;
/** the bar's bottom edge, 6 px above the 1240 line so the two-frame settle never crosses it */
export const CAPTION_BOTTOM = 1234;
const LEFT = CAPTION_LEFT;
const WIDTH = CAPTION_RIGHT - CAPTION_LEFT;
const PAD_X = 24, PAD_Y = 12;
const SIZES = [64, 62, 60];
/** the highest the bar's top edge ever reaches (two lines at the largest size): the stage frames the
 * acting (faces, hands, a held prop) above it (stage/coverage.ts ACT_BOTTOM_PX) */
export const CAPTION_TOP_MIN = CAPTION_BOTTOM - (2 * Math.round(SIZES[0] * 1.22) + PAD_Y * 2);

const tokenize = (s: string) => s.split(/\s+/).filter(Boolean);
const bare = (s: string) => s.toLowerCase().replace(/[^a-z0-9%$]/g, '');

/** Two lines with the break that makes them most even, which reads better than a greedy break. */
const balance = (text: string, maxW: number, size: number, scale: number, tracking: number, bold: boolean,
  mono: boolean): string[] | null => {
  const width = (s: string) => measureFace(s, size, scale, tracking, bold, mono);
  const greedy = wrapFace(text, maxW, size, scale, tracking, bold, mono);
  if (greedy.length === 1) return greedy;
  if (greedy.length > 2) return null;
  const words = tokenize(text);
  let best: string[] = greedy, worst = Infinity;
  for (let k = 1; k < words.length; k++) {
    const a = words.slice(0, k).join(' '), b = words.slice(k).join(' ');
    const m = Math.max(width(a), width(b));
    if (m <= maxW && m < worst) { worst = m; best = [a, b]; }
  }
  return best;
};

export const layoutCaption = (text: string, art: ArtV3): {lines: string[]; size: number} => {
  const v = voiceFor(art.type);
  const scale = art.type === 'slab' ? 0.95 : 1;
  const bold = v.bodyWeight >= 600;
  const inner = WIDTH - PAD_X * 2;
  for (const size of SIZES) {
    const lines = balance(text, inner, size, scale, v.bodyTracking, bold, v.bodyMono);
    if (lines) return {lines, size};
  }
  const size = SIZES[SIZES.length - 1];
  return {lines: wrapFace(text, inner, size, scale, v.bodyTracking, bold, v.bodyMono).slice(0, 3), size};
};

export const CaptionBarV3: React.FC<{cues: Cue[]; words?: Word[]; art?: ArtV3}> = ({cues, words = [], art}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const ctx = useArtV3();
  const a = art ?? ctx ?? DEFAULT_ART;
  const t = frame / fps;
  const index = cues.findIndex((c) => t >= c.start && t < c.end);
  if (index < 0) return null;
  return <CaptionBarFace cue={cues[index]} words={words} art={a} t={t} fps={fps} />;
};

/** The bar for one cue at film time `t`. Exported so a gallery can draw it without a clock. */
export const CaptionBarFace: React.FC<{cue: Cue; words: Word[]; art: ArtV3; t: number; fps: number}> = ({
  cue, words, art, t, fps,
}) => {
  const v = voiceFor(art.type);
  const {lines, size} = layoutCaption(cue.text, art);
  const lead = Math.round(size * 1.22);
  const pal = art.palette;
  // the accent has to read on the ink; a dark accent is lifted toward paper until it does
  const mark = contrast(pal.accent, pal.ink) >= 3 ? pal.accent : mix(pal.accent, pal.paper, 0.5);
  const inCue = words.filter((w) => w.start >= cue.start - 0.08 && w.start < cue.end + 0.02);
  let cursor = 0;
  const timed = lines.map((line) => tokenize(line).map((tok) => {
    let hit: Word | undefined;
    for (let k = cursor; k < inCue.length; k++) {
      if (bare(inCue[k].word) === bare(tok)) { hit = inCue[k]; cursor = k + 1; break; }
    }
    return {tok, hit};
  }));
  let active = -1;
  timed.flat().forEach((w, i) => { if (w.hit && w.hit.start <= t) active = i; });
  // a two-frame settle on a new cue, the whole cue readable from its first frame
  const since = (t - cue.start) * fps;
  const rise = Math.max(0, 1 - since / 2) * 6;
  const h = lines.length * lead + PAD_Y * 2;
  const top = CAPTION_BOTTOM - h;
  let n = -1;
  return (
    <div aria-label="Narration captions" style={{position: 'absolute', left: LEFT, width: WIDTH, top: top + rise, height: h,
      display: 'flex', justifyContent: 'center'}}>
      <div style={{background: rgba(pal.ink, 0.92), borderRadius: 6, padding: `${PAD_Y}px ${PAD_X}px`, maxWidth: WIDTH}}>
        {timed.map((line, li) => (
          <div key={li} style={{display: 'flex', justifyContent: 'center', gap: Math.round(size * 0.28), height: lead,
            alignItems: 'center'}}>
            {line.map((w) => {
              n++;
              const on = n === active;
              return (
                <span key={n} style={{position: 'relative', fontFamily: v.body, fontWeight: v.bodyWeight, fontSize: size,
                  lineHeight: `${lead}px`, letterSpacing: v.bodyTracking, whiteSpace: 'pre',
                  color: on ? mix(pal.paper, mark, 0.35) : pal.paper}}>
                  {w.tok}
                  {on && <span style={{position: 'absolute', left: 0, right: 0, bottom: Math.round(lead * 0.1), height: 5,
                    borderRadius: 1, background: mark}} />}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};
