#!/usr/bin/env python3
"""film_post.py: the released film posts itself, from the pipeline, every time.

WHY THIS EXISTS (December 10th, 2026). The December 9th film "The missing flight data" was sealed,
merged and drafted by a hand-started session, which then wrote in its run notes that posting "was
handed to the main chat and its Upload-Post connector". Nothing posted it. Until now every
platform's manifest was composed by hand by whichever session finished the film, so a session that
decided not to (or could not) post left a finished film unposted, and nothing later picked it up.

This file is the one way a Daily film posts. `lean.py post` calls it. It builds every platform's
manifest from the released edition (runs/<date>/), with the per-platform copy the run wrote in
runs/<date>/captions/ and the released caption as the fallback, and sends each one through
`upload_post_rest.upload`, which keeps every existing rule: the caption gate, the video gate and the
sound and motion check, the seven day story rule per platform, human pacing and hot windows, and the
durable claim on the social state branch that makes a second post of the same delivery impossible.
Texas skips Threads and Discord (dropped by the owner) and Pinterest gets the silent cut.

It never hands posting to anyone. When this session has no Upload-Post access it records BLOCKED with
the reason, and the next run's `lean.py post` posts every released, unposted film it finds.

    python3 scripts/film_post.py --date YYYY-MM-DD [--dry-run]
    python3 scripts/film_post.py --owed            list released films with deliveries still unclaimed
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
import sys
from datetime import date as Date, datetime, timedelta, timezone
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO / "scripts"))
REPOSITORY = "Talonsturgill/TexasAIDispatch"
USER = "default"
FACEBOOK_PAGE = "113073681274871"
PAGE = "https://texasaidocket.com/videos/"
STORY_MAX_S = 60.0
TELEGRAM_MAX_BYTES = 50 * 1024 * 1024
# Films released on or after this day post through this file. Older ones were posted (or are being
# posted) by hand outside the social state branch, so the backfill never touches them.
FIRST_DAY = "2026-12-10"
BACKFILL_DAYS = 3

# (platform, placement, media file). Feed placements first, then Stories, then X, then the newer
# platforms in the order social_delivery.md gives. Threads and Discord are dropped for Texas.
PLAN = [
    ("facebook", "feed", "dispatch-facebook.mp4"),
    ("linkedin", "feed", "dispatch.mp4"),
    ("instagram", "feed", "dispatch.mp4"),
    ("tiktok", "feed", "dispatch.mp4"),
    ("youtube", "feed", "dispatch.mp4"),
    ("instagram", "story", "dispatch.mp4"),
    ("facebook", "story", "dispatch-facebook.mp4"),
    ("x", "feed", "dispatch.mp4"),
    ("bluesky", "feed", "dispatch.mp4"),
    ("pinterest", "feed", "dispatch-pinterest.mp4"),
    ("telegram", "feed", "dispatch.mp4"),
]
# A released film whose five main feed posts are not all claimed is owed (a platform the helper skips,
# such as one not connected, makes no claim, so the newer platforms can't count here).
CORE = {("facebook", "feed"), ("linkedin", "feed"), ("instagram", "feed"), ("tiktok", "feed"), ("youtube", "feed")}
DROPPED = {"threads": "dropped by the owner (December 5th, 2026)",
           "discord": "dropped by the owner (December 2nd, 2026)"}


def sha(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def text(path: Path) -> str:
    return path.read_text(encoding="utf-8").strip() if path.is_file() else ""


def body_of(caption: str) -> str:
    """The caption without the MUSIC credit block `lean.py deliver` adds at the end."""
    return re.split(r"\n\s*MUSIC\s*\n", caption)[0].strip()


def sentences(value: str) -> list[str]:
    return [s for s in re.split(r"(?<=[.!?])\s+", " ".join(value.split())) if s]


def fit(value: str, limit: int, weigh=len) -> str:
    """Whole sentences from the start, as many as fit."""
    out = ""
    for s in sentences(value):
        cand = (out + " " + s).strip()
        if weigh(cand) > limit:
            break
        out = cand
    return out or value[:limit].rsplit(" ", 1)[0]


def seconds(path: Path) -> float:
    try:
        out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of",
                              "default=nw=1:nk=1", str(path)], capture_output=True, text=True, timeout=60)
        return float(out.stdout.strip())
    except (OSError, ValueError, subprocess.SubprocessError):
        return float("inf")


def copy_for(dest: Path, edition: dict) -> dict:
    """Each platform's words: the run's own file in runs/<date>/captions/ when it wrote one, else the
    released caption cut to that platform's length."""
    caps = dest / "captions"
    caption = text(caps / "post.txt") or text(dest / "post.txt")
    body = body_of(caption)
    title = str(edition.get("title") or "").strip()
    import upload_post_rest as up
    feed = lambda name: text(caps / f"{name}.txt") or caption  # noqa: E731
    alt = f"An illustrated Texas AI Dispatch news film, {title}" if title else "An illustrated Texas AI Dispatch news film"
    return {
        "facebook": feed("facebook"), "linkedin": feed("linkedin"), "instagram": feed("instagram"),
        "tiktok": feed("tiktok"),
        "youtube_title": text(caps / "youtube_title.txt") or title,
        "youtube_description": text(caps / "youtube_description.txt") or caption,
        "story": title or fit(body, 200),
        "x": text(caps / "x.txt") or fit(body, 270, up.x_weight),
        "bluesky": text(caps / "bluesky.txt") or fit(body, 290),
        "bluesky_alt": text(caps / "bluesky_alt.txt") or alt,
        "pinterest_title": (text(caps / "pinterest_title.txt") or title)[:100],
        "pinterest_description": text(caps / "pinterest_description.txt") or fit(body, 480),
        "pinterest_alt": text(caps / "pinterest_alt.txt") or alt,
        "telegram": text(caps / "telegram.txt") or fit(body, 900),
    }


def manifests(dest: Path, day: str) -> tuple[list[dict], list[dict]]:
    """(manifests to send, deliveries skipped before any send with their reasons)."""
    edition = json.loads((dest / "lean.json").read_text(encoding="utf-8"))
    words = copy_for(dest, edition)
    out, skipped = [], []
    for platform, why in DROPPED.items():
        skipped.append({"platform": platform, "placement": "feed", "state": "SKIPPED", "reason": why})
    for platform, placement, name in PLAN:
        media = dest / name
        if platform == "telegram" and media.is_file() and media.stat().st_size > TELEGRAM_MAX_BYTES:
            media = dest / "dispatch-720.mp4"
        row = {"platform": platform, "placement": placement}
        if not media.is_file():
            skipped.append({**row, "state": "BLOCKED", "reason": f"runs/{day}/{media.name} is missing"})
            continue
        if platform == "telegram" and media.stat().st_size > TELEGRAM_MAX_BYTES:
            skipped.append({**row, "state": "BLOCKED", "reason": "film over the Telegram 50 MB upload limit"})
            continue
        if placement == "story" and seconds(media) > STORY_MAX_S:
            skipped.append({**row, "state": "BLOCKED", "reason": "film over 60 s, Story segments not made"})
            continue
        options: dict = {}
        title = words.get(platform, "")
        if platform == "facebook":
            options["facebook_page_id"] = FACEBOOK_PAGE
        if platform == "tiktok":
            options["is_aigc"] = True
        if platform == "youtube":
            title = words["youtube_title"]
            options.update(youtube_title=words["youtube_title"], youtube_description=words["youtube_description"])
        if placement == "story":
            title = words["story"]
        if platform == "bluesky":
            options["bluesky_alt_text"] = words["bluesky_alt"]
        if platform == "pinterest":
            title = words["pinterest_title"]
            options.update(pinterest_description=words["pinterest_description"],
                           pinterest_alt_text=words["pinterest_alt"], pinterest_link=PAGE)
        if platform == "telegram":
            options["telegram_link"] = PAGE
        out.append({"repository": REPOSITORY, "edition_id": day, "user": USER, "platform": platform,
                    "placement": placement, "segment_index": 0, "media_type": "video",
                    "media": [{"path": str(media), "sha256": sha(media)}], "title": title, "options": options})
    return out, skipped


def released(day: str) -> str | None:
    """None when runs/<day>/ is the released edition: lean.json on origin/main, and the local master
    the same bytes it names. Else why not. A film is posted only once it is merged."""
    dest = REPO / "runs" / day
    if not (dest / "lean.json").is_file() or not (dest / "dispatch.mp4").is_file():
        return f"runs/{day}/ holds no delivered edition"
    subprocess.run(["git", "fetch", "-q", "origin", "main"], cwd=REPO, capture_output=True, timeout=300)
    shown = subprocess.run(["git", "show", f"origin/main:runs/{day}/lean.json"], cwd=REPO,
                           capture_output=True, text=True)
    if shown.returncode:
        return f"runs/{day}/lean.json is not on origin/main yet. Merge the edition's pull request first."
    try:
        want = json.loads(shown.stdout)["film_sha256"]
    except (ValueError, KeyError):
        return f"origin/main's runs/{day}/lean.json is unreadable"
    if sha(dest / "dispatch.mp4") != want:
        return f"the local runs/{day}/dispatch.mp4 is not the released film. Check out origin/main first."
    return None


def store():
    from upload_post_state import GitState
    return GitState(REPO, REPOSITORY)


def claimed(day: str, state=None) -> set[tuple[str, str]] | None:
    """(platform, placement) already claimed for this edition on the social state branch, or None
    when the branch can't be read."""
    try:
        return {(e["identity"]["platform"], e["identity"]["placement"])
                for e in (state or store()).records(day) if int(e["identity"].get("segment_index", 0)) == 0}
    except Exception:  # noqa: BLE001
        return None


def access() -> str | None:
    """None when this session reaches Upload-Post (through the cloud secrets proxy), else why not."""
    import upload_post_rest as up
    try:
        code, response = up.read("users", {})
    except Exception as exc:  # noqa: BLE001
        return f"Upload-Post is unreachable from this session ({type(exc).__name__}: {str(exc)[:120]})"
    if not 200 <= code < 300 or not isinstance(response, dict):
        return f"Upload-Post refused the read-only users call (HTTP {code}); the secrets proxy is absent or expired"
    return None


def post(day: str, dry_run: bool = False, send=None, state=None, reach=access) -> dict:
    """Post one released edition to every platform it has not reached. Returns the report that goes
    into out/dispatch/social.json and the email."""
    import upload_post_rest as up
    dest = REPO / "runs" / day
    report = {"date": day, "ran_at": datetime.now(timezone.utc).isoformat(), "dry_run": dry_run, "deliveries": []}
    why = released(day) if not dry_run else None
    if why:
        report.update(state="BLOCKED", reason=why, unreleased=True)
        return report
    if not dry_run:
        why = reach()
        if why:
            report.update(state="BLOCKED", reason=why + ". Nothing was handed on: the next run's "
                          "`lean.py post` posts this edition.")
            return report
    sends, skipped = manifests(dest, day)
    report["deliveries"] += skipped
    done = set() if dry_run else claimed(day, state)
    if done is None:
        report.update(state="BLOCKED", reason="the social state branch is unreadable, so a post could repeat")
        return report
    receipts = REPO / "out" / "social" / day
    receipts.mkdir(parents=True, exist_ok=True)
    for manifest in sends:
        row = {"platform": manifest["platform"], "placement": manifest["placement"]}
        if (manifest["platform"], manifest["placement"]) in done:
            report["deliveries"].append({**row, "state": "ALREADY", "reason": "claimed on the social state branch"})
            continue
        try:
            kwargs = {"dry_run": dry_run}
            if send is not None:
                kwargs.update(send=send, pending_reader=send)
            if state is not None:
                kwargs["state_store"] = state
            info = up.upload(manifest, str(receipts), **kwargs)
        except Exception as exc:  # noqa: BLE001  one platform's problem never stops the others
            report["deliveries"].append({**row, "state": "BLOCKED", "reason": str(exc)[:300]})
            continue
        report["deliveries"].append({**row, "state": info.get("state"),
                                     **{k: info[k] for k in ("skip_reason", "scheduled_local", "request_id",
                                                             "job_id", "error") if info.get(k)}})
    states = [d["state"] for d in report["deliveries"]]
    report["state"] = "DRY_RUN" if dry_run else ("POSTED" if any(s in ("ACCEPTED", "SCHEDULED", "ALREADY", "PUBLISHED")
                                                              for s in states) else "BLOCKED")
    return report


def owed(today: str | None = None, state=None) -> list[str]:
    """Released editions from the last few days, on or after FIRST_DAY, with a platform the plan
    posts to that the social state branch has no claim for. A run that died between sealing and
    posting leaves one here, and the next run posts it."""
    today = today or datetime.now(timezone.utc).strftime("%Y-%m-%d")
    out = []
    for back in range(BACKFILL_DAYS, -1, -1):
        day = (Date.fromisoformat(today) - timedelta(days=back)).isoformat()
        if day < FIRST_DAY or not (REPO / "runs" / day / "lean.json").is_file():
            continue
        done = claimed(day, state)
        if done is None or not (CORE <= done):
            out.append(day)
    return out


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--date")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--owed", action="store_true")
    a = parser.parse_args()
    if a.owed:
        print(json.dumps(owed()))
        return 0
    if not a.date:
        parser.error("--date or --owed")
    report = post(a.date, a.dry_run)
    print(json.dumps(report, indent=2))
    return 0 if report["state"] in ("POSTED", "DRY_RUN") else 2


if __name__ == "__main__":
    sys.exit(main())
