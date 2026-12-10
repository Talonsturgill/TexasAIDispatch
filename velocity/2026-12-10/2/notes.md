# velocity-2026-12-10-2 notes

Take. Texas has lost about half of the $10 million of state money it put into Bitcoin. The first buy paid $91,336 a coin in November 2025. On December 4, 2026 an NSA statement that AI models from OpenAI and Anthropic found weak spots in encryption math added to the slide (Bitcoin fell another 8.1%), and by December 8 a coin was $47,804, about half the first price. A bill filed for 2027 (HB 815) would let every Texas city and county put up to $10 million of local money into crypto. The reel ends on the viewer's own city and loops to the opening stack.

Format. Round 1 rebuild. A 6 scene coded voiced video (scene-01..06.html, 1080x1350) plus hero.html (unchanged). Story told in date order: the loss, the first buy, the AI finding, the December 4 drop, December 8 at about half, your city. Each scene has a planned hard cut inside it (scene 6 has two), so the cut runs about every 2 to 5 s. The scene builder is _build/build_scenes_r1.py; the plan, copy and script come from _build/build_plan_r1.py, _build/build_copy_r1.py and _build/build_claims_r1.py, all reading _build/timing_r1.py.

Cast. Only the clerk, the traders and the Texan have faces, all invented. AI is two faceless machines that probe a padlock, with OPENAI and ANTHROPIC plates and no logos. The coin carries a plain B, no logo. No real place, person or likeness is drawn, and nothing is shared with posts 1 or 3.

Claims. Every figure and quote was read on 2026-12-10 in the KWTX and KSAT carriage of the Tribune story, AP via NBC DFW, Reuters via GV Wire, CryptoSlate, KPRC and the HB 815 bill text. Details and every round 1 cut in claims.json. The film now says only $10 million, $91,336, 8.1%, $47,804, about half and the bill. $48,260, $59,000, $54,636, $86,937, the patch line and the Harrison and Capriglione quotes are off the film. "Lost half" is the Tribune's headline (c14); the reserve is near 54% of cost, so no dollar loss is said anywhere.

Caveats in the copy. The NSA did not single out Bitcoin and federal officials said the finding is not an immediate and widespread threat. Copy and film say the AI finding added to a slide ("fell another 8.1%"), never that it caused the halving. Times are fixed dates (December 4, December 8, 2026), never Tuesday, Friday or now.

site_page. Unchanged, https://texasaidocket.com/topic/state-policy/.

vo_script.txt. Each line is the slide headline plus its body sentence, the words the engine speaks. 91 spoken words.

Estimated timings (2.6 spoken words a second, 0.15 s lead, 0.3 s headline to body gap, hold = line + 0.9 s, 0.5 s cross-fades, 0.5 s end). Scene starts 0.00, 5.95, 12.42, 19.00, 25.08, 32.32. Holds 6.45, 6.97, 7.08, 6.58, 7.74, 8.12. Length about 40.9 s. Hook answered on "half" at about 30.5 s. Real pace last render was nearer 2.0 to 2.5 words a second, so the cut may run 43 to 48 s until the engine pace fix lands.

Timing fields to refill from words.json after the new voice is aligned. In scene_plan.json every line start_s, end_s, accent_word_s, every shot start_s, duration_s and action.peak_s, every sound at_s, hook_answered_at_s and length_s. In the scene scripts every constant marked "estimate, refill from words.json", in scene-local seconds: S1 HALF 0.92, CUT 3.78, BTC 5.32. S2 COIN 3.61, CUT 4.30, NOV 5.07. S3 WEAK 1.88, CUT 3.83, OAI 3.83, ANT 4.68. S4 SOLD 0.53, FELL 1.69, CUT 4.30, DEC 5.07. S5 LAND 2.46, CUT 5.07, HALF 5.45. S6 BILL 0.53, CITY 2.07, CUT 3.53, YOU 3.91, LOOP 7.52. CUT is the end of the headline plus 0.3 s. LOOP is the end of the last word plus 0.15 s. Move any constant whose word lands more than 0.3 s away.

Layout. Caption band (scene coords about x 130 to 890, y 335 to 548) is kept clear of faces and key numbers. Faces and sourced labels sit in the strip above it (y about 204 to 318) or below it. The $91,336 board, the dial readout and the Texan's face are all below the band.

Engine items, not worked around in scenes. Captions running ahead of the voice. No music in the first 0.9 s. Fade to black at the end. Overall voice pace. The blurred band and typeset headline in the top of the frame.

Checks run. director_room.py check --plan-only passed with no problems. check_copy_hist.py passed every platform with no problems. node --check passed on all six scenes. Scenes were previewed offline with librsvg (no Chromium here), so plate, near-duplicate and motion checks still need the real renderer. motion_plates.json, animatic files and render reports in this folder are from the old 8 scene cut and are stale.

Uncertainties.
- Length is estimated at 40.9 s, a little over the 30 to 40 s target, and real pace may push it longer.
- The Lyria beat is made at render, so music.track_id and bpm in scene_plan.json are placeholders. No caption credits music.
- Scene 3 shot b is a pull back (k 0.8); check it on the real renderer for the near-duplicate check against shot a.
