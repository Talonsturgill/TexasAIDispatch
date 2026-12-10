#!/usr/bin/env python3
"""Round 1: copy.json, vo_script.txt and scene_plan.json from timing_r1 (estimates; refill from words.json)."""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import timing_r1 as T  # noqa: E402

OUT = Path(__file__).resolve().parents[1]
ST = T.starts()
HO = T.holds()


def f(i, local):
    return round(ST[i] + local, 2)


def cut(i):
    return round(T.slide_times(i)["head_end"] + 0.3, 2)


def times(i):
    tm = T.slide_times(i)
    return tm


# ---------------------------------------------------------------- copy.json and vo_script.txt
copy = json.loads((OUT / "copy.json").read_text())
copy["slides"] = [{"n": n, "kicker": k, "headline": h, "body": b} for n, k, h, _, b, _, _ in T.SLIDES]
copy["story"] = {
    "stakes": ["money", "local_fight"],
    "who": "Texas taxpayers, whose $10 million Bitcoin reserve has lost about half its value, and every Texas city and county, which HB 815 would let put up to $10 million of local money into crypto.",
    "source_date": "2026-12-09",
}
(OUT / "copy.json").write_text(json.dumps(copy, indent=1, ensure_ascii=False) + "\n")
(OUT / "vo_script.txt").write_text("".join(f"{h} {b}\n" for _, _, h, _, b, _, _ in T.SLIDES))


# ---------------------------------------------------------------- the plan
def line(i, part, lid, text, accent, claim_ids, shots):
    tm = times(i)
    words = tm[part]
    end = tm["head_end"] if part == "head" else tm["end"]
    acc_local = T.at(i, accent.split()[0].strip("$").replace("47,804", "forty-seven"), part) if accent != "$47,804" else T.at(i, "forty-seven", part)
    return {"line_id": lid, "text": text, "start_s": f(i, words[0][1]), "end_s": f(i, end),
            "accent_word": accent, "accent_word_s": f(i, acc_local), "claim_ids": claim_ids, "shots": shots}


def shot(sid, start, dur, framing, sees, adds, who, verb, peak, peak_word, chars, props, cam, motive, carry, trans, sound, caption, removed=None):
    d = {"shot_id": sid, "start_s": round(start, 2), "duration_s": round(dur, 2), "framing": framing,
         "what_the_viewer_sees": sees, "what_it_adds_beyond_the_words": adds,
         "action": {"who": who, "verb": verb, "peak_s": round(peak, 2), "peak_word": peak_word},
         "characters": chars, "props_and_labels": props, "camera": {"move": cam, "motivated_by": motive},
         "carry_into_next_cut": carry, "transition": trans, "sound": sound, "caption_chunk": caption}
    if removed:
        d["removed_and_why"] = removed
    return d


def ch(cid, acts, verb, meaning, obj, obst, entrance="E1", reacts=None, swaps=None):
    d = {"cast_id": cid, "acts_on_words": acts, "verb": verb, "pose_card_meaning": meaning, "entrance": entrance,
         "objective": obj, "obstacle": obst}
    if reacts:
        d["reacts_to"] = reacts
    if swaps:
        d["pose_swaps"] = swaps
    return d


def pr(id_, carries, text):
    return {"id": id_, "carries_words": carries, "text_on_screen": text}


def sfx(what, at, why):
    return {"type": "sfx", "what": what, "at_s": round(at, 2), "why": why}


H = [s[2] for s in T.SLIDES]
Bd = [s[4] for s in T.SLIDES]
c = [cut(i) for i in range(6)]
end_of = lambda i: ST[i] + HO[i]  # noqa: E731

beats = []
# b1
beats.append({"beat_id": "b1", "summary": "Texas put $10 million of state money into Bitcoin and has lost about half of it.", "link_to_next": "THEREFORE", "lines": [
    line(0, "head", "s1-l1", H[0], "half", ["c1", "c14"], [shot(
        "s1-a", ST[0], c[0], "medium wide, two hands on the banded stack, tag above",
        "Two hands grip a banded stack of state bills under a $10 MILLION tag, loose bills already fluttering off the top; a red cut runs across the middle and the top half breaks loose and drops out of frame, leaving a dashed red outline of the full stack.",
        "How big the loss is, drawn as an empty red outline where the upper half of the bills stood, and whose money it was through the STATE OF TEXAS band and the hands that cannot hold it together.",
        "money-stack", "breaks in half and drops away", f(0, T.at(0, "half")), "half",
        [ch("state-hands", "Texas", "clamp on the stack and tremble", "holding on, alarmed", "Keep the state's stack whole.", "The top half breaks loose under them.", reacts="the stack losing its top half")],
        [pr("tag-10m", "$10 million", "$10 MILLION"), pr("ghost-outline", "half", ""), pr("cut-line", "half", ""), pr("band-state", "Texas", "STATE OF TEXAS")],
        "locked off; the reel's own slow push", "Holding still so the half that drops away reads as the only change.",
        "Hard cut on action into the press insert; the half stack and the hands stay in the same screen place.",
        "hard cut on action", [sfx("paper tear and a thud", f(0, T.at(0, "half")), "The stack breaking in half is the loss.")],
        "Texas lost half its $10 million. How?", removed="The old hook 'Where did half of $10 million go?' read as the November purchase; the loss is now said outright.")]),
    line(0, "body", "s1-l2", Bd[0], "Bitcoin", ["c1", "c2"], [shot(
        "s1-b", ST[0] + c[0], HO[0] - c[0], "insert, the half stack and a brass coin press",
        "Bills slide off the half stack into the slot of a brass coin press; the ram lifts, strikes, and a brass coin struck with the Bitcoin sign pops out and rolls toward camera.",
        "That the state traded paper dollars for coins, shown as bills going into a press and a single coin coming out, the object the rest of the film follows.",
        "coin-press", "strikes a coin", f(0, T.at(0, "Bitcoin")), "Bitcoin",
        [ch("state-hands", "State money", "hold the half stack steady as bills feed the press", "holding on", "Turn the state's money into coins.", "Half the stack is already gone.")],
        [pr("coin", "Bitcoin", "B"), pr("press", "went into", ""), pr("bills", "money", ""), pr("kicker", "State money", "STATE MONEY")],
        "hard cut to a closer framing", "Moving in to follow the bills into the press.",
        "Cross-fade on a matched shape, the round coin into the round stamp handle at the counter.", "cross-fade",
        [sfx("press strike", f(0, T.at(0, "Bitcoin")), "The strike is the money becoming a coin.")], "State money went into Bitcoin.")])]})
# b2
beats.append({"beat_id": "b2", "summary": "The first buy paid $91,336 a coin, in November 2025.", "link_to_next": "BUT", "lines": [
    line(1, "head", "s2-l1", H[1], "coin", ["c2"], [shot(
        "s2-a", ST[1], c[1], "medium wide, clerk behind a brass counter, price board left",
        "A clerk in a green eyeshade watches a split-flap board settle on $91,336 one digit per number word, carries an inked stamp to a FIRST BUY ticket, lifts it and slams PAID onto it.",
        "Who made the buy and how it was recorded, a state clerk at a counter with a board and an inked stamp, and that the figure came from the Comptroller's office.",
        "comptroller-clerk", "stamps", f(1, T.at(1, "coin")), "coin",
        [ch("comptroller-clerk", "First buy", "watches the board, then stamps the ticket and nods", "careful, by the book", "Record the state's first buy.", "The price has to settle before the stamp can land.", swaps=[{"at_word": "coin", "pose": "stamp lands, nod"}])],
        [pr("board", "$91,336", "$91,336"), pr("board-head", "a coin", "FIRST BUY · A COIN"), pr("label-c2", "$91,336", "· COMPTROLLER'S OFFICE"), pr("ticket", "First buy", "FIRST BUY / PAID")],
        "locked off; the reel's own slow push", "Holding still so the flipping digits read one by one.",
        "Hard cut to the calendar insert; the clerk's hand carries across.", "hard cut on action",
        [sfx("split-flap clatter", f(1, T.at(1, "ninety-one")), "The digits settling are the price."), sfx("rubber stamp thunk", f(1, T.at(1, "coin")), "The stamp landing is the purchase.")],
        "First buy, $91,336 a coin")]),
    line(1, "body", "s2-l2", Bd[1], "November", ["c2"], [shot(
        "s2-b", ST[1] + c[1], HO[1] - c[1], "insert, the wall calendar",
        "The clerk's hand rips the OCT 2025 page off a wall calendar and NOV 2025 shows under it.",
        "When the buy happened, set as a page torn off the office calendar, so the year gap to the December crash that follows reads in the picture.",
        "comptroller-clerk", "tears the page", f(1, T.at(1, "November")), "November",
        [ch("comptroller-clerk", "November", "tears the old month off", "keeping the record", "Date the buy.", "October's page is still on top.")],
        [pr("calendar", "November 2025", "NOV 2025"), pr("kicker", "November 2025", "NOVEMBER 2025")],
        "hard cut to an insert", "Showing the date the voice names.",
        "Cross-fade, topic turn: a year jumps to December.", "cross-fade",
        [sfx("paper rip", f(1, T.at(1, "November")), "The month changing is the date.")], "That was November 2025.")])]})
# b3
beats.append({"beat_id": "b3", "summary": "The NSA says AI models from OpenAI and Anthropic found weak spots in encryption math.", "link_to_next": "THEREFORE", "lines": [
    line(2, "head", "s3-l1", H[2], "weak", ["c6"], [shot(
        "s3-a", ST[2], c[2], "medium, padlock in the centre, AI machine probes",
        "A padlock with four tiles of code across its body; a faceless AI machine's probe hops from tile to tile and lands on one that turns red, a crack runs down the lock and the lock jolts; a sourced label stamps in above.",
        "What 'weak spots in encryption' looks like, one tile of the lock's math giving way under a machine's probe, with the claim tied to the NSA through AP on screen.",
        "ai-model", "probes and finds", f(2, T.at(2, "weak")), "weak",
        [ch("ai-model", "AI", "probes tile after tile until one gives", "working, relentless", "Find a weak spot in the lock's math.", "Math built to hold.")],
        [pr("tiles", "encryption", "7F C4 19 E0"), pr("crack", "weak spots", ""), pr("label-c6", "weak spots", "WEAK SPOTS IN SOME MATH · NSA, PER AP"), pr("housing", "AI", "AI MODEL")],
        "locked off; the reel's own slow push", "Holding still so the red tile is the one change.",
        "Hard cut, pull back on the same lock to reveal the second machine.", "hard cut",
        [sfx("metal click", f(2, T.at(2, "weak")), "The tile giving way is the weak spot.")], "NSA says AI found weak spots in encryption")]),
    line(2, "body", "s3-l2", Bd[2], "Anthropic", ["c6"], [shot(
        "s3-b", ST[2] + c[2], HO[2] - c[2], "wide, the lock between two machines, nameplates below",
        "The frame pulls back: two AI machines stand either side of the lock; the left one's nameplate OPENAI lights as it taps its tile, then the right one's ANTHROPIC lights as its probe finds a second red tile.",
        "That two separate companies' models found the flaws, each machine with its own plate and its own red tile, so the finding is not one lab's.",
        "ai-model-b", "taps a second tile", f(2, T.at(2, "Anthropic")), "Anthropic",
        [ch("ai-model", "OpenAI", "taps its red tile again", "confirming", "Show its finding.", "The lock still holds together."),
         ch("ai-model-b", "Anthropic", "drives its probe onto a second tile", "working", "Find its own weak spot.", "The tile was sound a moment ago.")],
        [pr("plate-openai", "OpenAI", "OPENAI"), pr("plate-anthropic", "Anthropic", "ANTHROPIC"), pr("machines", "models", ""), pr("kicker", "OpenAI and Anthropic", "OPENAI AND ANTHROPIC")],
        "hard cut to a wider framing", "Revealing the second model the voice names.",
        "Cross-fade on cause: the red tiles lead to the red SELL keys.", "cross-fade",
        [sfx("second click", f(2, T.at(2, "Anthropic")), "The second tile gives way.")], "OpenAI and Anthropic made the models.")])]})
# b4
beats.append({"beat_id": "b4", "summary": "Traders sold and Bitcoin fell another 8.1% on December 4.", "link_to_next": "THEREFORE", "lines": [
    line(3, "head", "s4-l1", H[3], "fell", ["c5", "c7"], [shot(
        "s4-a", ST[3], c[3], "medium wide, three traders behind a desk, ticker on the desk front",
        "Three traders slam red SELL keys one after another; on the desk-front ticker a line that was already sliding steps down in red, and every face swaps to alarm and holds it.",
        "That people did the selling and that the price was already sliding before this drop, the gentle downslope before the red step.",
        "traders", "slam SELL and recoil", f(3, T.at(3, "fell")), "fell",
        [ch("traders", "Traders sold", "slam the SELL keys, then recoil in alarm", "fear, then shock", "Get out before it falls further.", "Everyone is selling at once.", swaps=[{"at_word": "fell", "pose": "alarm"}])],
        [pr("sell-keys", "sold", "SELL"), pr("ticker-step", "fell another", "")],
        "locked off; the reel's own slow push", "Holding still so the slam and the step read.",
        "Hard cut into the ticker; the red step carries across.", "hard cut on action",
        [sfx("key slams", f(3, T.at(3, "sold")), "The slam is the sale."), sfx("low drop tone", f(3, T.at(3, "fell")), "The tone is the price falling.")],
        "Traders sold and Bitcoin fell another 8.1%")]),
    line(3, "body", "s4-l2", Bd[3], "December", ["c5"], [shot(
        "s4-b", ST[3] + c[3], HO[3] - c[3], "insert, the ticker",
        "Close on the ticker as the red step scrolls left; a red date pin drops onto the step; the sourced label sits above.",
        "Which day the drop belongs to, pinned on the line itself, and that AP is the source of the 8.1 percent figure.",
        "date-pin", "drops onto the step", f(3, T.at(3, "December")), "December",
        [], [pr("pin", "December 4", ""), pr("label-c5", "December 4", "8.1% DROP, DECEMBER 4 · ASSOCIATED PRESS"), pr("kicker", "December 4", "DECEMBER 4")],
        "hard cut to an insert", "Showing the step the voice dates.",
        "Cross-fade on a matched shape, the falling red line into the falling red needle.", "cross-fade",
        [sfx("pin tap", f(3, T.at(3, "December")), "The pin marks the day.")], "That was December 4.")])]})
# b5
beats.append({"beat_id": "b5", "summary": "By December 8 a coin was $47,804, about half the first price.", "link_to_next": "BUT", "lines": [
    line(4, "head", "s5-l1", H[4], "$47,804", ["c4"], [shot(
        "s5-a", ST[4], c[4], "medium, a brass counter-scale dial",
        "A brass dial's red needle sweeps down from the first-buy mark, a red arc trailing behind it, and lands on $47,804; the readout stays blank until it lands, then shows only $47,804.",
        "How far the coin fell, as the length of the red arc on a scale from zero to 100K, with the coin itself at the hub turning as it goes.",
        "dial-needle", "sweeps down and lands", f(4, T.at(4, "forty-seven")), "$47,804",
        [], [pr("needle", "$47,804", ""), pr("readout", "$47,804", "$47,804"), pr("hub-coin", "a coin", "B")],
        "locked off; the reel's own slow push", "Holding still so the needle is the one thing moving.",
        "Hard cut to an insert of the readout and the two bars.", "hard cut",
        [sfx("needle settle", f(4, T.at(4, "forty-seven")), "The needle landing is the price.")], "By December 8 a coin was $47,804")]),
    line(4, "body", "s5-l2", Bd[4], "half", ["c4"], [shot(
        "s5-b", ST[4] + c[4], HO[4] - c[4], "insert, readout and two bars on the dial face",
        "Close on the dial face: a full brass bar for the first price, and under it a red bar that fills to 52 percent; the sourced label stamps in above.",
        "The exact share, 52 percent, as two bars side by side, and that the Texas Tribune is the source, so 'about half' is checkable at a glance.",
        "bar-now", "fills to half", f(4, T.at(4, "half")), "half",
        [], [pr("bars", "half", ""), pr("mark", "first price", "FIRST BUY"), pr("label-c4", "the first price", "52% OF THE FIRST PRICE · TEXAS TRIBUNE"), pr("kicker", "About half", "ABOUT HALF")],
        "hard cut to an insert", "Bringing the comparison close enough to read.",
        "Cross-fade, topic turn to who is next.", "cross-fade",
        [sfx("soft hit", f(4, T.at(4, "half")), "The bar stopping at half is the answer.")], "About half the first price.")])]})
# b6
s6 = T.slide_times(5)
loop_t = s6["end"] + 0.15
beats.append({"beat_id": "b6", "summary": "A bill would let your city make the same bet, so the question is yours.", "link_to_next": None, "lines": [
    line(5, "head", "s6-l1", H[5], "city", ["c9"], [shot(
        "s6-a", ST[5], c[5], "medium wide, a Texan at a table",
        "A Texan slides an HB 815 page across the table with one hand and lifts a small banded stack marked YOUR CITY high with the other, eyes following it up.",
        "Whose money the bill reaches, a local stack held up by an ordinary taxpayer, with the bill's number and its cap on the page.",
        "texan", "lifts the stack", f(5, T.at(5, "city")), "city",
        [ch("texan", "your city", "slides the page, then lifts the YOUR CITY stack", "weighing it", "Size up what the bill would put at stake.", "The state's stack just lost half.")],
        [pr("stack-city", "your city", "YOUR CITY"), pr("page-hb815", "A bill", "HB 815"), pr("page-cap", "buy in", "UP TO $10M EACH"), pr("kicker", "Your city", "YOUR CITY")],
        "locked off; the reel's own slow push", "Holding still so the lift is the one move.",
        "Hard cut into the face; the eyes carry across.", "hard cut on action",
        [sfx("paper slide", f(5, T.at(5, "bill")), "The page arriving is the bill.")], "A bill would let your city buy in")]),
    line(5, "body", "s6-l2", Bd[5], "you", ["c9"], [
        shot("s6-b", ST[5] + c[5], loop_t - c[5], "close-up, the Texan's face",
             "Close on the Texan's face: the eyes swing from the raised stack to straight at camera, brows lift, mouth sets, and the look holds with a breath and a blink.",
             "That the question lands on a person and on the viewer, the direct look turning the cap on the page into a choice for whoever is watching.",
             "texan", "looks straight at you", f(5, T.at(5, "you")), "you",
             [ch("texan", "you", "turns the eyes to camera and holds the look", "asking you", "Put the choice to the viewer.", "No one has decided yet.", swaps=[{"at_word": "you", "pose": "eyes to camera"}])],
             [pr("look", "you", "")], "hard cut to a close-up", "Following the turn of the sentence to the face.",
             "Hard cut on the last word to the loop shot.", "hard cut",
             [], "Would you let it put $10 million in Bitcoin?", removed="The named payoff hold (R3) is this look, about 3.5 s."),
        shot("s6-c", ST[5] + loop_t, end_of(5) - (ST[5] + loop_t) + T.END, "medium wide, the stack in two hands, tag above",
             "The same framing as frame 0: two hands hold a banded stack under a $10 MILLION tag inside a dashed red outline, its band now reading YOUR CITY.",
             "That the city would be making the same bet the state made, the opening picture repeated with the band changed from the state to the city.",
             "texan", "grips the city stack", round(ST[5] + loop_t, 2), "Bitcoin",
             [ch("texan", "$10 million", "grips the stack and steadies it", "holding on", "Keep the city's money whole.", "The same bet just halved the state's.")],
             [pr("tag-10m", "$10 million", "$10 MILLION"), pr("band-city", "it", "YOUR CITY")],
             "hard cut to the opening framing", "Rhyming with frame 0 so the loop reads.",
             "Loops to frame 0: same stack, same hands, same tag, same framing.", "hard cut, loop",
             [], "")])]})

plan = {
    "film_id": "texas-velocity-2026-12-10-2",
    "proposition": "Texas lost about half of the $10 million of state money it put into Bitcoin, an AI encryption warning pushed the price down again this month, and a bill would let your city make the same bet.",
    "payoff_frame": "A Texan holds a stack marked YOUR CITY high and looks straight at you, then the film loops to the state's stack in two hands under the $10 MILLION tag.",
    "hook_question": "How did Texas lose half of the $10 million it put into Bitcoin?",
    "hook_answered_at_s": f(4, T.at(4, "half")),
    "protagonist": {"cast_id": "ai-model", "named_in_line": "s3-l1", "objective": "Find weak spots in the math that keeps data secure.",
                    "obstacle": "Encryption math built to hold, and federal officials saying the finding is no immediate and widespread threat."},
    "cast": {
        "state-hands": {"named_as": "Texas", "card": "the state's hands, sleeves only, hold the state's money; reacts to the loss"},
        "comptroller-clerk": {"named_as": "First buy", "card": "careful, steady, by the book; stamps and files; an invented face, no real official's likeness"},
        "ai-model": {"named_as": "AI", "card": "a machine with a probe and a lens, no face; shown only by what it does"},
        "ai-model-b": {"named_as": "Anthropic", "card": "the second machine, same build, its own nameplate; no logo"},
        "traders": {"named_as": "Traders", "card": "three invented traders at one desk; fear, then shock"},
        "texan": {"named_as": "your city", "card": "an ordinary Texan taxpayer, thoughtful and skeptical; an invented face, not a likeness"},
    },
    "metaphor_candidates": {
        "key_idea": "an AI finding about encryption math",
        "candidates": ["a padlock whose code tiles a probe tests until one gives (picked)",
                       "a vault door with a hairline crack under a magnifier",
                       "a combination dial a machine spins until it clicks"],
        "why_picked": "A padlock is the plain sign for encryption, the tiles make 'some of the math' literal, and two machines each turning a tile red show two companies' findings without a logo.",
    },
    "hook_candidates": ["Texas lost half its $10 million. How?", "Texas paid $91,336 a coin. Then this.", "Half of Texas's $10 million Bitcoin bet is gone"],
    "beats": beats,
    "music": {"track_id": "lyria beat made for this reel at render (track.json lyria true)", "bpm": 118, "in_at_frame": 0,
              "ending": "The beat's own last bar lands under the loop shot; no outro card and no fade (the fade to black is an engine fault being fixed).",
              "edits_on_downbeats": True},
    "ending": {"last_line_id": "s6-l2", "loops_to_frame_0": "The last shot is frame 0's framing, two hands on a banded stack under the $10 MILLION tag, so the end runs straight back into the state's stack breaking in half."},
    "length_s": T.length(),
    "timing_note": "Every start_s, end_s, accent_word_s, peak_s, at_s, shot start_s and duration_s, hook_answered_at_s and length_s is an estimate at 2.6 spoken words a second with a 0.15 s lead, a 0.3 s gap between headline and body, holds of line plus 0.9 s and 0.5 s cross-fades. Refill from words.json after the new voice is aligned, and move each scene's constants marked 'refill from words.json' if a word lands more than 0.3 s away.",
}
(OUT / "scene_plan.json").write_text(json.dumps(plan, indent=1, ensure_ascii=False) + "\n")
print("starts", ST, "holds", HO, "length", T.length())
