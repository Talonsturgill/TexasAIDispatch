# velocity-2026-12-10-2 notes

Take. The Texas Bitcoin reserve, $10 million of state money, is worth about half after an NSA statement that AI models found weak spots in encryption math added to Bitcoin's slide. A bill filed for 2027 (HB 815) would let every Texas city and county put up to $10 million of local money into crypto. The reel ends on the viewer's own city.

Format. An 8 scene coded voiced video (scene-01..08.html, 1080x1350, 10 s motion each) plus hero.html. Why. The story is a chain of numbers that move (price bought, price now, Friday's drop) and a mechanism (math in, weak spot found, price out) that reads best as motion. AI is a machine with a probe that tests padlock pins and never has a face. Only the Comptroller's clerk and the Texan at the table have faces, both invented. No real place, person or likeness is drawn, and nothing is shared with posts 1 (TSMC, Brazos County) or 3 (Starbase, Cameron County).

Claims. Every figure and quote was read today in the KWTX and KSAT carriage of the Tribune story. NSA and AI claim confirmed separately by AP (via NBC DFW) and Reuters (via GV Wire). Price figures corroborated by AP ($48,260, 8.1%) and CryptoSlate (about $47,580 Monday). First buy date and price confirmed by KPRC (Dec 2025). HB 815 terms read in the filed bill text on capitol.texas.gov. Details in claims.json.

Claims cut.
- "first drop under $50,000 in three years" (other outlets say first since 2024)
- any current dollar value of the reserve (no source gives one)
- ETF versus spot holdings and the exact date of the second buy
- Mitch Little quote (kept in claims.json, not used, to keep the copy short)

Single origin. $86,937 for the second buy appears only in the Tribune story (the Comptroller's figure). Kept with attribution in LinkedIn only, not on screen.

Caveats in the copy. The NSA did not single out Bitcoin and federal officials said the finding is not an immediate and widespread threat. Copy says the scare "added to" the slide and never that AI caused the whole loss.

site_page. No page under docs/ covers the Bitcoin reserve, the Comptroller or HB 815. Used the state policy hub https://texasaidocket.com/topic/state-policy/ as the nearest built page.

vo_script.txt. Each line is the slide headline plus its body sentence, because deck_reel speaks both for each scene. This differs from the brief, which said bodies only. Estimated 62.8 s of a 66.3 s budget. Reel length estimate 59.5 s.

Timing fields to fill after alignment (from words.json). In scene_plan.json every line start_s, end_s, accent_word_s, every shot start_s, duration_s and action.peak_s, every sound at_s, hook_answered_at_s and length_s. In the scene scripts the constants marked "refill from words.json" at the top of each draw block (S1 PEAK, S2 HIT1 HIT2, S3 LAND, S4 DROP WEAK, S5 WEAK SOLD, S6 COUNTY, S7 GAMB DEC, S8 PATCH CITY), if a word lands more than 0.3 s away.

Checks run. director_room.py check --plan-only passed with no problems. velocity.py check-copy passed every platform. Its story check could not run because Upload-Post history is unreachable from here, so the seven day story rule still needs a run. public_copy_problems and pinterest_copy_problems passed. node --check passed on every scene and hero, with no random, clock or external URL. Scenes were previewed offline with librsvg (no Chromium here), so plate and motion checks still need the real renderer.

Uncertainties.
- Transitions are all cross-fades because the renderer only cross-fades.
- Scenes 2 and 3 have the lowest motion in the offline proxy and may need a look under sound_motion_check.
- The Lyria beat is made at render, so music.track_id and bpm in scene_plan.json are placeholders. No caption credits music.
