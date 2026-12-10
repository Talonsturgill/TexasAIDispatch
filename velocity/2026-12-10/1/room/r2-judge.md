# Round 2, film judge. velocity-2026-12-10-1

Judged against PLAYBOOK section 8. Inputs: scene_plan.json, vo_script.txt, copy.json, claims.json, scene-01 to 06 html (rigs), room/r1-*.md and r2-director.md, and the rough cut animatic.mp4 (42.29 s, rendered after the round 2 rig changes, voice line 4 retaken). Motion timing is judged from the rigs and the cut together. Word onsets marked "waveform" were read from animatic.voice.wav band energy, because whisper misplaces several. animatic_frames/ is stale (it holds t043.63.jpg, past this cut's 42.29 s end), so all frames below were pulled fresh from animatic.mp4.

## Tool output

`director_room.py check scene_plan.json --script vo_script.txt`. Not ok. The one problem listed is "room: the plan never went through the room".

`director_room.py timing scene_plan.json --words words.json`. Not ok. It lists:
- s3-l2: the plan puts the accent at 19.79 s, the voice at 19.23 s
- s4-l2: the voice does not say the accent word in this line
- s5-l1: the plan puts the accent at 30.03 s, the voice at 27.47 s
- s5-l2: the voice does not say the accent word in this line
- s6-l1: the plan puts the accent at 36.04 s, the voice at 33.36 s
- s6-l2: the plan puts the accent at 42.24 s, the voice at 39.56 s
- the voice speaks 86 words and the plan's lines hold 85

What each one means:
- s5 and s6 are stale plan-global times. The cut's scene starts are now 0, 8.81, 13.53, 20.66, 26.18 and 33.15, and the cut ends at 42.29. The plan still has 28.93 and 35.9, with an end at 45.03. The rigs are scene-local, so in the cut they land. s5 push at 27.28 against "speakers" at 27.27 (waveform). s5 chop at 31.66 against "wrong" at 31.43. s6 count at 33.29 against "167" at 33.32. s6 dive lands at 39.49 against "What" at 39.57.
- s4-l2, s5-l2 and the 86 against 85 come from whisper mishearings: "is an" for "isn't", "oppose" for "opposed", "riding" for "writing". The take transcript in animatic.mp4.render.json reads "isn't approving", "opposed" and "in writing", so the ear check is closed and there is no fact flag. The retake is clean: one read of line 4, voice span 23.66 to 26.02.
- s3-l2. Whisper's 19.23 falls inside "state's" (18.97 to 19.34 by waveform). "20-year" starts at 19.40 by waveform. The rig's ruler draws from 19.43 to 19.79, so the peak runs 0.39 s late. That misses the 0.3 s target but stays under the 0.5 s hard limit.
- s3-l1. "$354" starts between 15.02 and 15.22 (whisper 15.22, waveform ambiguous). The lift peaks at 15.46, so it is 0.24 to 0.44 s late. Not hard.
- s1-l2. Whisper puts "$22.6" at 5.05, but by waveform it starts at 5.24. The rise peaks at 5.35. Fine.

## Hard fails

| Rule | Fail? | Evidence |
| --- | --- | --- |
| H1 | no | Frame 0 shows the finished pasture, the fence, the dashed plant and the headline with "10-year" |
| H2 | no | music_first_sound_s 0.0, fade-in 0.15 s, first word at 0.21 (voice span) |
| H3 | no | By 3.0 s the voice has said "TSMC wants a 10-year school tax lim-". Flags snap from 0.4 s and the headline shows the number |
| S2 | no | Links run THEREFORE, THEREFORE, BUT, BUT, THEREFORE. There are no two AND THENs in a row, but see Story for b4 to b5 |
| P1 | no | 13 shots cover 12 lines. s4-b now ends at 26.18, after "construction." ends at 26.02 |
| P2 | no (in the cut) | Every rig peak is within 0.5 s of its accent onset. The worst are s3-l2 at 0.39 and s3-l1 at up to 0.44. The plan's global fields for s5 and s6 and length_s are stale (see fixes) |
| P4 | **yes** | (1) props_and_labels is incomplete. s1-b leaves out the red cap tape (tape-limit), which is on the posts in the frames at 4.5, 5.4, 6.6 and 7.7 s. s1-c leaves out tape-limit and the pasture (grass and oaks fill the frame at 8.2 s). s6-b leaves out the fence: the last frame shows ten bare posts and wire, and the shot's own SEES text says "the bare fence", but its list has only the kicker, fab-outline and pasture. (2) An early word. Kicker "DECEMBER 7 TOWN HALL" shows "TOWN HALL" from 26.18 s, but "town hall" is spoken at 27.00 s, 0.8 s early. Round 2 claimed the other four kickers showed no early words, and this one does. "TSMC'S TAX BILL" shows "TSMC" 0.2 s before 13.74 (marginal). (3) Kicker carries_words are assigned per shot and do not match the kicker's text. "WHO DECIDES?" carries "TSMC wants" in s1-a, "proposed" in s1-b and "near Wellborn" in s1-c. "DECEMBER 10 HEARINGS" carries "the district" in s6-b. A static kicker carries one thing: the hook question, or the date and place |
| P7 | no | Muted, the headlines plus the chunk moving to TSMC's pallet, the two locks and 167 against 125 SEATS tell what changed and who it affects |
| C1 | no | Every appearance has a line, verb, objective and obstacle. The plan check passes apart from the room |
| C2 | no | The trustee is the subject in s2-b and s4-b and reacts in s2-a. The speakers, queue, audience and sign-ups are each named |
| C4 | no | The speaker's pose swaps land on "right project" (30.19) and "wrong location" (31.66). The rows turn on "opposed" (27.63 to 27.98) and nod on "common" (29.32 against 29.33). No timed swaps |
| M1 | no | Lint of every frame(t): all position, scale and rotation go through E.io, E.out, E.back, seg, popK or sine. The only linear term is the WELLBORN opacity over 0.18 s (5.4 frames, allowed) |
| A1 | no | -14.3 LUFS integrated, true peak -2.8 dBFS (ffmpeg ebur128) |
| A2 | no | Music from frame 0 with a 0.15 s fade-in (4.5 frames). Opening level -30.1 dB |
| A3 | no | Voice sits 21.4 dB over the music, so not under 9. It is above the 15 LU upper limit, though (see Sound) |
| A5 | no | Only voice and music. animatic.bed.wav correlates 1.00 with the music stem, so there are no effects |
| A7 | no | No effects in the cut, so the rule has nothing to test |
| A9 | no | music_ending "real", ending_match 1.0, hit at 41.99, end_fade 0.0 |
| T1 | **yes** (engine) | Text matches the voice word for word, and the first cue starts at 0.20 against the first word at 0.21. But 8 of 19 cues come in 4 to 5 frames before their first word (voice spans): 3.70 against 3.84, 8.88 against 9.02, 13.58 against 13.74, 18.52 against 18.67, 23.52 against 23.66, 26.26 against 26.40, 36.96 against 37.10, 39.44 against 39.57. The rule allows 2 frames |
| T2 | **yes** (engine, marginal) | Cue "What should the / district get in writing" runs 39 characters in 1.92 s, which is 20.3 a second. "The district says it / isn't approving" runs 19.8 |
| T4 | no | Caption box x 122 to 897, bottom at 1240. Kicker at y 248, headline from x 120. Strip tags sit at reel y about 924 to 1036 inside x 160 to 860. WELLBORN and STATE world lettering sit at reel y 930 to 1030 |
| T5 | **yes** | Sizes pass: kicker 48 px (KICK_PX), headline 96, captions 66, tags 48 to 64, key numbers 92 and 110. **Contrast fails.** Red text on the cream tags measures 3.69:1 for "$354M" (s3-a, about 15.2 to 18.9 s, scene-03 wordTag fill C.accent) and 3.65:1 for "167" (s6-a, about 33.1 to 38.7 s, scene-06). Palette #D2462A on #F1E8D4 is 3.71:1, against a 4.5:1 floor. Also, at 8.3 s the last letter of WELLBORN hangs off the green sign onto the straw field, about 1.8:1 there. Passing items: kicker 6.7 to 11.9:1, white headline 9 to 10:1 or more, gold headline numerals 5.49:1 on the grey band and higher on navy, ink on cream tags 14.1:1, WELLBORN cream on oak 4.97:1, captions white or gold on the dark box |
| L1 | no | The last line is the question. Voice ends at 41.77 and the cut ends at 42.29. No fade, no outro |
| Detector 1 | no | Every shot names its words and lands within 0.5 s |
| Detector 2 | no | No idle character |
| Detector 4 | no | still_share 0.03, no dead shots. The s6-b hold has grass sway |
| Detector 9 | no | Not mostly "and then" |
| Fact flags | no open flag | All 12 round 1 flags are closed in the voice and on screen. Every on-screen number traces: $22.6B (Community Impact), $759M to $405M over 20 yrs (state packet, c6 and c22), NOT APPROVING CONSTRUCTION (c17), 167 marked unofficial, 125 SEATS. The ear check is closed by the take transcript. Advisory, not a flag: 42 red figures "bunched at the door" can read as a turnout outcome at a hearing that has not happened. The sources give only sign-ups against seats |

**Hard fails: P4, T5, T1 (engine), T2 (engine).**

## Earlier hard fails, rechecked
- Fixed: H3 stake by 3 s, H2 and A2 music at frame 0, L1 fade to black, P2 freezes in old scenes 3 and 7, P1 shot for "not approving construction", C2 hook subject, C4 cap neighbor (cut), detector 4 holds, caption box over source labels (labels end at y about 1032, box starts at 1038), all fact flags, ear check ("isn't", "opposed", "writing" confirmed).
- Still open: T1 (start lag fixed, now a 4 to 5 frame lead), T6 and detector 13 (headline repeats a 6 or 7 word sentence above the strip tag and the caption, engine, not hard), L3 and A11 (scored below).

## Scored items

**Hook, 20 of 20**
- Hook test, 8 of 8. Q1: TSMC wants a 10-year school tax limit. Q2: a chip maker cutting a local school tax. Q3: who decides (the kicker asks it). Q4: frame 0 shows the number and big type.
- Concrete noun, 3 of 3. TSMC, school tax.
- Answered at the named second, 3 of 3. 13.19 on "agree", where the key lifts.
- First change by 1.5 s, 3 of 3. Flags from 0.40 s.
- Nothing off-hook, 3 of 3.

**Story, 10 of 15**
- Every link a real BUT or THEREFORE, 0 of 5. b4 to b5 is labeled THEREFORE, but "the district isn't approving construction" does not cause "most town hall speakers opposed the plant". It is a topic turn.
- Stake line, 3 of 3. "TSMC would pay $354 million less."
- One new fact per sentence, 3 of 3.
- Three metaphors with a reason, 4 of 4.

**Picture and words, 14 of 20**
- Every shot adds something beyond its words, 0 of 6. In s2-a the envelope covers the STATE plate from 9.9 to 10.9 s, so on "state" (10.17) the tray reads as a bare shelf and the route to the state is not shown. In s4-b, after the roll-up the frame is an empty desk and a roller (25.4 to 26.2). The NOT APPROVING CONSTRUCTION label is readable only about 25.7 to 26.2 before the dissolve, about 0.5 s for 7 words.
- No line over 3 s without a change, 4 of 4.
- One signal per key word, 3 of 3. The s3-l2 label peaks at 19.37 and the ruler peaks at 19.61 to 19.79, more than 6 frames apart.
- Adjacent pairs carry meaning, 4 of 4.
- Sound-off with ease, 3 of 3.

**Characters, 15 of 15**
- Verb, objective and obstacle cohere, 5 of 5.
- Entrances fit, 3 of 3. E1 throughout. The sign-ups' E4 fits an arrival.
- Recurring character, 3 of 3. None misused.
- Moving holds and one focal motion, 4 of 4. Breath and blink on the speaker and the queue. No peaks within 6 frames.

**Cuts and motion, 8 of 15**
- Shot lengths vary with a named payoff hold, 0 of 4. s4-a 2.80, s4-b 2.72 and s5-a 2.93 (20.66 to 29.11) are a cut every 2.8 s (R2, detector 11). The payoff hold s6-b is named, 39.49 to 42.29.
- Half of cuts carry something, 4 of 4. Caveats in the plan: s2-b's "matched word TSMC on the envelope" is false, because round 2 removed the envelope's lettering. s5-b's "murmur sound bridge" is false, because the cut has no ambience.
- Ambient-only at most 1 in 4, 4 of 4.
- J or L cuts, 0 of 3. Each scene's picture comes in about 0.21 s before its voice line (8.81 against 9.02, 13.53 against 13.74, 20.66 against 20.88, 26.18 against 26.40, 33.15 against 33.36), with no sound lead or carry.

**Sound, 0 of 10**
- Effects 4 to 8 with reasons, 0 of 4. The plan lists 7 effects and an ambience, but the cut has none (the bed stem is the unducked music, correlation 1.00).
- Downbeat edits and a real ending, 0 of 3. The real ending passes. Downbeats cannot be shown: the plan has bpm null and the engine grid confidence is 0.132.
- Pace 160 to 185 wpm with a pause before the payoff, 0 of 3. 85 words in 41.6 s is about 117 to 123 wpm. Only 0.3 s of pause comes before "What".

**Ending, 3 of 5**
- Loops to frame 0, 3 of 3. Same pasture, fence and dashed plant. The plan's claim of "exact frame 0 framing" is not true: in the last frame the horizon sits about 100 px higher, the posts are smaller and the plant has shifted right.
- Length within L3, 0 of 2. 42.3 s against 20 to 35 s.

**Total: 70 of 100.**

## Verdict: HOLD (4 hard fails, 70 points)

Exact fixes, in order:
1. **T5.** In scene-03 tg354 and scene-06 tg167, change the text fill from C.accent to #A8341C (5.43:1 on cream) or #B33A20 (4.86:1). Keep the red for flags, tape and edges. Fit WELLBORN inside its sign: smaller letters or a wider sign, with the letters inside the rotating group.
2. **P4.** Add tape-limit to s1-b and s1-c, pasture to s1-c, and a fence entry with "bare posts" to s6-b. Give each kicker entry the words it actually carries. Retitle kicker 5 so it shows no word before the voice: "DECEMBER 7" alone, or a kicker without "town hall". Then re-list every element in frame per shot from the cut.
3. **Retime scene_plan.json to this voice.** Scene starts are 0, 8.81, 13.53, 20.66, 26.18 and 33.15, end 42.29, length_s 42.29.
   - s4-l2 ends at 26.02 and s4-b ends at 26.18. s5-l1 starts at 26.40.
   - s5 accents: "speakers" 27.27 and "wrong location" 31.43 (waveform). Pose swaps 30.19 and 31.66.
   - s6 accents: "167" 33.32 and "What" 39.57. Payoff hold 39.49 to 42.29. timing_note updated.
   - s3 accents by waveform: "$354" 15.02 to 15.22 and "20-year" 19.40.
   - Move the scene-03 ruler draw so it ends by local 5.90 to 5.96 (19.43 to 19.49), and the "state's" label to about local 5.6, so P2 is within 0.3 s.
   - Then rerun timing. It will still list s4-l2 and s5-l2 until whisper hears "isn't" and "opposed", which the take transcript confirms.
4. **s2-a.** Keep STATE readable from 10.17 to 10.8: land the envelope behind or above the plate, or put the word on the tray's front lip.
5. **s4-b.** Land NOT APPROVING CONSTRUCTION on "approving" (25.08) so it holds at least 1.5 s, and give the empty desk after the roll-up something to do: the trustee's hand sets the rolled plan aside.
6. **b4 to b5.** Relabel BUT and rewrite the summary as the turn: the board decides taxes, BUT speakers objected to the plant itself. Plan-only.
7. **Engine.**
   - T1: start each cue within 2 frames of its first word.
   - T2: split "What should the district get in writing first?" into two pages.
   - T3, not hard: no breaks inside "$354 / million", "the / plant." or "chip / plant".
   - Mix the plan's effects and ambience.
   - Bring the music to 12 to 15 LU under the voice. It is 21.4 dB under, and about -60 dBFS over the last 3 s.
   - Lead each scene's sound, or carry the last scene's, across the dissolve.
   - Voice pace: 117 wpm against 160 to 185.
8. **R2.** Break the run of three 2.8 s shots between 20.66 and 29.11: for example, a 1.2 s insert on the bond jar's brim, or hold s4-a longer.
9. **Process.** Record the room so `check` passes. Regenerate animatic_frames/ from this cut.
