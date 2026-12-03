"""Actual mixed track attribution must survive into the copy-ready delivery body."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

import music
import music_credit_payload as credit
import email_check


class CreditTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.mix = self.root / 'mix.json'
        self.mix.write_text(json.dumps({'bed': True, 'bed_track_id': 'original_llano_quiet',
                                       'tracks': [{'id': 'original_llano_quiet', 'role': 'bed'}]}))
        self.email = self.root / 'email.md'
        self.base = 'Film\n-----BEGIN CAPTION-----\nA supported post.\n-----END CAPTION-----\n'
        self.email.write_text(self.base)

    def test_actual_cli_inserts_one_idempotent_block_after_caption(self):
        command = [sys.executable, str(Path(credit.__file__)), '--mix', str(self.mix), '--email', str(self.email)]
        previous = None
        for _ in range(2):
            result = subprocess.run(command, capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stderr)
            current = self.email.read_text()
            if previous is not None:
                self.assertEqual(current, previous)
            previous = current
        text = self.email.read_text()
        self.assertEqual(text.count(credit.OPEN), 1)
        self.assertEqual(credit.problems(self.email, '2026-10-15'), [])
        track = next(t for t in music.load() if t['id'] == 'original_llano_quiet')
        self.assertIn(music.credit_line(track), text)
        # An original score cites no source page and no licence deed.
        self.assertNotIn('http', text.split(credit.OPEN, 1)[1])

    def test_missing_wrong_track_or_changed_license_fails(self):
        self.assertTrue(credit.problems(self.email, '2026-10-15'))
        good = self.base + credit.block(self.mix)
        for bad in [good.replace('Llano Quiet', 'Another track'),
                    good.replace('original score', 'licensed library track'),
                    good.replace('Texas AI Docket', 'Kevin MacLeod'),
                    good.replace(credit.OPEN, 'Internal report\n\n' + credit.OPEN),
                    good + '\n' + credit.block(self.mix)]:
            self.email.write_text(bad)
            self.assertTrue(credit.problems(self.email, '2026-10-15'))

    def test_unknown_or_unlicensed_mix_never_gets_a_credit(self):
        self.mix.write_text(json.dumps({'bed_track_id': 'unknown'}))
        with self.assertRaises(ValueError):
            credit.block(self.mix)
        self.mix.write_text('{}')
        with self.assertRaises(ValueError):
            credit.block(self.mix)

    def test_historical_email_keeps_original_contract(self):
        self.assertEqual(credit.problems(self.email, '2026-10-11'), [])

    def test_delivery_email_gate_requires_the_exact_credit_in_a_current_payload(self):
        source = Path(__file__).resolve().parents[1] / 'runs/2026-10-11/email.md'
        text = source.read_text().replace('2026-10-11', '2026-10-15')
        marker = '-----END CAPTION-----'
        index = text.index(marker) + len(marker)
        self.email.write_text(text[:index] + '\n\n' + credit.block(self.mix) + text[index:])
        self.assertEqual(email_check.check(self.email, '2026-10-15'), [])
        self.email.write_text(self.email.read_text().replace('original score', 'CC BY 4.0 track'))
        self.assertTrue(any('music' in p for p in email_check.check(self.email, '2026-10-15')))


if __name__ == '__main__':
    unittest.main()
