"""Builds scene_plan.json from the estimated timings in _src/timing_est.json.

Every *_s field here is an estimate (2.85 words a second). After the real voice is aligned,
rerun this with the real word times in timing_est.json (same shape) and update PEAK in build.py.
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
T = json.loads((HERE / "timing_est.json").read_text())
LINES = [l.strip() for l in (ROOT / "vo_script.txt").read_text().splitlines() if l.strip()]


def wt(n, word, nth=1):
    """Absolute time of the nth occurrence of word in scene n."""
    k = 0
    for w, s, _ in T[n - 1]["words"]:
        if w.strip(".,?!").lower() == word.lower():
            k += 1
            if k == nth:
                return round(s, 2)
    raise KeyError((n, word))


def start(n):
    return round(T[n - 1]["start"], 2)


def end(n):
    return round(T[n - 1]["start"] + T[n - 1]["hold"], 2)


def char(cid, words, verb, obj, obs, ent="E1", reacts=None):
    c = {"cast_id": cid, "acts_on_words": words, "verb": verb, "objective": obj, "obstacle": obs, "entrance": ent}
    if reacts:
        c["reacts_to"] = reacts
    return c


def shot(sid, s0, s1, framing, sees, adds, who, verb, peak_s, peak_word, chars, cam, motive, carry, trans,
         props=None, sound=None, caption=None):
    sh = {"shot_id": sid, "start_s": s0, "duration_s": round(s1 - s0, 2), "framing": framing,
          "what_the_viewer_sees": sees, "what_it_adds_beyond_the_words": adds,
          "action": {"who": who, "verb": verb, "peak_s": peak_s, "peak_word": peak_word},
          "characters": chars, "props_and_labels": props or [],
          "camera": {"move": cam, "motivated_by": motive},
          "carry_into_next_cut": carry, "transition": trans, "sound": sound or []}
    if caption:
        sh["caption_chunk"] = caption
    return sh


def line(n, accent, claims, shots, nth=1):
    return {"line_id": f"s{n}-l1", "text": LINES[n - 1], "start_s": start(n),
            "end_s": round(T[n - 1]["line_end"], 2), "accent_word": accent,
            "accent_word_s": wt(n, accent, nth), "claim_ids": claims, "shots": shots}


# scene 1
s1 = line(1, "approved", ["c1", "c2"], [
    shot("s1-a", start(1), wt(1, "Starbase"), "wide",
         "Three commissioners at a dais under a night window onto the flat and the launch tower. The mayor's gavel is already rising.",
         "Boca Chica at night through glass, the lit launch tower right outside the council room, a gavel lifting before anyone answers.",
         "mayor", "raises the gavel", wt(1, "SpaceX"), "SpaceX",
         [char("mayor", "say yes", "raises the gavel", "Bring the agreement to a vote tonight.", "The county already refused it.", "E1",
               "the question of who gets to say yes"),
          char("commissioner-left", "say yes", "flips pages of the agreement", "Finish reading before the vote.", "The packet is thick.", "E1",
               "the gavel lifting")],
         "locked off", "The whole dais has to read as one body that decides.",
         "The gavel keeps rising across the cut point into the strike.", "no cut, action continues",
         sound=[{"type": "sfx", "what": "room tone with a soft wind against glass", "at_s": 0.0, "why": "Places the room beside the open flat at night."}],
         caption="Who gets to say yes?"),
    shot("s1-b", wt(1, "Starbase"), end(1), "wide",
         "The gavel comes down and an orange stamp lands on the agreement. The right commissioner speaks into the microphone and the left keeps turning pages.",
         "The decision is a single strike, quick and routine, while the sourced chip names the initial phases at twenty four billion dollars.",
         "mayor", "strikes the gavel", wt(1, "approved"), "approved",
         [char("mayor", "approved", "strikes the gavel", "Close the vote.", "Nobody outside the room can stop it.", "E1",
               "the vote on the tax break"),
          char("commissioner-right", "tax break", "talks into the microphone", "Read the motion into the record.", "The room is nearly empty.", "E1",
               "the gavel strike"),
          char("commissioner-left", "tax break", "flips pages of the agreement", "Finish reading before the vote.", "The packet is thick.", "E1",
               "the gavel strike")],
         "locked off", "The strike is the event, the camera holds still so it lands.",
         "Hard cut, topic turn, from the stamp to what the stamp pays for.", "hard cut",
         props=[{"id": "chip-24b", "carries_words": "$24 billion", "text_on_screen": "$24B INITIAL PHASES · PER CITY NOTICE"},
                {"id": "stamp", "carries_words": "approved", "text_on_screen": ""}],
         sound=[{"type": "sfx", "what": "gavel strike", "at_s": wt(1, "approved"), "why": "The vote lands on the word approved."}],
         caption="Starbase approved it"),
])

s2 = line(2, "supercomputer", ["c2", "c3", "c12"], [
    shot("s2-a", start(2), wt(2, "The"), "cutaway",
         "A cutaway under the flat. Gas pulses down a pipe into a teal turbine housing, three rotors spin and an orange cable carries power into a hall of server racks whose lights fill in.",
         "How the plant works as a chain, fuel in, rotors turning, electricity out into racks of computers on the same site.",
         "turbines", "spin and feed power", wt(2, "supercomputer"), "supercomputer",
         [], "slow push in", "Following the power from the turbines into the racks.",
         "The power cable pulse carries upward into the field of enclosures.", "no cut, action continues",
         sound=[{"type": "sfx", "what": "low turbine hum", "at_s": start(2), "why": "The machine is the subject here."}],
         caption="Gas turbines feed a supercomputer"),
    shot("s2-b", wt(2, "The"), end(2), "wide",
         "Above ground, rows of turbine enclosures across the salt flat light up orange one after another while a plume rises from the stack and a panel counts to 750 MW.",
         "Scale on the ground, thirty five enclosures covering the flat and seven hundred fifty megawatts counted on the housing panel.",
         "turbine enclosures", "light up in a wave", wt(2, "permit"), "permit",
         [], "locked off", "The count of lit enclosures has to be readable.",
         "Hard cut, topic turn, from what is built to who refused to hear it.", "hard cut",
         props=[{"id": "chip-35", "carries_words": "35 turbines", "text_on_screen": "UP TO 35 GAS TURBINES · PER NEWSWEEK"},
                {"id": "mw-panel", "carries_words": "air permit", "text_on_screen": "750 MW"}],
         sound=[{"type": "sfx", "what": "rising electrical whine", "at_s": wt(2, "permit"), "why": "Marks each enclosure switching on."}],
         caption="Up to 35 turbines"),
])

s3 = line(3, "hearing", ["c9"], [
    shot("s3-a", start(3), wt(3, "On"), "wide",
         "Five county commissioners in a wood paneled courtroom with a Texas flag waving and a clock ticking. A folder lands on the bench stamped NO HEARING.",
         "A different room and a bigger body, five members, refusing even to schedule the step a county abatement needs.",
         "county commissioners", "stamp the folder", wt(3, "hearing"), "hearing",
         [char("county-court", "Cameron County", "stamps the folder shut", "Keep county taxes in place.", "SpaceX asked for a full ten year break.", "E1")],
         "locked off", "A formal room shown flat and frontal like a public record.",
         "The folder's stamp holds while the vote board starts to roll.", "no cut, action continues",
         props=[{"id": "folder", "carries_words": "hold a hearing", "text_on_screen": "NO HEARING"}],
         sound=[{"type": "sfx", "what": "rubber stamp thump", "at_s": wt(3, "hearing"), "why": "The refusal is a physical act."}],
         caption="No hearing"),
    shot("s3-b", wt(3, "On"), end(3), "wide",
         "The vote board above the bench rolls its counters to YES 2 and NO 3 while the flag keeps waving.",
         "The split is close, two members wanted the hearing, the board makes the margin physical.",
         "vote board", "rolls its counters", wt(3, "vote"), "vote",
         [char("county-court", "3 to 2 against", "votes no", "Keep county taxes in place.", "Two members disagree.", "E1")],
         "locked off", "The counters must be readable at a glance.",
         "Hard cut, topic turn, back to the Starbase dais.", "hard cut",
         props=[{"id": "vote-board", "carries_words": "3 to 2", "text_on_screen": "YES 2 NO 3"},
                {"id": "chip-32", "carries_words": "3 to 2 against", "text_on_screen": "3-2 AGAINST A HEARING · PER NEWSWEEK"}],
         sound=[{"type": "sfx", "what": "counter clicks", "at_s": wt(3, "vote"), "why": "Each digit turning is a vote."}],
         caption="3 to 2 against"),
])

s4 = line(4, "work", ["c10", "c11"], [
    shot("s4-a", start(4), wt(4, "The"), "close",
         "Close on the three Starbase commissioners against the chamber's back wall, a framed print of the tower above them. Orange lanyards on two of them swing their ID cards around to face us. The third has none and looks across at them.",
         "Which seats belong to the company, two orange employee cards out of three, the decision seen as a badge count.",
         "ID cards", "swing around to face", wt(4, "work"), "work",
         [char("commissioner-left", "three commissioners", "looks across at the cards", "Weigh the deal on its terms.", "Outvoted by colleagues with badges.", "E1"),
          char("mayor", "work for SpaceX", "turns the badge forward", "Pass the agreement.", "The conflict is visible.", "E1")],
         "locked off", "Moved in close from the opening wide so the badges read at a glance.",
         "The mayor's lean carries into the next beat.", "no cut, action continues",
         props=[{"id": "badges", "carries_words": "work for SpaceX", "text_on_screen": ""},
                {"id": "chip-2of3", "carries_words": "work for SpaceX", "text_on_screen": "2 OF 3 WORK FOR SPACEX · PER NEWSWEEK"}],
         sound=[{"type": "sfx", "what": "lanyard clip rattle", "at_s": wt(4, "work"), "why": "Draws the ear to the badges."}],
         caption="2 of 3 work for SpaceX"),
    shot("s4-b", wt(4, "The"), end(4), "close",
         "The mayor in the centre leans forward and speaks, one hand opening off the desk, while the badge settles on the jacket.",
         "The chair of the vote holds a senior company title, the same person who struck the gavel earlier.",
         "mayor", "leans in and speaks", wt(4, "mayor"), "mayor",
         [char("mayor", "The mayor", "leans in and speaks", "Pass the agreement.", "The conflict is visible.", "E1")],
         "locked off", "Holding on the speaker so the title lands.",
         "Hard cut, topic turn, out of the chamber onto the flat.", "hard cut",
         sound=[{"type": "sfx", "what": "microphone tap", "at_s": wt(4, "mayor"), "why": "The mayor takes the floor."}],
         caption="The mayor is a SpaceX VP"),
])

s5 = line(5, "jobs", ["c4", "c5"], [
    shot("s5-a", start(5), wt(5, "Cameron"), "wide",
         "On the flat at night a worker in an orange jacket and hard hat swings a sledge onto a survey stake while one hundred orange hard hats fill a grid beside them.",
         "One hundred positions counted as hats against eight thousand acres of empty flat and a single person doing the work.",
         "hard hats", "fill the grid one by one", wt(5, "jobs"), "jobs",
         [char("worker", "100 full-time jobs", "swings the sledge", "Drive the stake for the new road.", "Hard salt ground.", "E1",
               "the promise of jobs")],
         "locked off", "The grid of hats needs to be counted.",
         "The sledge keeps swinging across the line break.", "no cut, action continues",
         props=[{"id": "hats", "carries_words": "100 full-time jobs", "text_on_screen": ""},
                {"id": "chip-5b", "carries_words": "$5 billion", "text_on_screen": "$5B, 100 JOBS BY 2030 · PER KRGV"}],
         sound=[{"type": "sfx", "what": "pops as each hat lands", "at_s": wt(5, "jobs"), "why": "Each job counted out loud."}],
         caption="$5 billion, 100 jobs"),
    shot("s5-b", wt(5, "Cameron"), end(5), "wide",
         "The worker lands the hardest blow, the stake sinks and its flag snaps, and a white centre stripe paints itself down the new road.",
         "What SpaceX funds is the public infrastructure itself, a road cut and striped across the flat to its own site.",
         "worker", "drives the stake", wt(5, "roads"), "roads",
         [char("worker", "Cameron County residents", "drives the stake", "Drive the stake for the new road.", "Hard salt ground.", "E1")],
         "locked off", "The road drawing itself is the motion to follow.",
         "Hard cut, topic turn, from the road to a kitchen table.", "hard cut",
         sound=[{"type": "sfx", "what": "sledge on steel", "at_s": wt(5, "roads"), "why": "The blow lands on roads."}],
         caption="SpaceX pays for the roads"),
])

s6 = line(6, "million", ["c6", "c7"], [
    shot("s6-a", start(6), wt(6, "City", 2), "medium",
         "A resident at a kitchen table at night, the tower light blinking in the window. Twenty six payment vouchers drop one by one into a pile beside a tax bill.",
         "The money arrives in twenty six scheduled installments through 2051, counted as a stack on a household table.",
         "vouchers", "drop into a pile", wt(6, "million"), "million",
         [char("resident", "the city", "watches the vouchers stack", "Know what the deal means at home.", "The bill has three lines.", "E1",
               "the payments to the city")],
         "locked off", "A still table lets the pile grow readably.",
         "The pile settles as the eye moves to the bill.", "no cut, action continues",
         props=[{"id": "vouchers", "carries_words": "$556 million", "text_on_screen": ""},
                {"id": "chip-556", "carries_words": "$556 million", "text_on_screen": "OVER $556M IN 26 PAYMENTS · PER KRGV"}],
         sound=[{"type": "sfx", "what": "paper drops", "at_s": wt(6, "million"), "why": "Each payment is counted."}],
         caption="Over $556 million"),
    shot("s6-b", wt(6, "City", 2), wt(6, "but"), "close",
         "An orange line strikes through the CITY row on the tax bill.",
         "Only one of three lines on a resident's bill goes away, the rows labelled by taxing body.",
         "tax bill", "gets struck through", wt(6, "property"), "property",
         [char("resident", "City property tax", "leans toward the bill", "Know what the deal means at home.", "The bill has three lines.", "E1")],
         "locked off", "The strike on one row is the point.",
         "The eye drops down the bill to the rows that remain.", "no cut, action continues",
         props=[{"id": "bill-city", "carries_words": "City property tax", "text_on_screen": "CITY"}],
         sound=[{"type": "sfx", "what": "pen scratch", "at_s": wt(6, "property"), "why": "The line is crossed out."}],
         caption="City tax may drop to zero"),
    shot("s6-c", wt(6, "but"), end(6), "close",
         "The COUNTY and SCHOOL rows pulse and stay put on the bill.",
         "The bigger shares on the bill, the county and the school district, remain owed in full.",
         "tax bill", "pulses its remaining rows", wt(6, "stay"), "stay",
         [char("resident", "school taxes", "sets the mug down", "Know what the deal means at home.", "The bill has three lines.", "E1")],
         "locked off", "Holding so the remaining rows read.",
         "Hard cut, topic turn, out to the street for the question.", "hard cut",
         props=[{"id": "bill-rest", "carries_words": "county and school taxes", "text_on_screen": "COUNTY SCHOOL"}],
         caption="County and school taxes stay"),
])

s7 = line(7, "vote", ["c10"], [
    shot("s7-a", start(7), end(7), "medium",
         "Outside Starbase city hall at night, two neighbours stand on the sidewalk either side of the public notice board where the agreement is posted, its corner lifting in the wind. One wears an orange SpaceX work badge, one does not. On vote they turn to each other and the badge wearer opens a hand toward the notice.",
         "The decision leaves the chamber for the street, where people with and without the badge live with it, and the question is handed to the viewer.",
         "neighbours", "turn to each other", wt(7, "vote"), "vote",
         [char("neighbour-badge", "SpaceX workers", "gestures toward the notice", "Make sense of the deal as a neighbour.", "Works for the company that asked.", "E1"),
          char("neighbour", "SpaceX's tax break", "turns to listen", "Know who decided for the town.", "No say past the posted notice.", "E1")],
         "locked off", "A still frame on two faces so the question sits with the viewer.",
         "Ends on the two neighbours facing each other under the posted notice.", "end card",
         props=[{"id": "notice", "carries_words": "tax break", "text_on_screen": ""},
                {"id": "badge", "carries_words": "SpaceX workers", "text_on_screen": ""}],
         sound=[{"type": "sfx", "what": "wind and a flapping sheet of paper", "at_s": start(7), "why": "The street outside, a new place for the question."}],
         caption="Should they vote on it?"),
])

plan = {
    "film_id": "velocity-2026-12-10-3",
    "proposition": "SpaceX's $24 billion gas-fired AI plant got its tax break from a Starbase commission where two of three members work for SpaceX, 22 days after Cameron County refused to even hold a hearing.",
    "payoff_frame": "Two neighbours outside Starbase city hall at night, one with an orange SpaceX badge and one without, turn to each other under the posted agreement.",
    "hook_question": "Who gets to say yes to SpaceX's tax break?",
    "hook_answered_at_s": wt(4, "work"),
    "protagonist": {"cast_id": "starbase-commission", "named_in_line": "s1-l1",
                    "objective": "Approve the abatement and development agreement for the SpaceX power plant.",
                    "obstacle": "Cameron County refused to hear the same request, and two of Starbase's three commissioners work for SpaceX."},
    "cast": {
        "starbase-commission": {"named_as": "Starbase"},
        "mayor": {"named_as": "The mayor"},
        "commissioner-left": {"named_as": "three commissioners"},
        "commissioner-right": {"named_as": "three commissioners"},
        "county-court": {"named_as": "Cameron County"},
        "worker": {"named_as": "Cameron County residents"},
        "resident": {"named_as": "residents"},
        "neighbour-badge": {"named_as": "SpaceX workers"},
        "neighbour": {"named_as": "Cameron County residents"},
    },
    "beats": [
        {"beat_id": "b1", "summary": "Starbase approves SpaceX's tax break for a $24 billion AI power plant.", "link_to_next": "THEREFORE", "lines": [s1]},
        {"beat_id": "b2", "summary": "So a gas turbine plant feeding a supercomputer gets built on 444 acres.", "link_to_next": "BUT", "lines": [s2]},
        {"beat_id": "b3", "summary": "But the county had refused even to hold a hearing on its own break.", "link_to_next": "THEREFORE", "lines": [s3]},
        {"beat_id": "b4", "summary": "So the yes came from a city whose commission is mostly SpaceX staff.", "link_to_next": "BUT", "lines": [s4]},
        {"beat_id": "b5", "summary": "But SpaceX does put up money, jobs, roads and guaranteed payments, and county and school taxes stay.", "link_to_next": "THEREFORE", "lines": [s5, s6]},
        {"beat_id": "b6", "summary": "So who should get to vote on a company's tax break.", "link_to_next": "", "lines": [s7]},
    ],
    "music": {"track_id": "cool_hard_facts", "bpm": None, "in_at_frame": 0,
              "ending": "The track's own ending lands on the last frame of the question.", "edits_on_downbeats": True},
    "ending": {"last_line_id": "s7-l1",
               "loops_to_frame_0": "No loop. The last frame is a new place, the street outside city hall, and holds on the question."},
    "length_s": end(7),
}
(ROOT / "scene_plan.json").write_text(json.dumps(plan, indent=2) + "\n")
print("length", plan["length_s"])
