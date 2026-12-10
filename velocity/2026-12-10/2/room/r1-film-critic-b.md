# Round 1, film-critic-b (craft critic). Premortem

Premise. It is a week from now and this film died in the feed. Below is why, most serious first. Times are animatic seconds (scene starts 0, 9.74, 19.39, 29.08, 41.42, 50.96, 60.65, 71.92). Words from words.json. Frames pulled from animatic.mp4 at the cited seconds.

1. **Whole film, all 8 scenes. It reads as eight title cards, not a film.** One shot per sentence, holds 10.24 / 10.15 / 10.19 / 12.84 / 10.04 / 10.19 / 11.77 / 7.07 s. Every hold breaks R1 (3 s in the first 10 s, 4 s after). In every 10 s window longest to shortest is about 1:1 (R2, detector 11). 7 of 7 transitions are the same 1.5 s cross-fade (R7, detector 6). 8 of 8 shots have `camera.move` "slow push in", which barely shows on screen (M4, detector 3). Plan shot s4-b (NSA insert) never gets a cut. It sits as a small corner sheet inside the scene-04 wide (P1 coverage, R4).

2. **Every scene's word-timing constants are still the pre-voice estimates (each tagged "refill from words.json" in scene-0N.html). So the actions land on the wrong words. This is a hard fail under P2 and detector item 1.**
   - 15.3 s (scene-02 HIT2): the clerk stamps BUY 2 and the calendar flips while the voice says "the Comptroller's office". "a month later" comes at 18.80 to 19.05, so the stamp is 3.7 s early. During 17 to 19 s the picture area barely moves (motion index 0.7).
   - 33.7 s (scene-04 WEAK): the red underline and WEAK SPOTS FOUND are already drawn at 36.0 s. "weak spots" is spoken at 39.32, so they arrive 5.6 s early. The reader-hand pulls the sheet during "$48,260 dollars", before "The NSA said" at 35.42 (C2, C4).
   - 42.3 s (scene-05 WEAK): the red pin starts 0.7 s before "weak" at 43.00 (P2 hard over 0.5).
   - 70.91 s (scene-07): the balance runs on a 5.6 s cosine timer after DEC. On "the horizon is decades" it tips toward the GAMBLING pan, the opposite of the words. The rocking is a timed swap, not tied to "gambling" at 65.81 or "decades" at 70.91 (C4 hard, detector 1).
   - Scene-01 PEAK 1.2 against "half" at 0.80 is 0.4 s late (P2, over 0.3).

3. **Scenes 2, 6 and 8. The caption box covers the subject, so the acting is invisible.**
   - 72 to 78.49 s: the caption sits over the Texan's eyes for the whole scene. The planned look to camera on "city" at 75.78 (scene-08 CITY eye and brow swap) and the payoff face in `payoff_frame` cannot be seen. The face only clears in the last 0.5 s, after the voice ends (C4, C5 not visible, detector 13, P7).
   - 10.3 to 11.2 s: the caption hides the $91,336 board at the moment "91,336" is spoken (11.18). The board reads "$9?,33?" (P4, detector 13).
   - 51 to 60 s: the caption covers the domes and roofs where the coins are supposed to drop into slots (`what_the_viewer_sees` s6-a), so the coin landings are lost (detector 13).

4. **Whole film, upper 40 to 45 percent of every frame.** A blurred band carries a kicker plus a serif headline that repeats the voice. The caption repeats the same words at the same time, so on-screen text triples the voice. Three headlines run 6 to 7 words: "Every city and county could buy in", "A patch is expected within months", "Gambling to one, decades to another" (T6, detector 10). The kickers "TWO BUYS", "TUESDAY MORNING", "FRIDAY AFTERNOON", "HOLD OR SELL" are in no shot's `props_and_labels` and carry no voice words, since the voice never says Tuesday or Friday (P4 hard).

5. **Every character key shot. The characters are too small.** Because the band takes the top of the frame, the art lives in the lower half. The clerk (scene 2), the tapping hand (scene 3) and the Texan (scene 8) each fill about 25 to 31 percent of frame height (C10 needs 35 percent).

6. **46.18 to 50.86 s, s5-l1 second sentence. Nothing on screen acts out "Traders feared AI could pick the locks on crypto wallets, so they sold".** No traders, no wallet, no sale. Scene-05 defines SOLD but no code uses it. The price tag already dropped at 44.7 s. That is about 5 s with no visual change (P3, P1). People are the subject of the line, but no person is on screen (C2, cast rule 6.4).

7. **20.6 to 29.0 s, s3-a.** The needle lands by 20.6. For the next 8.4 s the only motion is a tapping hand on a loop (motion index 1.0 to 2.3), through "That is about 52 percent of the first buy's price" (25.38 to 28.40). The 52% label has been at the bottom since frame 1 of the scene (P3, R1, M5, detector 3). The tap is a timed loop, not a reaction to new words (C4).

8. **4.2 to 9.2 s, s1-l1 second sentence.** "lawmakers put ten million dollars of state money into Bitcoin" plays over bills flying off the stack. The picture shows money leaving while the words say money going in, and there is no Bitcoin anywhere in the shot (P5, detector 1). Nothing structural changes between 4 and 8 s (R9).

9. **Scenes 3 to 4, 19.39 to 41.42 s. The two shots contradict each other (P8, P7, detector 8).** The kicker reads TUESDAY MORNING with "Now one coin is $47,804". The next scene reads FRIDAY AFTERNOON with "fell 8.1% to $48,260". No flashback cue tells the viewer the order is reversed. A cold viewer sees the price "fall" to a number higher than "now".

10. **All 7 cuts. The planned carries never show up (R6, detector 5).** At 9.80 s the stack ghosts over the counter in an unrelated position, so bills do not become tickets. At 19.45 s the dial ghosts over the clerk. At 50.96 s there are no coins on the balance; it holds dice and calendars. At 71.9 s the left pan and the top-right coin do not match. All of these are plain dissolves, so every cut reads as a reset.

11. **60.65 to 71.9 s, s7-a.** The labels GAMBLING and DECADES sit on dice and calendar pages, so the picture says the word the voice says ("say robot, show robot", law 5, P5). The voice names Brian Harrison and Giovanni Capriglione, but neither appears and nobody reacts. This is the film's only human conflict, and no character plays it (6.4 reaction shots, C2).

12. **14.9 to 19 s, s2-a props.** The calendar page reads "BUY 2" instead of a date, and a second price "$8?,???" appears on the board (17.4 s). The voice says neither (P4 hard). Nothing marks "a month later" with a date.

13. **29.68 to 32 s, s4-a.** The red drop only becomes readable on the tape at about 31 to 32 s, about 1 s after "fell" at 30.11 (P2). The NSA sheet is a corner prop with text too small to read at phone size (T5).

14. **Plan fields.** `timing_note` says the times are estimates to refill from words.json, and that refill never ran. `hook_answered_at_s` 28.12 is stale, since "52%" is spoken at 26.39. `length_s` 59.5 against an actual 78.99 s. Beat b6 has no `link_to_next`. animatic_fix passed because it measures how much motion there is, not whether it syncs with the words (H5, P2).

Verdict. FAIL, with hard fails under P2, detector item 1, C4 and P4, and slideshow signs under detector items 3, 5, 6, 10, 11 and 13. The three notes that matter most:
- (1) The structure is eight ~10 s cards with all cross-fades (R1, R2, R7).
- (2) The timing constants were never refilled from words.json, so actions land 3.7 to 5.6 s early and the balance tips to GAMBLING on "decades" (P2, C4).
- (3) The caption covers the Texan's face and the planned look on "city", plus the $91,336 board and the roof slots (C5, detector 13, P7).
