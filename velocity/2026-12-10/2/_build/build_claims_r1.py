import json
from pathlib import Path
P = Path(__file__).resolve().parents[1]
c = json.loads((P / "claims.json").read_text())
by = {x["id"]: x for x in c["claims"]}
by["c1"]["used_in"] = ["scene 1 tag $10 MILLION and band STATE OF TEXAS", "slide 1 headline and body", "all platform copy"]
by["c2"]["used_in"] = ["scene 2 board $91,336, label FIRST BUY · A COIN · COMPTROLLER'S OFFICE, calendar NOV 2025", "slide 2 headline and body", "all platform copy"]
by["c3"]["used_in"] = ["LinkedIn"]
by["c3"]["note"] = by["c3"]["note"].replace("not on screen", "not on screen") + " Round 1 took it off the scene 2 board; LinkedIn only."
by["c4"]["used_in"] = ["scene 5 dial readout $47,804 and label 52% OF THE FIRST PRICE · TEXAS TRIBUNE", "slide 5 headline and body", "Instagram, Facebook, YouTube, Telegram, LinkedIn"]
by["c4"]["note"] += " The dial readout shows only $47,804; the unsourced $54,636 that showed mid-sweep is gone (readout reads $--,--- until the needle lands)."
by["c5"]["used_in"] = ["scene 4 label 8.1% DROP, DECEMBER 4 · ASSOCIATED PRESS", "slide 4 headline and body", "all platform copy except TikTok, X, Telegram"]
by["c5"]["note"] = "8.1% is the December 4 one-day move to $48,260. The film says 'fell another 8.1%' and shows no price on the ticker, so neither $48,260 nor $59,000 is on screen (the old chart's $59,000 to $48,260 step was about 18%, not 8.1%). $48,260 stays in LinkedIn and YouTube, told in date order before December 8."
by["c6"]["used_in"] = ["scene 3 label WEAK SPOTS IN SOME MATH · NSA, PER AP and nameplates OPENAI, ANTHROPIC", "slide 3 headline and body", "all platform copy"]
by["c6"]["note"] += " Only AP names OpenAI; Reuters names Anthropic. The film names both, as AP does."
by["c7"]["used_in"] = ["scene 4 traders at SELL keys (shown, not labelled)", "slide 4 headline (Traders sold)", "LinkedIn"]
by["c8"]["used_in"] = ["LinkedIn (attributed to Catalini)"]
by["c8"]["note"] = "Cut from the film: the old scene 8 patch bolting over the crack read as a sure fix in the narrator's voice. Kept in LinkedIn only, said as Catalini's words."
by["c9"]["used_in"] = ["scene 6 page HB 815 · UP TO $10M EACH and YOUR CITY stack", "slide 6 headline and body", "all platform copy"]
by["c10"]["used_in"] = ["LinkedIn (exact quote, about the state reserve)"]
by["c10"]["note"] = "Cut from the film: old scene 7 put it beside HB 815, but Harrison was speaking about the state reserve. LinkedIn quotes it exactly in the paragraph about the state fund."
by["c11"]["used_in"] = []
by["c11"]["note"] = "Not used anywhere."
by["c12"]["used_in"] = ["LinkedIn (exact quote, about the state reserve)"]
by["c12"]["note"] = "Cut from the film: old scene 7 put it beside HB 815, but Capriglione was speaking about the state reserve. LinkedIn now quotes his exact words; the unsourced paraphrase 'selling now would turn a paper loss into a real one' is gone."
if "c14" not in by:
    c["claims"].append({
     "id": "c14",
     "text": "The Texas Tribune reports Texas lost half of its $10 million Bitcoin investment.",
     "sources": [
      {"url": "https://www.kwtx.com/2026/12/09/texas-lost-half-its-10-million-bitcoin-investment/", "read": "2026-12-10",
       "exact_words": "Texas lost half its $10 million Bitcoin investment (headline, as in the page address)"},
      {"url": "https://www.ksat.com/news/texas/2026/12/09/texas-lost-half-of-its-10-million-bitcoin-investment/", "read": "2026-12-10",
       "exact_words": "Texas lost half of its $10 million Bitcoin investment (headline, as in the page address)"}],
     "used_in": ["slide 1 headline", "scene 1 top half of the stack drops away", "TikTok, X, Bluesky, Facebook, YouTube, LinkedIn, Pinterest"],
     "status": "confirmed",
     "note": "The Tribune's rounding. From the two buy prices and $47,804, the whole reserve is near 54% of cost (about $4.6 million lost), so 'about half' holds and no dollar loss figure is said anywhere."})
c["cut"] = [x for x in c["cut"] if "Round 1" not in x.get("why", "")]
c["cut"] += [
 {"text": "$48,260 and 'above $59,000 Wednesday' on screen", "why": "Round 1. The old scene 4 tape stepped $59,000 to $48,260 under an 8.1% label (about an 18% step) and showed after Tuesday's $47,804. Both prices are off the film; the 8.1% is told on its own date, December 4, before December 8."},
 {"text": "$54,636 on the dial readout", "why": "Round 1. A mid-sweep number no source gives; the readout now shows only $47,804."},
 {"text": "'selling now would turn a paper loss into a real one' (LinkedIn paraphrase of Capriglione)", "why": "Round 1. No source has it; replaced by his exact sourced words."},
 {"text": "'City councils and commissioners courts would make that call' (LinkedIn)", "why": "Round 1. Not in the bill text or the Tribune story as read; cut."},
 {"text": "Harrison and Capriglione lines in the film", "why": "Round 1. They spoke about the state reserve; the film placed them as if about HB 815. Cut from the film, kept in LinkedIn with that context."},
 {"text": "The patch line in the film", "why": "Round 1. Read as the narrator's forecast; kept only in LinkedIn as Catalini's words."},
 {"text": "A $5 million loss figure", "why": "Round 1. The true loss is near $4.6 million; the film and copy say 'lost half', as the Tribune does, and give no dollar loss."},
 {"text": "The second buy at $86,937 in the film", "why": "Round 1. Single origin and not needed for the six scene story; LinkedIn only."},
 {"text": "Relative days (Tuesday, Friday)", "why": "Round 1. Replaced by fixed dates, December 4 and December 8, 2026, in voice, labels and copy."},
]
(P / "claims.json").write_text(json.dumps(c, indent=1, ensure_ascii=False) + "\n")

b = json.loads((P / "brief.json").read_text())
plan = json.loads((P / "scene_plan.json").read_text())
b["proposition"] = plan["proposition"]
b["payoff_frame"] = plan["payoff_frame"]
b["hook_question"] = plan["hook_question"]
b["mandatories"] = ["$10 million of state money, about half lost", "$91,336 first buy per coin, November 2025",
                    "NSA said OpenAI and Anthropic models found weak spots in encryption math",
                    "Bitcoin fell another 8.1% on December 4", "$47,804 on December 8, about half the first price",
                    "HB 815 up to $10 million per city and county", "end on the question to the viewer"]
b["length_s"] = "about 41 estimated at 2.6 spoken words a second (6 scenes, headline plus one body sentence each, 91 spoken words); refill from words.json"
b["claims"] = [{"id": x["id"], "text": x["text"], "source": x["sources"][0]["url"], "quote": x["sources"][0]["exact_words"]} for x in c["claims"]]
b["take"] = "Texas has lost about half of the $10 million of state money it put into Bitcoin, an NSA statement on AI and encryption math added to the slide on December 4, and a bill filed for 2027 would let every Texas city and county make the same bet."
(P / "brief.json").write_text(json.dumps(b, indent=1, ensure_ascii=False) + "\n")

a = json.loads((P / "art.json").read_text())
a["real_object"] = "A brass coin struck with a plain B sign that the state's bills are pressed into, then weighed on a counter-scale dial; encryption is a padlock with four code tiles that AI machines probe."
a["accent_rule"] = "Red is spent only on the loss and the weak spot: the missing half and its cut line, the dial's lost arc and the red bar, the step down on the ticker, the red tiles and cracks, the SELL keys and the claim text."
a["scenes"] = {
 "1": "two hands on a banded STATE OF TEXAS stack under a $10 MILLION tag; the top half breaks off and drops out, leaving a dashed red outline; bills feed a press that strikes a brass coin",
 "2": "a Comptroller's clerk under a split-flap board settling on $91,336 stamps a FIRST BUY ticket PAID, then tears OCT 2025 off the calendar to NOV 2025",
 "3": "a padlock of four code tiles between two AI machines; one probe turns a tile red and cracks the lock, then the pull back shows OPENAI and ANTHROPIC plates and a second red tile",
 "4": "three traders slam red SELL keys, the desk ticker that was already sliding steps down in red, faces go to alarm, a date pin drops on the step",
 "5": "a brass counter-scale dial whose needle sweeps down to $47,804, then a full brass bar against a red bar at 52%",
 "6": "a Texan slides an HB 815 page and lifts a YOUR CITY stack, looks straight at you, then the opening stack returns banded YOUR CITY",
 "hero": a["scenes"].get("hero", "")}
(P / "art.json").write_text(json.dumps(a, indent=1, ensure_ascii=False) + "\n")
print("ok")
