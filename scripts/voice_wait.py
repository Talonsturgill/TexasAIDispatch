#!/usr/bin/env python3
"""A film whose voice Gemini refused waits on a branch and is picked up later the same day.

Owner, December 8th, 2026: "if this morning's run ran out of credits, then why didn't it rerun once
I added more credits?" and "Everything that I paid for better be posted now." Cost per task is the
top metric, so waiting must cost nothing: the run that hit the refusal parks its armed run (story,
board, claims, direction) on the branch voice-wait/<date> and ends. The Texas Videos routine fires
again at 09, 13 and 17 UTC. Each firing runs `gate` first, before it reads anything else, and an
empty firing ends there. A firing that finds a parked run checks the credits with one tiny call,
and only when they are back does it rebuild its tools and finish the same film. At the day's last
try (17 UTC) a voice still refused is recorded with the backup voice on GitHub instead
(scripts/vo_backup.py), so the film still goes out that day.

    gate      MAIN | RESUME | RESUME-FINAL | BUSY | NONE  (one word, for the routine's first step)
    park      push out/dispatch to voice-wait/<date> and mark it waiting
    probe     CREDITS-OK or REFUSED <code>: one tiny Gemini call, no voice paid for
    claim     mark the parked run as being worked on (a second firing then reads BUSY)
    restore   bring the parked out/dispatch into this checkout
    release   a retry still refused: mark it waiting again, or say it is the last try
    backup    record the backup voice on GitHub and wait for it (call again while RUNNING)
    clear     the voice is locked: mark the branch done
"""
from __future__ import annotations

import base64
import json
import os
import subprocess
import sys
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path

REPO_SLUG = "Talonsturgill/TexasAIDispatch"
MAIN_HOURS = {4, 5, 6, 7}         # the 05:00 UTC firing is the day's production run
FINAL_HOUR = 17                  # from this firing on, a refused voice is recorded with the backup
STALE_CLAIM_S = 3 * 3600         # a claim older than this is a firing that died; take it over
FILE = "out/dispatch/voice_wait.json"
WORKFLOW = "film-voice.yml"


def today() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


def branch(date: str | None = None) -> str:
    return f"voice-wait/{date or today()}"


def gh(*args: str, check: bool = True) -> subprocess.CompletedProcess:
    return subprocess.run(["gh", "api", *args], capture_output=True, text=True, check=check)


def git(*args: str, env: dict | None = None, check: bool = True) -> str:
    out = subprocess.run(["git", *args], capture_output=True, text=True, check=check,
                         env={**os.environ, **(env or {})})
    return out.stdout.strip()


def remote_state(date: str | None = None) -> dict | None:
    r = gh(f"repos/{REPO_SLUG}/contents/{FILE}?ref={branch(date)}", check=False)
    if r.returncode != 0:
        return None
    try:
        return json.loads(base64.b64decode(json.loads(r.stdout)["content"]))
    except (KeyError, ValueError):
        return None


def decide(hour: int, state: dict | None, now: float) -> str:
    if hour in MAIN_HOURS:
        return "MAIN"
    if not state:
        return "NONE"
    if state.get("state") == "claimed" and now - float(state.get("claimed_ts", 0)) < STALE_CLAIM_S:
        return "BUSY"
    if state.get("state") not in ("waiting", "claimed"):
        return "NONE"
    return "RESUME-FINAL" if hour >= FINAL_HOUR else "RESUME"


def cmd_gate() -> int:
    now = datetime.now(timezone.utc)
    word = decide(now.hour, None if now.hour in MAIN_HOURS else remote_state(), now.timestamp())
    print(word)
    return 0


def commit_on(base: str, files: dict[str, bytes] | None, add_out: bool, message: str) -> str:
    """A commit on top of `base` without touching this checkout's branch or index."""
    with tempfile.TemporaryDirectory() as tmp:
        env = {"GIT_INDEX_FILE": str(Path(tmp) / "index")}
        git("read-tree", base, env=env)
        if add_out:
            git("add", "-f", "out/dispatch", env=env)
            git("rm", "-r", "-q", "--cached", "--ignore-unmatch", "out/dispatch/takes", env=env)
        for path, data in (files or {}).items():
            blob = subprocess.run(["git", "hash-object", "-w", "--stdin"], input=data,
                                  capture_output=True, check=True).stdout.decode().strip()
            git("update-index", "--add", "--cacheinfo", f"100644,{blob},{path}", env=env)
        tree = git("write-tree", env=env)
        return git("commit-tree", tree, "-p", base, "-m", message)


def push(sha: str, ref: str) -> None:
    git("-c", "push.negotiate=true", "push", "origin", f"{sha}:refs/heads/{ref}")


def state_bytes(state: dict) -> bytes:
    return (json.dumps(state, indent=2) + "\n").encode()


def cmd_park() -> int:
    marker = json.loads(Path("out/dispatch/lean_run.json").read_text()) if Path(
        "out/dispatch/lean_run.json").is_file() else {}
    date = marker.get("date") or today()
    old = remote_state(date) or {}
    if old.get("state") not in ("waiting", "claimed"):
        old = {}
    state = {"schema": "voice_wait/1", "date": date, "state": "waiting",
             "parked_at": old.get("parked_at") or datetime.now(timezone.utc).isoformat(timespec="seconds"),
             "tries": int(old.get("tries", 0)) + 1}
    Path(FILE).write_bytes(state_bytes(state))
    sha = commit_on("HEAD", None, True, f"Voice wait {date}: Gemini refused, parked for a later try")
    git("-c", "push.negotiate=true", "push", "-f", "origin", f"{sha}:refs/heads/{branch(date)}")
    print(f"voice_wait: parked {date} on {branch(date)}. The routine retries at 09, 13 and 17 UTC "
          f"and records the backup voice at 17 UTC if Gemini still refuses. End the run now.")
    return 0


def update_remote(change: dict, message: str) -> dict:
    git("fetch", "-q", "origin", branch())
    head = git("rev-parse", "FETCH_HEAD")
    state = json.loads(git("show", f"FETCH_HEAD:{FILE}"))
    state.update(change)
    sha = commit_on(head, {FILE: state_bytes(state)}, False, message)
    push(sha, branch())     # never forced: two firings racing for one claim, the second fails here
    return state


def cmd_claim() -> int:
    now = datetime.now(timezone.utc)
    update_remote({"state": "claimed", "claimed_at": now.isoformat(timespec="seconds"),
                   "claimed_ts": now.timestamp()}, f"Voice wait {today()}: claimed")
    print("voice_wait: claimed")
    return 0


def cmd_restore() -> int:
    git("fetch", "-q", "origin", branch())
    git("checkout", "FETCH_HEAD", "--", "out/dispatch")
    git("reset", "-q", "--", "out/dispatch")
    print(f"voice_wait: restored out/dispatch from {branch()}")
    return 0


def cmd_release() -> int:
    final = datetime.now(timezone.utc).hour >= FINAL_HOUR
    if final:
        print("voice_wait: LAST TRY. Record the backup voice: python3 scripts/voice_wait.py backup")
        return 0
    state = update_remote({"state": "waiting"}, f"Voice wait {today()}: still refused, waiting")
    print(f"voice_wait: still refused (try {state.get('tries')}). Waiting for the next firing. End the run now.")
    return 0


def cmd_probe() -> int:
    """One tiny text call. A 402 (depleted prepaid credits) is account-wide, so this answers for the
    voice too without paying for a take. Standard library only: it runs before any setup."""
    import urllib.error
    import urllib.request
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key:
        print("REFUSED no-key")
        return 0
    url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent"
    payload = {"contents": [{"parts": [{"text": "Reply with the single word ok."}]}],
               "generationConfig": {"maxOutputTokens": 2}}
    # The repository's spend guard sees every Gemini request, this text-only probe included. The gate
    # runs a raw copy from /tmp before checkout; the probe runs from the checkout, where it imports.
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import paid_outputs
    paid_outputs.refuse_request(url, payload)
    paid_outputs.may_spend("gemini-2.5-flash-lite")
    req = urllib.request.Request(url, data=json.dumps(payload).encode(),
                                 headers={"Content-Type": "application/json", "x-goog-api-key": key})
    try:
        urllib.request.urlopen(req, timeout=60).read()
        print("CREDITS-OK")
    except urllib.error.HTTPError as exc:
        print(f"REFUSED {exc.code}")
    except OSError as exc:
        print(f"REFUSED network {type(exc).__name__}")
    return 0


def cmd_backup() -> int:
    stamp = Path(tempfile.gettempdir()) / f"voice_wait_backup_{today()}.json"
    if not stamp.is_file():
        since = datetime.now(timezone.utc).isoformat(timespec="seconds")
        gh("-X", "POST", f"repos/{REPO_SLUG}/actions/workflows/{WORKFLOW}/dispatches",
           "-f", "ref=main", "-f", f"inputs[ref]={branch()}", "-f", "inputs[backup]=true")
        stamp.write_text(json.dumps({"since": since}))
    since = json.loads(stamp.read_text())["since"]
    deadline = time.time() + 540
    while time.time() < deadline:
        runs = json.loads(gh(f"repos/{REPO_SLUG}/actions/workflows/{WORKFLOW}/runs?per_page=10"
                             f"&event=workflow_dispatch").stdout).get("workflow_runs", [])
        mine = [r for r in runs if r.get("created_at", "") >= since[:19]]
        if mine and mine[0].get("status") == "completed":
            if mine[0].get("conclusion") == "success":
                cmd_restore()
                print("voice_wait: DONE. The backup voice is locked in out/dispatch. Carry on with the film.")
                return 0
            print(f"voice_wait: FAILED. The backup voice job ended {mine[0].get('conclusion')}: "
                  f"{mine[0].get('html_url')}. That is a hard blocker for today.")
            return 1
        time.sleep(30)
    print("voice_wait: RUNNING. Call `python3 scripts/voice_wait.py backup` again.")
    return 0


def cmd_clear() -> int:
    # Marked done rather than deleted: the proxy a run works behind refuses branch deletion, and a
    # done branch reads NONE at the gate all the same.
    update_remote({"state": "done", "done_at": datetime.now(timezone.utc).isoformat(timespec="seconds")},
                  f"Voice wait {today()}: the voice is locked")
    print(f"voice_wait: the voice is locked, {branch()} marked done")
    return 0


def self_test() -> int:
    fails = 0
    now = 1_000_000.0
    cases = [
        (5, None, "MAIN"), (5, {"state": "waiting"}, "MAIN"),
        (9, None, "NONE"), (9, {"state": "waiting"}, "RESUME"),
        (13, {"state": "claimed", "claimed_ts": now - 60}, "BUSY"),
        (13, {"state": "claimed", "claimed_ts": now - 4 * 3600}, "RESUME"),
        (17, {"state": "waiting"}, "RESUME-FINAL"), (17, {"state": "done"}, "NONE"),
    ]
    for hour, state, want in cases:
        got = decide(hour, state, now)
        ok = got == want
        fails += not ok
        print(f"  {'ok  ' if ok else 'FAIL'}  hour {hour} {state} -> {got}")
    print("voice_wait selftest: " + ("clean" if not fails else f"{fails} failure(s)"))
    return 1 if fails else 0


def cmd_firings() -> int:
    """YES when the routine's schedule carries the 09, 13 and 17 UTC firings that finish a parked
    film; NO while it fires once a day, so the daily run must record the backup voice at once."""
    cfg = json.loads((Path(__file__).resolve().parent.parent / "config" / "voice_retry.json").read_text())
    print("YES" if cfg.get("later_firings") is True else "NO")
    return 0


COMMANDS = {"gate": cmd_gate, "firings": cmd_firings, "park": cmd_park, "probe": cmd_probe, "claim": cmd_claim,
            "restore": cmd_restore, "release": cmd_release, "backup": cmd_backup,
            "clear": cmd_clear, "selftest": self_test}

if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] not in COMMANDS:
        print(__doc__)
        sys.exit(2)
    sys.exit(COMMANDS[sys.argv[1]]())
