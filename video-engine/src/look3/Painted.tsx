import React from 'react';
import {Freeze, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {ArtV3} from './art';
import {rgba} from './paint';

/**
 * THE PAINTED SHOT (December 8th, 2026). scripts/paint.py paints a shot's people and place as one
 * feature-animation still (`shot.plate`), and an animated clip of that still
 * (`shot.clip`, `shot.clip_s`). This draws it on the film's clock: the still with its own camera
 * move, light and air, or the clip with the still under it so no frame is ever empty, frozen on its
 * last frame if the shot outlasts it. Every number, name, label and caption is still drawn by the
 * film over it (PlateV3, CaptionBarV3), never by the painting.
 *
 * knowledge/craft/PAINTED.md is the account. Deterministic: the move comes from the shot id and the
 * clock, nothing else.
 */
export type PaintedShotSpec = {
  id: string; framing?: string; duration_s: number; plate?: string; clip?: string; clip_s?: number;
  focus?: {x?: number; y?: number}; paint_from?: string;
};

export const paintedPlate = (shot: unknown): string => {
  const p = (shot as {plate?: unknown})?.plate;
  return typeof p === 'string' && p.trim() ? p : '';
};

const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295;
};

const ease = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};

/** How the camera moves over a still, by framing. A reused painting (`paint_from`) cuts in tighter on
 * its `focus` (fractions of the frame, default the upper middle where faces sit), so one painting gives
 * a wide and a close without looking like the same frame twice. */
export const paintedMove = (shot: PaintedShotSpec, shot_s: number) => {
  const h = hash(shot.id);
  const dir = h > 0.5 ? 1 : -1;
  const u = ease(shot_s / Math.max(0.5, shot.duration_s));
  const tight = shot.paint_from ? 1.32 : 1;
  const fx = shot.focus?.x ?? 0.5, fy = shot.focus?.y ?? 0.4;
  const base: Record<string, [number, number, number, number]> = {
    // start scale, end scale, x drift px, y drift px
    wide: [1.04, 1.11, 46, -10],
    medium: [1.06, 1.13, 30, -14],
    close: [1.08, 1.16, 16, -18],
    detail: [1.12, 1.2, 10, -8],
    overhead: [1.06, 1.12, 0, 34],
    split: [1.03, 1.07, 18, 0],
  };
  const [s0, s1, dx, dy] = base[shot.framing ?? 'medium'] ?? base.medium;
  // the first eight frames settle from a small overshoot, so every cut lands with weight
  const settle = Math.exp(-shot_s / 0.12) * 0.025;
  const scale = (s0 + (s1 - s0) * u + settle) * tight;
  const x = dir * dx * (u - 0.5) + (0.5 - fx) * 1080 * (tight - 1);
  const y = dy * (u - 0.5) + (0.4 - fy) * 1920 * (tight - 1);
  return {scale, x, y, rot: dir * 0.35 * (u - 0.5)};
};

/** Dust in the light, drifting on the clock. A still that breathes reads as a moment, not a slide. */
export const Air: React.FC<{seed: number; time: number; tint: string}> = ({seed, time, tint}) => {
  const motes = Array.from({length: 26}).map((_, i) => {
    const a = hash(`${seed}-${i}`), b = hash(`${i}-${seed}`);
    const x = (a * 1180 + time * (8 + b * 18)) % 1180 - 50;
    const y = (b * 2000 - time * (14 + a * 22) + 2000) % 2000 - 40;
    const r = 1.4 + a * 3.2;
    const tw = 0.35 + 0.35 * Math.sin(time * (0.9 + b) + i);
    return <circle key={i} cx={x} cy={y} r={r} fill={tint} opacity={0.18 * tw} />;
  });
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920"
      style={{position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'screen'}}>
      {motes}
    </svg>
  );
};

export const PaintedShot: React.FC<{shot: PaintedShotSpec; shot_s: number; time_s: number; art: ArtV3}> = ({
  shot, shot_s, time_s, art,
}) => {
  const {fps} = useVideoConfig();
  const frame = useCurrentFrame();
  const plate = paintedPlate(shot);
  const m = paintedMove(shot, shot_s);
  const clip = typeof shot.clip === 'string' && shot.clip ? shot.clip : '';
  const clipFrames = Math.max(1, Math.floor((shot.clip_s ?? 0) * fps) - 1);
  const shotFrame = Math.max(0, Math.round(shot_s * fps));
  // a clip already moves; the camera over it only breathes, still cut in tight on a reused painting
  const tight = shot.paint_from ? 1.32 : 1;
  const fx = shot.focus?.x ?? 0.5, fy = shot.focus?.y ?? 0.4;
  const cam = clip ? {
    scale: (1.02 + 0.02 * ease(shot_s / Math.max(0.5, shot.duration_s))) * tight,
    x: (0.5 - fx) * 1080 * (tight - 1), y: (0.4 - fy) * 1920 * (tight - 1), rot: 0,
  } : m;
  const sweep = interpolate(shot_s, [0, Math.max(0.6, shot.duration_s)], [-0.25, 1.15], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const warm = art.palette.accent;
  const fill: React.CSSProperties = {position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'};
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: art.palette.ink}}>
      <div style={{position: 'absolute', inset: 0, transformOrigin: '50% 42%',
        transform: `translate(${cam.x.toFixed(2)}px, ${cam.y.toFixed(2)}px) scale(${cam.scale.toFixed(4)}) rotate(${cam.rot.toFixed(3)}deg)`}}>
        {plate && <Img src={staticFile(plate)} style={fill} />}
        {clip && (shotFrame < clipFrames ? (
          <Sequence from={frame - shotFrame} layout="none">
            <OffthreadVideo src={staticFile(clip)} muted style={fill} />
          </Sequence>
        ) : (
          <Freeze frame={clipFrames}>
            <OffthreadVideo src={staticFile(clip)} muted style={fill} />
          </Freeze>
        ))}
      </div>
      {/* a slow sweep of warm light across the frame, and the air in it */}
      <div style={{position: 'absolute', inset: 0, mixBlendMode: 'soft-light', pointerEvents: 'none',
        background: `linear-gradient(115deg, ${rgba(warm, 0)} ${(sweep * 100 - 30).toFixed(1)}%, ${rgba(warm, 0.38)} ${(sweep * 100).toFixed(1)}%, ${rgba(warm, 0)} ${(sweep * 100 + 30).toFixed(1)}%)`}} />
      <Air seed={Math.round(hash(shot.id) * 1000)} time={time_s} tint={rgba(art.palette.paper, 1)} />
    </div>
  );
};
