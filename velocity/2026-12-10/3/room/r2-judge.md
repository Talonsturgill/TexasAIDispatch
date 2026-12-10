# Round 2, film judge. velocity-2026-12-10-3

Inputs: scene_plan.json (round 2 timing), vo_script.txt, copy.json, claims.json, scene-01..06.html, room/r1-*.md, r1-director.md, r2-director.md, and animatic.mp4 (sha c54f1900...). That cut was rendered after the round 2 timing pass on the fixed engine. I sampled frames at 0.0, 0.5, 1.5, 2.3 to 2.55, 3.0, 5.3 to 5.5, 9.35 to 9.7, 12.6, 13.6, 14.85 to 15.05, 16.1, 18.7, 20.7, 22.6, 24.4, 25.13, 25.5, 27.1, 28.7, 30.6, 33.14, 33.25, 33.71, 33.8, 34.0 and 34.2, plus animatic_frames/sheet.jpg. Sound was read from the stems with ebur128 and RMS. Captions were read from animatic.mp4.render.json and run through video_gate.caption_timing and caption_cps.

Checks:
- `director_room.py check --script` reports only "the plan never went through the room" (process).
- `director_room.py timing --words words.json` reports 3 problems. All 3 come from whisper spelling. words.json and _src/words_take_spelling.json differ in exactly two tokens: index 6 "A.I." for "AI" and index 19 "worked" for "work". Timestamps are identical. The take transcript and the caption text both read "AI" and "work". Run against the take spelling, timing is ok and all 11 beats land, s1-b (5.40) and s2-a (9.55) included.

## Earlier hard fails and fact flags

| Round 1 item | Now | Evidence |
| --- | --- | --- |
| T4, T5 (A1, A5, A9, NV10) | fixed | Captions run x 121 to 899 with bottom 1240. Labels sit at reel 920 to 1028. Captions are 66 px, key numbers 91 px, the tally 108 px. |
| H3 (A2, NV3) | fixed | "$24" is spoken at 1.85, "billion" at 2.48, and the $24B tag is up by 2.45. |
| P4 (A3, A7, B9, NV4) | fixed in the folder | Every element is listed. Kickers are spoken within 0.1 s of their scene start. Headlines still show their last words early, which is engine (see open items). |
| P2 and detector 1 (B1) | fixed | Timing is ok. In frames, the tag is up at 2.45, the stamp lands at 5.40, the badges settle at about 9.5 and AGAINST is lit at 14.95. |
| C1 and detector 2 (B2, B4) | fixed | Every field is filled, spacex-rep is cast, and the neighbour glances on "workers" and looks on "vote". |
| C2 (B5) | fixed | No resident lip-syncs. Watch: county-member's mouth opens on "against" (scene-03 line 408). |
| C4 (B6) | fixed | No timed pose loops. Only blinks and constant rotor spin repeat. |
| P7 (B3) | fixed | Sound-off reads clean (see P7 below). |
| S2 (NV1, B13) | holds, moderate | b3 to b4 THEREFORE is the soft link. |
| Fact flags 1, 2, 4, 5, 6, 7, 12, 13 | closed | copy_platforms and pin no longer say "wouldn't", "just approved", "voted" or "power plant" as the $24B. "Guaranteed" appears only inside the mayor's quote. |
| Fact flag 3 (site page pending) | OPEN, outside the film | The live item page (stored copy fetched 2026-12-10 11:09 UTC) still says "The commission's vote has not been posted" and "It is pending". This blocks publishing, not the render. |

## Hard fails (yes means it fails)

| Rule | Fail? | Evidence |
| --- | --- | --- |
| H1 | no | Frame 0 is the agreement on the desk under the headline, with a big gold "$24". |
| H2 | no | Music is at -22 dB on the bed in 0.0 to 0.1. The first word is at 0.21. |
| H3 | no | See above. |
| S2 | no (moderate) | The links are THEREFORE, BUT, BUT, THEREFORE, BUT. b3 to b4 ("county refused, therefore SpaceX promises") is the weakest, but there are no two AND THEN links in a row. |
| P1 | no | The plan-only check passes and every line has a shot. |
| P2 | no | Timing is ok against the take spelling, and the rig PEAKs equal word start minus scene start. |
| P4 | no | All elements are listed (headline early words are engine, see open items). |
| P7 | no | Muted, the film reads: $24B tag, stamp on yes, two badges up, CAMERON COUNTY with 3-2 AGAINST, $5B and 100, $556M, the question. |
| C1 | no | No empty field. The sense of the fields is scored below. |
| C2 | no | Every character is the subject of its line or reacting to it. |
| C4 | no | Pose changes are keyed to words. |
| M1 | no | `linear` appears 0 times in all six rigs. Constant motion is rotor drift only. |
| A1 | no | -14.4 LUFS integrated, true peak -2.8 dBTP. |
| A2 | no | fade_in 0.15 s, which is 4.5 frames. |
| A3 | no | Short-term voice minus music while speaking: minimum 12.6 LU (23.7 s), median 16.4, never under 9. |
| A5 | no in the cut | The cut has only voice and music. The engine renders no sound effects (deck_reel and reel_voice have no sfx path). As paper, the plan breaks A5 at s4-a (winch and wind under 17.12 to 19.3) and s4-b (clank 20.0 plus welding 20.05 under "$5"). Fix this before any sfx layer exists. |
| A7 | no | No effects in the cut. Plan at_s values match the rig events: hum 3.41 is the rack ramp start, paper 24.38 is the lift start at deal-0.75, clank 20.00 is the five peak. |
| A9 | no | music_ending is "real" with ending_match 1.0 and gain drop 0. The hit is at 34.56. The tail is cut at about -32 dB on the bed, 1.46 s before the track's natural end at 37.62 (not a fade). |
| T1 | no (engine watch) | Text matches the take word for word ("AI", "work"). The run is 0.21 to 36.16 and caption_timing is clean. Two soft chunk-opening words fall below the gate's -38.5 dB threshold. "It" rises at about 13.6 (whisper 13.50) and its cue opens at 13.76. "at" rises at about 19.33 (whisper 19.33) and its cue opens at 19.54. Both are 5 to 6 frames late. |
| T2 | YES (engine) | The page "jobs." is up 23.19 to 23.62, which is 0.43 s, under the 0.5 s floor. The maximum reading speed is 17.3 cps (page 5), so speed passes, and 2 lines per page passes. The deck_reel pacer (pace_pages) enforces cps only, with no 0.5 s floor. |
| T4 | no | See above. Text boxes run x 120 to 899. |
| T5 | no | 66 px captions, 94 to 96 px headline, label contrast 5.1 to 14:1. |
| L1 | no | The film cuts on the question with no outro. The last word ends at 35.57 and the picture holds the named 2.09 s hold to 36.16. |
| Detector 1 | no | See P2. |
| Detector 2 | no | See C1. |
| Detector 4 | no | s6-b is the named payoff hold, and its rotors and racks keep moving. animatic_fix shows acting to the end. |
| Detector 9 | no | See S2. |
| Open fact flag in the film | no | The voice and on-screen claims c1, c2, c4, c6, c9 and c10 are as sourced. The site page flag is outside the film and is listed above. |

**Hard fails: 1, T2 (engine).** The site page flag is open for publishing.

## Scored items

**Hook, 17 of 20**
- Hook test, all four questions (8 of 8). It is about a tax break for SpaceX's $24B AI campus. The Texan stake is public tax relief for a $24B project. The open question is who approved it, and frame 0's empty approval box sets that up. Frame 0 shows a big gold number. Moderate confidence: the question is only spoken at 4.7 to 5.4.
- Concrete noun in the hook line (3 of 3).
- Question answered at the named second (3 of 3). "work" is at 9.55 and the badges settle at about 9.5.
- First visual change by 1.5 s (0 of 3). The only motion before 2.45 is the engine's opening pull and constant rotor spin. The first new element is the $24B tag at 2.45 and the first cut is at 4.70.
- Nothing off-hook in the first 3 s (3 of 3).

**Story, 8 of 15**
- Every link BUT or THEREFORE (5 of 5). Moderate confidence. b3 to b4 is soft.
- Stake line (3 of 3). SpaceX gets the break, Starbase gets $556M, and the question asks who decides.
- One new fact per sentence (0 of 3). "In return SpaceX promises." and "Starbase's side of the deal." are voiced as fact-less lead-in sentences (S4 preview lines). They come from headlines voiced as their own sentences.
- Key idea chose among three metaphors (0 of 4). The plan and notes record no candidates and no reason (S8).

**Picture and words, 17 of 20**
- Every shot adds beyond its words (6 of 6).
- No line over 3 s without a change (4 of 4). The longest gap is s5-b, 2.55 s, with the camera drifting.
- One signal per key word (0 of 3). Every key word gets the caption's gold word highlight on top of the picture's signal. "$24" is also gold in the headline. At 14.95 "against" is lit in the caption while the board lights AGAINST and the member shakes their head. The highlight is engine.
- Adjacent pairs carry meaning (4 of 4).
- Sound-off passes with ease (3 of 3).

**Characters, 6 of 15**
- Verb, objective and obstacle make sense together (0 of 5). s1-b starbase-commission's obstacle, "The viewer does not yet know whose hand it is.", is not in-world. s5-a city-clerk's obstacle, "The deal runs for decades.", is no obstacle to filing a copy.
- Entrances fit their use (3 of 3). s1-b uses E3 on "yes", the rest E1.
- Recurring character only for its job (3 of 3). None is used, so none is misused.
- Moving holds, one focal motion at a time (0 of 4). In scene-03 (line 407) the county-member's shake starts at PEAK.against - 0.2, before the board lights (opacity at against - 0.05). The reaction runs ahead of its cause, and both peak inside 6 frames, against C11. The mouth bump on "against" (line 408) also reads as mouthing the narrator.

**Cuts and motion, 8 of 15**
- Shot lengths vary, with a named payoff hold (0 of 4). The payoff hold is named. R2 fails in the window 10.98 to 20.98: the shots there are 2.52, 3.41, 2.42 and 4.07 s, so the longest is 1.68 times the shortest, under 2 times.
- At least half of cuts carry something (4 of 4).
- At most 1 in 4 shots ambient-only (4 of 4).
- J or L cuts at scene changes (0 of 3). Each voice line starts 0.02 to 0.10 s after its picture (6.03 against 5.99, 11.0 against 10.98, 17.0 against 16.91, 23.5 against 23.4). No effects are rendered. The five scene changes are 0.5 s engine dissolves.

**Sound, 3 of 10**
- 4 to 8 effects per 45 s, each with a reason (0 of 4). The cut has 0 effects because the engine renders none. The plan lists 16 in 36 s, which is also out of range.
- Music edits on downbeats and a real ending (3 of 3). The ending is real. Low confidence on the downbeat: the join is at 29.43 and grid confidence is only 0.405.
- Voice pace 160 to 185 wpm with a pause before the payoff (0 of 3). The pace is 116 wpm. The 0.93 s pause before the last line is there.

**Ending, 3 of 5**
- Loops to frame 0 (3 of 3). It is the same agreement page in near frame-0 framing.
- Length within L3 (0 of 2). 36.16 s against a 35 s limit.

## Total and verdict

**62 of 100. One hard fail (T2, engine). Verdict: HOLD.**

## Smallest fixes to reach a pass (85 or more and zero hard fails)

Folder fixes, no re-record, worth 20 points (62 to 82):
1. S8, +4. Add to scene_plan.json the three metaphor candidates for the conflict of interest and the reason for the pick: for example (a) work badges lifted at the dais, (b) one person on both sides of a counter, (c) a SpaceX logo on the vote board. Badges win because they act on "work".
2. C1 sense, +5. Change the s1-b obstacle to something in the world, for example "Cameron County would not even hear SpaceX's request." Change the s5-a clerk obstacle, for example "The payments run 25 years before the city sees them all."
3. Moving holds and C11, +4. In scene-03 line 407, start the shake at PEAK.against + 0.2, after the board lights. Drop the mouth bump on "against" in line 408.
4. H8, +3. In scene-01, land a visible change by 1.5 s. For example, the orange power line draws from the turbines into the computer hall on "SpaceX's" at 1.06, with a plan entry for it.
5. R2, +4. In s3-b, cut to a close on the vote board at "against" (14.98). That makes the wide 13.50 to 14.98 (1.48 s) and the close 14.98 to 16.91. The 10.98 to 20.98 window then spreads 4.07 to 1.48. List the new shot in the plan.

Engine fixes needed for the last points and the hard fail:
6. T2 (hard). Enforce a 0.5 s page floor in deck_reel pace_pages. The page "jobs." should merge back so it reads "At least $5 billion and / 100 full-time jobs." (19.54 to 23.62, about 10.5 cps). That also fixes the T3 break between "100" and "jobs". Check whether PR #667 covers the floor. As read, the code enforces cps only.
7. P6, +3 (reaching 85). Turn off the caption's gold word highlight, or the headline's gold numbers, so each key word gets one signal.

Exactly 85 has no margin. Extra points that need a re-record: S4 +3 (merge "In return SpaceX promises at least..." and "Starbase's side of the deal is over $556 million...") and A11 +3 plus L3 +2 (voice at 160 wpm or more puts the film near 27 s).

Before publishing: update the site item page from "pending" to the December 9 approval.

## Notes, not scored
- Engine, open from round 1: headlines are set whole at the scene start, so they show their last words up to about 4 s early. Word-by-word headline reveal would fix it.
- Engine: T1 soft onsets ("It" and "at", 5 to 6 frames late). Within a voiced span, open the cue where the level climbs 20 dB above the dip before it, not at the -38.5 dB threshold.
- Engine, T3: "side of the / deal." splits an article from its noun, and "in 26 / payments" splits a number from its unit.
- The display face's "4" in the headline "$24" is hooked. It reads at 96 px, but the $24B tag and the caption carry the number cleanly.
- cast "neighbour" is named_as "SpaceX workers", but this character is the one without a badge. "Starbase residents" would be accurate, though no line names residents.
- Voice sits 16 to 25 LU over the music, above the 15 LU top of A3. That is not a fail, and the music is thin under the voice.
