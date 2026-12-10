"""Round 3: the judge's five folder fixes and the sound list, applied to the round 2 plan.
Run once from P: python3 _src/plan_r3.py. Reads _src/r0_backup/scene_plan_before_r3.json."""
import copy, json
from pathlib import Path
HERE = Path(__file__).resolve().parent; OUT = HERE.parent
plan = json.loads((HERE / "r0_backup/scene_plan_before_r3.json").read_text())
S = {sh["shot_id"]: sh for b in plan["beats"] for ln in b["lines"] for sh in ln["shots"]}

# S8: three metaphors for the key idea, and why the badges won
plan["key_idea"] = {
    "idea": "The people approving SpaceX's tax break draw SpaceX paychecks: a conflict of interest.",
    "candidates": [
        {"metaphor": "Work badges lifted at the dais. Two of the three commissioners raise SpaceX ID badges as the voice says work.",
         "for": "Acts on the line's own word (work) and counts two of three in one image.", "against": "Needs the dais set and three cast."},
        {"metaphor": "One person on both sides of a counter, handing the agreement across to themself.",
         "for": "Reads instantly as self-dealing.", "against": "It claims more than the facts. One commissioner is not both parties, and no line says the members negotiated the deal."},
        {"metaphor": "A SpaceX logo glowing on the city's vote board.",
         "for": "Simple and bold.", "against": "A brand on screen before the payoff (H6), and it says SpaceX controls the vote, which no source says."}],
    "pick": "Work badges lifted at the dais (s2-a)",
    "reason": "It is the only one that shows exactly what the sources say, two of three members employed by SpaceX, and it lands on the spoken word work at 9.55, so the image and the line arrive together (P2, P5). The other two overstate the facts."}

# C1: obstacles that live in the world
S["s1-b"]["characters"][0]["obstacle"] = "Cameron County would not even hear SpaceX's request for its own break."
S["s5-a"]["characters"][0]["obstacle"] = "The 26 payments do not finish until 2051."

# H8: a visible change by 1.5 s in s1-a
a = S["s1-a"]
a["what_the_viewer_sees"] = ("The agreement lies on a desk with its site plan across the top: rows of spinning turbines and a gas line. "
    "On SpaceX's the orange power line draws from the turbines into the computer hall. The tag $24B lands over it and the hall's server racks light up.")
for p in a["props_and_labels"]:
    if p["id"] == "site-plan":
        p["in_frame"] = "turbines turning and the gas line, the whole shot"
a["props_and_labels"].insert(5, {"id": "power-line", "carries_words": "SpaceX's", "text_on_screen": "",
    "in_frame": "draws from the turbines into the computer hall from 0.66 and reaches it on SpaceX's at 1.06 (H8)"})

# R2, C11: s3-b becomes the wide to "against" and s3-c the close from "against"
ln3 = next(ln for b in plan["beats"] for ln in b["lines"] if ln["line_id"] == "s3-l1")
b_ = S["s3-b"]; c = copy.deepcopy(b_)
b_.update({"start_s": 13.5, "duration_s": 1.48, "framing": "wide on the bench and vote board",
    "what_the_viewer_sees": "The presiding judge raises a gavel while the vote board flips to 3, then 2. A member of the court sits on each side.",
    "what_it_adds_beyond_the_words": "A split-flap board counting the tally makes the margin readable, and the raised gavel shows the court about to rule.",
    "action": {"who": "the judge", "verb": "raises the gavel", "peak_s": 13.71, "peak_word": "voted"},
    "carry_into_next_cut": "Cut on action: the board stays the anchor and the close lands as AGAINST lights.",
    "transition": "hard cut"})
b_["characters"] = [
    {"cast_id": "county-judge", "acts_on_words": "voted", "verb": "raises the gavel", "objective": "Call the vote.",
     "obstacle": "The court is split.", "entrance": "E1", "reacts_to": "the request on the bench"},
    {"cast_id": "county-member", "acts_on_words": "voted", "verb": "watches the board count", "objective": "Refuse even a hearing.",
     "obstacle": "Two colleagues wanted one.", "entrance": "E1", "reacts_to": "the board counting the vote"}]
b_["props_and_labels"] = [p for p in b_["props_and_labels"] if p["id"] != "against"]
for p in b_["props_and_labels"]:
    if p["id"] == "gavel": p["in_frame"] = "raised on voted at 13.71 and held up to the cut"
    if p["id"] == "tally": p["in_frame"] = "the board reads 0-0, flips to 3 on three at 14.11 and 2 on two at 14.72"
b_["camera"] = {"move": "locked off", "motivated_by": "The board is the event so the frame holds still while it counts."}
b_["sound"] = [{"type": "sfx", "what": "split-flap clatter", "at_s": 14.11, "why": "Each digit lands on its number, three then two."}]
b_["caption_chunk"] = "It voted 3 to 2"
c.update({"shot_id": "s3-c", "start_s": 14.98, "duration_s": 1.93, "framing": "close on the vote board and the member on the right",
    "what_the_viewer_sees": "Close on the board as AGAINST lights in orange beside 3-2. The member on the right reads it, then shakes their head. "
        "The judge's raised arm at the left edge drops out of frame on hearing.",
    "what_it_adds_beyond_the_words": "The close makes AGAINST the one thing in frame, and the member's head shake after the light shows a person refusing, not only a number.",
    "action": {"who": "the vote board", "verb": "lights AGAINST", "peak_s": 14.98, "peak_word": "against"},
    "carry_into_next_cut": "The gavel leaves frame on hearing and the cut goes straight to the site at night.",
    "transition": "hard cut"})
c["characters"] = [
    {"cast_id": "county-member", "acts_on_words": "against", "verb": "shakes their head", "objective": "Refuse even a hearing.",
     "obstacle": "Two colleagues wanted one.", "entrance": "E1", "reacts_to": "the board lighting AGAINST",
     "note": "The shake starts at 15.18, 0.2 s after AGAINST lights (C11), and ends by 15.93. The mouth stays shut (no lip sync on the narrator's word)."},
    {"cast_id": "county-judge", "acts_on_words": "hearing", "verb": "brings the gavel down out of frame", "objective": "Close the item.",
     "obstacle": "The court is split.", "entrance": "E1", "reacts_to": "the vote on the board"}]
c["props_and_labels"] = [p for p in c["props_and_labels"] if p["id"] in ("kicker-3", "headline-3", "court", "tally", "against", "gavel")]
for p in c["props_and_labels"]:
    if p["id"] == "court": p["in_frame"] = "the panelled wall, the member's tall chair and the bench edge, the whole shot"
    if p["id"] == "tally": p["in_frame"] = "the board reads 3-2, the whole shot"
    if p["id"] == "against": p["in_frame"] = "lights in orange on the close's first frames, 14.98 to 15.08, and holds"
    if p["id"] == "gavel": p["carries_words"] = "hearing"; p["in_frame"] = "the judge's raised arm at the left edge, down and out of frame on hearing at 16.04"
c["camera"] = {"move": "hard cut in to a 1.4x close, locked off", "motivated_by": "The word against is the turn of the line, so the camera goes to the board that shows it."}
c["sound"] = []
c["caption_chunk"] = "against even a hearing"
i = ln3["shots"].index(b_); ln3["shots"].insert(i + 1, c)

# A5, A6, A7: five effects and one street bed in 36 s, never two effects under one word
keep = {("s1-b", "rubber stamp thump"), ("s2-a", "two soft clicks of badge reels"), ("s3-b", "split-flap clatter"),
        ("s4-b", "beam seating with a clank"), ("s5-b", "binder clip snap"),
        ("s6-a", "street hum and a far launch pad generator"), ("s6-b", "street hum carries under the hold")}
for b in plan["beats"]:
    for ln in b["lines"]:
        for sh in ln["shots"]:
            sh["sound"] = [s for s in sh.get("sound") or [] if (sh["shot_id"], s["what"]) in keep]
plan["sound_note"] = ("Round 3 (A5, A6). Five designed effects in 36.16 s (stamp 5.40, badge clicks 9.55, split-flap 14.11, beam clank 20.00, "
    "binder clip 30.49), about 6 per 45 s, plus the street bed under line 6. At most one effect sounds under any word, so voice, music and one effect is the most "
    "that plays at once. The winch, wind and welding under 17.12 to 20.05 are cut. The engine renders no effects yet (deck_reel has no sfx path), so this list is for that layer.")
plan["timing_note"] += (" Round 3: s3-b is split at against (14.98) into the wide s3-b (13.50 to 14.98) and the close s3-c (14.98 to 16.91); "
    "scene-01 PEAK.spacex 1.06 draws the power line (H8); scene-03 CUT2 = PEAK.against = 4.00.")
(OUT / "scene_plan.json").write_text(json.dumps(plan, indent=1, ensure_ascii=False))
print("ok")
