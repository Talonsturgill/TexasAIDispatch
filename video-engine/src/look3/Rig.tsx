import React from 'react';
import {Img, interpolate, spring, staticFile, useVideoConfig} from 'remotion';
import type {ArtV3} from './art';
import {rgba} from './paint';
import {Air, paintedMove, type PaintedShotSpec} from './Painted';

/**
 * THE RIG (December 8th, 2026). The owner: "create the library and then use code to make videos from
 * the library ... You can code video." scripts/library.py paints a Texas cast and Texas places once, as
 * a backdrop, a foreground layer and transparent character cutouts. A shot's `rig` (board piece ids,
 * resolved to files and sizes by lean.py time) is drawn here on the film's clock, with no video model:
 *
 *   the backdrop under the shot's camera move,
 *   each person at their own depth, so the camera's drift moves them more than the room (parallax),
 *   entering from a side or rising into frame with a spring and a little overshoot,
 *   breathing, a slow sway, a contact shadow at the feet,
 *   swapping to a second pose or face (`then`, at `then_at` of the shot) with a squash on the cut,
 *   the foreground nearest the lens, moving most: a painted layer if the shot names one, otherwise the
 *   room's own floor enlarged and out of focus,
 *   and the warm light sweep and the air from the painted look over all of it.
 *
 * Deterministic: everything comes from the shot id, the actor's place in the list and the clock.
 */
export type RigPiece = {file: string; w: number; h: number; kind: string};
export type RigActor = RigPiece & {
  x?: number; y?: number; height?: number; flip?: boolean;
  enter?: 'left' | 'right' | 'rise' | 'fade' | 'none'; delay_s?: number;
  then?: RigPiece; then_at?: number;
};
export type RigSpec = {bg?: RigPiece; fg?: RigPiece; actors?: RigActor[]};

export const shotRig = (shot: unknown): RigSpec | null => {
  const r = (shot as {rig?: unknown})?.rig as RigSpec | undefined;
  if (!r || typeof r !== 'object') return null;
  const ok = (p?: RigPiece) => !!p && typeof p.file === 'string' && p.file.length > 0;
  return ok(r.bg) || (r.actors ?? []).some((a) => ok(a)) ? r : null;
};

const W = 1080, H = 1920;

const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295;
};

const Actor: React.FC<{a: RigActor; i: number; n: number; shotId: string; shot_s: number; dur: number;
  cam: {x: number; y: number}; ink: string}> = ({a, i, n, shotId, shot_s, dur, cam, ink}) => {
  const {fps} = useVideoConfig();
  const seed = hash(`${shotId}#${i}`);
  const delay = a.delay_s ?? 0.12 + i * 0.22;
  const t = shot_s - delay;
  const thenAt = (a.then_at ?? 0.55) * dur;
  const swapped = !!a.then && shot_s >= thenAt;
  const piece = swapped && a.then ? a.then : a;
  // a face sits on the bottom edge, a full body stands on the floor; a swap between the two re-seats it
  const face = piece.kind === 'face';
  const sameKind = piece.kind === a.kind;
  const x = a.x ?? (n === 1 ? 0.5 : 0.28 + (0.44 * i) / Math.max(1, n - 1));
  const y = (sameKind ? a.y : undefined) ?? (face ? 1.02 : 0.9);
  const hFrac = (sameKind ? a.height : undefined) ?? (face ? 0.56 : 0.6);
  const ph = hFrac * H;
  const pw = piece.w && piece.h ? (ph * piece.w) / piece.h : ph * 0.45;

  // entrance: a spring with overshoot, the way a cartoon lands
  const sp = spring({frame: Math.max(0, t * fps), fps, config: {damping: 11, stiffness: 120, mass: 0.8}});
  const enter = a.enter ?? (a.kind === 'face' ? 'rise' : i % 2 ? 'right' : 'left');
  const ex = enter === 'left' ? -(x * W + pw) * (1 - sp) : enter === 'right' ? ((1 - x) * W + pw) * (1 - sp) : 0;
  const ey = enter === 'rise' ? ph * 0.35 * (1 - sp) : 0;
  const op = enter === 'fade' ? Math.min(1, Math.max(0, t / 0.35)) : t < 0 ? 0 : 1;
  // life: breath, a slow sway, a squash right on the swap
  const breath = 1 + 0.014 * Math.sin(shot_s * 2.2 + seed * 6.28);
  const sway = 0.7 * Math.sin(shot_s * 1.25 + seed * 9.1);
  const since = shot_s - thenAt;
  const squash = a.then && since > -0.1 && since < 0.3
    ? 1 - 0.06 * Math.sin(Math.PI * Math.min(1, Math.max(0, (since + 0.1) / 0.4))) : 1;
  // depth: people sit nearer the lens than the room, so the camera's drift moves them a little more
  const px = cam.x * 0.35, py = cam.y * 0.35;
  const left = x * W - pw / 2 + ex + px;
  const top = y * H - ph + ey + py;
  return (
    <div style={{position: 'absolute', left, top, width: pw, height: ph, opacity: op}}>
      {!face && (
        <div style={{position: 'absolute', left: '8%', right: '8%', bottom: -ph * 0.018, height: ph * 0.05,
          borderRadius: '50%', background: `radial-gradient(ellipse at center, ${rgba(ink, 0.45)} 0%, ${rgba(ink, 0)} 70%)`,
          transform: `scaleX(${(1.04 - 0.04 * breath).toFixed(3)})`}} />
      )}
      <div style={{position: 'absolute', inset: 0, transformOrigin: '50% 100%',
        transform: `scaleX(${a.flip ? -1 : 1}) rotate(${sway.toFixed(3)}deg) scaleY(${(breath * squash).toFixed(4)}) scaleX(${(2 - squash).toFixed(4)})`}}>
        <Img src={staticFile(piece.file)} style={{width: '100%', height: '100%', objectFit: 'contain',
          objectPosition: '50% 100%', filter: `drop-shadow(0 6px 14px ${rgba(ink, 0.35)})`}} />
      </div>
    </div>
  );
};

export const RigShot: React.FC<{shot: PaintedShotSpec & {rig?: RigSpec}; shot_s: number; time_s: number; art: ArtV3}> = ({
  shot, shot_s, time_s, art,
}) => {
  const rig = shotRig(shot) ?? {};
  const cam = paintedMove(shot, shot_s);
  const dur = Math.max(0.5, shot.duration_s);
  const actors = rig.actors ?? [];
  const sweep = interpolate(shot_s, [0, Math.max(0.6, dur)], [-0.25, 1.15], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const warm = art.palette.accent;
  const fill: React.CSSProperties = {position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'};
  const layer = (k: number): React.CSSProperties => ({position: 'absolute', inset: 0, transformOrigin: '50% 42%',
    transform: `translate(${(cam.x * k).toFixed(2)}px, ${(cam.y * k).toFixed(2)}px) scale(${(1 + (cam.scale - 1) * k).toFixed(4)}) rotate(${(cam.rot * k).toFixed(3)}deg)`});
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: art.palette.ink}}>
      <div style={layer(1)}>{rig.bg && <Img src={staticFile(rig.bg.file)} style={fill} />}</div>
      <div style={layer(1)}>
        {actors.map((a, i) => (
          <Actor key={i} a={a} i={i} n={actors.length} shotId={shot.id} shot_s={shot_s} dur={dur}
            cam={{x: cam.x, y: cam.y}} ink={art.palette.ink} />
        ))}
      </div>
      {rig.fg && <div style={layer(1.8)}><Img src={staticFile(rig.fg.file)} style={{...fill, filter: 'blur(3px)'}} /></div>}
      {!rig.fg && rig.bg && (
        // the near lip, coded: the room's own floor, enlarged and thrown out of focus nearest the lens, so
        // feet sink into soft ground and the camera's drift reads as depth (painted layers failed, Dec 8)
        <div style={{...layer(1.8), maskImage: 'linear-gradient(to bottom, transparent 76%, black 91%)',
          WebkitMaskImage: 'linear-gradient(to bottom, transparent 76%, black 91%)'}}>
          <Img src={staticFile(rig.bg.file)} style={{position: 'absolute', width: W * 1.45, height: H * 1.45,
            left: -(W * 0.45) / 2, bottom: 0, objectFit: 'cover', filter: 'blur(16px) brightness(0.88) saturate(1.1)'}} />
        </div>
      )}
      <div style={{position: 'absolute', inset: 0, mixBlendMode: 'soft-light', pointerEvents: 'none',
        background: `linear-gradient(115deg, ${rgba(warm, 0)} ${(sweep * 100 - 30).toFixed(1)}%, ${rgba(warm, 0.38)} ${(sweep * 100).toFixed(1)}%, ${rgba(warm, 0)} ${(sweep * 100 + 30).toFixed(1)}%)`}} />
      <Air seed={Math.round(hash(shot.id) * 1000)} time={time_s} tint={rgba(art.palette.paper, 1)} />
    </div>
  );
};
