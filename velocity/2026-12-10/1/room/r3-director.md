# Round 3, film director. velocity-2026-12-10-1

Answers room/r2-judge.md. Narration untouched: vo_script.txt and every copy.json headline and body are exactly as recorded. One kicker changed (kickers are never spoken). Captions, sound effects, the music level and voice pace are engine work, so they are left as they are (T1, T2, A5, A7, sound score).

## T5 contrast (every text 4.5 to 1 or more against its ground)
- scene-03 tg354 and scene-06 tg167 text fill changed from C.accent #D2462A to #A8341C. Red stays on flags, tape, the chunk, the sign-ups and the label edges (T5).
- WELLBORN now fits inside its sign. The text has textLength 172 with spacingAndGlyphs on a 200 px sign, so it spans x 1194 to 1366 inside the sign's 1180 to 1380, at the same 52 px height. Changed in the shared kit in all six scenes, so they stay identical (T5).

| Text | Ground | Ratio |
| --- | --- | --- |
| $354M (s3-a), 167 (s6-a), new #A8341C | cream #F1E8D4 | 5.43 (was 3.71) |
| Every tag and label (TSMC, $405M, OPERATING, BONDS, COLLEGE STATION ISD, GOVERNOR'S OFFICE, $22.6B CHIP PLANT, $759M TO $405M, NOT APPROVING CONSTRUCTION, UNOFFICIAL, 125 SEATS, PER lines), ink #1E1B18 | cream #F1E8D4 | 14.07 |
| STATE, ink | straw tray #CDA85C | 7.63 |
| WELLBORN, cream | oak sign #59683A, now wholly on it | 4.97 |
| Kicker, headline, gold numerals, captions (engine, measured by the judge) | band or caption box | 6.7 to 11.9, 9 or more, 5.49 or more, pass |

## P4, every element in frame and the kicker
- Kicker 5 is now "DECEMBER 7" in copy.json and scene-05.html. "DECEMBER 7 TOWN HALL" showed "town hall" from 26.18, 0.8 s before the voice says it at 27.00. reel_voice.plan_lines speaks headline and body only, so the kicker is never spoken and cannot carry "town hall" early. "TSMC'S TAX BILL" stays: the voice first says "TSMC" at 0.18 s, so the name is not early at 13.53 (P4).
- Kicker carries_words now name the one thing each static kicker carries, using words from that shot's own line, which the check requires. WHO DECIDES? is the hook question: "school tax limit", then "proposed". THE APPLICATION is "applied", then "must agree". TSMC'S TAX BILL is "would pay", then "estimate". WHAT IT DOESN'T DO is "stay on full value", then "isn't approving construction". DECEMBER 7 is the date: "town hall", then "A common line". DECEMBER 10 HEARINGS is the date: "sign-ups", then "first" (P4).
- Added from fresh frames of animatic.mp4. s1-b and s1-c tape-limit, s1-c pasture, s2-b key, s3-a and s3-b ghost outline, s4-a and s4-b desk, s4-b roller, s6-a floor, s6-b fence ("ten bare posts and wire, no flags or tape"). Every timed note now gives this cut's times (P4).
- animatic_frames/ is regenerated from this cut (44 frames from 0.00 to 41.50 plus sheet.jpg). The stale t043.63 is gone.

## Retimed scene_plan.json to words.json and animatic.json
- Scene starts are 0, 8.81, 13.53, 20.66, 26.18 and 33.15, the end is 42.29 and length_s is 42.29. Every line, shot, peak, pose swap, sound at_s and payoff hold is moved to this voice. The payoff hold is s6-b, 39.49 to 42.29 (2.80 s) (P2, L3).
- Where whisper misplaced a word, the onset is read from animatic.voice.wav band energy (10 ms RMS): "$22.6" 5.25 (whisper 5.05), "$354" 15.03 (15.22), "That's" 18.67 (18.08), "20-year" 19.42 (19.23), "speakers" 27.27 (27.47), "right" 30.27 (30.44), "wrong" 31.45 (31.78), "167" 33.32 (33.36).
- Where whisper misheard a word, the take transcript in animatic.mp4.render.json is used. Whisper heard "is an" for "isn't" (24.82), "oppose" for "opposed" and "riding" for "writing". So `timing ... --words words.json` still lists s4-l2, s5-l2 and 86 words against 85, as the judge predicted. room/r3-words-corrected.json is words.json with those three words corrected and the waveform onsets above, each marked with its source. `timing` reports ok on it.
- Rig peaks against accents (reel s): 1.01/1.01, 5.35/5.25, 10.17/10.17, 13.19/13.19, 15.09/15.03, 19.45/19.42, 22.44/22.42, 25.63/25.68, 27.28/27.27, 31.48/31.45, 33.29/33.32, 39.49/39.57. Each is within 0.10 s (P2).
- scene-03: the lift on "$354 million" moved from local 1.93 to 1.56 (15.09), with the ride, ghost and leader moved with it. The "state's" label moved from 5.84 to 5.55 (19.08). The ruler now finishes drawing by 5.92 (19.45, "20-year" 19.42) instead of 6.26, its ticks by 6.04, and the red limit years come in at 6.35. The label and the ruler are now 0.37 s apart (P2, P6).
- scene-04: BONDS lands on "Bond" at 0.22 (20.88, was 0.56), and OPERATING is set from the scene's start. The fill peaks at 1.78 (22.44). The roll-up peaks at 4.97 (25.63, "construction" 25.68) (P2).
- scene-05: the open hand peaks at 4.09 (30.27, "right" by waveform, was 30.19), and the chop and lean finish at 5.30 (31.48, "wrong" 31.45, was 31.66). Both swaps now sit within 2 frames of their words (C4, C5).
- P3: no line runs over 3 s without a change. s3-l1 has changes at 13.88, 15.09, 17.13 and 17.83. s4-l2 has the whip at 23.46, the label at 24.80, the roll at 25.63 and the hand setting the plan aside at 25.71 (P3).

## STATE hidden on "state" (s2-a)
- The envelope is now drawn before the tray and lands at y 282, so it sits in the tray behind the tray's front with its seal above the lip. STATE reads in full from the landing on "state" (10.17). The tilt to the door moved from 1.75 to 2.05 local to 1.95 to 2.20 local (10.76 to 11.01), so STATE holds in frame until 10.76, near the end of the word, and the district tag still lands on "district" at 11.02 (P7, picture adds beyond words).

## "Not approving construction" readable (s4-b)
- The label now lands on "isn't" (local 4.14, 24.80) instead of 5.25, so it shows its first word on that word and reads from 24.80 until the dissolve clears it (about 26.35), about 1.5 s. Ending the scene later is engine timing (P4, P7).
- The empty desk after the roll-up now has an action: the hand slides the rolled plan 150 px aside along the desk from 25.71 to 26.21 (eased), as the judge asked (detector 4).

## Plan-only fixes from the judge
- b4 to b5 is BUT, and the summaries now state the turn. b4: the vote is about taxes, not construction. b5: "BUT most town hall speakers objected to the plant itself" (S2).
- s2-b carry no longer claims a matched TSMC word, which round 2 removed from the envelope. s5-b carry now says the murmur bridge plays only if the engine mixes the ambience.
- The ending and s6-b now say "near frame 0's framing", since the horizon is about 100 px higher and the plant sits slightly right. They no longer claim the same framing (L2).

## Not changed
- R2, the run of three shots near 2.8 s (20.66 to 29.11). This is a scored item, not a hard fail. Breaking the run means moving s4's whip or adding an insert, and that was outside this round's list.
- T1, T2, T3, effects and ambience mix, music level, J and L cuts, and voice pace are engine work.
- Checks. `node --check` passes on every script in all six scenes. `director_room.py check scene_plan.json --script vo_script.txt` lists only "room: the plan never went through the room". `director_room.py timing` on words.json lists s4-l2, s5-l2 and 86 against 85, all whisper mishearings. On room/r3-words-corrected.json it reports ok. Not rendered here, so the cut needs a fresh render to show these rig changes.

## Round 4, after the r3 judge (fix 2 and the scene-03 margin point)
- scene-04 (R2): a hard cut at local 4.34 (reel 25.00) to a closer angle, camAt(1600, 600, 540, 640, 1.3), centred on the roller and hand and held to the scene cut at 26.18 (1.18 s). It is a step in the camera, not a move, so no new linear motion (M1). Every peak is unchanged: BONDS 0.22, fill 1.78, label 4.14 (24.80), roll-up 4.97 (25.63), slide aside 5.05 to 5.55. The label is in screen space, so the punch-in leaves it where it was (P4, P7).
- Shot lengths in 20.66 to 30.66 are now s4-a 2.80, s4-b 1.54, s4-c 1.18 and s5-a 2.93. The longest is 2.48 times the shortest, against R2's 2 times. Needs the re-render to confirm.
- scene_plan.json: s4-b runs 23.46 to 25.00 (1.54 s). Its action is now the sourced label landing on "isn't" (24.80), the trustee grips the roller, and its carry is "Cut on action: the roll". The rustle moves to s4-c. New shot s4-c runs 25.00 to 26.18 (close insert, 1.3x), with the roll-up on "construction" (25.63), the trustee (E1) and props kicker, label, roller, hand, blueprint and desk, each with carries_words, plus camera, carry (the dissolve to the town hall) and sound (P1, P2, P4).
- s4-l2 accent_word_s is 25.45. room/r3-words-corrected.json now starts "construction" at 25.45 (voice stem envelope, per the judge) and ends "approving" there. The roll-up peak at 25.63 is 0.18 s after the onset, on the stressed syllable (P2).
- scene-03: the red top's lift on "$354 million" is now 18 px (was 60, peak about 64 with the overshoot), so its top stays at about Reel y 1249, under the caption box's bottom near 1240, from 15.09 through the ride. The judge asked for 70 to 90 px less, but the whole lift was only about 64 px. Removing that much would sink the red top into the stack, so I took out the 46 px that clears the box. The tags and the leader are unchanged and stay inside the strip (T4).
- Not changed: copy.json, vo_script.txt, any other peak. Checks: node --check is clean on every script in scene-03 and scene-04. `check --script` lists only "room: the plan never went through the room". `timing` on room/r3-words-corrected.json is ok (s4-b 24.82, s4-c 25.45).
