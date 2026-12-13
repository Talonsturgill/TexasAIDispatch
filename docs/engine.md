# The engine: voice first, then a picture that acts

December 9th, 2026. Owner T, that night: "reverse the order that we're making our videos in", "You're
literally making a fucking slideshow... Our moat is the coding ability. It's the taste", "I just want
it made correctly from the get go", and "build better automation... The automation is what creates
the result." This file is what the engine now encodes, and why. It folds in the study dossier in
`/mnt/project-files/video-playbook/` (PLAYBOOK.md, ENGINE.md, research A to G). The rule ids in
brackets point into PLAYBOOK.md.

## 1. What a good short vertical explainer does

These are the findings the code is built on. Each one names where it lives.

1. **Voice first, picture second** (law 1). The words and their timing are the clock. A picture chosen
   before the line exists is chosen for the topic, not for the words, and that is the first sign of a
   slideshow (detector item 1). So the voice is locked, then the shots are planned line by line against
   the measured words. Code: `lean.py voice`, then `lean.py plan` (`scripts/shot_plan.py`).
2. **Every shot acts out the words under it, at the moment they are spoken** (law 2; Mayer's temporal
   contiguity, the largest effect in his table). A cue lands on a word, not on a fraction of a shot.
   Code: every cue in the plan names its word (`on`); `shot_plan.stage_shots` puts it on that word's
   measured start, and a cut lands 0.12 s before its first word.
3. **Nothing on screen without a job** (law 3). Every shot carries a `purpose`: what it shows that the
   words need. `lean.py check --plan` refuses an empty, thin or word-for-word purpose.
4. **Characters act, they don't appear** (law 4; Hooks: gesturing, reacting characters help, idle ones
   don't). A frame where nobody speaks, gestures, nods, looks or walks on a word, and no prop acts, is
   refused at plan time. A close or medium whose subject does nothing is refused.
5. **Motion inside the frame, not drift over it** (law 8; Ken Burns on "mindless, anxious movement").
   The puppets move their parts; the camera moves only with a reason (a push that lands on the word,
   a truck that follows, a dolly into a reveal). The backstop measures this on the cut (section 4).
6. **The twelve principles that survive on cut-out puppets** (research C and F, Thomas and Johnston):
   anticipation before a gesture, overshoot and follow-through after it, a hold, an eased return;
   slow in and slow out on every move (M1, M2); arcs (M3); moving holds (breathing, blinks every 2.6 to
   4.8 s, saccades) so a still character is never a still picture; eyes lead the head; a nod on the
   stressed word. Code: `video-engine/src/stage/perform.ts`.
7. **Coverage, not new places** (R4: more angles inside one scene raise arousal and memory; unrelated
   jumps hurt it). A scene is shot wide to set the geography, then medium, close, insert, reverse and
   over-the-shoulder. Screen direction holds across cuts (detector item 8, the 180 degree rule): the plan
   check refuses an actor who flips facing or swaps sides between two shots of the same place unless the
   cut goes through a reverse or names `crosses_line`.
8. **Cuts that carry something across** (R5, R6, R7). Cut on the action (the planner puts a cut
   mid-gesture), wipe behind something passing the lens, rack focus out and in, or dip to dark for a jump
   in time. Never a whip blur over an empty frame. Code: `video-engine/src/stage/StageFilm.tsx`.
9. **Shot grammar on a phone**: faces large enough to read an expression (close fills about a quarter
   of the frame height at a third of the way down), look room on the side a face looks to, a two-shot
   that holds both people with air, an insert framed on the screen's text and not the cart.
   Code: `coverage.ts` (`lookFrame`) and `StageShot.tsx`.
10. **What the dossier's own eval taught** (ENGINE.md section 0): the craft in code passes; the gap sits
    upstream, in the story and the plan. So the plan is where the engine is strict, and the render
    check is only a backstop.

## 2. The order of a day's film (from `look.stage_from`, December 10th, 2026)

```
board.json (story, scenes, narration, claims; NO shots)    lean.py check --board
voice: Gemini TTS, soundcheck, forced alignment            lean.py voice  -> vo.wav, words.json, captions.json
shot plan: one row per voice line, shots beside it         lean.py plan   -> out/dispatch/shot_plan.json
                                                           lean.py check --plan
time: the plan's shots on the film's clock, as stage specs lean.py time   -> storyboard.json (shots[].stage)
cut, frames, check (with the acting check), panel, deliver as before
```

A stage board that still carries `shots`, or a shot that names the retired `rig`, is refused. A plan
made before the voice, or for another voice (hashes of vo.wav and words.json), is refused.

## 3. The rig and the stage (`video-engine/src/stage/`)

- **Landmarks** (`landmarks.json`, made by `scripts/rig_landmarks.py` from the painted library, no image
  model): per piece, the 478-point face mesh and the body's joints, the skin colour, the triangles.
- **Puppet** (`puppet.ts`): one WebGL mesh per painted piece. The head turns in 3D about a pivot behind
  the chin, the jaw opens, the arms bend at shoulder and elbow with linear blend skinning, the chest
  breathes, the body leans about the feet. Expressions and mouth shapes are borrowed from the same
  character's other face paintings (talking, smile, surprised, worried), fitted onto this face, graded
  to its light vertex by vertex, and laid over the lips only, with a dark cavity behind an open mouth.
  Eyes look by sliding the eye texture inside the lids.
- **Performance** (`perform.ts`): the mouth from syllables times the voice's loudness, on twos with a
  one-frame lead; blinks, saccades and breathing always; gestures on cues with anticipation, overshoot,
  hold and return; nods on accents; `look:X` and `expr:X` cues. Hand work: `hand-over` (also `give`,
  `pass`, `take`) reaches the arm out and leans into it, `tap` lifts the hand and beats the forearm, and a
  performer who is `holding` a prop carries that forearm up in front of the body.
- **Set** (`set.ts`, `places.json`): each painted place as a box with depth ("tour into the picture"),
  read through a shift lens, so a camera can push, truck, pan, tilt, crane and arc with real parallax.
  Depth of field is drawn in four bands; rack focus moves the plane.
- **Camera** (`camera.ts`): push-in, pull-out, dolly-in/out, truck-left/right, pan, tilt, crane, arc,
  rack, hold, handheld, lock, pan-to. Every move is eased and can land on a word (`land_on`).
- **Coverage** (`coverage.ts`): wide, two, medium, close, insert, ots, reverse. Two, medium and reverse
  frame the acting region (crown to hands) between y 470 and y 1040, so faces, hands and a held prop sit
  above the caption band. An insert fits the prop's words inside that band and x 120 to 900. A wide with
  hand cues or a held prop is taken as a two (or a medium for one person), since a wide can't show hands.
- **Layout** (`layout.ts`): the shot at a moment without paint (look, camera, people, props), so the
  drawing and the render manifest measure the same frame.
- **Props** (`props.ts`): a phone that lights and rings, a monitor cart that types lines on (or rings out
  a video call), a stretcher that rolls, a chart that fills, a map with drawn-on routes, and five kinds
  held in the hand: `paper`, `strip`, `tablet`, `clipboard`, `tool` (tweezers, wrench, screwdriver, pen,
  stylus, probe, scanner). A held prop names `held_by` and sits at that puppet's palm with a painted hand
  on it, so it moves with the arm; `pass_to` and a `pass` cue hand it to someone else. Words on any prop
  are set to read at 52 px or more on the frame, inside the safe area and above the caption band, or
  drawn greeked (soft bars) when they can't be. Each acts on cues.
- **Look** (`look.ts`): matte painted library. No rim light, no sheen on glass, highlights rolled off in
  the shader, background blur and screen glow turned well down.
- **Cutter** (`StageFilm.tsx`): cut, wipe, focus, dip. `DailyFilm.tsx` hands any shot carrying `stage`
  to it, with the film's flat camera, hit, whip and opening drive off.

`look3/Rig.tsx` (whole pictures sliding in and swapping pose at a fixed fraction of the shot) is removed.

## 4. The backstop: `scripts/sound_motion_check.py`

The build side makes the film act; the sound and motion check (owner, December 9th, 2026) only proves
it did, in `lean.py check` and again before any Texas post. On the cut (270 x 480 grey, 10 fps, caption
and chip rows masked) it measures each 32 px block's shift by phase correlation, fits the camera, and
explains every pixel by the best of a few rigid moves (the camera, its own, its neighbours', none). A
pan, zoom, parallax layer or sliding cutout is explained; a mouth, a blink, an arm or typed text is not.
A frame acts when over 3 percent of a block's pixels stay unexplained by more than 14 grey levels in at
least two blocks. The film passes with at least half its frames acting and 70 percent of its shot time
in acting shots. Measured December 9th: the December 8th film (slide rig) acts in 64 percent of frames
but only 51 percent of shot time, and fails with work orders naming eleven dead stretches; the rigged
sample acts in 67 percent of frames and all of its shot time. Its work orders are FIX lines in
`lean.py check`; the run rebuilds those shots the same day.

## 5. What is not settled

- Mouth shapes: two painted shapes (closed, talking) plus a rounded one from the surprised face. Four
  would read better on close-ups (research F 3.1).
- Walks carry the painted walk pose across the floor; there is no walk cycle yet.
- Lyria and sound: foley on actions is still chosen by hand in the board's beats, not from the plan.
- The plates that are outpainted composites (exam-room, taqueria) are poor sets for coverage.
