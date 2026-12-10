import json
from pathlib import Path
P = Path(__file__).resolve().parents[1]
d = json.loads((P / "copy_platforms.json").read_text())
SRC = ("Sources are the Texas Tribune report by Paul Cobler of December 9, 2026 as carried by KWTX and KSAT, "
       "Associated Press and Reuters reports on the NSA statement and the Bitcoin price, KPRC's December 2025 report "
       "on the first purchase and the filed text of HB 815.")
yt_body = ("Texas put $10 million of state money into Bitcoin in two buys that started November 20, 2025 at about $91,336 a coin. "
           "The Texas Tribune reports the state has lost about half of it.\n\n"
           "On December 4, 2026 Bitcoin fell another 8.1 percent to $48,260 after the NSA said AI models from OpenAI and Anthropic "
           "found weak spots in some of the math that keeps data secure online. The NSA did not single out Bitcoin. "
           "By December 8 one coin sold for $47,804, about 52 percent of the first price. House Bill 815, filed for 2027, "
           "would let every Texas city and county invest up to $10 million in crypto.\n\n"
           "Would you let your city put $10 million in Bitcoin?\n\n" + SRC)
d["platforms"] = {
 "linkedin": (
  "On November 20, 2025, the Texas Comptroller's office spent $5 million of state money on Bitcoin at about $91,336 a coin. "
  "A month later it spent another $5 million at about $86,937. By the morning of December 8, 2026 one coin sold for $47,804, "
  "roughly 52 percent of that first price, and the Texas Tribune reports the state has lost about half of the $10 million lawmakers put in.\n\n"
  "The latest push down came from a finding about AI. On December 4 Bitcoin fell another 8.1 percent to $48,260 after the NSA said "
  "AI models from OpenAI and Anthropic found weak spots in some of the math that keeps data secure online. Traders feared AI could be "
  "used to break into crypto wallets and sold. The NSA did not single out Bitcoin and federal officials said the finding is not an "
  "immediate and widespread threat. Bitcoin had already fallen far below the state's buy price before that day, so the scare added to a slide already underway.\n\n"
  "This matters beyond the state reserve. House Bill 815, filed by Rep. Ron Reynolds for the 2027 session, would let every Texas city "
  "and county invest up to $10 million of its money in Bitcoin or another cryptocurrency.\n\n"
  "The state fund has defenders and critics. Giovanni Capriglione, who filed the bill that created it, said \"I believe the state's horizon "
  "is measured in decades, not months or days.\" Rep. Brian Harrison said \"It is not the role of government to be gambling with the peoples' money.\" "
  "Christian Catalini of the MIT Cryptoeconomics Lab said Bitcoin developers are working on a patch that should address the weakness within the coming months.\n\n"
  "If you help run a city or county budget in Texas, would you want the authority HB 815 gives you or would you rather the Legislature keep that door shut?\n\n"
  "#TexasPolicy"),
 "facebook": (
  "Texas put $10 million of state money into Bitcoin in two buys starting November 20, 2025, the first at about $91,336 a coin. "
  "The Texas Tribune reports the state has lost about half of it.\n\n"
  "On December 4, 2026 Bitcoin fell another 8.1 percent after the NSA said AI models from OpenAI and Anthropic found weak spots in some encryption math. "
  "The NSA did not single out Bitcoin. By December 8 a coin sold for $47,804. House Bill 815 would let every Texas city and county put up to $10 million into crypto.\n\n"
  "Would you let your city put $10 million in Bitcoin?"),
 "instagram": (
  "Texas bought Bitcoin with $10 million of state money in 2025, the first $5 million at about $91,336 a coin.\n\n"
  "On December 4, 2026 Bitcoin fell another 8.1 percent after the NSA said AI models from OpenAI and Anthropic found weak spots in some encryption math. "
  "By December 8 one coin was $47,804, about half the first price. HB 815 would let each Texas city and county invest up to $10 million in crypto.\n\n"
  "Would you let your city do it?"),
 "tiktok": ("Texas put $10 million of state money into Bitcoin and has lost about half. An AI finding about encryption math added to the slide in December. "
            "A bill would let your city buy in too. Would you?"),
 "youtube": "Texas Bitcoin Reserve Down by Half as an AI Scare Hits Crypto\n\n" + yt_body,
 "x": "Texas put $10M of state money in Bitcoin and has lost about half, with a December AI encryption scare adding to the slide. HB 815 would let every Texas city and county buy in.",
 "bluesky": ("Texas has lost about half of the $10 million it put into Bitcoin. Bitcoin fell 8.1 percent on December 4 after an NSA statement on AI "
             "finding weak spots in encryption math. HB 815 would let every Texas city and county invest up to $10 million in crypto."),
 "telegram": ("**Texas Bitcoin reserve is down about half**\nThe state bought $10 million of Bitcoin starting at $91,336 a coin and one coin was $47,804 on December 8, 2026.\n"
              "HB 815 would let every Texas city and county put up to $10 million of local money into crypto."),
 "pinterest": {
  "title": "Texas Bitcoin reserve down half, with an AI encryption scare",
  "description": ("Texas put $10 million of state money into a Bitcoin reserve in 2025 and has lost about half of it as the price slid. "
                  "An NSA statement that AI models found weak spots in encryption math added to the drop in December 2026. "
                  "HB 815 would let every Texas city and county invest up to $10 million in crypto. A plain guide to Texas Bitcoin policy, state money and AI."),
 },
}
d["options"]["youtube"]["youtube_description"] = yt_body
for k in ("linkedin", "facebook", "youtube"):
    d["options"][k]["first_comment"] = SRC
d["first_comment"] = SRC
d["story"] = {"stakes": ["money", "local_fight"],
              "who": "Texas taxpayers own the state's $10 million Bitcoin reserve, which has lost about half its value, and HB 815 would let every Texas city and county put up to $10 million of local money into crypto.",
              "source_date": "2026-12-09"}
(P / "copy_platforms.json").write_text(json.dumps(d, indent=1, ensure_ascii=False) + "\n")
(P / "pin.json").write_text(json.dumps({"title": "Texas Bitcoin reserve down half, with an AI encryption scare",
  "subtitle": "HB 815 would let every Texas city and county invest up to $10 million in crypto", "accent": "#D63A25"}, indent=1) + "\n")
txt = json.dumps(d["platforms"], ensure_ascii=False)
for bad in [":", ";", "—", "pattern", "tonight", "Tuesday", "Friday", "paper loss", "commissioners"]:
    print(bad, txt.count(bad))
print(len(d["platforms"]["linkedin"]), d["platforms"]["linkedin"].count("?"), len(d["platforms"]["bluesky"]), len(d["platforms"]["pinterest"]["description"]))
