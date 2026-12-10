#!/usr/bin/env python3
import json
from pathlib import Path
HERE = Path(__file__).resolve().parents[1]
story = json.loads((HERE / "copy.json").read_text())["story"]
SRC = ("Sources are the Texas Tribune report by Paul Cobler of December 9, 2026 as carried by KWTX and KSAT, "
       "Associated Press and Reuters reports on the NSA statement and the Bitcoin price, KPRC's December 2025 report "
       "on the first purchase and the filed text of HB 815.")

linkedin = """On November 20, 2025, the Texas Comptroller's office spent $5 million of state money on Bitcoin at about $91,336 a coin. A month later it spent another $5 million at about $86,937. By Tuesday morning one coin sold for $47,804, roughly 52 percent of that first price, and the Texas Strategic Bitcoin Reserve was worth about half of what lawmakers put in.

The latest push down came from a finding about AI. On Friday Bitcoin fell 8.1 percent to $48,260 after the NSA said AI models from OpenAI and Anthropic found weak spots in some of the math that keeps data secure online. Traders read that as a threat to the locks on crypto wallets and sold. The NSA did not single out Bitcoin and federal officials said the finding is not an immediate and widespread threat. Still the price moved on a sentence about encryption math.

This matters beyond the state reserve. House Bill 815, filed by Rep. Ron Reynolds for the 2027 session, would let every Texas city and county invest up to $10 million of its money in Bitcoin or another cryptocurrency. City councils and commissioners courts would make that call, and they would also answer for it when a price drops by half in a year.

The fairest case for holding comes from Giovanni Capriglione, who filed the bill that created the fund. He says the state's horizon is measured in decades, and selling now would turn a paper loss into a real one. Christian Catalini expects a patch for the weakness within the coming months. Rep. Brian Harrison calls the reserve gambling with people's money.

If you run a city or county budget in Texas, would you want the authority HB 815 gives you, or would you rather the Legislature keep that door shut?

#TexasPolicy"""

facebook = """Texas put $10 million of state money into Bitcoin in two buys starting November 20, 2025, the first at about $91,336 a coin. On Tuesday morning a coin sold for $47,804, so the reserve is worth about half.

Friday's 8.1 percent drop to $48,260 followed an NSA statement that AI models from OpenAI and Anthropic found weak spots in some encryption math. Now House Bill 815 would let every Texas city and county put up to $10 million into crypto.

Would you let your city put ten million dollars in Bitcoin?"""

instagram = """Texas bought Bitcoin with $10 million of state money in 2025, the first half at about $91,336 a coin. Tuesday morning one coin was $47,804.

The NSA said AI models from OpenAI and Anthropic found weak spots in some encryption math. Bitcoin fell 8.1 percent Friday. HB 815 would let each Texas city and county invest up to $10 million in crypto.

Would you let your city do it?"""

tiktok = ("Texas put ten million dollars of state money into Bitcoin. Now it's worth about half. "
          "An AI finding about encryption math helped knock it down. And a new bill would let your city buy in too. Would you?")

yt_title = "Texas Bitcoin Reserve Down by Half as an AI Scare Hits Crypto"
yt_desc = """Texas put $10 million of state money into Bitcoin in two buys that started November 20, 2025 at about $91,336 a coin. On Tuesday morning one coin sold for $47,804, about 52 percent of that first price.

Bitcoin fell 8.1 percent Friday to $48,260 after the NSA said AI models from OpenAI and Anthropic found weak spots in some of the math that keeps data secure online. The NSA did not single out Bitcoin. House Bill 815, filed for 2027, would let every Texas city and county invest up to $10 million in crypto.

Would you let your city put ten million dollars in Bitcoin?

""" + SRC

x = "Texas put $10M of state money in Bitcoin and it's worth about half now, with an AI encryption scare adding to the slide. HB 815 would let every Texas city and county buy in."
bluesky = ("The Texas Bitcoin reserve is worth about half its $10 million after Friday's 8.1 percent drop, which followed an NSA "
           "statement on AI finding weak spots in encryption math. HB 815 would let every Texas city and county invest up to $10 million in crypto.")
telegram = ("**Texas Bitcoin reserve is down about half**\n"
            "The state bought $10 million of Bitcoin starting at $91,336 a coin and one coin was $47,804 Tuesday.\n"
            "HB 815 would let every Texas city and county put up to $10 million of local money into crypto.")
pinterest = {"title": "Texas Bitcoin reserve down by half amid an AI encryption scare",
             "description": ("Texas put $10 million of state money into a Bitcoin reserve in 2025. After an NSA statement that AI models "
                             "found weak spots in encryption math, Bitcoin fell 8.1 percent and the Texas reserve is worth about half. "
                             "HB 815 would let every Texas city and county invest up to $10 million in crypto. A plain guide to Texas "
                             "Bitcoin policy, state money and AI.")}

out = {"platforms": {"linkedin": linkedin, "facebook": facebook, "instagram": instagram, "tiktok": tiktok,
                     "youtube": yt_title + "\n\n" + yt_desc, "x": x, "bluesky": bluesky, "telegram": telegram, "pinterest": pinterest},
       "options": {"linkedin": {"first_comment": SRC}, "facebook": {"first_comment": SRC},
                   "youtube": {"youtube_title": yt_title, "youtube_description": yt_desc, "first_comment": SRC}},
       "first_comment": SRC,
       "site_page": "https://texasaidocket.com/topic/state-policy/",
       "edition_id": "velocity-2026-12-10-2",
       "music_credit": "none, this post plays a fresh Lyria beat so no caption credits music",
       "story": story}
(HERE / "copy_platforms.json").write_text(json.dumps(out, indent=1, ensure_ascii=False))
for k, v in out["platforms"].items():
    s = v if isinstance(v, str) else v["description"]
    print(k, len(s), len([p for p in s.split("\n\n") if p.strip()]), "opening", len(s.split("\n\n")[0]))
