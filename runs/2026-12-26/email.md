Texas AI Dispatch 2026-12-26 - The dog under the car

Video (1080x1920): https://raw.githubusercontent.com/Talonsturgill/TexasAIDispatch/main/runs/2026-12-26/dispatch.mp4
Phone copy (720p): https://raw.githubusercontent.com/Talonsturgill/TexasAIDispatch/main/runs/2026-12-26/dispatch-720.mp4
Poster: https://raw.githubusercontent.com/Talonsturgill/TexasAIDispatch/main/runs/2026-12-26/poster.png
On the site: https://texasaidocket.com/videos/

Runtime 46.87 seconds. Panel median 7.0 after 2 round(s). 17 work order(s) fixed on the way.

-----BEGIN CAPTION-----
A human missed a dog under a car and the AI caught it.

San Antonio hired Southwest Research Institute to count its loose dogs with phones on car windows. A neural network keeps clips where it thinks it sees a dog and people check them. In 2019, roughly 93 percent of the dogs observed appeared to have owners.

Whose dog does your whole street know by name?
-----END CAPTION-----

SOURCES
https://www.ksat.com/news/local/2026/10/28/researchers-use-cell-phones-and-ai-to-count-loose-dogs-in-san-antonio/
https://www.tpr.org/science-technology/2026-10-20/san-antonio-turns-to-ai-to-study-its-roaming-dog-population
https://www.swri.org/what-we-do/internal-research-development/2024/automotive-transportation/city-of-san-antonio-rd-league-computer-vision-unrestrained-dog-census-10-r633004
https://www.eurekalert.org/news-releases/1148593
https://news4sanantonio.com/news/investigations/san-antonios-latest-effort-to-count-roaming-dogs-uses-machine-vision
https://sanantonioreport.org/animal-care-services-says-roaming-dog-problem-is-improving-in-san-antonio-but-not-every-loose-dog-call-gets-a-response/
https://www.ksat.com/news/local/2026/09/14/acs-is-responding-to-most-of-its-critical-calls-will-it-ever-get-to-all-of-them/

CREDITS
TEXAS AI DOCKET
SOURCES
Texas Public Radio
KSAT
News 4 San Antonio
Southwest Research Institute
ILLUSTRATION
Original authored drawings

Note: dedupe: DUP: overlaps 2026-12-26 "San Antonio's new loose dog survey puts phones with dog-spot" on ['animal', 'care', 'dog', 'gary', 'jon', 'loose', 'services', 'southwest', 'survey']. Those are SUBJECT tokens, not channel words, so this is the sam

SHORTFALLS IN THIS FILM
- Panel round 1 scored [6.9, 6.9, 6.9], round 2 [7.1, 7.0, 6.9]. Median 7.0, verdict SHIP.
- The cut reviewer scored both cuts 60 out of 100 with verdict HOLD. The panel's SHIP is what releases the film.
- Reviewer notes left open: the title is still typing at frame 0, chips are small and near the margin, the music fades mid-section, a soft sound at 27.6 s runs into the shutter, the RASPAS sign starts left of the safe margin, and the closing question is up about 1.4 s, covers the pickup cab and is not spoken or in the sealed plan.
- Judges' notes left open: his shoes hover above an offset shadow in the last shot, captions cover the gate and the petted dog's chest, and the street is grey.
- The scene plan was sealed at the room's round cap with a score of 60 and its hard fails on record.

WHAT BROKE AND WAS FIXED
- Spoken numbers were timed wrong by the word aligner, so the sound check misread voice as pause. match_times in scripts/lean.py now spreads a multi-word number over the time it is spoken.
- Captions could split a number said in words. fit_cues and splits_unit in scripts/lean.py keep it whole where it fits.

SOCIAL
- threads feed: SKIPPED, dropped by the owner (December 5th, 2026)
- discord feed: SKIPPED, dropped by the owner (December 2nd, 2026)
- facebook feed: SCHEDULED for Sat Dec 26, 7:15 AM Central, job dacf1c083be6455ca16f4b5c44a23182
- linkedin feed: SCHEDULED for Sat Dec 26, 9:00 AM Central, job b8d03df01848492292328e335b9296cd
- instagram feed: SCHEDULED for Sat Dec 26, 7:30 AM Central, job 11c28b93f98d47519ee0ec214ddfc309
- tiktok feed: SCHEDULED for Sat Dec 26, 8:15 AM Central, job e95e9a64e45e47cc837156ca78778c4b
- youtube feed: SCHEDULED for Sat Dec 26, 6:30 AM Central, job ad020a0e2ca94304a101b292062ed255
- instagram story: SCHEDULED for Sat Dec 26, 7:00 AM Central, job 32fbfac038a349bfa8772e95c0b1d991
- facebook story: SCHEDULED for Sat Dec 26, 7:45 AM Central, job 1923f96dac62444abd7e13ea3b5c8eb6
- x feed: SCHEDULED for Sat Dec 26, 9:00 AM Central, job ee6988df83e1438ebb853db36f2ebeee
- bluesky feed: SCHEDULED for Sat Dec 26, 5:00 PM Central, job 2df2954f0bff493684991372ce57fabf
- pinterest feed: SCHEDULED for Sat Dec 26, 2:00 PM Central, job f6988c2aa2cb4832bb353830b3361959
- telegram feed: SCHEDULED for Sat Dec 26, 7:30 AM Central, job cbb2344afa734fe8a5a4b2b85a118e19
- None of today's posts was live when this was written. Links exist only after each slot passes.
- Threads also needs reauthorization in Upload-Post if it is ever wanted again.
- LinkedIn is scheduled with no organization tags. lean.py post has no field for them.
- The two extra X posts and comment replies in the social rules were not sent. lean.py post does not make them.
- Music on every platform but Pinterest: a pop dance beat made for this film, so no credit is owed.

EARLIER SCHEDULED POSTS
- 2026-12-25 facebook feed: PUBLISHED https://www.facebook.com/113073681274871/videos/1238102745208101
- 2026-12-25 linkedin feed: PUBLISHED https://www.linkedin.com/feed/update/urn:li:ugcPost:7542280578214277120/
- 2026-12-25 instagram feed: PUBLISHED https://www.instagram.com/reel/DhYL26NBQyX/
- 2026-12-25 tiktok feed: PUBLISHED https://www.tiktok.com/@texas.ai.docket/video/7723244837293657357
- 2026-12-25 youtube feed: PUBLISHED https://www.youtube.com/watch?v=K0s46C2zdYw
- 2026-12-25 instagram story: PUBLISHED https://www.instagram.com/stories/texasaidocket/
- 2026-12-25 facebook story: PUBLISHED (the provider returned no link)
- 2026-12-25 x feed: PUBLISHED https://x.com/TexasAIDocket/status/2136530039147511906
- 2026-12-25 bluesky feed: PUBLISHED https://bsky.app/profile/texasaidocket.bsky.social/post/3n5iugndorh2e
- 2026-12-25 pinterest feed: PUBLISHED https://www.pinterest.com/pin/243335186171686153/
- 2026-12-25 telegram feed: PUBLISHED https://t.me/texas_ai_docket/177
- 2026-12-23 bluesky feed: PUBLISHED https://bsky.app/profile/texasaidocket.bsky.social/post/3n5hagw7ci42v
- 2026-12-23 x feed: PUBLISHED https://x.com/TexasAIDocket/status/2136477313193726143
- 2026-12-23 instagram story: PUBLISHED https://www.instagram.com/stories/texasaidocket/
- 2026-12-23 linkedin feed: PUBLISHED https://www.linkedin.com/feed/update/urn:li:ugcPost:7541997452179148800/
- 2026-12-23 instagram feed: PUBLISHED https://www.instagram.com/reel/DhXwSgxBmFZ/
- 2026-12-23 tiktok feed: PUBLISHED https://www.tiktok.com/@texas.ai.docket/video/7723009182152051982
- 2026-12-23 youtube feed: PUBLISHED https://www.youtube.com/watch?v=IHAFOk5VmqQ
- 2026-12-23 pinterest feed: PUBLISHED https://www.pinterest.com/pin/243335186171688059/
- 2026-12-23 facebook feed: PUBLISHED https://www.facebook.com/113073681274871/videos/1755591052599158
- 2026-12-23 facebook story: PUBLISHED (the provider returned no link)
- 2026-12-23 telegram feed: PUBLISHED https://t.me/texas_ai_docket/175

CAPTION READ-BACK
- Every Texas post in Upload-Post history from the last 30 hours was read. 0 findings, 0 edits. Today's posts had not gone out yet.

PULL REQUESTS AND THE SITE FEED
- Film: TexasAIDispatch pull request 478, merged. Every check that ran passed and the capture job was skipped.
- Feed: TexasAIDocket pull request 732. All 15 checks that run on a pull request were green when this was written, and it merges right after this draft. The release job runs only on main.
- The session host appends a "Generated by Claude Code" footer to pull request descriptions. Removing it from the film pull request did not hold. Commits carry no such line.
- The music generator's model name was left out of this edition's public music records. The beat's hash is still there.

VIEW LOOP
- view_loop: medium, explore true, applied none, opening_watch none
