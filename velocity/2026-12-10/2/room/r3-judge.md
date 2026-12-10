# Round 3, film judge. velocity-2026-12-10-2

Judged: scene_plan.json (17:35), scene-01..06.html rigs (r3 patch), vo_script.txt, copy.json, claims.json, room r1 to r3 notes, and the rough cut animatic.mp4 (18:43, rendered after the r3 rig changes with the fixed engine), with animatic.json, animatic_fix.json, render.json, the stems, words.json and my own frame grabs at 0, 0.5, 1.0, 1.5, 3.0, 3.93, 3.97, 4.1, 4.8, 5.45, 5.55, 5.7, 7.5, 10.2, 11.0, 11.6, 12.6, 13.3, 14.9, 16.9, 17.2, 17.9, 19.5, 21.0, 22.3, 23.6, 25.0, 25.4, 26.4, 28.8, 30.0, 31.0, 31.7, 32.7, 33.6, 34.2, 35.0, 35.8, 36.3, 37.4, 38.2, 39.0, 39.2, 39.3 and 40.0 s. Because this cut carries the r3 rigs, motion timing is judged from the rigs and the cut together. Rubric is PLAYBOOK.md sections 6 to 8.

Checks run from the repo root.
- `director_room.py timing scene_plan.json --words words.json` returned ok with no problems. Every peak sits on its accent word: half 0.83, Bitcoin 5.52, coin 10.16, November 11.52, weak 14.82, Anthropic 17.86, fell 22.17, December 25.33, $47,804 28.72, half 31.61, city 35.78, you 37.35, Bitcoin 39.24. The cut agrees frame by frame: the stack breaks at 1.0, the check lands at 10.2, the tile is red at 14.9, the ANTHROPIC plate is in at 17.9, the red step and the alarm faces are up at 22.3, the pin and the date are in at 25.4, the readout lands at 28.8, the bar is at half at 31.7, YOUR CITY is up at 35.8, the eyes are on camera at 37.4, and the loop shot is up at 39.2.
- `director_room.py check scene_plan.json --script vo_script.txt` returned only ["room", "the plan never went through the room"], which this note answers.
- Measured on the cut: ebur128 gives -14.3 LUFS integrated, -2.1 dBTP true peak and 3.3 LU LRA. Voice to music (the ducked music stem) in 3 s windows while the voice speaks runs 12.4 to 28.4 LU. Music first sound is at 0.003 s, with a 0.15 s fade-in. render.json has no effects list, so the cut has zero sound effects. 75 words in 39.79 s of speech is 113 wpm (the engine says 112.2). The video stream is 40.57 s and the audio is 40.69 s.

## Earlier hard fails, rechecked

| r2 fail | Now | Evidence |
| --- | --- | --- |
| T4 | fixed | Every prop word sits in reel x 120 to 900 and above y 1248. The labels' left bars are at x 122 to 127 with text from x 150 (frames 16.9, 25.4, 33.6). HB 815 spans x 557 to 868 (35.0). The YOUR CITY band text starts at x 135 (37.4). The $91,336 board, NOV 2025, the $47,804 readout and the $10 MILLION tag all sit at reel y 830 to 1010. Captions' bottom is 1240. |
| T5, size | fixed | Labels measure a 40 px cap height, about 55 px type. The kicker is 48 px, the headline 96 px and the captions 66 px. SELL, AI MODEL, COMPTROLLER'S OFFICE, UP TO $10M EACH and the dial numerals are gone. |
| T5, contrast | **new fail** | See below. r2 did not test contrast. |
| C1 and detector 2 | fixed | Machine B is absent in s3-a (frames 14.9 and 16.9) and revealed by the s3-b pull-back (17.2). Its probe reaches in, tests and drives on "Anthropic". No sine hover. |
| P4, r2 items | fixed | The press is hidden until 3.95 (frame 3.9 has none, frame 3.97 has it). stack-city is listed in s6-b. The kickers now read the headline's opening words, spoken within about 1 s of each scene start. The s4 label adds the date on "December". |
| P4, new items | **fail** | See below. Plan-field gaps. |
| A9 | fixed | The bed holds about -12 to -14 dB until 38.9, then rings down from -23 dB at 39.0 to -50 dB at 40.6. That is the Lyria file's own tail: the file goes from -14 dB at 40.5 to -48 dB at 42.2, and engine ending_gain_drop_db is 0.0. The stretch is 0.9857. |

## Hard fails

| Item | Fail? | Evidence |
| --- | --- | --- |
| H1 | no | Frame 0 shows two hands on a full banded stack under $10 MILLION, with two bills in the air and the kicker TEXAS. It reads at a glance. |
| H2 | no | Music at 0.003 s. "Texas" starts at 0.21 s. |
| H3 | no | By 3.0 s "Texas lost half its $10 million" has been spoken, and the frame shows the half stack inside the dashed outline of the whole under $10 MILLION (frame 3.0). |
| S2 | no | No AND THEN links. See Story. |
| P1 | no | Shots run 0.0 to 40.69 with no gaps. Every line has a shot and every shot a line. |
| P2 | no | `timing` is clean, and the cut confirms each peak (see the checks above). |
| **P4** | **yes** | On-screen elements are missing from their shot's props_and_labels or characters. (1) **Kickers in second shots.** r3-director took each kicker out of its scene's second shot, but the engine draws it for the whole scene. That leaves TEXAS in s1-b, FIRST BUY in s2-b, NSA in s3-b, TRADERS in s4-b, DECEMBER 8 in s5-b and YOUR CITY in s6-b on screen and unlisted. s6-c names YOUR CITY only in a note on band-city, with no kicker entry. (2) **s1-b.** The tag-10m words $10 MILLION and the ghost outline are in frame from 3.95 to 5.77 (frames 3.97, 4.1, 5.55), and s1-b's own what_the_viewer_sees says "The $10 MILLION tag stays whole in the strip above". Neither is listed. (3) **s3-b.** The lock, its tiles and the crack are in frame, and a tile turning red on "Anthropic" is the shot's own action. s3-b lists only the plates and "machines". (4) **s4-b.** The ticker line and its red step are the subject of the insert, but the shot lists only the pin and the label. (5) **s5-b.** The needle and the hub coin are in frame (31.0 to 33.6) and are not listed. (6) **s6-c.** The dashed red outline is around the stack (frame 39.2) and is not listed. This is the same standard r2 applied to the press in s1-a and to stack-city in s6-b. |
| P7 | no | Muted, the headline, kicker, captions, half stack, labels and bars make it plain what changed and who it hits. |
| C1 | no | Every listed appearance has acts_on_words, a verb, an objective and an obstacle. No unlisted character is on screen. |
| C2 | no | Each character is the subject of its line or reacts to it. The clerk does the "First buy". |
| C4 | no | Pose swaps at 10.16 (coin), 22.17 (fell) and 37.35 (you) each land on new information. No timed swaps. |
| M1 | no | Every character, camera and text position, scale and rotation runs through eo, ei, eio, back, a decaying sine or a camera cut. The only linear terms are the s4 ticker scroll (constant drift, allowed) with the pin riding it, and the falling torn page's horizontal travel (a prop, quadratic fall, words already faded). |
| A1 | no | -14.3 LUFS, -2.1 dBTP. |
| A2 | no | Music from 0.003 s with a 0.15 s fade-in (4.5 frames). |
| A3 | no | 12.4 to 28.4 LU, never under 9. (Not hard, but the first 14 s run 19 to 28 LU, far over the 15 LU top. The music is close to inaudible under the voice there.) |
| A5 | no | Voice and music only. |
| A7 | no | No effects are in the cut. Each planned effect's at_s equals its visual peak. |
| A9 | no | Real ending (see the recheck above). |
| T1 | no | Caption text matches the voice word for word. The first cue is at 0.21 (the first word) and the last ends at 40.69. Pages turn on words. |
| T2 | no | 66 px, at most 2 lines, at most 23 characters a line. Peak rate is "That was December 4." at 16.5 cps, and the shortest chunk is "in." at 0.54 s. |
| T4 | no | See the recheck above. |
| **T5** | **yes** | Contrast is under 4.5:1 on key text. (1) The red first line of all three sourced labels, #D63A25 on #1F1D24, measures **3.57:1** from source and 3.64:1 sampled from the cut. That covers WEAK SPOTS IN SOME MATH (15.04 to 16.93), 8.1% DROP, DECEMBER 4 (23.40 to 26.25) and 52% OF THE FIRST PRICE (32.98 to 34.06). These are the film's sourced facts. (2) The OPENAI and ANTHROPIC plates switch to a #D63A25 fill on their words (scene-03 lines 126 and 127), which puts cream #EFE6D2 on red at **3.77:1** from 17.0 and 17.86 to the scene end (frames 17.9, 19.5). Size is fine everywhere. |
| L1 | no | The last line is the payoff question. The cut ends 0.69 s after "Bitcoin?" on the loop shot, with no outro card, no fade and end_fade 0.0. |
| Detector 1 | no | Every shot names its words and peaks on them. |
| Detector 2 | no | No idle character. The state hands steady the stack as bills feed the press. Machine A taps on "OpenAI". The Texan's hands grip on "Bitcoin". |
| Detector 4 | no | animatic_fix timeline: the longest still run is 0.6 s (33.3 to 33.9). r2's dead stretches at 10.2 to 13.2 and 31.5 to 34.1 are alive in the cut (flips, stamp, tear, ring, bar pop, label). |
| Detector 9 | no | The beats link by cause or contrast. |
| Open fact flag | no | All 14 claims are confirmed. On screen: 52% (47,804 / 91,336 = 52.3%, c4), 8.1% on Dec 4 (c5), NSA via AP (c6), HB 815 (c9), $91,336 in Nov 2025 (c2), and the half loss (c14). |

Hard fails: 2 (P4, T5).

## Scored items

### Hook (20 of 20)
- Hook test, 8 of 8. (1) Texas lost half of the $10 million it put in. (2) It was state money, and a bill would put cities in next. (3) How? (4) Frame 0 has a big object, a number and moving bills.
- Concrete noun, 3 of 3. "$10 million", "Texas".
- Question answered at the named second, 3 of 3. At 31.61, "half" lands as the red bar stops at half of the first-buy bar (frame 31.7).
- First visual change by 1.5 s, 3 of 3. The bills fly from frame 0, the cut line draws from 0.38, and the stack breaks at 0.83.
- Nothing off-hook in the first 3 s, 3 of 3. The press is gone from s1-a. Frame 0 to 3.0 holds only the hands, the stack, the bills, the tag, the kicker and the headline.

### Story (15 of 15)
- Every link BUT or THEREFORE, 5 of 5. b2 to b3 is now BUT, which fixes r2's mislabel. b4 to b5 as THEREFORE holds on the claims (moderate confidence). c5 has the Dec 4 fall taking the coin to $48,260, and the Dec 8 $47,804 is that fall's result. The red step carries into the red needle. b3 to b4 THEREFORE is supported by c7 (the warning sparked the sell-off).
- Stake line, 3 of 3.
- One new fact per sentence, 3 of 3.
- Three metaphors with a reason, 4 of 4.

### Picture and words (11 of 20)
- Every shot adds beyond its words, **0 of 6**. s2-b is still "say November, show NOV 2025", and r3-director concedes it "adds the date in the strip but no new fact". s1-b's addition, paper becoming a coin, barely reads in the cut. The press is a plain brown box clipped by the right frame edge (5.7), and the new coin pops out behind the state's right hand (frames 5.55 and 5.7) and crossfades away within about 0.3 s.
- No line over 3 s without a change, 4 of 4.
- One signal per key word, **0 of 3**. Stacked signals remain. "first" (32.52): the bar pop, the mark turning red and the arc thickening all fire at FIRST (scene-05 lines 91 to 94). "weak" (14.82): the tile turns red, the crack draws and the lock jolts, and the label stamps 0.22 s later. "Anthropic" (17.86): the plate stamps, the plate turns red, the tile turns red and the lock jolts, and the lens flashes.
- Adjacent pairs carry meaning, 4 of 4.
- Sound-off test passes with ease, 3 of 3.

### Characters (15 of 15)
- Verb, objective and obstacle on every appearance, 5 of 5. ai-model-b now has its s3-b entry. Note, not scored: the voice still never names a clerk (6.4 casting rule), and s1-a's what_the_viewer_sees says the hands "open, empty" on "How?", but in the rig they open 18 px and keep the half stack (frames 3.0, 3.9).
- Entrances E1 to E6 that fit, 3 of 3.
- Recurring character used only for its job, 3 of 3.
- Moving holds and one focal motion, 4 of 4.

### Cuts and motion (15 of 15)
- Shot lengths vary with one named payoff hold, 4 of 4. s6-b holds the look for 2.99 s (36.15 to 39.14), which is the "about 3 s" r2 asked for. Field correction needed: removed_and_why calls it "the longest shot after s1-a and s2-a". That is false, because s3-a (3.75), s3-b (3.12), s4-a (4.85), s5-a (4.65) and s5-b (3.16) are all longer.
- At least half the cuts carry something, 4 of 4.
- At most 1 in 4 shots ambient-only, 4 of 4. acting_shot_share is 1.0.
- J or L cuts at scene changes, 3 of 3. The voice leads into scenes 3 to 6 and carries into scene 2. The s6 picture leads its line by 0.85 s. The music is continuous.

### Sound (3 of 10)
- Effects 4 to 8 per 45 s, each with a reason, **0 of 4**. The plan's seven are well spaced and reasoned, but the cut has none.
- Music edits on downbeats and a real ending, 3 of 3. The ending is the file's own ring-out. The one join, at 34.99, is placed by the engine on its bar grid (120.05 BPM, 0.08 s crossfade). Its grid confidence is 0.60, so this is moderate confidence.
- Voice pace 160 to 185 wpm with a pause before the payoff, **0 of 3**. 113 wpm.

### Ending (3 of 5)
- Loops to frame 0, 3 of 3. The last frames (39.2 to 40.53) repeat frame 0's cream wall, green floor, two hands, banded stack, dashed outline and $10 MILLION tag, with the kicker changed from TEXAS to YOUR CITY.
- Length within L3, **0 of 2**. 40.69 s against 20 to 35 s.

**Total: 82 of 100.** Hook 20, Story 15, Picture and words 11, Characters 15, Cuts and motion 15, Sound 3, Ending 3.

## Verdict

**HOLD.** 2 hard fails and 82 points, against a bar of 0 hard fails and 85 points.

## Exact fixes needed

1. **T5 (hard), a rig colour change only.**
   - Labels (scene-03 line 28, scene-04 line 68, scene-05 line 32): change the first line's fill from #D63A25 to a lighter red that clears 4.5:1 on #1F1D24. #FF6B4F gives 5.93:1 and #F2705A gives 5.75:1. Or set the line cream (13.4:1) and keep the red bar.
   - Plates (scene-03 lines 126 and 127): keep the #1F1D24 fill with cream text and show "lit" by turning the stroke or a side bar red. Or use a #FF6B4F fill with #1F1D24 text.
2. **P4 (hard), plan fields only, no re-render.**
   - Add the kicker entry (same carries_words as shot a, already spoken) to s1-b, s2-b, s3-b, s4-b, s5-b, s6-b and s6-c.
   - Add tag-10m ($10 million) and ghost-outline (half) to s1-b.
   - Add tiles and crack (weak spots, encryption) to s3-b.
   - Add ticker-step (fell another) to s4-b.
   - Add needle and hub-coin ($47,804, a coin) to s5-b.
   - Add ghost-outline to s6-c.
   - Fix s1-a's "hands open, empty" text to match the rig, and fix s6-b's removed_and_why claim about its length.
3. **Points to reach 85 or more (82 now; 85 needs 3 more).**
   - Render the plan's seven sound effects (+4, so 86). Each must land within 1 frame of its peak (A7, hard once effects exist), with at most voice, music and one effect at a time (A5).
   - One signal per key word (+3): on "first", keep the bar pop and drop the arc thickening and the mark turning red, or move them later. On "weak", drop the lock jolt. On "Anthropic", drop the plate turning red (the stamp is the signal) and the lens flash.
   - Every shot adds beyond its words (+6): give s2-b a fact the voice does not say. For example, show the first-buy ticket pinned beside NOV 2025 with the price the clerk stamped, so date and price read as one record. Make the s1-b coin read by moving it to pop in front of the hand, staying up 0.5 s or more, and bringing the press fully inside the frame.
   - Voice pace and length (+5) need a faster voice take (160 or more wpm would put the film near 28 s, inside L3). That means a full retime, so it is optional.
4. **Seen, not scored, worth fixing with the above.**
   - T3: caption page 1 breaks "$10 / million"; keep "$10 million" together. The page "A bill would let your / city buy" splits "buy in" across pages.
   - T6: every scene's 96 px headline repeats the voice word for word (over 6 words) on top of the captions.
   - The s4 label covers two traders' faces from 23.46, 1.3 s after their alarm swap.
   - Music is 19 to 28 LU under the voice for the first 14 s, against a 12 to 15 target, so lighten the duck there.
   - The video stream ends 0.12 s before the audio (40.57 vs 40.69).
