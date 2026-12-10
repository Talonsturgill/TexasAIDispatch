#!/usr/bin/env python3
"""scene_plan.json for velocity-2026-12-10-2. Times are ESTIMATES at 2.9 words a second inside the
reel's own layout (scene starts from deck_reel holds, voice 0.15 s after each scene starts). After the
real voice is aligned, refill every start_s, end_s, accent_word_s, peak_s and hook_answered_at_s from
words.json (director_room.py timing names any miss), and the PEAK constants at the top of each scene's
script if a peak moves more than 0.3 s."""
import json, re, sys
from pathlib import Path
HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE.parents[3] / "scripts"))
import deck_reel

WPS = 2.9
copy = json.loads((HERE / "copy.json").read_text())
lines = (HERE / "vo_script.txt").read_text().strip().splitlines()
heads = [r["headline"] for r in copy["slides"]]
read = deck_reel.plan(heads)
dur = [len(l.split()) / WPS + 0.3 for l in lines]
holds = [max(h, d + deck_reel.VOICE_ROOM) for h, d in zip(read, dur)]
starts, t0 = [], 0.0
for h in holds:
    starts.append(t0); t0 += h - deck_reel.FADE
length = deck_reel.total_seconds(holds)

def word_time(i, word):
    """Estimated second the voice says `word` (first match) in line i."""
    ws = lines[i].split()
    hw = len(heads[i].split())
    for k, w in enumerate(ws):
        if re.sub(r"[^a-z0-9']", "", w.lower()) == word.lower():
            return round(starts[i] + 0.15 + k / WPS + (0.3 if k >= hw else 0), 2)
    raise SystemExit(f"{word!r} not in line {i + 1}")

def shot(i, sid, accent_word, framing, sees, adds, who, verb, chars=(), props=(), camera=("slow push in", ""), carry="", transition="cross-fade", sound=(), caption="", peak_word=None, start=None, dur_s=None):
    pw = peak_word or accent_word
    return {"shot_id": sid, "start_s": start if start is not None else round(starts[i], 2),
            "duration_s": dur_s if dur_s is not None else round(holds[i], 2), "framing": framing,
            "what_the_viewer_sees": sees, "what_it_adds_beyond_the_words": adds,
            "action": {"who": who, "verb": verb, "peak_s": word_time(i, pw), "peak_word": pw},
            "characters": list(chars), "props_and_labels": list(props),
            "camera": {"move": camera[0], "motivated_by": camera[1]}, "carry_into_next_cut": carry,
            "transition": transition, "sound": list(sound), "caption_chunk": caption}

def line(i, accent, claims, shots):
    return {"line_id": f"s{i + 1}-l1", "text": lines[i], "start_s": round(starts[i] + 0.15, 2),
            "end_s": round(starts[i] + 0.15 + dur[i], 2), "accent_word": accent, "accent_word_s": word_time(i, accent),
            "claim_ids": claims, "shots": shots}

def ch(cid, acts, verb, pose, obj, obst, entrance="E1", reacts=None, swaps=()):
    d = {"cast_id": cid, "acts_on_words": acts, "verb": verb, "pose_card_meaning": pose, "entrance": entrance,
         "objective": obj, "obstacle": obst}
    if reacts: d["reacts_to"] = reacts
    if swaps: d["pose_swaps"] = list(swaps)
    return d

def sfx(what, i, word, why):
    return {"type": "sfx", "what": what, "at_s": word_time(i, word), "why": why}

L = []
L.append(line(0, "half", ["c1"], [shot(0, "s1-a", "half", "medium close, hands and stack",
    "Two clerk's hands grip a banded stack of state bills labelled $10 MILLION while bills peel off the top and fly out of frame and the stack sinks inside a dashed red outline of its old height.",
    "How much of the money is missing, shown as an empty red outline where the top half of the stack used to sit, and whose money it was through the state reserve band.",
    "money-stack", "sinks to half its height",
    chars=[ch("clerk-hands", "ten million dollars of state money", "grip the stack tighter and tremble", "holding on, worried",
              "Keep the state's stack together.", "The bills keep peeling off the top.", reacts="the stack losing half its height")],
    props=[{"id": "tag-10m", "carries_words": "$10 million", "text_on_screen": "$10 MILLION"},
           {"id": "band-state", "carries_words": "state money", "text_on_screen": "STATE OF TEXAS RESERVE"},
           {"id": "ghost-outline", "carries_words": "half", "text_on_screen": ""}],
    camera=("slow push in", "Push toward the empty red outline as half the stack goes."),
    carry="Matched shape, the green bills become the clerk's buy tickets in the next scene.",
    sound=[sfx("paper riffle", 0, "half", "Bills leaving the stack are the subject.")],
    caption="Where did half of $10 million go?")]))
L.append(line(1, "bought", ["c2", "c3"], [shot(1, "s2-a", "bought", "medium, clerk behind counter",
    "A Comptroller's clerk in a green eyeshade slams a stamp onto a BUY 1 ticket marked $5,000,000, the board reads $91,336 PER COIN, a wall calendar tears through its pages and the clerk stamps BUY 2.",
    "Who spent the money and how, a state clerk at a counter, and the two separate $5,000,000 buys a calendar month apart with the price per coin on the board.",
    "comptroller-clerk", "stamps",
    chars=[ch("comptroller-clerk", "The Comptroller's office", "stamps each ticket and files it", "working, careful",
              "Record both buys for the reserve.", "The price moves between the two buys.",
              swaps=[{"at_word": "later", "pose": "second stamp"}])],
    props=[{"id": "board-price", "carries_words": "$91,336", "text_on_screen": "$91,336"},
           {"id": "label-c2", "carries_words": "$91,336", "text_on_screen": "FIRST BUY $91,336 A COIN · COMPTROLLER'S OFFICE"},
           {"id": "tickets", "carries_words": "half", "text_on_screen": "BUY 1 $5,000,000 / BUY 2 $5,000,000"},
           {"id": "calendar", "carries_words": "a month later", "text_on_screen": "NOV 20"}],
    camera=("slow push in", "Push toward the stamp as it lands on the first ticket."),
    carry="Held anchor, the $91,336 figure carries into the dial's FIRST BUY mark.",
    sound=[sfx("rubber stamp thunk", 1, "bought", "The stamp landing is the purchase.")],
    caption="Bought at $91,336 a coin")]))
L.append(line(2, "coin", ["c4"], [shot(2, "s3-a", "coin", "medium close, scale dial",
    "A brass counter scale's needle falls from the FIRST BUY mark at 91,336 to 47,804 as a red arc fills the lost stretch of the rim and a hand taps the glass in disbelief.",
    "The size of the fall as distance on a dial, the red arc from the first price down to today, and a person's tapping finger refusing to believe the reading.",
    "scale-needle", "falls",
    chars=[ch("tapping-hand", "one coin", "taps the dial glass again and again", "disbelief",
              "Make the needle go back up.", "The reading holds at 47,804.", reacts="the needle falling to 47,804")],
    props=[{"id": "readout", "carries_words": "$47,804", "text_on_screen": "$47,804"},
           {"id": "label-c4", "carries_words": "52 percent", "text_on_screen": "52% OF THE FIRST PRICE · TEXAS TRIBUNE"},
           {"id": "coin-on-pan", "carries_words": "one coin", "text_on_screen": ""}],
    camera=("slow push in", "Push toward the readout as the needle lands."),
    carry="Matched motion, the falling needle carries into the falling line on the ticker tape.",
    sound=[sfx("spring twang", 2, "coin", "The needle hitting its new reading.")],
    caption="Now one coin is $47,804")]))
L.append(line(3, "fell", ["c5", "c6"], [
    shot(3, "s4-a", "fell", "wide, ticker and tape",
    "A brass ticker feeds paper tape in pulses and the inked price line drops in red from the WED $59,000+ level to FRI $48,260 -8.1% as it leaves the machine.",
    "When and how hard it fell, a two-day slide then one steep red drop printed on a ticker tape, with Wednesday's level still on the paper for comparison.",
    "ticker", "prints the drop",
    props=[{"id": "tape-wed", "carries_words": "fell", "text_on_screen": "WED $59,000+"},
           {"id": "tape-fri", "carries_words": "$48,260", "text_on_screen": "FRI $48,260 -8.1%"},
           {"id": "label-c5", "carries_words": "8.1%", "text_on_screen": "8.1% DROP FRIDAY · ASSOCIATED PRESS"}],
    camera=("slow push in", "Follow the red drop as the tape carries it out."),
    carry="Held anchor, the tape keeps feeding under the statement insert.",
    sound=[sfx("ticker clatter", 3, "fell", "The machine printing the drop.")],
    caption="Bitcoin fell 8.1% to $48,260", dur_s=round(holds[3] * 0.45, 2)),
    shot(3, "s4-b", "weak", "insert, statement sheet",
    "A hand pulls a sheet headed NSA STATEMENT into the light and a red line underlines the passage as WEAK SPOTS FOUND is marked in the margin.",
    "Where the scare started, a federal statement on paper rather than a rumour, and which passage a reader fixed on, marked in red.",
    "reader-hand", "pulls and underlines",
    chars=[ch("reader-hand", "The NSA said", "pulls the statement closer", "reading closely",
              "Find the line that matters.", "A dense page of text.", reacts="the NSA statement")],
    props=[{"id": "sheet-nsa", "carries_words": "The NSA said", "text_on_screen": "NSA STATEMENT"},
           {"id": "note-weak", "carries_words": "weak spots", "text_on_screen": "WEAK SPOTS FOUND"}],
    camera=("hold with slow push", "The reader's pull motivates the move."),
    carry="Hard cut, topic turn to how the finding moved the price.",
    sound=[], caption="weak spots in some encryption math", peak_word="weak",
    start=round(starts[3] + holds[3] * 0.45, 2), dur_s=round(holds[3] * 0.55, 2))]))
L.append(line(4, "weak", ["c6", "c7"], [shot(4, "s5-a", "weak", "wide cutaway, three stations",
    "Math cards ride a belt into a machine marked AI MODEL, its probe sweeps a padlock's pins until one turns red and a crack runs down the lock, then a PRICE tag drops down a ruler from $91K to $48K.",
    "The mechanism in three physical steps, math going in, a machine finding one weak pin, a price tag falling, so the AI is shown by what it does and never given a face.",
    "ai-model", "probes and finds the weak pin",
    chars=[ch("ai-model", "Math in, weak spot out", "probes the lock pin by pin", "working, methodical",
              "Find a weak spot in the math.", "The lock is built to hold.")],
    props=[{"id": "math-in", "carries_words": "Math in", "text_on_screen": "MATH IN"},
           {"id": "weak-pin", "carries_words": "weak spot", "text_on_screen": "AI FINDS WEAK SPOT"},
           {"id": "price-out", "carries_words": "price down", "text_on_screen": "PRICE OUT"},
           {"id": "machine", "carries_words": "AI", "text_on_screen": "AI MODEL"}],
    camera=("slow push in", "Push toward the lock as the probe finds the pin."),
    carry="Matched shape, the padlocked coin drops through roof slots in the next scene.",
    sound=[sfx("lock click", 4, "weak", "The weak pin giving way.")],
    caption="Math in, weak spot out, price down")]))
L.append(line(5, "county", ["c9"], [shot(5, "s6-a", "county", "wide, three civic buildings",
    "Padlocked coins fall one after another through slots on the roofs of a domed courthouse, a city hall and a clock-tower courthouse, each building settling as it takes a coin.",
    "What the bill would multiply, the same coin going into every kind of local government building at once, and that each would carry its own ten million cap.",
    "coins", "drop into each roof slot",
    props=[{"id": "label-c9", "carries_words": "ten million dollars", "text_on_screen": "UP TO $10M EACH · HB 815 BILL TEXT"},
           {"id": "buildings", "carries_words": "city and county", "text_on_screen": ""}],
    camera=("slow push in", "Push toward the clock tower as its coin lands."),
    carry="Matched motion, the falling coins become the weight on the balance.",
    sound=[sfx("coin clink", 5, "county", "A coin entering a local treasury.")],
    caption="Every city and county could buy in")]))
L.append(line(6, "decades", ["c10", "c12"], [shot(6, "s7-a", "decades", "wide, balance scale",
    "A brass balance dips toward a pan of dice labelled GAMBLING, then swings to a pan of turning calendar pages labelled DECADES, and keeps rocking between them.",
    "That lawmakers weigh the same reserve two opposite ways, a bet of chance against a long hold, and that neither side has won the argument yet.",
    "balance", "swings",
    props=[{"id": "pan-gambling", "carries_words": "gambling", "text_on_screen": "GAMBLING"},
           {"id": "pan-decades", "carries_words": "decades", "text_on_screen": "DECADES"}],
    camera=("slow push in", "Follow the beam as it swings toward the calendars."),
    carry="Matched shape, the round pan gives way to the round coin in a Texan's hand.",
    sound=[sfx("beam creak", 6, "decades", "The argument tipping the other way.")],
    caption="Gambling to one, decades to another")]))
L.append(line(7, "patch", ["c8", "c9"], [shot(7, "s8-a", "patch", "medium, a Texan at a kitchen table",
    "A Texan at a kitchen table turns the padlocked coin in the window light as a brass patch bolts over its crack, then raises an eyebrow and looks straight at you, an envelope marked YOUR CITY on the table.",
    "Who the question is for, an ordinary taxpayer holding the mended coin over a city envelope, deciding whether the fix is worth the risk.",
    "texan-at-table", "turns the coin and looks at you",
    chars=[ch("texan-at-table", "you", "turns the coin then looks up at you", "weighing it",
              "Decide whether the city should hold this coin.", "A patch is only expected, not here.",
              reacts="the patch bolting onto the coin", swaps=[{"at_word": "city", "pose": "looks at you"}])],
    props=[{"id": "patch-plate", "carries_words": "patch", "text_on_screen": ""},
           {"id": "envelope", "carries_words": "your city", "text_on_screen": "YOUR CITY"}],
    camera=("slow push in", "Push toward the Texan's face as they look up on the question."),
    carry="Loops to frame 0, hands holding the coin lead back to hands holding the stack.",
    sound=[sfx("ratchet clicks", 7, "patch", "The patch being bolted on.")],
    caption="Would you let your city put ten million dollars in Bitcoin?")]))

beats = [
 {"beat_id": "b1", "summary": "Lawmakers put $10 million of state money into Bitcoin and the Comptroller bought near $91,000 a coin.", "link_to_next": "BUT", "lines": L[0:2]},
 {"beat_id": "b2", "summary": "A coin is now worth $47,804 after Friday's 8.1% drop that followed the NSA statement on AI and encryption math.", "link_to_next": "THEREFORE", "lines": L[2:4]},
 {"beat_id": "b3", "summary": "Because wallets rest on that kind of math, traders feared AI could pick their locks and sold.", "link_to_next": "BUT", "lines": L[4:5]},
 {"beat_id": "b4", "summary": "A bill filed for 2027 would let every Texas city and county make the same bet.", "link_to_next": "BUT", "lines": L[5:6]},
 {"beat_id": "b5", "summary": "Lawmakers split between calling it gambling and holding for decades.", "link_to_next": "THEREFORE", "lines": L[6:7]},
 {"beat_id": "b6", "summary": "A patch is expected within months, so the viewer has to decide whether their city should bet.", "lines": L[7:8]},
]
plan = {
 "film_id": "texas-velocity-2026-12-10-2",
 "proposition": "An AI finding about encryption math helped cut the Texas Bitcoin reserve, $10 million of state money, to about half, and HB 815 would let every Texas city and county make the same bet.",
 "payoff_frame": "A Texan at a kitchen table holds the padlocked coin as a brass patch bolts over its crack, then looks straight at you beside an envelope marked YOUR CITY.",
 "hook_question": "Where did half of the Texas Bitcoin reserve's $10 million go?",
 "hook_answered_at_s": word_time(4, "weak"),
 "protagonist": {"cast_id": "ai-model", "named_in_line": "s4-l1", "objective": "Find weak spots in the math that keeps data secure.", "obstacle": "Encryption math built to hold, and federal officials saying it is no immediate threat."},
 "cast": {
  "clerk-hands": {"named_as": "state money", "card": "the reserve's keeper, hands only, holds the state's money"},
  "comptroller-clerk": {"named_as": "Comptroller's office", "card": "careful, steady, by the book; stamps and files; never a real official's likeness"},
  "tapping-hand": {"named_as": "one coin", "card": "a holder's hand, disbelief"},
  "reader-hand": {"named_as": "The NSA said", "card": "a reader's hand, close attention"},
  "ai-model": {"named_as": "models", "card": "a machine with a probe, no face; shown only by what it does"},
  "texan-at-table": {"named_as": "you", "card": "an ordinary Texan taxpayer, thoughtful, skeptical, warm; new face, not a likeness"}
 },
 "metaphor_candidates": {"key_idea": "an AI finding about encryption math moves the price",
   "candidates": ["a padlock whose pins a probe tests until one gives (picked)", "a vault door with a hairline crack under a magnifier", "a combination dial a machine spins until it clicks"],
   "why_picked": "The padlock is already the coin's emblem, so the weak pin, the crack and the later patch all happen to the same object the viewer follows from scene 5 to the payoff."},
 "hook_candidates": ["Where did half of $10 million go?", "Texas bought Bitcoin at $91,336. Now look.", "One AI finding, half the state's Bitcoin gone?"],
 "beats": beats,
 "music": {"track_id": "lyria beat made for this reel at render (track.json lyria true); lane chosen by deck_reel for the story's mood", "bpm": None,
           "in_at_frame": 0, "ending": "The beat's own last bar lands under the final question; no outro card.", "edits_on_downbeats": True},
 "ending": {"last_line_id": L[-1]["line_id"], "loops_to_frame_0": "The Texan's hands holding the padlocked coin lead back into the clerk's hands holding the $10 million stack."},
 "length_s": round(length, 1),
 "timing_note": "start_s, end_s, accent_word_s, peak_s, at_s, shot start_s and duration_s and hook_answered_at_s are estimates at 2.9 words a second; refill from words.json after the real voice is aligned."
}
(HERE / "scene_plan.json").write_text(json.dumps(plan, indent=1, ensure_ascii=False))
print(json.dumps({"length_s": plan["length_s"], "starts": [round(s, 2) for s in starts], "holds": [round(h, 2) for h in holds],
                  "accents_in_scene": [round(l["accent_word_s"] - s, 2) for l, s in zip(L, starts)]}))
