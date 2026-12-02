import React, {createContext, useContext} from 'react';

/**
 * LOOK V3, THE ART-DIRECTED FILM (owner, December 2nd, 2026).
 *
 * The owner, that day: "a lot of it is just these same characters every single time. There's no
 * real variety in between two days videos. It's all just kind of like this glass morphic coloring.
 * It just doesn't seem smart ... I want to level up the intelligence factor." The teardown that day
 * found why. One 18 person roster drawn with one face, a gadget with a face as the hero of 10 of 11
 * films, five fixed candy grades, and the same glass chip, caption pill and hook slam on every frame
 * of every film. The sibling Alaska film invents its world for each story instead: its own palette,
 * its own lead, its own label style, and a check that refuses a board that looks like the last two.
 *
 * Look v3 keeps the v2 machinery (camera, motion studio, acting, region stage) and replaces what a
 * viewer reads as "the same film again": the grade, the chrome and the people. Every one of those
 * now comes from `board.art`, the film's art direction, written for the story in Phase 3.
 *
 * A board is v3 when the timed board says `look: "v3"`. `lean.py time` stamps that on every board
 * dated on or after `look.v3_from` in config/lean_routine.json. v2 and v1 boards render as they did.
 * knowledge/craft/LOOK_V3.md is the blueprint.
 */

/** the label surface the film's numbers, names and sources are set on */
export type PlateStyle = 'stencil' | 'ledger' | 'tag' | 'sign' | 'receipt' | 'blueprint' | 'index' | 'tape';
/** the film's type voice */
export type TypeVoice = 'serif' | 'grotesk' | 'mono' | 'slab' | 'condensed';
/** the film's light */
export type Light = 'noon' | 'golden' | 'overcast' | 'dusk' | 'night' | 'lamplit' | 'dawn' | 'fluorescent';
/** a finish laid over the whole picture */
export type Texture = 'paper' | 'grain' | 'halftone' | 'none';

export const PLATE_STYLES: PlateStyle[] = ['stencil', 'ledger', 'tag', 'sign', 'receipt', 'blueprint', 'index', 'tape'];
export const TYPE_VOICES: TypeVoice[] = ['serif', 'grotesk', 'mono', 'slab', 'condensed'];
export const LIGHTS: Light[] = ['noon', 'golden', 'overcast', 'dusk', 'night', 'lamplit', 'dawn', 'fluorescent'];
export const TEXTURES: Texture[] = ['paper', 'grain', 'halftone', 'none'];

export type Palette = {
  /** the lightest surface: paper, plaster, sky haze */
  paper: string;
  /** line work and the darkest value. Never pure black. */
  ink: string;
  /** the one colour the film spends on what matters */
  accent: string;
  /** a second colour with its own job (the other side of the argument, the vendor, the past) */
  accent2: string;
  /** the shade colour forms turn toward */
  shade: string;
  /** the sky or the room's far wall */
  sky: string;
  /** the ground or the floor */
  ground: string;
};

export type ArtV3 = {
  /** one sentence: where this film lives and when, "a Lubbock gin yard at first light in October" */
  world: string;
  palette: Palette;
  /** what each palette colour MEANS in this film, "accent is the model's forecast, accent2 the farmer's" */
  palette_jobs?: Record<string, string>;
  plate: PlateStyle;
  type: TypeVoice;
  light: Light;
  texture?: Texture;
  /** the one object the film is remembered for. It stands for the AI in the story. No face. */
  lead: {name: string; is: string; stands_for: string};
  /** the frame a viewer will remember, in one sentence */
  signature_shot?: string;
};

/** a muted, legible default, used only when a v3 board arrives without `art` (never on a real run) */
export const DEFAULT_ART: ArtV3 = {
  world: 'a Texas workplace in daylight',
  palette: {paper: '#efe8d8', ink: '#24211c', accent: '#c8553d', accent2: '#2f6f73', shade: '#5b5a6e',
    sky: '#cfdde3', ground: '#c9b48a'},
  plate: 'tag', type: 'grotesk', light: 'noon', texture: 'paper',
  lead: {name: 'the tool', is: 'the machine in the story', stands_for: 'the AI'},
};

const HEX = /^#[0-9a-fA-F]{6}$/;

/** fills any missing or malformed field from the default, so a half-written art block never crashes a render */
export const artFrom = (raw: unknown): ArtV3 => {
  const a = (raw && typeof raw === 'object' ? raw : {}) as Partial<ArtV3>;
  const p = (a.palette && typeof a.palette === 'object' ? a.palette : {}) as Partial<Palette>;
  const pal = {} as Palette;
  (Object.keys(DEFAULT_ART.palette) as (keyof Palette)[]).forEach((k) => {
    const v = String(p[k] ?? '');
    pal[k] = HEX.test(v) ? v : DEFAULT_ART.palette[k];
  });
  const pick = <T extends string>(v: unknown, all: T[], d: T): T => (all as string[]).includes(String(v)) ? v as T : d;
  return {
    world: String(a.world ?? DEFAULT_ART.world),
    palette: pal,
    palette_jobs: a.palette_jobs,
    plate: pick(a.plate, PLATE_STYLES, DEFAULT_ART.plate),
    type: pick(a.type, TYPE_VOICES, DEFAULT_ART.type),
    light: pick(a.light, LIGHTS, DEFAULT_ART.light),
    texture: pick(a.texture, TEXTURES, 'paper'),
    lead: {...DEFAULT_ART.lead, ...(a.lead ?? {})},
    signature_shot: a.signature_shot,
  };
};

/** true on a v3 board. Mirrors scripts/lean.py look_v3. */
export const lookV3 = (board: {look?: string}): boolean => board.look === 'v3';

/**
 * THE V3 CONTEXT. DailyFilmV3 provides it around the stage. Shared drawings (Figure, GlassPanel,
 * ScanBox, HeroDrone, ShelfLift) read it and draw in the film's art direction instead of the v2
 * idiom. Outside a v3 film it is null and every drawing renders exactly as it did.
 */
export const ArtV3Context = createContext<ArtV3 | null>(null);
export const useArtV3 = (): ArtV3 | null => useContext(ArtV3Context);

export const ArtV3Provider: React.FC<{art: ArtV3; children: React.ReactNode}> = ({art, children}) => (
  <ArtV3Context.Provider value={art}>{children}</ArtV3Context.Provider>
);
