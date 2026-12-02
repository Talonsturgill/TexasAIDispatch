import {FONT} from '../lib/type';
import {FONT_V3} from './faces';
import type {PlateStyle, TypeVoice} from './art';

/**
 * THE FILM'S TYPE VOICE (look v3). `board.art.type` picks one of five voices, so the hook, the
 * captions, the plates and the end card are set differently from one film to the next.
 *
 * Every family is a shipped face: Fraunces, Manrope and JetBrains Mono in public/fonts, Zilla Slab
 * and Oswald in public/fonts-v3. The first three are lib/fonts.tsx FACES loaded by `withFonts`; the v3
 * two are look3/faces.tsx V3_FACES loaded by V3FontFaces. scripts/font_check.py checks both lists.
 *
 * Widths. lib/type.ts estimates widths for the proportional faces and errs long. `widthScale` says
 * how a voice compares to that estimate when set in capitals or at its own weight, so a caller can
 * hand wrapToWidth a corrected measure. 1 is "use the estimate as is"; under 1 means the voice is
 * narrower and the estimate stays safely long.
 */
export type VoiceSpec = {
  /** the headline face: the hook, the end card */
  display: string;
  displayWeight: number;
  /** px of tracking at a 100 px size. Scaled by the caller to its own size. */
  displayTracking: number;
  /** set the display line in capitals */
  uppercase: boolean;
  /** the reading face: captions, plate sources */
  body: string;
  bodyWeight: number;
  bodyTracking: number;
  /** multiply the lib/type.ts width estimate by this for the display face */
  widthScale: number;
  /** the display or body face is JetBrains Mono, measured by its fixed 0.6 em advance instead */
  displayMono: boolean;
  bodyMono: boolean;
};

export const VOICES: Record<TypeVoice, VoiceSpec> = {
  // An editorial serif headline over a clean grotesk read. The magazine voice.
  serif: {display: FONT.display, displayWeight: 700, displayTracking: -1.5, uppercase: false,
    body: FONT.body, bodyWeight: 700, bodyTracking: 0, widthScale: 1, displayMono: false, bodyMono: false},
  // One grotesk throughout, tight and heavy at the top. The product brief voice.
  grotesk: {display: FONT.body, displayWeight: 800, displayTracking: -2, uppercase: false,
    body: FONT.body, bodyWeight: 600, bodyTracking: 0, widthScale: 1, displayMono: false, bodyMono: false},
  // The typewriter and terminal voice the Alaska film reads in. Wide, so it runs in capitals small.
  mono: {display: FONT.mono, displayWeight: 700, displayTracking: 0, uppercase: true,
    body: FONT.mono, bodyWeight: 400, bodyTracking: 0, widthScale: 1, displayMono: true, bodyMono: true},
  // A slab: ledgers, field reports, a county office.
  slab: {display: FONT_V3.slab, displayWeight: 700, displayTracking: -0.5, uppercase: false,
    body: FONT_V3.slab, bodyWeight: 500, bodyTracking: 0.2, widthScale: 0.95, displayMono: false, bodyMono: false},
  // A condensed wire-service headline over a grotesk read.
  condensed: {display: FONT_V3.condensed, displayWeight: 700, displayTracking: 1, uppercase: true,
    body: FONT.body, bodyWeight: 700, bodyTracking: 0, widthScale: 0.78, displayMono: false, bodyMono: false},
};

/** JetBrains Mono's advance is 600 units in 1000 for every glyph, the space included. */
export const MONO_ADVANCE = 0.6;

export const voiceFor = (type: TypeVoice): VoiceSpec => VOICES[type] ?? VOICES.grotesk;

/** The face each plate surface is lettered in. The plate's material decides, not the voice. */
export type PlateLettering = {family: string; weight: number; tracking: number; uppercase: boolean; widthScale: number;
  mono: boolean};

export const PLATE_FACE: Record<PlateStyle, PlateLettering> = {
  stencil: {family: FONT_V3.condensed, weight: 700, tracking: 4, uppercase: true, widthScale: 0.82, mono: false},
  ledger: {family: FONT.mono, weight: 700, tracking: 1.5, uppercase: true, widthScale: 1, mono: true},
  tag: {family: FONT.mono, weight: 700, tracking: 1, uppercase: true, widthScale: 1, mono: true},
  sign: {family: FONT_V3.condensed, weight: 700, tracking: 2, uppercase: true, widthScale: 0.8, mono: false},
  receipt: {family: FONT.mono, weight: 400, tracking: 1, uppercase: true, widthScale: 1, mono: true},
  blueprint: {family: FONT.mono, weight: 700, tracking: 2, uppercase: true, widthScale: 1, mono: true},
  index: {family: FONT_V3.slab, weight: 700, tracking: 0.5, uppercase: false, widthScale: 0.95, mono: false},
  tape: {family: FONT_V3.slab, weight: 700, tracking: 0.5, uppercase: true, widthScale: 0.95, mono: false},
};
