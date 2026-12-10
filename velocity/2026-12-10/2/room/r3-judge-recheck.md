# Round 3 close, judge recheck. velocity-2026-12-10-2

Judged: scene_plan.json (19:22), scene-03/04/05.html (r4 patch, 19:21 to 19:22), the other rigs unchanged, room/r3-judge.md (its evidence carried where nothing changed), the "Round 4 pass" section of room/r3-director.md, and the rough cut animatic.mp4 (18:43). The cut predates the r4 patch, so T5 is computed from the rig colours and P4 is checked against the rigs' element ids and cameras plus the cut's frames (animatic_frames t006.36, t008.90, t011.44, t031.79, t036.88 and my grabs at 2.0, 4.6, 17.5, 19.5, 25.6 and 39.6 s). r4 changed colours and signal timing only, not framing, so the cut's framing still stands for P4.

Checks run from the repo root.
- `director_room.py timing scene_plan.json --words words.json`: ok, no problems. All 16 beats on their words.
- `director_room.py check scene_plan.json --script vo_script.txt`: only ["room", "the plan never went through the room"], which this room answers.

## The two r3 hard fails, rechecked

### T5 contrast: fixed (computed, WCAG relative luminance)

Every text fill in the six rigs and the ground it sits on:

| Text | Fill on ground | Ratio |
| --- | --- | --- |
| First label lines (scene-03 l28, scene-04 l68 incl. the ", DECEMBER 4" swap at l149, scene-05 l32) | #FF6B4F on #1F1D24 | 5.93:1 (was #D63A25, 3.57:1) |
| Second label lines, OPENAI / ANTHROPIC plates, $47,804 readout | #EFE6D2 on #1F1D24 | 13.43:1 |
| Plate fill at runtime (scene-03 l127 to l128 now set nA, nB to #1F1D24, no red swap left) | cream on #1F1D24 | 13.43:1 (was 3.77:1 on red) |
| Split-flap digits (scene-02 d0 to d6) | #EFE6D2 on #2B2932 | 11.54:1 |
| $10 MILLION (s1, s6), HB 815, YOUR CITY band, NOV/OCT 2025 | #1F1D24 on #EFE6D2 | 13.43:1 |

No rig text uses #D63A25 now (grep of every `<text` and every runtime `fill` swap). The only remaining #D63A25 fills are tiles, cracks, lenses, keys, bars, needle and the labels' 8 px side bar, none of which is text. Engine layers (kicker, headline, captions) are unchanged and passed in r3: kicker (214,226,250) and headline ink (246,248,252) on the dark scrim, accent lifted by readable_accent to luminance 150 or more, captions on the (8,6,15,214) band. Size was already clear. **T5: no.** Confirm on the re-render, since the cut still shows the old red plates (my grab at 19.5).

### P4: fixed

Every element id in each rig, matched to its shot's camera and the frames:

| Shot | On screen (rig and frame) | Listed now |
| --- | --- | --- |
| s1-a | hands, stack, loose bills, cut line, ghost, tag, kicker (press hidden until 3.95) | state-hands, money-stack, loose-bills, cut-line, ghost-outline, tag-10m, kicker, band-state |
| s1-b | hands, half stack, ghost, tag, press, bills, new coin, kicker (grab 4.6) | all of these |
| s2-a | clerk, board, ticket, stamp and pad, check, kicker (t008.90). Counter, wall are set | all of these |
| s2-b | calendar, torn page, ring, clerk hand, kicker (t011.44) | all of these |
| s3-a | lock, tiles, crack, machine A, label, kicker | all of these |
| s3-b | lock, tiles, cracks, both machines, both plates, kicker (grab 19.5) | all of these |
| s4-a | traders, keys, ticker, step, label, kicker | all of these |
| s4-b | traders' arms and hands, keys, ticker with step, pin, dated label, kicker (grab 25.6) | traders (new), sell-keys, ticker-step, pin, label-c5, kicker |
| s5-a | dial, needle, arc, mark, hub coin, readout, kicker | all of these |
| s5-b | dial, needle, arc, hub coin, bars, label, kicker; readout out of frame (t031.79) | all of these |
| s6-a | texan, table, page, HB 815 tag, stack, kicker | all of these |
| s6-b | texan, YOUR CITY stack, kicker (t036.88) | texan, stack-city, look, kicker |
| s6-c | hands, stack, ghost, tag, kicker (grab 39.6) | all of these |

s1-a's what_the_viewer_sees now matches the rig (hands ease open still holding the half stack). s6-b's removed_and_why no longer claims a false length rank. **P4: no.**

Noted, not a fail. The kicker entries in second shots carry words of the shot's own line because the checker demands it, so the NSA kicker claims "OpenAI and Anthropic made the models" and the TRADERS kicker claims "That". The element is named, but those words are not what it shows. The honest fix is engine side: let the checker accept a word already spoken in the scene, or end the kicker with the scene's first shot.

## Hard fails

All r3 "no" findings carry over unchanged (H1, H2, H3, S2, P1, P2, P7, C1, C2, C4, M1, A1, A2, A3, A5, A7, A9, T1, T2, T4, L1, detectors 1, 2, 4, 9, open fact flag). r4 adds nothing that breaks them. Removing the lock jolt and moving the lens flash to 'models' adds no linear motion (M1) and no idle stretch (detector 4: the probe, tile, crack and plate still move in s3).

| Item | Fail? |
| --- | --- |
| T5 | no (above) |
| P4 | no (above) |
| A7 | no. Still no effects in the cut |

**Hard fails: 0.**

## Scored items

### Hook, 20 of 20. Unchanged from r3.

### Story, 15 of 15. Unchanged. b4 to b5 THEREFORE holds on c5 and c7 (moderate confidence).

### Picture and words, 13 of 20
- Every shot adds beyond its words, 0 of 6. Unchanged. s2-b still only shows the date the voice says (the director concedes this). The s1-b coin still pops out behind the state's right hand and crossfades in about 0.3 s, and the press is still clipped by the right edge (grab 4.6).
- No line over 3 s without a change, 4 of 4.
- One signal per key word, **2 of 3** (was 0). Fixed: "first" fires only the bar pop (scene-05 l91 to l95, mark dark, arc fixed at 18 px). "weak" fires the red tile and its crack, with the label 0.22 s later in sequence, and no jolt or flash. Still stacked: on "Anthropic" (scene-local 4.68) machine B's probe hits, tile 4 turns red, crack 3 starts and the ANTHROPIC plate stamps in with its 1.06 to 1 scale pop from 4.62, all in the same 0.1 s. "OpenAI" (3.82) has the same two-at-once: probe A's tap on its tile plus the OPENAI plate pop. P6 says never several at once. I am taking off one point, not all three, because two of the three words flagged in r3 are now clean.
- Adjacent pairs carry meaning, 4 of 4.
- Sound-off test, 3 of 3.

### Characters, 15 of 15. Unchanged. Adding traders to s4-b is correct.

### Cuts and motion, 15 of 15. Unchanged. The s6-b field is corrected.

### Sound, 3 of 10. Judged as it stands. The engine has no effects path, so the cut has 0 effects against the 4 to 8 required (0 of 4). Music edits and ending 3 of 3. Pace 113 wpm (0 of 3).

### Ending, 3 of 5. Loop 3 of 3. Length 40.69 s against L3's 20 to 35 s (0 of 2).

**Total: 84 of 100.** Hook 20, Story 15, Picture and words 13, Characters 15, Cuts and motion 15, Sound 3, Ending 3.

## Verdict

**HOLD.** 0 hard fails, 84 points. The bar is 85.

## Exact fix needed (one point, a rig change only)

- scene-03: take the stamp off each plate's word. Either drop the plate's 1.06 to 1 scale pop and fade it in flat over 0.15 s, or start each plate 0.22 s after its hit (OAI + 0.22, ANT + 0.22), the same offset the s3-a label already uses. Then the probe hit and red tile are the one signal on "OpenAI" and on "Anthropic". That earns the last point of P6 (85, pass). It keeps T4, since the plate positions do not change.
- Then re-render the plates and the cut, and confirm T5 on the frames (plates dark, label first lines #FF6B4F).

Worth doing but not needed for 85: give s2-b a fact the voice does not say, and bring the s1-b coin in front of the hand for at least 0.5 s with the press fully in frame (+6). The effects path (+4) and voice pace and length (+5) are engine and voice work.
