import React from 'react';
import {widthOf} from '../lib/type';
import {snapBeat} from '../look/studio';
import {DEFAULT_ART, useArtV3, type ArtV3, type Palette, type PlateStyle} from './art';
import {MONO_ADVANCE, PLATE_FACE} from './fonts';
import {clamp01, hash01, mix, readableOn, rgba, settle} from './paint';

/**
 * THE V3 PLATE. Replaces ChipV2 on a v3 board. Same inputs, same labels, same band (top left, from
 * y 262), but each film letters its labels on its own surface, chosen in `board.art.plate`: a spray
 * stencil, a ruled ledger strip, a manila tag, an enamel sign, a thermal receipt, a blueprint
 * callout, an index card or a strip of masking tape. The colours are the film's palette.
 *
 * A SOURCED LABEL READS SMART. The Alaska film's plates say where a number came from ("43% MORE,
 * PER ALASKANEWS"). A label written "43% more · per AlaskaNews" sets its attribution as a smaller
 * second line under the claim, so the source is legible and the claim stays big.
 *
 * It lands calmly: a slide or unfold over about eight frames with a small settle. No blur, no slam,
 * no white flash. Every value comes from the clock.
 */
type LabelledEvent = {at_s: number; label?: string};
type SceneLike = {start_s: number; visual_events?: unknown[]};

export const PLATE_X = 56, PLATE_Y = 262, PLATE_MAX_W = 780;
/** frames the entrance takes */
export const PLATE_IN_FRAMES = 8;

// --------------------------------------------------------------------------- the label's two parts
/** Words after a bare "PER" that mean a rate ("$5 per hour"), not a source. */
const RATE_WORDS = new Set(['DAY', 'DAYS', 'HOUR', 'HOURS', 'WEEK', 'WEEKS', 'MONTH', 'MONTHS', 'YEAR', 'YEARS',
  'CENT', 'CAPITA', 'PERSON', 'PEOPLE', 'STUDENT', 'STUDENTS', 'ACRE', 'ACRES', 'MILE', 'MILES', 'GALLON',
  'GALLONS', 'POUND', 'POUNDS', 'HEAD', 'UNIT', 'UNITS', 'CALL', 'CALLS', 'CASE', 'CASES', 'MINUTE', 'MINUTES',
  'SECOND', 'SECONDS', 'KWH', 'MWH', 'TON', 'TONS', 'BARREL', 'BARRELS', 'SHARE', 'VISIT', 'VISITS', 'PATIENT',
  'PATIENTS', 'HOUSEHOLD', 'HOUSEHOLDS', 'RESIDENT', 'RESIDENTS', 'MILLION', 'THOUSAND', '100', '1,000']);

/**
 * Split "claim · per Source" into the claim and its attribution. A separator (·, |, a comma, a dash)
 * before PER or VIA always splits. A bare " per " splits only when the word after it is not a unit,
 * so "$5 per hour" stays whole. A label that is only an attribution stays one line.
 */
export const splitSource = (raw: string): {main: string; source?: string} => {
  const text = raw.trim().replace(/\s+/g, ' ');
  const sep = /\s*(?:·|\||,|\s-\s|\s–\s|;)\s*((?:per|via)\s+.+)$/i.exec(text);
  if (sep && sep.index > 0) return {main: text.slice(0, sep.index).trim(), source: sep[1].trim()};
  const bare = /\s(per\s+(\S+)(?:\s.*)?)$/i.exec(text);
  if (bare && bare.index > 0) {
    const next = bare[2].toUpperCase().replace(/[^A-Z0-9,]/g, '');
    const before = text.slice(0, bare.index).trim();
    if (!RATE_WORDS.has(next) && !/^\d/.test(next) && before) return {main: before, source: bare[1].trim()};
  }
  return {main: text};
};

// --------------------------------------------------------------------------- wrapping
/** A line's width: the fixed advance for mono, the lib/type.ts estimate (corrected by `scale`) otherwise. */
export const measureFace = (s: string, size: number, scale: number, tracking: number, bold: boolean, mono = false) =>
  mono ? s.length * (MONO_ADVANCE * size + tracking) : widthOf(s, size, bold) * scale + s.length * tracking;

/** Greedy wrap against the face's own width correction. Never breaks a word, never drops one. */
export const wrapFace = (s: string, maxW: number, size: number, scale: number, tracking: number, bold = true,
  mono = false): string[] => {
  const lines: string[] = [];
  let line = '';
  for (const word of s.split(/\s+/).filter(Boolean)) {
    const cand = line ? `${line} ${word}` : word;
    if (line && measureFace(cand, size, scale, tracking, bold, mono) > maxW) { lines.push(line); line = word; } else line = cand;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
};

/** Fit the claim in two lines, stepping the size down before it would ever need a third. */
const fitLines = (s: string, maxW: number, sizes: number[], scale: number, tracking: number, mono: boolean) => {
  for (const size of sizes) {
    const lines = wrapFace(s, maxW, size, scale, tracking, true, mono);
    if (lines.length <= 2) return {lines, size};
  }
  const size = sizes[sizes.length - 1];
  // a plate narrowed to stand beside a head (placePlate) may take a fourth short line, never lose a word
  return {lines: wrapFace(s, maxW, size, scale, tracking, true, mono).slice(0, 4), size};
};

// --------------------------------------------------------------------------- the face
type FaceProps = {style: PlateStyle; main: string; source?: string; palette: Palette; p?: number; maxW?: number};

/**
 * One plate, drawn in flow (no absolute position), so a gallery can lay several out. `p` is the
 * entrance, 0 to 1. PlateV3 places it in the band and drives `p` from the clock.
 */
export const PlateFace: React.FC<FaceProps> = ({style, main, source, palette: pal, p = 1, maxW = PLATE_MAX_W}) => {
  const face = PLATE_FACE[style];
  const claim = face.uppercase ? main.toUpperCase() : main;
  const src = source ? (face.uppercase ? source.toUpperCase() : source) : undefined;
  const big = style === 'stencil' || style === 'sign' ? [50, 44, 38] : style === 'index' ? [44, 40, 36] : [40, 36, 32];
  const padX = style === 'tag' ? 92 : style === 'tape' ? 44 : 30;
  const inner = maxW - padX * 2;
  const {lines, size} = fitLines(claim, inner, big, face.widthScale, face.tracking, face.mono);
  const srcSize = Math.round(size * 0.58);
  const srcLines = src ? wrapFace(src, inner, srcSize, face.widthScale, face.tracking * 0.6, style !== 'receipt', face.mono).slice(0, 2) : [];
  const lead = Math.round(size * 1.18);
  const srcLead = Math.round(srcSize * 1.3);
  const u = settle(p);
  const fade = clamp01(p * 2.2);

  // colours, per surface
  const ink = pal.ink, paper = pal.paper;
  const shadow = `${rgba(pal.shade, 0.55)}`;
  let bg = paper, fg = ink, srcFg = mix(ink, paper, 0.3), rule: string | undefined;
  switch (style) {
    case 'stencil': bg = mix(pal.ground, paper, 0.35); fg = ink; srcFg = mix(pal.accent, ink, 0.25); break;
    case 'ledger': bg = mix(paper, '#ffffff', 0.25); fg = ink; srcFg = mix(pal.accent, ink, 0.2); rule = mix(pal.accent2, paper, 0.55); break;
    case 'tag': bg = mix('#d6b479', paper, 0.3); fg = ink; srcFg = mix(ink, '#d6b479', 0.35); break;
    case 'sign': bg = pal.accent2; fg = readableOn(pal.accent2, ink, paper); srcFg = fg; break;
    case 'receipt': bg = mix('#f8f6ef', paper, 0.35); fg = mix(ink, '#f8f6ef', 0.12); srcFg = mix(ink, '#f8f6ef', 0.35); break;
    case 'blueprint': bg = mix(pal.accent, ink, 0.3); fg = readableOn(bg, ink, paper); srcFg = rgba(fg, 0.78); break;
    case 'index': bg = mix('#fbfaf5', paper, 0.3); fg = ink; srcFg = mix(ink, paper, 0.35); rule = mix('#c8453b', pal.accent, 0.3); break;
    case 'tape': bg = mix('#e8d9ae', paper, 0.3); fg = ink; srcFg = mix(ink, '#e8d9ae', 0.3); break;
  }

  const text = (
    <div style={{position: 'relative'}}>
      {lines.map((l, i) => (
        <div key={i} style={{fontFamily: face.family, fontWeight: face.weight, fontSize: size, lineHeight: `${lead}px`,
          letterSpacing: face.tracking, color: fg, whiteSpace: 'pre',
          ...(style === 'stencil' ? {
            // stencil bridges: a thin horizontal cut through every letter, and a soft overspray edge
            WebkitMaskImage: 'linear-gradient(180deg, #000 0 47%, transparent 47% 55%, #000 55% 100%)',
            maskImage: 'linear-gradient(180deg, #000 0 47%, transparent 47% 55%, #000 55% 100%)',
            textShadow: `0 0 2px ${rgba(ink, 0.45)}, 1px 0 3px ${rgba(ink, 0.18)}`,
          } : {})}}>{l}</div>
      ))}
      {srcLines.length > 0 && (
        <div style={{marginTop: style === 'receipt' ? 10 : 6, paddingTop: style === 'receipt' ? 8 : 0,
          borderTop: style === 'receipt' ? `2px dashed ${rgba(fg, 0.45)}` : undefined,
          display: 'flex', alignItems: 'flex-start', gap: 10}}>
          {style !== 'receipt' && style !== 'sign' && (
            <div style={{width: 18, height: 3, marginTop: srcLead / 2 - 1, background: srcFg, flex: 'none'}} />
          )}
          <div>
            {srcLines.map((l, i) => (
              <div key={i} style={{fontFamily: face.family, fontWeight: style === 'receipt' ? 400 : 700, fontSize: srcSize,
                lineHeight: `${srcLead}px`, letterSpacing: face.tracking * 0.6, color: srcFg, whiteSpace: 'pre'}}>{l}</div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const h = lines.length * lead + (srcLines.length ? srcLines.length * srcLead + (style === 'receipt' ? 18 : 6) : 0);

  switch (style) {
    case 'stencil': {
      // a painted board: planks, two screws, the stencil sprayed on
      return (
        <div style={{position: 'relative', display: 'inline-block', opacity: fade, transformOrigin: '0 50%',
          transform: `translateX(${(1 - u) * -48}px)`}}>
          <div style={{position: 'relative', padding: `18px ${padX}px 20px`, backgroundColor: bg, borderRadius: 3,
            border: `3px solid ${mix(ink, bg, 0.25)}`, boxShadow: `6px 7px 0 ${shadow}`,
            backgroundImage: `repeating-linear-gradient(180deg, ${rgba(ink, 0)} 0 ${Math.max(40, lead) - 2}px, ${rgba(ink, 0.12)} ${Math.max(40, lead) - 2}px ${Math.max(40, lead)}px)`}}>
            {[[10, 10], [-10, 10], [10, -10], [-10, -10]].map(([x, y], i) => (
              <div key={i} style={{position: 'absolute', width: 9, height: 9, borderRadius: 5,
                background: mix(ink, bg, 0.45), left: x > 0 ? x : undefined, right: x < 0 ? -x : undefined,
                top: y > 0 ? y : undefined, bottom: y < 0 ? -y : undefined}} />
            ))}
            {text}
          </div>
        </div>
      );
    }
    case 'ledger': {
      return (
        <div style={{position: 'relative', display: 'inline-block', opacity: fade, transformOrigin: '0 50%',
          transform: `translateX(${(1 - u) * -48}px)`}}>
          <div style={{position: 'relative', padding: `12px ${padX}px 14px ${padX + 26}px`, backgroundColor: bg,
            borderTop: `3px solid ${ink}`, borderBottom: `3px solid ${ink}`, boxShadow: `6px 7px 0 ${shadow}`,
            backgroundImage: `repeating-linear-gradient(180deg, ${rgba(rule ?? ink, 0)} 0 ${lead - 2}px, ${rule} ${lead - 2}px ${lead}px)`,
            backgroundPosition: '0 12px'}}>
            <div style={{position: 'absolute', left: padX - 4, top: 0, bottom: 0, width: 2, background: pal.accent}} />
            <div style={{position: 'absolute', left: padX + 2, top: 0, bottom: 0, width: 2, background: pal.accent}} />
            {text}
          </div>
        </div>
      );
    }
    case 'tag': {
      // a manila shipping tag hung on a string from the eyelet, swinging into place
      const H = h + 34;
      return (
        <div style={{position: 'relative', display: 'inline-block', opacity: fade, transformOrigin: '20px 50%',
          transform: `rotate(${(1 - u) * -9 - 1.2}deg)`}}>
          <svg width={140} height={120} style={{position: 'absolute', left: -96, top: H / 2 - 100, overflow: 'visible'}}>
            <path d={`M140 100 C 96 ${92 - 30 * u}, 60 ${30 + 10 * u}, 0 0`} fill="none" stroke={mix(ink, paper, 0.35)}
              strokeWidth={3} strokeLinecap="round" />
          </svg>
          <div style={{filter: `drop-shadow(5px 6px 0 ${shadow})`}}>
            <div style={{position: 'relative', padding: `17px ${padX - 46}px 17px ${padX}px`, background: bg,
              clipPath: `polygon(30px 0, 100% 0, 100% 100%, 30px 100%, 0 calc(100% - 30px), 0 30px)`}}>
              <div style={{position: 'absolute', left: 36, top: H / 2 - 15, width: 30, height: 30, borderRadius: 15,
                background: mix(pal.accent, '#c9a25d', 0.4), boxShadow: `inset 0 0 0 3px ${mix(ink, bg, 0.4)}`}} />
              <div style={{position: 'absolute', left: 45, top: H / 2 - 6, width: 12, height: 12, borderRadius: 6,
                background: mix(pal.sky, pal.shade, 0.3)}} />
              <div style={{position: 'absolute', left: 82, top: 10, bottom: 10, width: 0,
                borderLeft: `2px dashed ${rgba(ink, 0.28)}`}} />
              {text}
            </div>
          </div>
        </div>
      );
    }
    case 'sign': {
      return (
        <div style={{position: 'relative', display: 'inline-block', opacity: fade,
          transform: `translateY(${(1 - u) * -26}px)`}}>
          <div style={{position: 'relative', padding: `16px ${padX + 6}px 18px`, background: bg, borderRadius: 16,
            border: `3px solid ${ink}`, boxShadow: `inset 0 0 0 5px ${bg}, inset 0 0 0 9px ${fg}, 6px 7px 0 ${shadow}`}}>
            <div style={{padding: '4px 6px'}}>{text}</div>
          </div>
        </div>
      );
    }
    case 'receipt': {
      // a thermal strip printing down out of the band, torn at the bottom
      const teeth = 26;
      // along the bottom edge from right to left: points at the foot, notches a few px up
      const tear = Array.from({length: teeth + 1}, (_, k) => {
        const i = teeth - k;
        const x = (i / teeth) * 100;
        const up = i % 2 ? 0 : 7 + hash01(i + 7) * 5;
        return `${x.toFixed(2)}% calc(100% - ${up.toFixed(1)}px)`;
      }).join(', ');
      return (
        <div style={{position: 'relative', display: 'inline-block', opacity: fade, transformOrigin: '50% 0',
          transform: `scaleY(${0.2 + 0.8 * u}) rotate(-0.6deg)`}}>
          <div style={{filter: `drop-shadow(4px 5px 0 ${rgba(pal.shade, 0.4)})`}}>
            <div style={{padding: `14px ${padX}px 26px`, background: bg,
              clipPath: `polygon(0 0, 100% 0, ${tear})`}}>
              {text}
            </div>
          </div>
        </div>
      );
    }
    case 'blueprint': {
      // a white line callout on the accent's blueprint, with a leader line drawn down to the picture
      const reveal = 100 - 100 * u;
      return (
        <div style={{position: 'relative', display: 'inline-block', opacity: fade}}>
          <svg width={220} height={190} style={{position: 'absolute', left: 40, top: '100%', overflow: 'visible'}}>
            <path d="M0 0 L0 40 L150 150" fill="none" stroke={fg} strokeWidth={3} strokeDasharray={260}
              strokeDashoffset={260 * (1 - clamp01((p - 0.4) / 0.6))} />
            {p > 0.95 && <circle cx={150} cy={150} r={7} fill="none" stroke={fg} strokeWidth={3} />}
          </svg>
          <div style={{position: 'relative', padding: `14px ${padX}px 16px`, backgroundColor: bg, border: `2.5px solid ${fg}`,
            boxShadow: `6px 7px 0 ${shadow}`, clipPath: `inset(-12px ${reveal}% -12px -12px)`,
            backgroundImage: `repeating-linear-gradient(0deg, ${rgba(fg, 0.12)} 0 1px, transparent 1px 24px), repeating-linear-gradient(90deg, ${rgba(fg, 0.12)} 0 1px, transparent 1px 24px)`}}>
            {text}
          </div>
        </div>
      );
    }
    case 'index': {
      return (
        <div style={{position: 'relative', display: 'inline-block', opacity: fade, transformOrigin: '0 0',
          transform: `translateX(${(1 - u) * -40}px) rotate(${-0.8 + (1 - u) * -2}deg)`}}>
          <div style={{position: 'relative', padding: `14px ${padX}px 16px`, backgroundColor: bg, borderRadius: 2,
            boxShadow: `6px 7px 0 ${shadow}`,
            backgroundImage: `linear-gradient(180deg, transparent 0 ${lead + 12}px, ${rule} ${lead + 12}px ${lead + 15}px, transparent ${lead + 15}px), repeating-linear-gradient(180deg, transparent 0 ${srcLead - 2}px, ${rgba(mix(pal.accent2, '#7aa0c8', 0.5), 0.3)} ${srcLead - 2}px ${srcLead}px)`,
            backgroundPosition: `0 0, 0 ${lead + 18}px`, backgroundRepeat: 'no-repeat, repeat'}}>
            {text}
          </div>
        </div>
      );
    }
    case 'tape':
    default: {
      // masking tape pulled across from the left, ragged at both torn ends
      const n = 9;
      const left = Array.from({length: n + 1}, (_, i) => `${(i % 2 ? 0 : 8 + hash01(i + 3) * 6).toFixed(1)}px ${(i * 100 / n).toFixed(1)}%`);
      const right = Array.from({length: n + 1}, (_, i) => `calc(100% - ${(i % 2 ? 0 : 8 + hash01(i + 31) * 6).toFixed(1)}px) ${(100 - i * 100 / n).toFixed(1)}%`);
      return (
        <div style={{position: 'relative', display: 'inline-block', opacity: fade, transformOrigin: '0 50%',
          transform: `rotate(-1.4deg) scaleX(${0.3 + 0.7 * u})`}}>
          <div style={{filter: `drop-shadow(3px 4px 0 ${rgba(pal.shade, 0.35)})`}}>
            <div style={{padding: `14px ${padX}px 15px`, backgroundColor: rgba(bg, 0.94),
              backgroundImage: `repeating-linear-gradient(90deg, ${rgba(ink, 0)} 0 5px, ${rgba(ink, 0.035)} 5px 6px)`,
              clipPath: `polygon(${[...left, ...right].join(', ')})`}}>
              {text}
            </div>
          </div>
        </div>
      );
    }
  }
};

// --------------------------------------------------------------------------- clear of the people
/** A box on the 1080x1920 frame, px. */
export type FrameBox = {x0: number; y0: number; x1: number; y1: number};
/** The caption bar's highest top edge (look3/CaptionBar.tsx, two lines over the 1234 bottom). */
export const PLATE_FLOOR = 1064 - 16;
const PLATE_GAP = 20;

/** The plate's size on the frame, from the same layout PlateFace sets (lines, leading, padding). */
export const plateSize = (style: PlateStyle, main: string, source?: string, maxW = PLATE_MAX_W): {w: number; h: number} => {
  const face = PLATE_FACE[style];
  const claim = face.uppercase ? main.toUpperCase() : main;
  const src = source ? (face.uppercase ? source.toUpperCase() : source) : undefined;
  const big = style === 'stencil' || style === 'sign' ? [50, 44, 38] : style === 'index' ? [44, 40, 36] : [40, 36, 32];
  const padX = style === 'tag' ? 92 : style === 'tape' ? 44 : 30;
  const inner = maxW - padX * 2;
  const {lines, size} = fitLines(claim, inner, big, face.widthScale, face.tracking, face.mono);
  const srcSize = Math.round(size * 0.58);
  const srcLines = src ? wrapFace(src, inner, srcSize, face.widthScale, face.tracking * 0.6, style !== 'receipt', face.mono).slice(0, 2) : [];
  const lead = Math.round(size * 1.18), srcLead = Math.round(srcSize * 1.3);
  const h = lines.length * lead + (srcLines.length ? srcLines.length * srcLead + (style === 'receipt' ? 18 : 6) : 0);
  const textW = Math.max(...lines.map((l) => measureFace(l, size, face.widthScale, face.tracking, true, face.mono)),
    ...srcLines.map((l) => 28 + measureFace(l, srcSize, face.widthScale, face.tracking * 0.6, style !== 'receipt', face.mono)));
  // padding per surface, as PlateFace draws it (the tag's eyelet side is the wider one), plus its shadow
  const w = textW + (style === 'tag' ? padX + (padX - 46) : style === 'ledger' ? padX * 2 + 26 : padX * 2) + 8;
  return {w: Math.min(maxW, w), h: h + (style === 'stencil' ? 41 : style === 'tag' ? 34 : 34) + 8};
};

const overlap = (a: FrameBox, b: FrameBox) =>
  Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

/**
 * WHERE THE PLATE GOES (December 17th, 2026). The plate's home is the band at the top left (x 56, y 262).
 * On a stage shot it is placed against the heads the shot shows (stage/layout.ts stageHeads, read off the
 * rigs' own landmarks): home or the band's right side when neither sits over a head, else beside a head at
 * its own height, else under the chin at shoulder level, narrowing the plate (more, shorter lines) before
 * giving up. Never on a head and never above one, in the column the hair rises into. Every place keeps the
 * plate on the frame and above the caption bar. On December 17th the plate sat on Banks's headwrap at s1-c,
 * s1-d, s5-a and s9-b because it only ever had one place.
 */
export const PLATE_WIDTHS = [PLATE_MAX_W, 600, 480, 380, 320];
/** Does the whole label fit a plate this wide? PlateFace keeps at most four lines of claim and two of
 * source, so a plate narrowed to fit beside a head must not be so narrow that it drops words. */
export const plateFits = (style: PlateStyle, main: string, source: string | undefined, maxW: number) => {
  const face = PLATE_FACE[style];
  const claim = face.uppercase ? main.toUpperCase() : main;
  const src = source ? (face.uppercase ? source.toUpperCase() : source) : undefined;
  const big = style === 'stencil' || style === 'sign' ? [50, 44, 38] : style === 'index' ? [44, 40, 36] : [40, 36, 32];
  const padX = style === 'tag' ? 92 : style === 'tape' ? 44 : 30;
  const inner = maxW - padX * 2;
  const size = big[big.length - 1];
  const all = wrapFace(claim, inner, size, face.widthScale, face.tracking, true, face.mono);
  const too = (ls: string[], sz: number, tr: number, bold: boolean) =>
    ls.some((l) => measureFace(l, sz, face.widthScale, tr, bold, face.mono) > inner + 0.5);
  if (all.length > 4 || too(all, size, face.tracking, true)) return false;
  if (!src) return true;
  const srcSize = Math.round(size * 0.58);
  const srcLines = wrapFace(src, inner, srcSize, face.widthScale, face.tracking * 0.6, style !== 'receipt', face.mono);
  return srcLines.length <= 2;
};

export const placePlate = (size: {w: number; h: number}, heads: {head: FrameBox; face: FrameBox}[], style: PlateStyle):
  {x: number; y: number; clear: boolean} => {
  // the tag's eyelet and string hang 40 px left of its card
  const eye = style === 'tag' ? 40 : 0;
  const left = PLATE_X + eye;
  const right = 1080 - 24;
  const {w, h} = size;
  const box = (x: number, y: number): FrameBox => ({x0: x - eye, y0: y, x1: x + w, y1: y + h});
  const pad = (b: FrameBox, m: number): FrameBox => ({x0: b.x0 - m, y0: b.y0 - m, x1: b.x1 + m, y1: b.y1 + m});
  // a head and the column above it, to the top of the frame
  const column = (b: FrameBox): FrameBox => ({...pad(b, PLATE_GAP), y0: -1e4});
  const cands: [number, number][] = [[left, PLATE_Y], [right - w, PLATE_Y]];
  for (const hd of heads) {
    const mid = (hd.head.y0 + hd.face.y1) / 2 - h / 2;
    const cheek = (hd.face.y0 + hd.face.y1) / 2 - h / 2;
    cands.push([hd.head.x0 - PLATE_GAP - w, mid], [hd.head.x1 + PLATE_GAP + eye, mid],
      [hd.head.x0 - PLATE_GAP - w, cheek], [hd.head.x1 + PLATE_GAP + eye, cheek]);
  }
  const chin = Math.max(0, ...heads.map((hd) => hd.face.y1));
  cands.push([left, chin + PLATE_GAP], [right - w, chin + PLATE_GAP]);
  const onFrame = ([x, y]: [number, number]) => x >= left - 0.5 && x + w <= right + 0.5 && y >= 200 && y + h <= PLATE_FLOOR;
  const fit = (c: [number, number]): [number, number] => [Math.min(right - w, Math.max(left, c[0])),
    Math.min(PLATE_FLOOR - h, Math.max(200, c[1]))];
  for (const c0 of cands) {
    const c = fit(c0);
    if (!onFrame(c)) continue;
    const b = box(c[0], c[1]);
    if (heads.every((hd) => overlap(b, column(hd.head)) === 0)) return {x: c[0], y: c[1], clear: true};
  }
  // no clear place: the one that covers the least face, then the least hair
  let best = fit(cands[0]), score = Infinity;
  for (const c0 of cands) {
    const c = fit(c0);
    const b = box(c[0], c[1]);
    const sc = heads.reduce((a, hd) => a + overlap(b, hd.face) * 100 + overlap(b, hd.head) * 10 + overlap(b, column(hd.head)), 0);
    if (sc < score) { score = sc; best = c; }
  }
  return {x: best[0], y: best[1], clear: false};
};

/** The plate's place and width on a frame with these heads: the widest plate that finds a clear place. */
export const platePlacement = (style: PlateStyle, main: string, source: string | undefined,
  heads: {head: FrameBox; face: FrameBox}[]): {x: number; y: number; clear: boolean; maxW: number; w: number; h: number} => {
  let first: {x: number; y: number; clear: boolean; maxW: number; w: number; h: number} | null = null;
  for (const maxW of PLATE_WIDTHS) {
    if (maxW < PLATE_MAX_W && !plateFits(style, main, source, maxW)) continue;
    const size = plateSize(style, main, source, maxW);
    const at = {...placePlate(size, heads, style), maxW, ...size};
    if (at.clear) return at;
    first = first ?? at;
  }
  return first!;
};

/** The label on screen at `time`: the latest labelled event of the scene that has landed. */
export const plateAt = (scene: SceneLike, time: number, beats?: number[], holdUntil = 0):
  {main: string; source?: string; land: number} | null => {
  const events = ((scene.visual_events ?? []) as LabelledEvent[]).filter((e) => (e.label ?? '').trim())
    .map((e) => {
      const at = scene.start_s + e.at_s;
      return {e, land: Math.max(holdUntil, beats ? snapBeat(at, beats) : at)};
    });
  const live = events.filter((x) => x.land <= time + 1e-6);
  if (!live.length) return null;
  const {e: event, land} = live[live.length - 1];
  return {...splitSource(String(event.label)), land};
};

/**
 * The plate on the frame at `time`, or null: its label, its place and its width. A close that leaves no
 * room beside the head holds the plate for a shot of the scene that has room; only a scene with no such
 * shot puts it where it covers least.
 */
export const plateOnFrame = (style: PlateStyle, scene: SceneLike, time: number, beats: number[] | undefined,
  holdUntil: number, heads?: {head: FrameBox; face: FrameBox}[],
  elsewhere?: {end: number; heads: {head: FrameBox; face: FrameBox}[]}[]) => {
  const label = plateAt(scene, time, beats, holdUntil);
  if (!label) return null;
  const {main, source} = label;
  const at = heads && heads.length ? platePlacement(style, main, source, heads)
    : {x: PLATE_X + (style === 'tag' ? 40 : 0), y: PLATE_Y, clear: true, maxW: PLATE_MAX_W, ...plateSize(style, main, source)};
  if (!at.clear && (elsewhere ?? []).some((o) => o.end > label.land + 0.2 && platePlacement(style, main, source, o.heads).clear)) {
    return null;
  }
  return {...label, ...at};
};

// --------------------------------------------------------------------------- in the film
/**
 * THE PLATE IN THE BAND. Finds the active label exactly as ChipV2 does (the latest labelled event of
 * the scene that has started), snaps its entrance to the beat grid when one is given, and holds
 * every plate back until `holdUntil` so the hook owns the opening frames alone.
 */
export const PlateV3: React.FC<{scene: SceneLike; time: number; fps: number; beats?: number[]; holdUntil?: number;
  art?: ArtV3; heads?: {head: FrameBox; face: FrameBox}[];
  /** the heads of the scene's other shots, each with its end: where the plate could stand clear later */
  elsewhere?: {end: number; heads: {head: FrameBox; face: FrameBox}[]}[]}> =
  ({scene, time, fps, beats, holdUntil = 0, art, heads, elsewhere}) => {
  const ctx = useArtV3();
  const a = art ?? ctx ?? DEFAULT_ART;
  const at = plateOnFrame(a.plate, scene, time, beats, holdUntil, heads, elsewhere);
  if (!at) return null;
  const {main, source, land} = at;
  const p = clamp01(((time - land) * fps) / PLATE_IN_FRAMES);
  return (
    <div aria-label="Label" style={{position: 'absolute', left: at.x, top: at.y,
      maxWidth: at.maxW}}>
      <PlateFace style={a.plate} main={main} source={source} palette={a.palette} p={p} maxW={at.maxW} />
    </div>
  );
};
