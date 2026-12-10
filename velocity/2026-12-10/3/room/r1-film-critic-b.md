# Round 1. Film critic B (craft). Velocity 2026-12-10/3, "Who gets to say yes to SpaceX?"

Premortem. This film failed on the feed. Here is why, most serious first.
Times are animatic seconds. Word times come from words.json. Scene starts come from animatic.json.

1. **All scenes. P2 (hard), detector 1 (hard).** Every `var PEAK` table in scene-01..07.html still uses the plan's guessed times, counted from the guessed line starts. None was re-keyed to words.json. The plate's t0 is the scene start, and the scene-1 gavel spike at 3.0 to 3.2 confirms it. Motion peak against its real word:
   - Over 0.5s. billion +1.07 (6.41 vs 5.34), supercomputer -0.77 (8.97 vs 9.74), permit -0.98 (12.78 vs 13.76), work -0.80 (25.40 vs 26.20), mayor -0.51 (27.11 vs 27.62), jobs -0.70 (33.56 vs 34.26), roads -0.82 (38.07 vs 38.89), million +0.88 (41.99 vs 41.11), zero +0.75 (47.55 vs 46.80), s7 vote -0.57 (50.92 vs 51.49).
   - 0.3 to 0.5s. s3 vote -0.37, property +0.40, stay +0.37.
   - Inside 0.3s. Only strike (-0.14) and hearing (+0.06).
   - Seen in frames. At 25.4 both badges already face front while the voice is still on "commissioners". At 21.87 the board already reads YES 2 NO 3, about 0.3s before "3-2" at 22.13 and 0.7s before "against" at 22.58.
2. **s4-a, s4-b, s1-a, s3-a/b, s7-a. C1 (hard), detector 2 (hard).** Characters are on screen with no listed action, or they idle.
   - s1-a. commissioner-right is on screen and talking from 0.0 (`talk(t, 0.0, …)`) but is not listed.
   - s4-a. The right commissioner's badge is the one that swings, but that commissioner is not listed. The listed commissioner-left wears no badge.
   - s4-b. Only the mayor is listed, yet left and right sit idle from 27.6 to 29.9.
   - s3. Five county commissioners hold the same pose at 18.4 and 18.8. The NO HEARING folder lands on its own, so nobody performs county-court's listed verb "stamps the folder shut".
   - s7-a. The right neighbour's listed "turns to listen" does not happen. They still face camera at 51.5.
3. **s6-c (49.26 plan, about 48.3 to 49.7 real). P7 (hard), P1 (hard), P5.** The typeset deck crops the plate. The bill rows sit at plate y 1166 (COUNTY) and 1222 (SCHOOL). COUNTY sits on the bottom edge and SCHOOL is off frame (frames 47.6, 49.5). So the "stay" pulse, the counterpoint after "but", cannot be seen. The cut is engine (deck crop), but the scene must be composed to fit the band.
4. **s4-a 24.9 to 26.2, s6-b, s6-c. Detector 2, C1.** Listed verbs are never performed.
   - s4-a. commissioner-left "looks across at the cards" but keeps eyes front in every frame.
   - s6-b and s6-c. The resident "leans toward the bill" and "sets the mug down", but the pose barely changes from 45.0 to 49.6 and the mug stays on the table.
5. **s6 at 46.5 to 47.3 (scene-06.html `talk(t, PEAK.zero …)`). C2 (hard).** The resident lip-syncs "zero", the narrator's word. The resident is not the speaker and is not reacting to anything.
6. **s5-a/b, 30.0 to 39.4 (scene-05.html `period = 1.4`). C4 (hard), C9.** The sledge swings on a fixed 1.4s timer, about 7 swings with no tie to any word. Only the last swing is keyed to "roads", and that one lands 0.82 early. This is a timed pose loop and perpetual bobbing.
7. **s5-b, 34.78 to 37.45. Detector 1, P1, C1 sense.** "Cameron County residents get hiring preference" has no picture. The worker's acts_on "Cameron County residents" is paired with "drives the stake", and nothing marks the worker as a resident or shows preference.
8. **Every chip, scenes 1 to 6. P2, detector 1, H7.** Each sourced chip shows from its scene's first frame, not on its words.
   - "UP TO 35 GAS TURBINES" is visible at 8.41, while "35" is spoken at 15.03.
   - "3-2 AGAINST" shows from 16.5, while "3-2" is spoken at 22.13.
   - "2 OF 3 WORK FOR SPACEX" shows from 23.9, while "work" is spoken at 26.20.
   - The labels spoil the line instead of landing on it.
9. **s2-b mw-panel. P4 (hard), P6.** The panel is listed as carrying "air permit", but it reads "750 MW", and 750 MW is never spoken. It counts 1 to 14 to 725 to 750 from 8.4 to 15.1, across the supercomputer and acres lines. Each word has three or four signals at once (count, enclosure wave, chip, headline highlight).
10. **All frames, engine typeset deck. Detectors 10 and 13, T6, C10.** The top 45% of the frame is a headline that repeats the voice word for word, up to 10 words ("Gas turbines feeding a supercomputer on 444 acres"). It reveals word by word on top of the caption and the chip, so three text layers say the same words. The picture is squeezed into the lower half. Figures fill about 10 to 30% of frame height (s3 county about 12%, s6 resident about 10%, s4 about 27%) against a 35% minimum. In s1 the caption and chip cover the night window and tower, which is the shot's stated "adds beyond the words".
11. **Scene changes at 7.42, 16.14, 23.5, 29.9, 39.38, 49.72. Detector 6, R7, M4 (engine).** All six changes are the same 0.5s fade with a panel scale settle (motion spikes 5 to 9 at each start, animatic_fix cuts 0). The plan names "hard cut, topic turn" at all six, so the plan and the render disagree and one transition type covers 100% of changes. Frame 0 is mid-zoom (0.0 against 0.4).
12. **s6-a, 42.0 to 45.2. Detector 3, M5, R1.** After the vouchers land, only steam and breath move. The motion index is about 9e-3 against 3e-2 to 6e-2 elsewhere, held for 3.2s under "to the city by 2051" with no picture for 2051 or the schedule. It is not frozen (detector 4 passes), but it is ambient only.
13. **b2 to b3 link_to_next "BUT". S2, detector 9.** What gets built does not contradict the county refusal. The "22 DAYS EARLIER" flashback reads as "and also". b5's two lines are fact lists ($5B and jobs and preference and roads). This is a moderate risk on the hard item.
14. **scene_plan.json timing fields. Template rule, P2 audit.** Every accent_word_s and peak_s is a pre-voice estimate. hook_answered_at_s is 26.91, but the real "work" is at 26.20. length_s is 56.58 against 53.83 real. The plan cannot be checked on P2 until it is re-keyed, and the scene code inherited the stale numbers (see note 1). s7 transition "end card" conflicts with L1 (the engine now holds the last shot with no fade).
15. **animatic_fix.json. Out of lane, flag only.** The file says `"passed": false`, with voice_to_music -104.8 dB and clash_share 1.0. The brief says the check passed. The number looks like a broken measurement, but the gate file reads fail. The director or the sound critic should confirm.

Verdict: FAIL (hard fails on P2/detector 1, C1/detector 2, C2, C4, P7). The three notes that matter most are 1 (every motion peak is keyed to estimates, 10 of 15 more than 0.5s off their words), 2 (unlisted or idle characters in s1-a, s3, s4-a/b and s7) and 3 (the s6-c "county and school taxes stay" payoff is cropped out of frame).
