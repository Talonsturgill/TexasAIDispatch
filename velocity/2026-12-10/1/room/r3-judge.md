# Round 3, film judge. velocity-2026-12-10-1

Judged against PLAYBOOK section 8. Inputs: scene_plan.json, vo_script.txt, copy.json, the six scene rigs, room/r2-judge.md, room/r3-director.md, room/r3-words-corrected.json, and the rough cut animatic.mp4 (42.29 s, sha ac0e608f..., rendered 20:18 after the round 3 rig edits of 19:36, with the fixed caption engine). Motion timing and captions are judged from the cut and the rigs together. Frames were pulled fresh from animatic.mp4 at 0, 1.0, 5.4, 8.3, 10.3, 10.9, 13.3, 15.1, 15.5, 17.0, 19.5, 22.5, 24.9, 25.7, 26.1, 27.3, 30.3, 31.5, 34.0 and 39.6 s. Note: animatic_frames/ again holds t043.63.jpg, past this cut's end, so that folder is stale again and was not used.

## Tool output

- `check scene_plan.json --script vo_script.txt`. Not ok, one problem: "room: the plan never went through the room". Process only, not a section 8 hard fail.
- `timing --words words.json`. Not ok: s4-l2 and s5-l2 "the voice does not say the accent word", and 86 words against 85. All three are whisper mishearings ("is an" for "isn't", "oppose" for "opposed", "riding" for "writing"). The take transcript in animatic.mp4.render.json confirms "isn't" and "writing". It also prints "oppose", so the ear check on "opposed" rests on the r2 listen. No fact flag.
- `timing --words room/r3-words-corrected.json`. **ok**, no problems. Beats 0.92, 5.25, 8.08, 10.17, 13.19, 15.03, 19.42, 22.42, 25.68, 27.27, 31.45 (pose swaps 30.27 and 31.45), 33.32, 39.56.
- One correction to the corrected file. By the voice stem's 20 ms envelope, "construction" starts about 25.45 (k closure 25.44, stressed "-STRUC-" 25.70 to 25.84), not 25.68. The roll-up peak at 25.63 is 0.18 s after the word onset and sits on its stressed syllable, so P2 still passes.

## Earlier hard fails, rechecked

| r2 hard fail | Now | Evidence |
| --- | --- | --- |
| P4 | **fixed** | Kicker 5 reads "DECEMBER 7" (frames 27.3, 30.3, 31.5). There's no early "town hall". Every kicker's carries_words names its own line's words. tape-limit is listed in s1-b and s1-c, pasture in s1-c, the fence ("ten bare posts and wire") in s6-b, plus the key, ghost, desk, roller and floor. Each element in the fresh frames is in its shot's list. NOT APPROVING CONSTRUCTION shows from "isn't" (24.80), its own phrase's first word, which r2's fix 5 asked for. |
| T5 | **fixed** | The $354M and 167 tag fill is #A8341C in scene-03 and scene-06, which measures 5.43:1 on #F1E8D4. Frames 15.1, 15.5 and 34.0 show the darker red. WELLBORN now sits wholly on the oak sign (frame 8.3, textLength 172 in a 200 px sign). |
| T1 | **fixed** | Each cue's start against the voice energy onset: 0.21/0.21, 3.87/3.84, 7.55/7.56 ("plant"), 9.02/9.02, 10.74/10.74, 12.98/12.98 ("agree"), 13.74/13.74, 18.67/18.67, 20.88/20.88, 23.66/23.66, 25.47/25.45 ("construction"), 26.39/26.40, 28.41/28.47 ("plant", 2 frames), 29.16/29.14, 31.46/31.45, 33.36/33.32, 37.10/37.10, 39.57/39.57, 41.44/about 41.36 to 41.44 ("first", the f-fricative onset is soft). All are within 2 frames. The text matches the voice word for word, and the last cue ends at 42.29. |
| T2 | **still fails** | Cue "What should the / district get in writing" runs 39 characters in 1.87 s (39.57 to 41.44), which is 20.9 a second against a 20 limit. The engine was not changed for this. Every other cue passes, and the closest is "The district says it / isn't approving" at 36 characters in 1.81 s, 19.9 a second. |

## Hard fails

| Rule | Fail? | Evidence |
| --- | --- | --- |
| H1 | no | Frame 0 shows the pasture, fence, dashed plant, kicker and headline with a gold "10-year" |
| H2 | no | music_first_sound_s 0.0. First word 0.18 (whisper), voice span 0.21 |
| H3 | no | By 3.0 s the voice has said "TSMC wants a 10-year school tax lim-". The headline shows it, and the flags snap from 0.4 |
| S2 | no | THEREFORE, THEREFORE, BUT, BUT, THEREFORE, END. b4 to b5 is now BUT |
| P1 | no | 13 shots cover 12 lines. s4-b ends at 26.18, after its line ends at 26.02 |
| P2 | no | Peaks against onsets are within 0.10 s, except s4-b at 0.18 against the true onset of "construction" |
| P4 | no | See above |
| P7 | no | Muted, the cut shows the stack's red top moving to TSMC's pallet, two locks, BONDS staying full, NOT APPROVING CONSTRUCTION, the speaker's chop, and 167 against 125 SEATS |
| C1, C2, C4 | no | Fields are complete. Pose swaps at 30.27 ("right") and 31.48 ("wrong" 31.45) are within 2 frames. No timed swaps |
| M1 | no | The rig edits use E.io, E.out, seg and popK. No new linear position, scale or rotation |
| A1 | no | -14.3 LUFS integrated, true peak -2.9 dBTP (ffmpeg ebur128) |
| A2 | no | Music from frame 0. fade_in 0.15 s (4.5 frames, the limit is 6) |
| A3 | no | Voice is 21.4 dB over music, so not under 9 (it is over 15, see Sound) |
| A5 | no | Voice and music only. The bed stem is the music with gain changes, with residual under -20 dB except at the duck changes (32.75, 33.0, 42.0). No effects |
| A7 | no | No effects to test |
| A9 | no | music_ending "real", ending_match 1.0, hit at 41.99, end_fade 0.0 |
| T1 | no | See above |
| **T2** | **yes** | "What should the district get in writing" runs 20.9 characters a second |
| T4 | no | Caption band is x 122 to 897 with the bottom at 1240. Kicker y 248, headline x 120, strip tags inside the band |
| T5 | no | Sizes unchanged and passing (captions 66, headline 96, kicker 48, key numbers 92 and 110). Contrast fixed |
| L1 | no | The last line is the question. Voice ends 41.77, cut ends 42.29, no fade or outro |
| Detector 1, 2, 4, 9 | no | Shots land on their words. No idle character. still_share 0.028, dead_shots none. Links are causal |
| Fact flags | none open | Every on-screen figure traces as in r2. "DECEMBER 7" is the town hall date already cleared in round 1 |

**Hard fails: 1 (T2, engine).**

## Scored items

**Hook, 20 of 20.** Hook test 8, concrete noun 3, answered at 13.19 ("agree") 3, first change at 0.4 s 3, nothing off-hook 3.

**Story, 15 of 15.** Every link a real BUT or THEREFORE, 5 (b4 to b5 is now the turn: the district says the vote isn't about construction, BUT speakers objected to the plant). Stake line 3. One new fact per sentence 3. Three metaphors 4.

**Picture and words, 20 of 20.**
- Every shot adds beyond its words, 6. STATE reads in full on "state" (frame 10.3, envelope above the plate). In s4-b the label reads from 24.80 to the dissolve, and the hand slides the rolled plan aside (frames 25.7 and 26.1).
- No line over 3 s without a change, 4.
- One signal per key word, 3. The "state's" label and the ruler finish are 0.37 s apart.
- Adjacent pairs, 4. Sound-off, 3.
- Defect noted, not scored: at 15.1 to 15.5 the lifted red top of the stack and the $354M leader sit partly behind the caption box (box top at y 1038, red top at about y 1080 to 1150 in reel pixels). The key action's peak is half covered.

**Characters, 15 of 15.** Unchanged from r2. The pose swaps are now tighter.

**Cuts and motion, 8 of 15.**
- Shot lengths vary with a named payoff hold, 0 of 4. Still three shots of 2.80 (s4-a 20.66 to 23.46), 2.72 (s4-b 23.46 to 26.18) and 2.93 (s5-a 26.18 to 29.11). In the window 20.66 to 30.66 the longest is 1.08 times the shortest, against R2's 2 times. The payoff hold s6-b (39.49 to 42.29) is named.
- Half of cuts carry, 4. Ambient-only at most 1 in 4, 4.
- J or L cuts, 0 of 3. Picture leads each line by about 0.21 s, with no sound lead or carry (engine).

**Sound, 0 of 10.** No effects or ambience in the mix (0 of 4). bpm null, grid confidence 0.132, so downbeat edits can't be shown, though the ending is real (0 of 3). 116.6 wpm against 160 to 185 (0 of 3).

**Ending, 3 of 5.** Loops to near frame 0's framing, 3. 42.29 s against L3's 20 to 35 s, 0.

**Total: 81 of 100.**

## Verdict: HOLD (1 hard fail, 81 points)

The smallest fixes that reach a pass (zero hard fails and 85 points):

1. **T2 (engine, caption pager). Clears the last hard fail.** Split the last line into two pages at the energy onset of "get": "What should the district" (24 characters) then "get in writing first?" (21 characters). This also removes T3's article split. In general, the pager must re-split any page over 20 characters a second.
2. **R2, worth 4 points, which lifts 81 to 85. Plan and rig only, scene-04.** Break the 2.8 s run with a punch-in inside s4-b. Hard cut at 25.00 (local 4.34) to a closer angle on the hand and roller, about 1.3 times scale and centred on the roll, held to the scene cut at 26.18 (1.18 s). Then s4-b runs 23.46 to 25.00 (1.54 s). Leave the NOT APPROVING CONSTRUCTION label and every existing peak where they are. The roll-up peak at 25.63 and the hand slide from 25.71 to 26.21 land inside the insert. In 20.66 to 30.66 the longest shot (2.93) is then 2.48 times the shortest (1.18). Add shot s4-c to scene_plan.json with its props (roller, hand, desk, label), carries_words, and "cut on action: the roll" as its carry. Re-render and confirm the run is broken.

Both are needed, and they reach exactly 85 with no margin. Margin, in order of cost:
- In scene-03, lift the red top 70 to 90 px less high so it clears the caption box at its 15.09 peak. Not scored.
- J or L cuts, 3 points (engine). Carry the outgoing music swell, or a room tone, across each dissolve, or start the dissolve 4 to 6 frames after the next line's voice onset. The second shifts the rigs' local clocks, so only do it with a matching offset.
- Mix the plan's effects and ambience, 4 points (engine).

Process. Record the room so `check` passes, and regenerate animatic_frames/ from this cut (t043.63 is stale).
