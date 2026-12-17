#!/usr/bin/env python3
"""Files this repo carries byte for byte from TexasAIDocket, checked against the Docket's main.

Why. The December 16th film (Amazon's Rivr porch robot in Austin) opened on a question on X, Bluesky,
Telegram and Pinterest. The film posts through this repo's scripts/caption_gate.py, which had fallen
874 lines behind the Docket's 1054 and lacked NO_QUESTION_HOOK (there since December 11th). A rule
the Docket adds has to gate the film too, so the copy is byte for byte and this check goes red the
moment the two differ: on every pull request, on main, and every morning before the film.

    docket_shared_check.py --docket <TexasAIDocket checkout>   exit 0 when every file matches, 1 when
                                                                one differs or is missing
    docket_shared_check.py --self-test

The fix for red is to copy the Docket's file over this one, never to edit the copy here: a change
to a shared file is made in the Docket first.
"""
import argparse
import hashlib
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SHARED = ('scripts/caption_gate.py',)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def problems(here, docket, shared=SHARED):
    found = []
    for rel in shared:
        mine, theirs = here / rel, docket / rel
        if not theirs.is_file():
            found.append(f'{rel} is missing from the Docket checkout at {docket}')
        elif not mine.is_file():
            found.append(f'{rel} is missing here; copy it from the Docket')
        elif mine.read_bytes() != theirs.read_bytes():
            found.append(f'{rel} differs from the Docket (here {digest(mine)[:12]}, Docket '
                         f'{digest(theirs)[:12]}); copy the Docket file over this one')
    return found


def self_test():
    failures = []
    with tempfile.TemporaryDirectory() as tmp:
        here, docket = Path(tmp) / 'here', Path(tmp) / 'docket'
        for base in (here, docket):
            (base / 'scripts').mkdir(parents=True)
        (docket / 'scripts' / 'caption_gate.py').write_text('NO_QUESTION_HOOK = 1\n')
        (here / 'scripts' / 'caption_gate.py').write_text('NO_QUESTION_HOOK = 1\n')
        if problems(here, docket):
            failures.append('identical files pass')
        (here / 'scripts' / 'caption_gate.py').write_text('# stale\n')
        if not any('differs' in p for p in problems(here, docket)):
            failures.append('a stale copy is refused')
        (here / 'scripts' / 'caption_gate.py').unlink()
        if not any('missing here' in p for p in problems(here, docket)):
            failures.append('a missing copy is refused')
        if not any('missing from the Docket' in p for p in problems(here, Path(tmp) / 'nowhere')):
            failures.append('a missing Docket checkout is refused, never a pass')
    for name in failures:
        print('  FAIL  ' + name)
    print('docket_shared_check self-test: ' + ('ok' if not failures else f'{len(failures)} failed'))
    return 1 if failures else 0


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--docket', type=Path)
    parser.add_argument('--self-test', action='store_true')
    args = parser.parse_args()
    if args.self_test:
        return self_test()
    if not args.docket:
        parser.error('--docket is required')
    found = problems(ROOT, args.docket.resolve())
    for line in found:
        print('docket_shared_check: ' + line)
    if not found:
        print('docket_shared_check: ' + ', '.join(SHARED) + ' match the Docket byte for byte')
    return 1 if found else 0


if __name__ == '__main__':
    sys.exit(main())
