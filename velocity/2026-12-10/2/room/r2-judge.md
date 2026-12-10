# Round 2, film judge. velocity-2026-12-10-2

Judged: scene_plan.json (17:18), scene-01..06.html rigs (17:15/17:16), vo_script.txt, copy.json, claims.json, room r1 notes and r2-director.md, and the rough cut animatic.mp4 (17:09, 40.69 s) with animatic_frames, animatic.json, animatic_fix.json, render.json, the stems and words.json. Motion timing judged from the rigs and the plan against words.json. Picture, captions, sound and length judged from the cut. Rubric is PLAYBOOK.md sections 6 to 8.

Checks run from the repo root.
- `director_room.py timing scene_plan.json --words words.json` returned ok with no problems. Every rig constant equals its accent word minus the scene start (S1 HALF 0.83 to 0.83, S2 COIN 4.39 + 5.77 = 10.16, S3 MODELS 6.20 + 13.18 = 19.38, S4 PCT 3.41 + 20.05 = 23.46, S6 LOOP 5.08 + 34.06 = 39.14).
- `director_room.py check scene_plan.json --script vo_script.txt` returned only ["room", "the plan never went through the room"], which this note answers.
- Measured on the cut: ebur128 gives -14.3 LUFS integrated and -2.8 dBTP true peak. The music stem sits flat near -30 dB, then reads -31.9, -34.2, -39.3 and -46.2 dB in the last four half-second windows. render.json has no effects list, so the cut has zero sound effects. The engine reports 112.2 wpm. The last frame (40.62 s) is not black (mean luma 59.6), but it is the Texan close-up, not the loop shot.

## Hard fails

| Item | Fail? | Evidence |
| --- | --- | --- |
| H1 | no | Frame 0 shows two hands on the STATE OF TEXAS stack under $10 MILLION, with bills already in the air. It reads in a quarter second. |
| H2 | no | Music first sound at 0.02 s. First word "Texas" at 0.21 s. |
| H3 | no | By 3.0 s "Texas lost half its $10 million" is spoken, and the stack has visibly lost its top half under the $10 MILLION tag (frame 3.0). |
| S2 | no | No two AND THEN links in a row. Judgement call: b4 to b5 reads as AND THEN (see Story). |
| P1 | no | Every line has a shot and every shot has a line. Shot coverage runs 0.0 to 40.69 with no gaps. |
| P2 | no | `timing` is clean. The rig peaks sit exactly on their accent words. |
| **P4** | **yes** | Elements on screen that are not in their shot's `props_and_labels` or `characters`. (1) The brass coin press is in frame from 0.0 to 3.95 in s1-a (frames 0, 0.5, 3.0, plus the "press" group in scene-01) but is listed only in s1-b. (2) The YOUR CITY stack is held up and jumps on "$10 million" in s6-b (frame 36.88, scene-06 TEN 4.08), but s6-b lists only "look". (3) The second AI machine is in s3-a (see C1). (4) Every scene's kicker is on screen from the scene start but is listed only in the second shot, and it shows the words of the second sentence 4 to 5.5 s before they are spoken. STATE MONEY is up from 0.0 but spoken at 4.0. NOVEMBER 2025 is up from 5.77 but spoken at 11.52. OPENAI AND ANTHROPIC is up from 13.18 but spoken at 17.0. DECEMBER 4 is up from 20.05 but spoken at 25.33. ABOUT HALF is up from 26.25 but spoken at 31.0. |
| P7 | no | Muted, the headline, kicker and captions make the change and who it hits plain. |
| **C1** | **yes** | ai-model-b is on screen for all of s3-a (13.18 to 16.93). Frames 13.58, 13.99 and 16.53 show both AI MODEL housings, and in scene-03 `tipB` runs from t=0. The plan's s3-a `characters` holds only ai-model, so this appearance has no acts_on_words, verb, objective or obstacle. s3-a's own `what_the_viewer_sees` says "Both machines stand fully inside the frame", which contradicts its character list and the carry "pull back on the same lock to reveal the second machine". |
| C2 | no | Each listed character is the subject of its line or reacts to it. Cast-rule note (not hard): the voice never names a clerk or the Comptroller, so comptroller-clerk is cast on "First buy" alone. |
| C4 | no | Pose swaps at 10.16 ("coin"), 22.17 ("fell") and 37.35 ("you") are each on new information. No timed swaps. |
| M1 | no | Rigs checked. Every position, scale and rotation goes through eo, ei, eio, back or a decaying sine. No plain linear `lerp(seg())` on a moving element. |
| A1 | no | -14.3 LUFS, -2.8 dBTP. |
| A2 | no | Music at 0.02 s with a 0.15 s fade-in (4.5 frames, within 6). |
| A3 | no | Voice to music measures 17.6 dB, over the 15 LU target but nowhere under the 9 LU hard line. |
| A5 | no | The cut has voice and music only. |
| A7 | no | The cut has no effects. Each planned effect's `at_s` equals its visual peak. |
| **A9** | **yes** | The last 2 s are a fade of a sustained section, not the track's real ending. The music stem holds near -30 dB, then falls to -34.2, -39.3 and -46.2 dB from about 39.2 s. The Lyria beat was asked for "about 47 seconds" and cut at 40.69 s with 0.8 s trimmed from the front. The plan's `music.ending` ("the beat's own last bar lands under the loop shot") is false in the cut. |
| T1 | no | Captions are aligned to the voice by whisper (first cue 0.21, last ends 40.69). Each page starts on its first word. Moderate confidence. |
| T2 | no | 66 px, at most 2 lines, about 23 characters at most, every chunk 0.5 s or longer ("in." runs 36.46 to 37.0). |
| **T4** | **yes** | Prop words sit below reel y 1248, in the bottom UI zone: the $91,336 board (about y 1400, frame 8.90), SELL keys, the OPENAI and ANTHROPIC plates (about y 1780, frame 19.07), the $47,804 readout, the STATE OF TEXAS band (about y 1825, frame 0) and HB 815 / UP TO $10M EACH (about y 1850). Text also crosses x 120: "AI MODEL" is clipped at the left edge at 13.58, 13.99 and 16.53, and YOUR CITY is clipped at 39.42. The director logged the y problem as open (r2-director "Open"). The rig reframes may fix the x clipping, but the y problem is untouched. |
| **T5** | **yes** | Prop text is under 48 px. In scene source: SELL 20 px (scene-04 ×3), 22 and 28 px (scene-02, FIRST BUY ticket and COMPTROLLER'S OFFICE), UP TO $10M EACH 28 px, AI MODEL 40 px, YOUR CITY 34 to 36 px, the FIRST BUY dial mark 30 to 32 px. All of it renders at roughly scale 1 in the reel and is visibly tiny in frames 8.90, 21.62 and 34.46. |
| L1 | no | The last line is the payoff question and the cut ends 0.69 s after it, with no outro card and no fade to black in this cut (end_fade 0.0). |
| Detector 1 | no | Every shot names its words and peaks on them (rigs). |
| **Detector 2** | **yes** | Same shot as C1. In s3-a, machine B's only action is hovering over tile 4 with a sine bob (`TY - 40 - 8*sin(t*3.1)`, x wobble `6*sin(t*1.7)`) until "Anthropic" in the next shot. That is idling. |
| Detector 4 | no | The cut's two dead stretches (10.2 to 13.2 and 31.5 to 34.1) are rebuilt in the rigs: the calendar tear plus a ring on "2025" (S2 Y25 6.40), and the bar pop and mark on "first" plus the label on "price" (S5 FIRST 6.27, PRICE 6.79). This passes only if the re-render confirms it. |
| Detector 9 | no | Most links carry cause or contrast (see Story). |
| Open fact flag | no | All 14 claims are confirmed and none is flagged. "Lost half" traces to the Tribune (c14). The on-screen label carries "SOME MATH · NSA, PER AP". |

Hard fails: 6 (P4, C1, A9, T4, T5, detector 2).

## Scored items

### Hook (17 of 20)
- Hook test, 8 of 8. Frames 0, 15, 45 and 90 plus the first 3 s of script. (1) Texas lost half of $10 million of state money. (2) It was taxpayers' money. (3) "How?" (4) Frame 0 has a big object, a number and motion.
- Concrete noun, 3 of 3. "$10 million", "Texas".
- Question answered at the named second, 3 of 3. At 31.61, "half" lands with the bar filling to half against the first price, which closes the chain from "First buy, $91,336". Moderate confidence.
- First visual change by 1.5 s, 3 of 3. Bills are moving from frame 0 and the stack breaks at 0.83.
- Nothing off-hook in the first 3 s, **0 of 3**. The brass coin press stands in frame from 0.0 to 3.95 (frames 0, 0.5, 3.0) with no job until "went into" at 4.8. That makes it a seductive detail in the hook (H7) and also unlisted (P4).

### Story (10 of 15)
- Every link BUT or THEREFORE, **0 of 5**. b4 to b5 is filed as BUT, but "fell another 8.1%. That was December 4. By December 8 a coin was $47,804" is a continuation, which makes it an AND THEN. b2 to b3 is filed as THEREFORE, but the November buy did not cause the NSA finding. It plays as a BUT and is mislabeled.
- Stake line, 3 of 3. "Texas lost half its $10 million" and "A bill would let your city buy in".
- One new fact per sentence, 3 of 3.
- Three metaphors with a reason, 4 of 4. Padlock tiles, vault crack and combination dial, with `why_picked` written out.

### Picture and words (11 of 20)
- Every shot adds beyond its words, **0 of 6**. s2-b shows a NOV 2025 calendar page under "That was November 2025", which is "say robot, show robot" (law 5, P5). The tear adds almost nothing. s4-b's date pin carries no date of its own and leans on the kicker.
- No line over 3 s without a change, 4 of 4. s2-l1 (5.0 s) has digit flips from 7.0 to 9.62 and the stamp at 10.16. s5-l1 has the needle sweep, the landing at 28.72 and then the readout.
- One signal per key word, **0 of 3**. Several signals land at once on "half" at 0.83 (red cut line, stack break, hands clamp, tag jolt, outline brightening, planned tear sfx) and on "weak" at 14.82 (red tile, crack, lock jolt, lens flash, planned click, label 0.22 s later).
- Adjacent pairs carry meaning, 4 of 4. Stack to press (loss to cause), one tile to two machines (scale), red step to red needle (cause), city stack to state stack (the same bet).
- Sound-off test passes with ease, 3 of 3.

### Characters (10 of 15)
- Verb, objective and obstacle on every appearance, **0 of 5**. ai-model-b has no appearance entry in s3-a while it is on screen. comptroller-clerk is cast without the voice naming the role (6.4 casting rule).
- Entrances E1 to E6 that fit, 3 of 3. All are E1 and every character is mid-action.
- Recurring character used only for its job, 3 of 3. No brand recurring character appears, so none is misused.
- Moving holds and one focal motion, 4 of 4. Breath and blink on the clerk, traders and Texan (scenes 02, 04, 06). The s1 multi-signal is scored once, under P6.

### Cuts and motion (11 of 15)
- Shot lengths vary with one named payoff hold, **0 of 4**. Lengths do vary (1.35 to 5.13 s). But the named payoff hold, s6-b `removed_and_why` "about 3.5 s", is really 2.23 s (36.91 to 39.14), the third-shortest shot. R3 is not met and the field is stale.
- At least half the cuts carry something, 4 of 4. 10 of 12 carry a match, an anchor, a hand, the eyes or the loop. 2 are named topic turns.
- At most 1 in 4 shots ambient-only, 4 of 4. Every shot has a subject acting.
- J or L cuts at scene changes, 3 of 3. The voice leads the picture into scenes 3 to 6 by 0.04 to 0.18 s, the voice carries over into scene 2 (5.77 against "Bitcoin" ending at 6.0), and the music is continuous.

### Sound (0 of 10)
- Effects 4 to 8 per 45 s, each with a reason, **0 of 4**. The cut has none (no effects in render.json). The plan lists 13 in 40.7 s (about 14 per 45 s), and 20.67 and 22.17 sit 1.5 s apart.
- Music edits on downbeats and a real ending, **0 of 3**. The ending is a fade (A9).
- Voice pace 160 to 185 wpm with a pause before the payoff, **0 of 3**. The engine reports 112.2 wpm. Gaps run 0.42 s before "Would you" and 0.93 s before "A bill".

### Ending (3 of 5)
- Loops to frame 0, 3 of 3. Judged from the rig, because this is new rig timing: scene-06 loopShot from LOOP 5.08 (39.14) repeats frame 0's cream wall, green floor, two hands, banded stack, dashed outline and $10 MILLION tag, with the band changed to YOUR CITY. This passes only on re-render, because the cut still ends on the face.
- Length within L3, **0 of 2**. 40.69 s against the 20 to 35 s default.

**Total: 62 of 100.** Hook 17, Story 10, Picture and words 11, Characters 10, Cuts and motion 11, Sound 0, Ending 3.

## Verdict

**HOLD.** 6 hard fails and 62 points, against a bar of 0 hard fails and 85 points.

## Exact fixes needed

1. **T4 and T5 (hard).** Move every prop word into the safe area (reel y 240 to 1248, x 120 to 900), which in scene terms means the strip at y about 204 to 335, or above the caption band. That covers the $91,336 board, the $47,804 readout, OPENAI and ANTHROPIC, SELL, HB 815, STATE OF TEXAS and YOUR CITY. Alternatively, raise ART_TOP or scale the art so that these props land above y 1248. Every prop word that stays must be 48 px or more in the reel. Words that can't reach 48 px get cut (SELL, COMPTROLLER'S OFFICE, UP TO $10M EACH, FIRST BUY ticket text). Keep "AI MODEL" and YOUR CITY inside x 120 to 900.
2. **A9 (hard).** End the music on the beat's real last bar. Generate or trim the Lyria beat to about 40.7 s so that its own ending sits in the last 2 s, or cut on a bar line to its true outro. No gain fade on a sustained section. Then make `music.ending` true.
3. **C1 and detector 2 (hard).** In s3-a, either hide machine B until the s3-b pull-back, which is what the carry promises, or list it in s3-a with acts_on_words "AI", a probing verb, an objective and an obstacle, and give it a real probe action instead of the hover. Fix s3-a's `what_the_viewer_sees` to match.
4. **P4 (hard).** Hide the coin press until the s1-b cut, or list it in s1-a. List stack-city (carries "$10 million") in s6-b. Either put each kicker into the first shot's `props_and_labels` with words it actually carries at that moment, or swap the kicker at the in-scene cut so that it never shows a sentence before it is spoken (STATE MONEY, NOVEMBER 2025, OPENAI AND ANTHROPIC, DECEMBER 4, ABOUT HALF).
5. **Scored items to recover after that.**
   - Payoff hold: make s6-b a true hold of about 3 s, or fix the field to name a real hold.
   - One signal per key word: drop the tag jolt on "half" and either the lens flash or the label on "weak".
   - Relabel b2 to b3 as BUT, and make b4 to b5 a real turn, for example by giving the voice "but" or "therefore" logic.
   - Replace the s2-b calendar with an image that adds something, such as the year gap or the buy price beside the date.
   - Put 4 to 8 sound effects with reasons into the render.
   - Voice pace: the engine is at 112 wpm and needs 160 or more.
   - Length: at 40.69 s the film is over L3's 35 s.
6. Re-render the animatic and confirm on the new cut that detector 4 holds on 10.2 to 13.2 and 31.5 to 34.1, and that the loop shot is the last frame.
