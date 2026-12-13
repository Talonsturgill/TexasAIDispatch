import React from 'react';
import {widthOf} from '../lib/type';
import {snapBeat} from '../look/studio';
import {DEFAULT_ART, useArtV3, type ArtV3, type Palette, type PlateStyle} from './art';
import {MONO_ADVANCE, PLATE_FACE} from './fonts';
import {clamp01, hash01, mix, readableOn, rgba, settle} from './paint';

/**
 * THE V3 PLATE. Replaces ChipV2 on a v3 board. Same inputs, same labels, same band (top left, from
 * x 120 and y 262, inside the safe area), but each film letters its labels on its own surface, chosen in `board.art.plate`: a spray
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

/** the band: inside the T4 safe area, x 120 to 900 (it stood at x 56 until December 10th, 2026) */
export const PLATE_X = 120, PLATE_Y = 262, PLATE_MAX_W = 780;
/** Where a surface stands in the band and how wide it may grow: a tag hangs 40 px in, for its string. */
export const plateFrame = (style: PlateStyle) => {
  const hang = style === 'tag' ? 40 : 0;
  return {x: PLATE_X + hang, y: PLATE_Y, maxW: PLATE_MAX_W - hang};
};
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

// --------------------------------------------------------------------------- the size floor
/**
 * THE FLOOR (December 10th, 2026, docs/video/PLAYBOOK.md T4, T5). Every word a plate sets is 48 px or
 * more on the 1080 frame, a figure that leads the claim ("37%", "25 OF 27") is set on its own line at
 * 96 px, and the plate stands inside x 120 to 900. The 12-09 judge measured 40 px titles and a 23 px
 * source line: the old ladder ran 32 to 50 px and the source was set at 0.58 of the claim. A long label
 * now wraps to more lines at the floor (four at most) and never shrinks under it.
 */
export const PLATE_MIN_PX = 48;
/** a figure that leads the claim: the key number, 90 px or more (T5) */
export const PLATE_FIGURE_PX = 96;
const FIGURE = /^(\$?\d[\d,.]*\s?(?:%|[KMB]\b)?(?:\s+(?:OF|IN|OUT OF)\s+\$?\d[\d,.]*%?)?)(?=\s|$)/i;

/** Where each surface sets its text: its inset from the plate's own edges (padding and border), px. */
export const PLATE_INSET: Record<PlateStyle, {top: number; right: number; bottom: number; left: number}> = {
  stencil: {top: 21, right: 33, bottom: 23, left: 33},
  ledger: {top: 15, right: 30, bottom: 17, left: 56},
  tag: {top: 17, right: 46, bottom: 17, left: 92},
  sign: {top: 23, right: 45, bottom: 25, left: 45},
  receipt: {top: 14, right: 30, bottom: 26, left: 30},
  blueprint: {top: 17, right: 33, bottom: 19, left: 33},
  index: {top: 14, right: 30, bottom: 16, left: 30},
  tape: {top: 14, right: 44, bottom: 15, left: 44},
};

const SIZES: Record<PlateStyle, number[]> = {
  stencil: [64, 56, 48], sign: [64, 56, 48], index: [60, 54, 48],
  ledger: [58, 52, 48], tag: [58, 52, 48], receipt: [58, 52, 48], blueprint: [58, 52, 48], tape: [58, 52, 48],
};

/** Fit the claim in two lines, stepping the size down to the floor; at the floor it wraps (four lines at most). */
const fitLines = (s: string, maxW: number, sizes: number[], scale: number, tracking: number, mono: boolean) => {
  if (!s.trim()) return {lines: [] as string[], size: sizes[0]};
  for (const size of sizes) {
    const lines = wrapFace(s, maxW, size, scale, tracking, true, mono);
    if (lines.length <= 2) return {lines, size};
  }
  return {lines: wrapFace(s, maxW, PLATE_MIN_PX, scale, tracking, true, mono).slice(0, 4), size: PLATE_MIN_PX};
};

export type PlateLayout = {
  figure?: string; figureSize: number; figureLead: number;
  lines: string[]; size: number; lead: number;
  srcLines: string[]; srcSize: number; srcLead: number; srcGap: number;
  /** the text block's own size, and the plate's, px */
  textW: number; textH: number; inset: {top: number; right: number; bottom: number; left: number};
};

/** One plate's lines and sizes. PlateFace draws this and the render manifest measures it (lib: textBoxes). */
export const plateLayout = (style: PlateStyle, main: string, source: string | undefined, maxW = PLATE_MAX_W): PlateLayout => {
  const face = PLATE_FACE[style];
  const claim = face.uppercase ? main.toUpperCase() : main;
  const src = source ? (face.uppercase ? source.toUpperCase() : source) : undefined;
  const inset = PLATE_INSET[style];
  const inner = maxW - inset.left - inset.right;
  const m = FIGURE.exec(claim.trim());
  const fig = m && m[1].trim().length <= 12 ? m[1].trim() : undefined;
  const rest = fig ? claim.trim().slice(m![1].length).trim() : claim;
  const {lines, size} = fitLines(rest, inner, SIZES[style], face.widthScale, face.tracking, face.mono);
  const srcSize = PLATE_MIN_PX;
  const srcLines = src ? wrapFace(src, inner, srcSize, face.widthScale, face.tracking * 0.6, style !== 'receipt', face.mono).slice(0, 2) : [];
  const lead = Math.round(size * 1.18);
  const figureSize = PLATE_FIGURE_PX, figureLead = Math.round(PLATE_FIGURE_PX * 1.08);
  const srcLead = Math.round(srcSize * 1.22);
  const srcGap = srcLines.length ? (style === 'receipt' ? 18 : 6) : 0;
  const w = (l: string, px: number, bold = true, tr = face.tracking) => measureFace(l, px, face.widthScale, tr, bold, face.mono);
  const textW = Math.min(inner, Math.max(0, ...(fig ? [w(fig, figureSize)] : []), ...lines.map((l) => w(l, size)),
    ...srcLines.map((l) => w(l, srcSize, style !== 'receipt', face.tracking * 0.6) + (style !== 'receipt' && style !== 'sign' ? 28 : 0))));
  const textH = (fig ? figureLead : 0) + lines.length * lead + srcGap + srcLines.length * srcLead;
  return {figure: fig, figureSize, figureLead, lines, size, lead, srcLines, srcSize, srcLead, srcGap, textW, textH, inset};
};

// --------------------------------------------------------------------------- the face
type FaceProps = {style: PlateStyle; main: string; source?: string; palette: Palette; p?: number; maxW?: number};

/**
 * One plate, drawn in flow (no absolute position), so a gallery can lay several out. `p` is the
 * entrance, 0 to 1. PlateV3 places it in the band and drives `p` from the clock.
 */
export const PlateFace: React.FC<FaceProps> = ({style, main, source, palette: pal, p = 1, maxW = PLATE_MAX_W}) => {
  const face = PLATE_FACE[style];
  const L = plateLayout(style, main, source, maxW);
  const {lines, size, lead, srcLines, srcSize, srcLead, inset} = L;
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

  const lineStyle = (px: number, lh: number): React.CSSProperties => ({fontFamily: face.family, fontWeight: face.weight,
    fontSize: px, lineHeight: `${lh}px`, letterSpacing: face.tracking, color: fg, whiteSpace: 'pre',
    ...(style === 'stencil' ? {
      WebkitMaskImage: 'linear-gradient(180deg, #000 0 47%, transparent 47% 55%, #000 55% 100%)',
      maskImage: 'linear-gradient(180deg, #000 0 47%, transparent 47% 55%, #000 55% 100%)',
      textShadow: `0 0 2px ${rgba(ink, 0.45)}, 1px 0 3px ${rgba(ink, 0.18)}`,
    } : {})});
  const text = (
    <div style={{position: 'relative'}}>
      {L.figure && <div style={lineStyle(L.figureSize, L.figureLead)}>{L.figure}</div>}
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
              <div key={i} style={{fontFamily: face.family, fontWeight: style === 'receipt' ? 400 : 600, fontSize: srcSize,
                lineHeight: `${srcLead}px`, letterSpacing: face.tracking * 0.6, color: srcFg, whiteSpace: 'pre'}}>{l}</div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const h = L.textH;

  switch (style) {
    case 'stencil': {
      // a painted board: planks, two screws, the stencil sprayed on
      return (
        <div style={{position: 'relative', display: 'inline-block', opacity: fade, transformOrigin: '0 50%',
          transform: `translateX(${(1 - u) * -48}px)`}}>
          <div style={{position: 'relative', padding: `${inset.top - 3}px ${inset.right - 3}px ${inset.bottom - 3}px ${inset.left - 3}px`, backgroundColor: bg, borderRadius: 3,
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
          <div style={{position: 'relative', padding: `${inset.top - 3}px ${inset.right}px ${inset.bottom - 3}px ${inset.left}px`, backgroundColor: bg,
            borderTop: `3px solid ${ink}`, borderBottom: `3px solid ${ink}`, boxShadow: `6px 7px 0 ${shadow}`,
            backgroundImage: `repeating-linear-gradient(180deg, ${rgba(rule ?? ink, 0)} 0 ${lead - 2}px, ${rule} ${lead - 2}px ${lead}px)`,
            backgroundPosition: '0 12px'}}>
            <div style={{position: 'absolute', left: inset.left - 30, top: 0, bottom: 0, width: 2, background: pal.accent}} />
            <div style={{position: 'absolute', left: inset.left - 24, top: 0, bottom: 0, width: 2, background: pal.accent}} />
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
            <div style={{position: 'relative', padding: `${inset.top}px ${inset.right}px ${inset.bottom}px ${inset.left}px`, background: bg,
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
          <div style={{position: 'relative', padding: `${inset.top - 7}px ${inset.right - 9}px ${inset.bottom - 7}px ${inset.left - 9}px`, background: bg, borderRadius: 16,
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
            <div style={{padding: `${inset.top}px ${inset.right}px ${inset.bottom}px ${inset.left}px`, background: bg,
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
          <div style={{position: 'relative', padding: `${inset.top - 3}px ${inset.right - 3}px ${inset.bottom - 3}px ${inset.left - 3}px`, backgroundColor: bg, border: `3px solid ${fg}`,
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
          <div style={{position: 'relative', padding: `${inset.top}px ${inset.right}px ${inset.bottom}px ${inset.left}px`, backgroundColor: bg, borderRadius: 2,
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
            <div style={{padding: `${inset.top}px ${inset.right}px ${inset.bottom}px ${inset.left}px`, backgroundColor: rgba(bg, 0.94),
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

// --------------------------------------------------------------------------- in the film
/**
 * THE PLATE IN THE BAND. Finds the active label exactly as ChipV2 does (the latest labelled event of
 * the scene that has started), snaps its entrance to the beat grid when one is given, and holds
 * every plate back until `holdUntil` so the hook owns the opening frames alone.
 */
export const PlateV3: React.FC<{scene: SceneLike; time: number; fps: number; beats?: number[]; holdUntil?: number;
  art?: ArtV3}> = ({scene, time, fps, beats, holdUntil = 0, art}) => {
  const ctx = useArtV3();
  const a = art ?? ctx ?? DEFAULT_ART;
  const events = ((scene.visual_events ?? []) as LabelledEvent[]).filter((e) => (e.label ?? '').trim())
    .map((e) => {
      const at = scene.start_s + e.at_s;
      return {e, land: Math.max(holdUntil, beats ? snapBeat(at, beats) : at)};
    });
  const live = events.filter((x) => x.land <= time + 1e-6);
  if (!live.length) return null;
  const {e: event, land} = live[live.length - 1];
  const {main, source} = splitSource(String(event.label));
  const p = clamp01(((time - land) * fps) / PLATE_IN_FRAMES);
  return (
    <div aria-label="Label" style={{position: 'absolute', left: plateFrame(a.plate).x, top: PLATE_Y,
      maxWidth: plateFrame(a.plate).maxW}}>
      <PlateFace style={a.plate} main={main} source={source} palette={a.palette} p={p} maxW={plateFrame(a.plate).maxW} />
    </div>
  );
};
