# Round 3, director. velocity-2026-12-10-2

Answers to room/r2-judge.md. Scenes patched by _build/patch_scenes_r3.py (from _build/r2_backup), plan by _build/plan_r3.py. _build/textbox_r3.py maps every SVG word through the reel's placement (ART_TOP 700, 7% push, scene 1's 22% opening pull) frame by frame at 15 fps. It now finds every prop word inside reel x 120 to 900, above the two-line caption band top (reel y 1036) and at 48 px or more. One frame of the $10 MILLION tag, at 1.87 s, dips 2 px into my own fade margin (scene y 188 against 190). That is reel y about 890, well inside T4.

## Hard fails
- **T4, T5. Accept.** Every word that stays now sits in the strip, scene y about 190 to 336, at 48 to 98 px in the reel:
  - s1: the $10 MILLION tag is set 22 px higher at 80 px, so it clears the band even under the frame-0 pull. The s1-b reframe (k 1.1, cx 579, cy 260) keeps the tag's words inside x 120 to 900.
  - s2: the split-flap board hangs on the wall beside the clerk's eyeline, with 96 px digits at reel y about 925 to 1010. The s2-b insert is now k 1.7 (was 2.6), so NOV 2025 lands in the strip at 78 and 58 px. The torn page's words go as it rips.
  - s3: the OPENAI and ANTHROPIC plates are 56 px tags in the strip.
  - s5: the $47,804 readout is an 80 px display on top of the scale.
  - s6: HB 815 is a 64 px tag stamped into the strip on "bill". The YOUR CITY band is 48 px, its words show once the stack is up in the strip, and the s6-b close-up is reframed (cx 443, Y 830) so the band reaches 65 px inside x 120 to 900.
  - Cut, as the judge listed: SELL, COMPTROLLER'S OFFICE, FIRST BUY · A COIN, the FIRST BUY ticket and the PAID stamp (now ruled lines and a red check), UP TO $10M EACH, AI MODEL, the 0/50K/100K dial numerals, the FIRST BUY dial mark, STATE OF TEXAS and the loop's YOUR CITY band.
  - The tiles' hex text is now drawn block codes. The Bitcoin "B" on both coins is drawn as strokes.
  - All three sourced labels now stamp about their centre at 1.05 (was 1.12 from the left edge), so no frame crosses x 900.
- **C1 and detector 2. Accept.** Machine B and its arm are hidden in s3-a, and the s3-b pull-back reveals them, as the carry says. In s3-b, B's probe reaches in from its side, tests tile four, lifts and drives home on "Anthropic", with no sine hover. s3-a's what_the_viewer_sees now says only one machine is in frame.
- **P4. Accept.**
  - The coin press is hidden until the s1-b cut and listed in s1-b. This also clears the hook's off-hook item.
  - stack-city is listed in s6-b, carrying "$10 million".
  - Kickers: deck_reel.text_layers draws the kicker from copy.json at full opacity from each scene's first frame (delay 0.0). reel_voice.plan_lines voices only the headlines and bodies, never the kicker. So I changed the kickers only, to each headline's opening words, which the voice says within about 1 s of the scene start: TEXAS (0.21 against scene start 0.0), FIRST BUY (6.0 against 5.77), NSA (13.0 against 13.18), TRADERS (20.0 against 20.05), DECEMBER 8 (26.25 to 27.21 against 26.25). YOUR CITY is unchanged. Each kicker is listed in its scene's first shot and removed from the second shot.
  - Found while doing this: the s4 label showed DECEMBER 4 from 23.46, 1.9 s before it is spoken. It now reads 8.1% DROP · ASSOCIATED PRESS and adds ", DECEMBER 4" on "December" (25.33).
  - Headlines and bodies, vo_script.txt and the claims are untouched.
- **A9. Engine.** music.ending now says this. The beat has to be cut or made to about 40.7 s, with no gain fade.

## Scored items
- **Payoff hold, accept.** The s6 in-scene cut moved to "buy" (36.15), so s6-b holds the look for 2.99 s, to 39.14. removed_and_why says so. The picture leads the s6-l2 voice by 0.85 s as a J-cut.
- **One signal per key word, accept.**
  - "half": the tag jolt is gone. The break carries it, with the clamp and the planned tear sound.
  - "weak": the lens flash is gone. The label still stamps 0.22 s later.
- **Links.**
  - b2 to b3 is relabelled BUT. Accept.
  - b4 to b5: reject the relabel, keep THEREFORE. The December 4 drop is why the December 8 price is half, and the picture carries that through the red step into the red needle. "But" or "therefore" cannot be added to the voice, because it is recorded.
- **Sound effects, plan side.** Trimmed to 7 with reasons (0.83, 5.52, 10.16, 14.82, 22.17, 28.72, 31.61), about 7.7 per 45 s. The 20.67 and 22.17 pair is gone. Rendering them is engine work.
- **Not changed, with reasons.**
  - s2-b adds the date in the strip but no new fact. The judge's options were these: the price is already on the board, and a year gap would put DEC 2026 on screen before it is spoken.
  - comptroller-clerk stays cast on "First buy". The voice names the act of buying, and the clerk is the one doing it.
  - Voice pace (112 wpm) and length (40.69 s) are set by the recorded voice and the engine.
- **Seen, not fixed.**
  - The s4 label covers two traders' heads from 23.46. It did in round 2 too, and the strip is the only safe band.
  - Every scene's main action still sits below reel y 1248, under the band. Fixing that is the ART_TOP layout decision named in r2.

## Checks
- `director_room.py timing scene_plan.json --words words.json`: ok, no problems.
- `director_room.py check scene_plan.json --script vo_script.txt`: lists only ["room", "the plan never went through the room"]. --plan-only: ok.
- node --check, the two-run determinism test (_build/rig_test_r2.js) and librsvg previews pass on all six scenes. velocity scene_problems lists nothing for the new kickers.
- The plates, PNGs and animatic in P are stale and need a re-render.
