import React from 'react';
import {Freeze, Sequence, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {DispatchProps, Scene} from '../Dispatch';
import {CreditsCard, SubtitleTrack} from '../lib/DispatchOverlays';
import {ArtDirectionProvider} from '../lib/artDirection';
import {FONT, wrapToWidth} from '../lib/type';
import {PlaceStage} from '../modern/PlaceStage';
import {RegionStageV2} from '../look/regions';
import {RegionStageV3} from '../look3/RegionV3';
import {SHELF_CLASS, ShelfLight, ShelfStyle} from '../look/ShelfLift';
import type {FilmShot} from '../modern/types';
import {dailyEpisodes} from './registry';
import {ChipV2} from '../look/Chip';
import {WordCaptions, type Word} from '../look/Captions';
import {GradeStage} from '../look/Grade';
import {HookTitle} from '../look/Hook';
import {gradeFor, lookActive} from '../look/tokens';
import {mix as mixHex} from '../look/color';
import {ActingContext, Atmosphere, MotionBlurDefs, beatGrid, hitCamera, hitsFor, sinceBeat, studioOn, whip} from '../look/studio';
import {ArtV3Provider, artFrom, lookV3} from '../look3/art';
import {V3FontFaces} from '../look3/faces';
import {GradeStageV3, TextureV3} from '../look3/Grade3';
import {PlateV3} from '../look3/Plate';
import {HOOK_V3_HOLD, TypeHookV3} from '../look3/TypeHook';
import {CaptionBarV3} from '../look3/CaptionBar';
import {CreditsCardV3} from '../look3/Credits';
import {PaintedShot, paintedPlate, type PaintedShotSpec} from '../look3/Painted';
import {StageFilm, stageShotAt} from '../stage/StageFilm';
import {stageHeadsOver} from '../stage/layout';
import type {StageSpec} from '../stage/StageShot';

/**
 * THE DAILY FILM (November 12th, 2026). The composition the daily routine renders.
 *
 * It takes the timed board `scripts/lean.py time` writes and nothing else: scenes and shots on the
 * narration's measured clock, the captions forced alignment produced, and the credits. It finds the
 * shot on screen, stands it in its county's region (PlaceStage), hands it to the day's episode, and
 * draws captions over it and the credits card after it.
 *
 * It asks for no receipts, hashes or review evidence. A board that names an episode the registry
 * lacks, or a region with no plate, throws with the fix in the message, because a film that renders
 * the wrong thing silently is worse than one that stops and says why.
 */
type DailyBoard = DispatchProps & {episode?: string; shots?: FilmShot[]; wall_views?: string[];
  look?: string; tone?: string; hook?: string; words?: Word[]; motion?: string; beats?: number[]; art?: unknown; ask?: string};

/** A diagram or a document is not in a room. A view the board lists in `wall_views` gets plain
 * paper behind it instead of the region, so no skyline runs through thin lines and small labels. */
const WALL = 'linear-gradient(160deg, #efe8d8 0%, #ddd3bd 100%)';

const storyEnd = (scenes: Scene[]) => scenes.reduce((m, s) => Math.max(m, s.start_s + s.duration_s), 0);

export const dailyEpisodeId = (board: DailyBoard): string =>
  String(board.episode ?? board.film_direction?.episode ?? '');

export const dailyShots = (board: DailyBoard): FilmShot[] =>
  ((board.shots ?? board.film_direction?.shots ?? []) as FilmShot[]);

/**
 * THE LABEL CHIP. The sibling Alaska film puts a boxed label on nearly every beat: the number, the
 * name, the date the narration just said. A muted viewer reads the story off them. The first Texas
 * daily film had none. A board event that carries `label` gets one here, so every film has the
 * layer and every chip looks the same: it pops in on the event and holds until the next labelled
 * event or the end of its scene.
 */
type LabelledEvent = {id?: string; at_s: number; duration_s?: number; label?: string};
const CHIP_Y = 268, CHIP_MAX_W = 780, CHIP_SIZE = 40;

const LabelChip: React.FC<{scene: Scene; time: number; fps: number}> = ({scene, time, fps}) => {
  const events = ((scene.visual_events ?? []) as LabelledEvent[]).filter((e) => (e.label ?? '').trim());
  const local = time - scene.start_s;
  const live = events.filter((e) => e.at_s <= local);
  if (!live.length) return null;
  const event = live[live.length - 1];
  const text = String(event.label).trim().toUpperCase();
  const lines = wrapToWidth(text, (CHIP_MAX_W - 56) * 0.72, CHIP_SIZE, true).slice(0, 2)   // mono runs wide;
  const pop = spring({frame: Math.round((local - event.at_s) * fps), fps, config: {damping: 11, stiffness: 170}});
  const height = 26 + lines.length * (CHIP_SIZE + 8);
  return (
    <div style={{position: 'absolute', left: 64, top: CHIP_Y, transformOrigin: '0 50%',
      transform: `scale(${0.6 + 0.4 * pop}) rotate(${(1 - pop) * -4 - 1}deg)`, opacity: Math.min(1, pop * 1.6),
      background: '#f4ecd8', border: '5px solid #1d1a17', borderRadius: 8, boxShadow: '7px 8px 0 rgba(20,16,12,.55)',
      padding: '10px 26px 12px', maxWidth: CHIP_MAX_W, height}}>
      {lines.map((line, i) => (
        <div key={i} style={{fontFamily: FONT.mono, fontWeight: 700, fontSize: CHIP_SIZE, letterSpacing: 2,
          lineHeight: `${CHIP_SIZE + 8}px`, color: '#1d1a17', whiteSpace: 'pre'}}>{line}</div>
      ))}
    </div>
  );
};

/** No frame is ever a held slide. Every shot gets a slow push, the picture and its place together. */
const PUSH = 0.055;
const pushScale = (shot: FilmShot, time: number) => {
  const u = Math.min(1, Math.max(0, (time - shot.start_s) / Math.max(0.5, shot.duration_s)));
  return 1 + PUSH * (u * u * (3 - 2 * u));
};

/**
 * LOOK V2 CAMERA (November 13th, 2026). A stronger push, a slow drift so no frame is ever locked
 * off, and a cut that lands: the new shot punches in from 6% over and settles in a quarter second,
 * with a brief lift of light. Every value comes from the board clock.
 */
const v2Camera = (shot: FilmShot, shots: FilmShot[], time: number) => {
  const u = Math.min(1, Math.max(0, (time - shot.start_s) / Math.max(0.5, shot.duration_s)));
  const index = shots.indexOf(shot);
  const since = time - shot.start_s;
  const punch = index > 0 ? Math.max(0, 1 - since / 0.28) : 0;
  const ease = punch * punch;
  const dir = index % 2 ? 1 : -1;
  return {
    scale: 1 + 0.085 * (u * u * (3 - 2 * u)) + 0.06 * ease,
    x: dir * (14 * Math.sin(time * 0.55 + index) + 22 * (u - 0.5)),
    y: 9 * Math.sin(time * 0.41 + index * 1.7),
    rot: 0.35 * Math.sin(time * 0.33 + index),
    flash: index > 0 ? Math.max(0, 1 - since / 0.14) * 0.22 : 0,
    blur: ease * 5,
  };
};

/**
 * THE OPENING DRIVE (December 1st, 2026). Measured on the fifteen studio films of November 14th to
 * 29th: how much the PICTURE moves in seconds 1 to 3 (hook and caption rows masked out) tracked how
 * many TikTok viewers were still there at second 3 (r = 0.57). The three stillest openings (Mars,
 * the refinery gauge, the dispatch console) held 31 to 35 percent. The strongest (the trash truck,
 * the server walking out) kept moving through the whole window and held 53 to 59 percent.
 *
 * So the first shot never holds still while the hook is up: the camera travels in and across it
 * for the first OPEN_S seconds (a push in, with a sideways sway out and back), then hands the shot
 * back to its own push. Only the first shot, and only with the studio on. Every value comes from the clock.
 */
export const OPEN_S = 3.4;
export const openingDrive = (index: number, time: number) => {
  if (index !== 0) return {scale: 0, x: 0, y: 0};
  const u = Math.min(1, Math.max(0, time / OPEN_S));
  const e = 0.5 - 0.5 * Math.cos(Math.PI * u);
  // In and across, then back across: the sideways travel returns to centre by OPEN_S, so a cast
  // member standing near either edge is never pushed out of frame (the shot has no subject position).
  return {scale: 0.15 * e, x: 52 * Math.sin(Math.PI * u), y: 10 * e};
};

export const DailyFilm: React.FC<DispatchProps> = (props) => {
  if (lookV3(props as DailyBoard)) return <V3FontFaces><DailyFilmV3 {...props} /></V3FontFaces>;
  if (lookActive(props as DailyBoard)) return <DailyFilmV2 {...props} />;
  return <DailyFilmV1 {...props} />;
};

const DailyFilmV1: React.FC<DispatchProps> = (props) => {
  const board = props as DailyBoard;
  const {fps} = useVideoConfig(), frame = useCurrentFrame(), time = frame / fps;
  const scenes = board.scenes ?? [];
  const endFrame = Math.ceil(storyEnd(scenes) * fps - 1e-6);
  const creditFrames = (board.credits ?? '').trim() ? Math.ceil((board.credits_s ?? 5) * fps) : 0;
  if (frame >= endFrame) {
    return (
      <Sequence from={endFrame} durationInFrames={Math.max(1, creditFrames)}>
        <CreditsCard text={board.credits ?? ''} />
      </Sequence>
    );
  }
  const id = dailyEpisodeId(board);
  const Episode = dailyEpisodes[id];
  if (!Episode) {
    throw new Error(`Daily episode "${id}" is not registered. Add its import and one line to ` +
      'video-engine/src/daily/registry.tsx.');
  }
  const shots = dailyShots(board);
  if (!shots.length) throw new Error('The daily board has no shots. Run scripts/lean.py time.');
  // The shot on screen is the last one that has started. No frame is ever uncovered.
  const started = shots.filter((s) => Math.round(s.start_s * fps) <= frame);
  const shot = started.length ? started[started.length - 1] : shots[0];
  const scene = scenes.find((s) => s.id === shot.scene_id) ??
    scenes.find((s) => time >= s.start_s && time < s.start_s + s.duration_s) ?? scenes[0];
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: '#0b0d14'}}>
      <div style={{position: 'absolute', inset: 0, transformOrigin: '50% 42%',
        transform: `scale(${pushScale(shot, time)})`}}>
      <ArtDirectionProvider profile={board.art_direction as never} scenes={scenes as never}>
        {(board.wall_views ?? []).includes(shot.view) ? (
          <div style={{position: 'absolute', inset: 0, background: WALL}}>
            <Episode board={board} scene={scene} shot={shot} time_s={time}
              shot_s={time - shot.start_s} variant="a" />
          </div>
        ) : (
          <PlaceStage board={board} scene={scene} shot={shot} time_s={time}>
            <Episode board={board} scene={scene} shot={shot} time_s={time}
              shot_s={time - shot.start_s} variant="a" />
          </PlaceStage>
        )}
      </ArtDirectionProvider>
      </div>
      <LabelChip scene={scene} time={time} fps={fps} />
      <SubtitleTrack cues={board.captions ?? []} fps={fps} />
    </div>
  );
};

/**
 * THE DAILY FILM, LOOK V2. The same contract as V1 (same board, same episodes, same region stage),
 * with the grade, the v2 chip, word captions, the on-screen hook and the v2 camera around it.
 * knowledge/craft/LOOK_V2.md is the account.
 */
/**
 * THE LOOP. Short-form players loop, and a film whose last frame is its first gets watched twice
 * without a seam. Over the credits' last LOOP_S the first frame of the film fades up over the card,
 * so the final frame IS frame zero. The credits keep everything before that.
 */
const LOOP_S = 0.6;

const DailyFilmV2: React.FC<DispatchProps> = (props) => {
  const board = props as DailyBoard;
  const {fps} = useVideoConfig(), frame = useCurrentFrame(), time = frame / fps;
  const grade = gradeFor(board.tone);
  const scenes = board.scenes ?? [];
  const endFrame = Math.ceil(storyEnd(scenes) * fps - 1e-6);
  const creditFrames = (board.credits ?? '').trim() ? Math.ceil((board.credits_s ?? 5) * fps) : 0;
  if (frame >= endFrame) {
    const last = endFrame + Math.max(1, creditFrames) - 1;
    const loopFrames = Math.round(LOOP_S * fps);
    const u = studioOn(board) && creditFrames > loopFrames * 2
      ? Math.min(1, Math.max(0, (frame - (last - loopFrames)) / loopFrames)) : 0;
    return (
      <>
        <Sequence from={endFrame} durationInFrames={Math.max(1, creditFrames)}>
          <CreditsCard text={board.credits ?? ''} />
        </Sequence>
        {u > 0 && (
          <div style={{position: 'absolute', inset: 0, opacity: u * u * (3 - 2 * u)}}>
            <Freeze frame={0}><DailyFilmV2 {...props} /></Freeze>
          </div>
        )}
      </>
    );
  }
  const id = dailyEpisodeId(board);
  const Episode = dailyEpisodes[id];
  if (!Episode) {
    throw new Error(`Daily episode "${id}" is not registered. Add its import and one line to ` +
      'video-engine/src/daily/registry.tsx.');
  }
  const shots = dailyShots(board);
  if (!shots.length) throw new Error('The daily board has no shots. Run scripts/lean.py time.');
  const started = shots.filter((s) => Math.round(s.start_s * fps) <= frame);
  const shot = started.length ? started[started.length - 1] : shots[0];
  const scene = scenes.find((s) => s.id === shot.scene_id) ??
    scenes.find((s) => time >= s.start_s && time < s.start_s + s.duration_s) ?? scenes[0];
  const cam = v2Camera(shot, shots, time);
  const wall = (board.wall_views ?? []).includes(shot.view);
  // THE MOTION STUDIO (look/studio.tsx): hits, whip cuts, beat pulse and depth. `motion: 'off'` skips it.
  const studio = studioOn(board);
  const beats = studio ? beatGrid(board) : [];
  const hits = studio ? hitsFor(board) : [];
  const hit = studio ? hitCamera(time, fps, hits) : {scale: 0, x: 0, y: 0, rot: 0, glow: 0};
  const acting = studio ? {time, beats, hits} : null;
  const sw = studio ? whip(time, shots.map((s) => Math.round(s.start_s * fps) / fps)) : {x: 0, blur: 0, scale: 0};
  const pulse = studio ? Math.exp(-sinceBeat(time, beats) / 0.18) : 0;
  const drive = studio ? openingDrive(shots.indexOf(shot), time) : {scale: 0, x: 0, y: 0};
  const camX = cam.x + hit.x + sw.x + drive.x, camY = cam.y + hit.y + drive.y;
  const camScale = (studio ? 1 + (cam.scale - 1) * 0.8 : cam.scale) + hit.scale + sw.scale + drive.scale;
  const blurId = `studio-mb-${frame}`;
  const camFilter = studio
    ? (sw.blur > 0.5 ? `url(#${blurId})` : undefined)
    : (cam.blur > 0.2 ? `blur(${cam.blur.toFixed(2)}px)` : undefined);
  return (
    <div className={SHELF_CLASS} style={{position: 'absolute', inset: 0, overflow: 'hidden', background: '#0b0d14'}}>
      <ShelfStyle />
      <GradeStage grade={grade} frame={frame}>
        {studio && sw.blur > 0.5 && <MotionBlurDefs id={blurId} blur={sw.blur} />}
        <div style={{position: 'absolute', inset: -40, transformOrigin: '50% 44%',
          transform: `translate(${camX}px, ${camY}px) scale(${camScale}) rotate(${cam.rot + hit.rot}deg)`,
          filter: camFilter}}>
          <div style={{position: 'absolute', left: 40, top: 40, width: 1080, height: 1920}}>
            <ActingContext.Provider value={acting}>
            <ArtDirectionProvider profile={board.art_direction as never} scenes={scenes as never}>
              {wall ? (
                <div style={{position: 'absolute', inset: 0, background: WALL_V2}}>
                  <ShelfLight region={(scene as {region?: string}).region}>
                    <Episode board={board} scene={scene} shot={shot} time_s={time}
                      shot_s={time - shot.start_s} variant="a" />
                  </ShelfLight>
                </div>
              ) : (
                <PlaceStage board={board} scene={scene} shot={shot} time_s={time}>
                  <RegionStageV2 frame={frame} shot_s={time - shot.start_s} scene_s={time - scene.start_s} />
                  <ShelfLight region={(scene as {region?: string}).region}>
                    <Episode board={board} scene={scene} shot={shot} time_s={time}
                      shot_s={time - shot.start_s} variant="a" />
                  </ShelfLight>
                </PlaceStage>
              )}
            </ArtDirectionProvider>
            </ActingContext.Provider>
          </div>
        </div>
        {studio && <Atmosphere frame={frame} fps={fps} camX={camX} camY={camY} tint={grade.key}
          beatPulse={pulse} hitGlow={hit.glow} wall={wall} />}
      </GradeStage>
      {!studio && cam.flash > 0 && <div style={{position: 'absolute', inset: 0, background: '#fff', opacity: cam.flash,
        mixBlendMode: 'screen'}} />}
      <ChipV2 scene={scene} time={time} fps={fps} grade={grade} beats={studio ? beats : undefined} />
      <HookTitle text={String(board.hook ?? '')} time={time} fps={fps} grade={grade}
        beats={studio ? beats : undefined} />
      <WordCaptions cues={board.captions ?? []} words={board.words ?? []} grade={grade} />
    </div>
  );
};

/**
 * THE DAILY FILM, LOOK V3 (December 2nd, 2026). The v2 film's machinery (same board, episodes,
 * region stage, camera, whip cuts and acting), with the frame chrome taken from the board's own art
 * direction (`board.art`, look3/art.tsx), so two days never look alike:
 *  - ArtV3Provider is outermost, so Figure, the Kit pieces and the shelf ink all draw in the film's art
 *  - GradeStageV3: a restrained grade from the palette and the light, and the film's texture
 *  - PlateV3, TypeHookV3, CaptionBarV3 and CreditsCardV3 in place of the v2 chip, hook, captions, card
 *  - no Atmosphere (no bokeh, dust, shafts or beat pulse), hits at half strength, no white cut flash
 *  - wall views on the film's own paper with a faint fibre, not the v2 lavender gradient
 * The loop into frame zero works as in v2.
 */
const HIT_V3 = 0.5;

const DailyFilmV3: React.FC<DispatchProps> = (props) => {
  const board = props as DailyBoard;
  const art = React.useMemo(() => artFrom(board.art), [board.art]);
  const {fps} = useVideoConfig(), frame = useCurrentFrame(), time = frame / fps;
  const scenes = board.scenes ?? [];
  const endFrame = Math.ceil(storyEnd(scenes) * fps - 1e-6);
  const creditFrames = (board.credits ?? '').trim() ? Math.ceil((board.credits_s ?? 5) * fps) : 0;
  if (frame >= endFrame) {
    const last = endFrame + Math.max(1, creditFrames) - 1;
    const loopFrames = Math.round(LOOP_S * fps);
    const u = studioOn(board) && creditFrames > loopFrames * 2
      ? Math.min(1, Math.max(0, (frame - (last - loopFrames)) / loopFrames)) : 0;
    return (
      <ArtV3Provider art={art}>
        <Sequence from={endFrame} durationInFrames={Math.max(1, creditFrames)}>
          <CreditsCardV3 text={board.credits ?? ''} art={art} ask={board.ask} />
        </Sequence>
        {u > 0 && (
          <div style={{position: 'absolute', inset: 0, opacity: u * u * (3 - 2 * u)}}>
            <Freeze frame={0}><DailyFilmV3 {...props} /></Freeze>
          </div>
        )}
      </ArtV3Provider>
    );
  }
  const id = dailyEpisodeId(board);
  const Episode = dailyEpisodes[id];
  if (!Episode) {
    throw new Error(`Daily episode "${id}" is not registered. Add its import and one line to ` +
      'video-engine/src/daily/registry.tsx.');
  }
  const shots = dailyShots(board);
  if (!shots.length) throw new Error('The daily board has no shots. Run scripts/lean.py time.');
  const started = shots.filter((s) => Math.round(s.start_s * fps) <= frame);
  const shot = started.length ? started[started.length - 1] : shots[0];
  const scene = scenes.find((s) => s.id === shot.scene_id) ??
    scenes.find((s) => time >= s.start_s && time < s.start_s + s.duration_s) ?? scenes[0];
  // THE STAGE (video-engine/src/stage, December 9th, 2026): a shot that carries `stage` is acted by
  // rigged puppets on a painted set, shot by its own lens. Its camera, its cuts and its moves are the
  // stage's, so the film's flat slide, hit, whip and opening drive stay off it.
  const staged = (shot as {stage?: StageSpec}).stage;
  const stageShots = shots.map((s) => (s as {stage?: StageSpec}).stage).filter((s): s is StageSpec => !!s);
  const cam0 = v2Camera(shot, shots, time);
  const cam = staged ? {...cam0, x: 0, y: 0, scale: 1, rot: 0, blur: 0} : cam0;
  const wall = (board.wall_views ?? []).includes(shot.view);
  const studio = studioOn(board) && !staged;
  const beats = studioOn(board) ? beatGrid(board) : [];
  // the hits still land, at half strength: the frame answers a beat without shaking the reader off it
  const hits = studio ? hitsFor(board).map((h) => ({...h, strength: h.strength * HIT_V3})) : [];
  const hit = studio ? hitCamera(time, fps, hits) : {scale: 0, x: 0, y: 0, rot: 0, glow: 0};
  const acting = studio ? {time, beats, hits} : null;
  const sw = studio ? whip(time, shots.map((s) => Math.round(s.start_s * fps) / fps)) : {x: 0, blur: 0, scale: 0};
  const drive = studio ? openingDrive(shots.indexOf(shot), time) : {scale: 0, x: 0, y: 0};
  const camX = cam.x + hit.x + sw.x + drive.x, camY = cam.y + hit.y + drive.y;
  const camScale = (studio ? 1 + (cam.scale - 1) * 0.8 : cam.scale) + hit.scale + sw.scale + drive.scale;
  const blurId = `studio-mb-${frame}`;
  const camFilter = studio
    ? (sw.blur > 0.5 ? `url(#${blurId})` : undefined)
    : (cam.blur > 0.2 ? `blur(${cam.blur.toFixed(2)}px)` : undefined);
  // the label goes beside the heads this stage shot shows, never over a face or hair (stage/layout.ts)
  const stageVoice = {env: (board as {stage_env?: number[]}).stage_env, accents: (board as {stage_accents?: number[]}).stage_accents};
  const stageHeadsNow = staged && stageShots.length
    ? stageHeadsOver(stageShots[stageShotAt(stageShots, time)], (board.words ?? []) as never, stageVoice)
    : undefined;
  // and where it could stand in the scene's other shots, so a close with no room beside the head can hold it
  const plateElsewhere = staged
    ? shots.filter((s) => s !== shot && s.scene_id === scene.id).map((s) => {
      const st = (s as {stage?: StageSpec}).stage;
      return {end: s.start_s + s.duration_s, heads: st ? stageHeadsOver(st, (board.words ?? []) as never, stageVoice) : []};
    })
    : undefined;
  const hook = String(board.hook ?? '');
  const wallBg = `linear-gradient(170deg, ${art.palette.paper} 0%, ${mixHex(art.palette.paper, art.palette.shade, 0.1)} 100%)`;
  return (
    <ArtV3Provider art={art}>
    <div className={SHELF_CLASS} style={{position: 'absolute', inset: 0, overflow: 'hidden', background: art.palette.ink}}>
      <ShelfStyle />
      <GradeStageV3 art={art} frame={frame}>
        {studio && sw.blur > 0.5 && <MotionBlurDefs id={blurId} blur={sw.blur} />}
        <div style={{position: 'absolute', inset: -40, transformOrigin: '50% 44%',
          transform: `translate(${camX}px, ${camY}px) scale(${camScale}) rotate(${cam.rot + hit.rot}deg)`,
          filter: camFilter}}>
          <div style={{position: 'absolute', left: 40, top: 40, width: 1080, height: 1920}}>
            <ActingContext.Provider value={acting}>
            <ArtDirectionProvider profile={board.art_direction as never} scenes={scenes as never}>
              {wall ? (
                <div style={{position: 'absolute', inset: 0, background: wallBg}}>
                  <TextureV3 texture="paper" frame={frame} ink={art.palette.ink} strength={0.6} />
                  <ShelfLight region={(scene as {region?: string}).region}>
                    <Episode board={board} scene={scene} shot={shot} time_s={time}
                      shot_s={time - shot.start_s} variant="a" />
                  </ShelfLight>
                </div>
              ) : staged ? (
                <StageFilm shots={stageShots} time_s={time} words={(board.words ?? []) as never}
                  env={(board as {stage_env?: number[]}).stage_env} accents={(board as {stage_accents?: number[]}).stage_accents} />
              ) : paintedPlate(shot) ? (
                // THE PAINTED LOOK (scripts/paint.py, look3/Painted.tsx): the shot's painting stands in for
                // the region and the code drawing. A shot marked `overlay` still draws the episode over it.
                <>
                  <PaintedShot shot={shot as unknown as PaintedShotSpec} shot_s={time - shot.start_s} time_s={time} art={art} />
                  {(shot as {overlay?: boolean}).overlay && (
                    <Episode board={board} scene={scene} shot={shot} time_s={time}
                      shot_s={time - shot.start_s} variant="a" />
                  )}
                </>
              ) : (
                <PlaceStage board={board} scene={scene} shot={shot} time_s={time}>
                  <RegionStageV3 frame={frame} shot_s={time - shot.start_s} scene_s={time - scene.start_s} />
                  <ShelfLight region={(scene as {region?: string}).region}>
                    <Episode board={board} scene={scene} shot={shot} time_s={time}
                      shot_s={time - shot.start_s} variant="a" />
                  </ShelfLight>
                </PlaceStage>
              )}
            </ArtDirectionProvider>
            </ActingContext.Provider>
          </div>
        </div>
      </GradeStageV3>
      <PlateV3 scene={scene} time={time} fps={fps} beats={studio ? beats : undefined}
        holdUntil={hook.trim() ? HOOK_V3_HOLD + 0.1 : 0} heads={stageHeadsNow} elsewhere={plateElsewhere} />
      <TypeHookV3 text={hook} time={time} fps={fps} />
      <CaptionBarV3 cues={board.captions ?? []} words={board.words ?? []} />
    </div>
    </ArtV3Provider>
  );
};

/** v2 paper: a soft lit gradient with a warm corner, never a flat beige. */
const WALL_V2 = 'radial-gradient(120% 80% at 20% 10%, #ffffff 0%, #f3efe6 45%, #dcd6f0 100%)';

/** The film's length comes from the timed board: the story to its last frame, then the credits. */
export const dailyMetadata = ({props}: {props: Record<string, unknown>}) => {
  const board = props as unknown as DailyBoard;
  const end = storyEnd(board.scenes ?? []);
  if (end <= 0) throw new Error('Daily: the board has no timed scenes, so there is nothing to render.');
  const credits = (board.credits ?? '').trim() ? Math.ceil((board.credits_s ?? 5) * 30) : 0;
  return {durationInFrames: Math.ceil(end * 30 - 1e-6) + credits};
};
