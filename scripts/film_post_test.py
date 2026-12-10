#!/usr/bin/env python3
"""The released film posts itself (December 10th, 2026). No network: the upload helper is replaced."""
import contextlib
import io
import json
from pathlib import Path
import tempfile
import types
import unittest
from unittest.mock import patch

import film_post
import lean
import upload_post_rest

DAY = "2026-12-11"


class FakeState:
    def __init__(self, done=()):
        self.done = list(done)

    def records(self, edition_id=None):
        return [{"identity": {"edition_id": edition_id, "platform": p, "placement": s, "segment_index": 0}}
                for p, s in self.done]


class Posting(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        dest = self.root / "runs" / DAY
        (dest / "captions").mkdir(parents=True)
        for name in ("dispatch.mp4", "dispatch-facebook.mp4", "dispatch-pinterest.mp4"):
            (dest / name).write_bytes(b"film " + name.encode())
        (dest / "lean.json").write_text(json.dumps({"title": "Robots deliver dinner in Spring",
                                                    "film_sha256": film_post.sha(dest / "dispatch.mp4")}))
        (dest / "post.txt").write_text("Spring tested delivery robots for six weeks. They carried 400 dinners. "
                                       "The city says two got stuck in rain.\n\nMUSIC\n\"Song\" by Someone\n")
        (dest / "captions" / "x.txt").write_text("Spring's delivery robots carried 400 dinners in six weeks.")
        self.sent = []
        for p in (patch.object(film_post, "REPO", self.root), patch.object(film_post, "seconds", lambda p: 50.0),
                  patch.object(film_post, "released", lambda day: None),
                  patch.object(upload_post_rest, "upload", self.fake_upload)):
            p.start()
            self.addCleanup(p.stop)

    def fake_upload(self, manifest, receipt_dir, **kw):
        self.sent.append(manifest)
        return {"state": "SCHEDULED", "scheduled_local": "today 6 p.m."}

    def test_every_platform_posts_from_the_pipeline(self):
        report = film_post.post(DAY, state=FakeState(), reach=lambda: None)
        self.assertEqual(report["state"], "POSTED")
        got = {(m["platform"], m["placement"]): m for m in self.sent}
        self.assertEqual(set(got), {(p, s) for p, s, _ in film_post.PLAN})
        self.assertNotIn("threads", {m["platform"] for m in self.sent})
        self.assertTrue(got[("pinterest", "feed")]["media"][0]["path"].endswith("dispatch-pinterest.mp4"))
        self.assertTrue(got[("facebook", "feed")]["media"][0]["path"].endswith("dispatch-facebook.mp4"))
        self.assertEqual(got[("facebook", "feed")]["options"]["facebook_page_id"], film_post.FACEBOOK_PAGE)
        self.assertIn("MUSIC", got[("facebook", "feed")]["title"])
        self.assertNotIn("MUSIC", got[("pinterest", "feed")]["options"]["pinterest_description"])
        self.assertEqual(got[("x", "feed")]["title"], "Spring's delivery robots carried 400 dinners in six weeks.")
        self.assertTrue(got[("tiktok", "feed")]["options"]["is_aigc"])
        self.assertTrue(all(m["edition_id"] == DAY and m["user"] == "default" for m in self.sent))
        skipped = {d["platform"]: d["state"] for d in report["deliveries"] if d["state"] == "SKIPPED"}
        self.assertEqual(skipped, {"threads": "SKIPPED", "discord": "SKIPPED"})

    def test_a_claimed_delivery_is_never_sent_again(self):
        film_post.post(DAY, state=FakeState([("facebook", "feed"), ("x", "feed")]), reach=lambda: None)
        self.assertNotIn(("facebook", "feed"), {(m["platform"], m["placement"]) for m in self.sent})
        self.assertNotIn(("x", "feed"), {(m["platform"], m["placement"]) for m in self.sent})

    def test_no_access_records_blocked_and_hands_nothing_on(self):
        report = film_post.post(DAY, state=FakeState(), reach=lambda: "no proxy")
        self.assertEqual(report["state"], "BLOCKED")
        self.assertIn("next run", report["reason"])
        self.assertNotIn("chat", report["reason"].lower())
        self.assertEqual(self.sent, [])

    def test_an_unreleased_film_never_posts(self):
        with patch.object(film_post, "released", lambda day: "not on origin/main yet"):
            report = film_post.post(DAY, state=FakeState(), reach=lambda: None)
        self.assertTrue(report["unreleased"])
        self.assertEqual(self.sent, [])

    def test_a_sealed_unposted_film_is_owed_to_the_next_run(self):
        self.assertEqual(film_post.owed("2026-12-12", FakeState()), [DAY])
        done = FakeState(list(film_post.CORE))
        self.assertEqual(film_post.owed("2026-12-12", done), [])
        self.assertEqual(film_post.owed("2026-12-20", FakeState()), [])   # past the backfill window

    def test_older_hand_posted_films_are_never_backfilled(self):
        old = self.root / "runs" / "2026-12-09"
        old.mkdir(parents=True)
        (old / "lean.json").write_text("{}")
        self.assertNotIn("2026-12-09", film_post.owed("2026-12-10", FakeState()))


class Receipt(unittest.TestCase):
    def test_the_run_cannot_end_until_the_pipeline_posted(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            out, runs = root / "out", root / "runs"
            out.mkdir()
            (runs / DAY).mkdir(parents=True)
            (runs / DAY / "lean.json").write_text("{}")
            (out / "lean_run.json").write_text(json.dumps({"date": DAY}))
            with patch.object(lean, "OUT", out), patch.object(lean, "MARKER", out / "lean_run.json"), \
                    patch.object(lean, "run_dir", lambda d: runs / d):
                args = types.SimpleNamespace(draft_id="d1", pr="1", merged=True)
                with self.assertRaises(lean.Problem):
                    lean.cmd_receipt(args)
                (out / "social.json").write_text(json.dumps({"date": DAY, "state": "BLOCKED", "unreleased": True}))
                with self.assertRaises(lean.Problem):
                    lean.cmd_receipt(args)
                (out / "social.json").write_text(json.dumps({"date": DAY, "state": "POSTED"}))
                with contextlib.redirect_stdout(io.StringIO()):
                    lean.cmd_receipt(args)
                self.assertTrue((out / "delivered.json").is_file())


if __name__ == "__main__":
    unittest.main()
