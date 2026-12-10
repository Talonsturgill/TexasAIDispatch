# velocity-2026-12-10-3 notes (round 1 director pass)

**Take.** Starbase's city commission, two of whose three members work for SpaceX, approved a city tax break for SpaceX's $24 billion AI campus. Twenty-two days earlier Cameron County voted 3 to 2 against even hearing a separate county break.

**Format.** Six SVG scenes (1080x1350, 12 s rigs, window.txMotion kept). Each scene is a new fact. hero.html is untouched. About 35.3 s, estimated.
1. The agreement with its site plan (35 turbines, gas line, power line into a computer hall). $24B · PER CITY NOTICE lands on "billion". Cut to a close as a stamp slams into the approval box on "yes".
2. Three commissioners at the dais. The camera pushes right on "Two" and two of them lift work badges on "work". The third turns to look.
3. Insert. A request folder is pushed across the county bench under a CAMERON COUNTY plaque. Wide. The vote board flips 3, then 2, then AGAINST. The gavel comes down on "hearing".
4. A crane lifts a beam over the empty flat on "promises". Low wide on a steel frame, a beam seats on "$5" with sparks. $5B lands, then 100, and 100 hard hats fill in.
5. A city clerk raises the signed agreement on "deal". Close on a tray as 26 vouchers stack, the 26th on "26". OVER $556M lands on "million". A clip snaps on "2051".
6. Outside city hall a worker lifts a badge on "workers" and raises a hand on "vote". The neighbour turns to look. The camera pushes into the posted agreement and lands it where frame 0 shows it, so the loop restarts on the same page.

**Layout (T4/T5).** All words and acting sit in the scene strip y 190 to 310, x 180 to 850. That maps to reel y about 905 to 1035, inside 240 to 1248 and above the caption band. Labels are 50 px, numbers 84 px, the plaque 50 px and the board digits 100 px. Bodies and sets run under the band. Kickers are the opening words of each headline, so the engine's text never shows a payoff early (P4). Every headline is a setup or a question. The payoffs are in the bodies and land in the picture on the word.

**Facts settled this round.** No copy says Starbase gave the same break the county turned down. The county vote is now "a separate county break". No copy says the SpaceX-employee commissioners voted. LinkedIn says no record lists the roll call or any recusal. The mayor is one of the two SpaceX employees, not a third. "$24 billion AI campus" replaces "AI power plant", and the long posts say first phases. The zero-tax intent is in LinkedIn and YouTube only, as a non-binding resolution. It is cut from the voice and the pictures, along with the old tax bill. "Guarantees" is gone from Facebook. Unsourced LinkedIn lines are cut. c11 and c13 moved to claims.json's cut list. c12's credit is fixed.

**Timing is estimated.** Every PEAK in the scene scripts (seconds from slide start) and every start_s, peak_s, accent_word_s and hook_answered_at_s in scene_plan.json is an estimate at 2.6 words a second, from /home/claude/work/d3/est.py. Re-key them against words.json once the voice is re-recorded. Slide starts are estimated at 0, 5.71, 10.46, 16.37, 22.66 and 31.67. Edit the PEAK lines in `_src/build_r1.py` and run `python3 _src/build_r1.py`. `_src/build.py` is the old seven-scene source, kept for reference. Do not run it, because it would overwrite the new scenes.

**Needs a render.** scene-01..06.png, the -plate.png and the -plate.mp4 files are stale. They are from the old cut. scene-07 and its files are deleted. Frames were checked only with a librsvg preview. librsvg ignores font-stretch, so label text overlaps in the preview. The label boxes are measured for Archivo at 64% width and fit in a browser. Thumbnail differences between scenes in the preview are all above 12, against a floor of 6.

**Outside this folder.** The site page https://texasaidocket.com/item/tx-2026-0246/ still says the vote is pending (fact checker note 3). Update it before publishing.

Originals of every file changed this round are in `_src/r0_backup/`.
