"""Round 2: re-key scene_plan.json to words.json and the cut's timeline, and list every element in frame
per shot (P4). Run once from P: python3 _src/plan_r2.py. Reads _src/r0_backup/scene_plan_before_r2.json."""
import json
from pathlib import Path
HERE = Path(__file__).resolve().parent; OUT = HERE.parent
plan = json.loads((HERE / "r0_backup/scene_plan_before_r2.json").read_text())
starts = json.loads((OUT / "animatic.json").read_text())["timeline"]["starts"]
END = 36.16
L = {ln["line_id"]: ln for b in plan["beats"] for ln in b["lines"]}
S = {sh["shot_id"]: sh for ln in L.values() for sh in ln["shots"]}

def prop(i, words, text, note=None):
    d = {"id": i, "carries_words": words, "text_on_screen": text}
    if note: d["in_frame"] = note
    return d

# line spans: scene start to next scene start (words.json, animatic.json timeline.starts)
spans = list(zip(starts, starts[1:] + [END]))
acc = {"s1-l1": ("billion", 2.48), "s2-l1": ("work", 9.55), "s3-l1": ("against", 14.98),
       "s4-l1": ("billion", 20.53), "s5-l1": ("million", 26.98), "s6-l1": ("vote", 33.71)}
for k, (lid, (a, b)) in enumerate(zip(L, spans)):
    ln = L[lid]; ln["start_s"], ln["end_s"] = round(a, 2), round(b, 2)
    ln["accent_word"], ln["accent_word_s"] = acc[lid]

def shot(sid, start, end, peak_s, peak_word=None):
    sh = S[sid]; sh["start_s"] = round(start, 2); sh["duration_s"] = round(end - start, 2)
    sh["action"]["peak_s"] = peak_s
    if peak_word: sh["action"]["peak_word"] = peak_word

shot("s1-a", 0.0, 4.70, 2.48, "billion"); shot("s1-b", 4.70, 5.99, 5.40, "yes")
shot("s2-a", 5.99, 10.98, 9.55, "work")
shot("s3-a", 10.98, 13.50, 12.49, "County"); shot("s3-b", 13.50, 16.91, 14.98, "against")
shot("s4-a", 16.91, 19.33, 18.63, "promises"); shot("s4-b", 19.33, 23.40, 20.53, "billion")
shot("s5-a", 23.40, 25.71, 25.13, "deal"); shot("s5-b", 25.71, 32.04, 26.98, "million")
shot("s6-a", 32.04, 34.07, 33.71, "vote")

# sound times equal their visual peaks (A7)
snd = {"s1-a": [0.0, 3.41], "s1-b": [5.40], "s2-a": [6.67, 9.55], "s3-a": [10.98], "s3-b": [14.11, 16.04],
       "s4-a": [16.91, 16.91], "s4-b": [20.0, 20.05], "s5-a": [24.38], "s5-b": [25.71, 30.49]}
for sid, ts in snd.items():
    for s, t in zip(S[sid]["sound"], ts): s["at_s"] = t
S["s1-a"]["sound"][1]["why"] = "The computer hall's racks light up as campus is said."
S["s3-b"]["sound"][0]["why"] = "Each digit lands on its number, three then two."
S["s4-b"]["sound"][0]["why"] = "The beam seats on five."
S["s5-a"]["sound"][0]["why"] = "The page rises from the counter before deal."
S["s5-b"]["sound"][0]["why"] = "Each payment lands with its own sound, from Over to 26."

# kickers (copy.json, never voiced) and headlines (voiced word for word), listed in every shot of their scene
K = {1: ("kicker-1", "Tax break", "TAX BREAK"), 2: ("kicker-2", "Who", "WHO"), 3: ("kicker-3", "SpaceX", "SPACEX"),
     4: ("kicker-4", "In return", "IN RETURN"), 5: ("kicker-5", "Starbase's", "STARBASE'S"), 6: None}
H = {1: "Tax break for SpaceX's $24 billion AI campus", 2: "Who runs Starbase?", 3: "SpaceX asked Cameron County too",
     4: "In return SpaceX promises", 5: "Starbase's side of the deal", 6: "Should SpaceX workers vote on SpaceX's tax break?"}
def words_of(n):
    out = []
    if K[n]: out.append(prop(K[n][0], K[n][1], K[n][2], "the engine's kicker row, the whole scene"))
    out.append(prop(f"headline-{n}", H[n].rstrip("?"), H[n], "the engine's headline, the whole scene"))
    return out

S["s1-a"]["props_and_labels"] = words_of(1) + [
    prop("desk", "Tax break", "", "the wood desk under the page, the whole shot"),
    prop("agreement", "Tax break", "", "the agreement page and its ruled text lines, the whole shot"),
    prop("site-plan", "AI campus", "", "turbines turning, the gas line and the orange power line, the whole shot"),
    prop("computer-hall", "AI campus", "", "the hall's racks, lit from 3.41 to 3.96 on campus"),
    prop("approval-box", "said yes", "", "the empty dashed box, the whole shot"),
    prop("tag-24b", "$24 billion", "$24B · PER CITY NOTICE", "lands on billion at 2.48 and holds to the cut at 4.70")]
S["s1-b"]["props_and_labels"] = words_of(1) + [
    prop("agreement", "Tax break", "", "the page's ruled lines and signature rules around the box, the whole shot"),
    prop("approval-box", "said yes", "", "the dashed box the stamp comes down on, the whole shot"),
    prop("stamp", "said yes", "", "the rubber stamp in the hand, slams on yes at 5.40"),
    prop("check-mark", "yes", "", "the orange check, from 5.40 to the cut")]
S["s1-b"]["what_the_viewer_sees"] = ("Close on the approval box. A hand with a rubber stamp comes in mid-swing, rises and slams "
                                    "down on yes. An orange check fills the box and the stamp lifts off the page.")
S["s2-a"]["props_and_labels"] = words_of(2) + [
    prop("dais", "runs Starbase", "", "the panelled wall, three tall chairs and the long desk, the whole shot"),
    prop("agendas", "runs Starbase", "", "the agenda pages under their hands, the whole shot"),
    prop("badges", "work for SpaceX", "", "two work badges, face down until they go up on work at 9.55")]
S["s3-a"]["props_and_labels"] = words_of(3) + [
    prop("bench", "asked Cameron County", "", "the county's panelled wall and bench top, the whole shot"),
    prop("plaque", "Cameron County", "CAMERON COUNTY", "on the wall above the bench, the whole shot"),
    prop("folder", "asked", "", "the request folder, pushed across and stopped on County at 12.49")]
S["s3-a"]["characters"] = [{"cast_id": "spacex-rep", "acts_on_words": "SpaceX asked", "verb": "pushes the request folder across the bench",
    "objective": "Get the county to hear its own tax break request.", "obstacle": "The court has not agreed to hear it.",
    "entrance": "E1"}]
S["s3-a"]["what_the_viewer_sees"] = ("A hand in a dark sleeve with an orange cuff pushes a request folder across the county's bench, "
                                    "under the CAMERON COUNTY plaque, and stops it on County.")
S["s3-b"]["props_and_labels"] = words_of(3) + [
    prop("court", "Cameron County", "", "the panelled wall, two tall chairs and the bench, the whole shot"),
    prop("folder", "asked", "", "the request folder on the bench in front of the judge, the whole shot"),
    prop("tally", "3 to 2", "3–2", "the board reads 0–0, flips to 3 on three at 14.11 and 2 on two at 14.72"),
    prop("against", "against", "AGAINST", "lights in orange on against at 14.93"),
    prop("gavel", "hearing", "", "up on voted at 13.71, struck on hearing at 16.04")]
S["s4-a"]["props_and_labels"] = words_of(4) + [
    prop("site", "SpaceX promises", "", "the night sky, the Gulf line, the empty salt flat and its survey flags, the whole shot"),
    prop("crane", "SpaceX promises", "", "the tower crane, jib, cab and cable, the whole shot"),
    prop("beam-a", "promises", "", "the steel beam on the hook, lifted into the light by promises at 18.63")]
S["s4-b"]["props_and_labels"] = words_of(4) + [
    prop("site", "At least $5 billion", "", "the night sky, the Gulf line and the salt flat, the whole shot"),
    prop("steel-frame", "At least $5 billion", "", "four columns and five beams, the whole shot"),
    prop("beam-b", "$5 billion", "", "the second beam on its cable, seated on $5 at 20.0, sparks at the joint to 21.0"),
    prop("tag-5b", "$5 billion", "$5B · PER KRGV", "lands on billion at 20.53 and holds to the scene's end"),
    prop("jobs-100", "100 full-time jobs", "100", "lands on 100 at 21.99, its 100 hard hats fill to jobs at 23.22")]
S["s5-a"]["props_and_labels"] = words_of(5) + [
    prop("city-hall", "Starbase's side", "", "the panelled wall and the counter at Starbase city hall, the whole shot"),
    prop("window", "Starbase's", "", "the window with the launch tower and its blinking light, the whole shot"),
    prop("signed-agreement", "deal", "", "the page with its site plan and orange check, raised beside the face by deal at 25.13")]
S["s5-b"]["props_and_labels"] = words_of(5) + [
    prop("counter", "Starbase's side", "", "the panelled wall, the counter and the open ledger, the whole shot"),
    prop("tray", "payments", "", "the payments tray, the whole shot"),
    prop("vouchers", "26 payments", "", "the first lands on Over at 25.71, the 26th on 26 at 27.94"),
    prop("tag-556m", "Over $556 million", "OVER $556M · PER KRGV", "lands on million at 26.98 and holds to the scene's end"),
    prop("clip", "through 2051", "", "drops and snaps shut on 2051 at 30.49")]
S["s5-b"]["what_the_viewer_sees"] = ("Payment vouchers drop one by one into a tray on the counter, the first on Over and the 26th "
                                    "on 26. OVER $556M lands beside the stack on million, and a binder clip snaps onto it on 2051.")

# s6: the question on the two neighbours, then the payoff hold on the posted page (R3, L2)
a = S["s6-a"]
a["framing"] = "medium wide on two neighbours outside city hall"
a["what_the_viewer_sees"] = ("Outside city hall at night a worker lifts a work badge on workers, then raises a hand on vote. "
                             "The neighbour beside them glances at the badge, then turns to the raised hand.")
a["what_it_adds_beyond_the_words"] = ("One neighbour has a badge and one does not, so the question is about who gets a say, "
                                      "and the posted agreement sits on its board between them.")
a["characters"][0]["verb"] = "lifts a badge and raises a hand"
a["characters"][1].update({"acts_on_words": "SpaceX workers", "verb": "glances at the badge, then turns to the raised hand",
                           "reacts_to": "the badge and the raised hand"})
a["props_and_labels"] = words_of(6) + [
    prop("city-hall", "vote", "", "the night sky, city hall's front with its lit windows and the sidewalk, the whole shot"),
    prop("notice-board", "tax break", "", "the board on its post with the agreement pinned to it, the whole shot"),
    prop("badge", "SpaceX workers", "", "the worker's badge, up beside the face by workers at 33.14")]
a["camera"] = {"move": "locked off", "motivated_by": "The raised hand and the turning head are the only motion, so they read at once."}
a["carry_into_next_cut"] = "The board between them is what the cut goes to."
a["transition"] = "hard cut"
a["sound"] = [{"type": "ambience", "what": "street hum and a far launch pad generator", "at_s": 32.04,
               "why": "Places the question on the city's own street."}]
a["caption_chunk"] = "Should SpaceX workers vote on"
b = {"shot_id": "s6-b", "start_s": 34.07, "duration_s": round(END - 34.07, 2), "payoff_hold": True,
     "framing": "full frame on the posted agreement, frame 0's framing",
     "what_the_viewer_sees": ("Hard cut on on to the posted agreement filling the frame, its site plan running and the orange "
                              "check in the box, the board's teal edge and pin around it. It holds still to the last frame."),
     "what_it_adds_beyond_the_words": ("The question lands on the signed page itself, check already in the box, so the viewer "
                                       "weighs a done deal, and the page sits where frame 0 opened."),
     "action": {"who": "the cut", "verb": "lands on the posted agreement", "peak_s": 34.07, "peak_word": "on"},
     "characters": [],
     "props_and_labels": words_of(6) + [
         prop("posted-agreement", "SpaceX's tax break", "", "the page with turbines turning, lit racks and the orange check, the whole shot"),
         prop("notice-board", "tax break", "", "the board's teal edge, its orange pin, the post below and city hall's wall behind, the whole shot")],
     "camera": {"move": "locked off, the named payoff hold", "motivated_by": "The payoff holds still so the question is read on the agreement itself."},
     "carry_into_next_cut": "The page lands where frame 0 shows it, so the replay starts on the same page.",
     "transition": "match cut on loop",
     "sound": [{"type": "ambience", "what": "street hum carries under the hold", "at_s": 34.07,
                "why": "The street sound carries over the cut so the hold stays outside city hall."}],
     "caption_chunk": "SpaceX's tax break?"}
L["s6-l1"]["shots"] = [a, b]

plan["cast"]["spacex-rep"] = {"named_as": "SpaceX"}
plan["hook_answered_at_s"] = 9.55
plan["payoff_frame"] = ("The posted agreement with its orange check fills the frame and holds while the voice asks whether "
                        "SpaceX workers should vote on SpaceX's tax break, the same page frame 0 opens on.")
plan["payoff_hold"] = {"shot_id": "s6-b", "start_s": 34.07, "end_s": END, "seconds": round(END - 34.07, 2)}
plan["ending"]["loops_to_frame_0"] = ("Yes. The payoff hold frames the posted agreement exactly where frame 0 shows it, "
                                      "a match cut on the same page; no fade to black.")
plan["length_s"] = END
plan["timing_note"] = ("Round 2. Every time is from words.json (whisper on the recorded voice) and animatic.json timeline.starts "
    "(0, 5.99, 10.98, 16.91, 23.4, 32.04, end 36.16). Lines span scene start to next scene start. Peaks are accent word starts. "
    "Each scene's PEAK constants in _src/build_r1.py equal word start minus scene start. Whisper writes 'A.I.' (two tokens to "
    "the timing check) for AI and 'worked' for work; the take transcript in animatic.mp4.render.json reads 'AI' and 'work'.")
(OUT / "scene_plan.json").write_text(json.dumps(plan, indent=1, ensure_ascii=False))
print("ok")
