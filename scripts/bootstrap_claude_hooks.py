"""Register the Dispatch capture hook at the cloud session's primary workspace.

Multi-repository sessions start above the repository checkouts, so the checkout's own
.claude/settings.json never loads there. Only hook registration is merged, plus (prelaunch only)
the checkout's autoCompactWindow and its Agent model guard; model, effort, environment,
permissions and unrelated hooks are preserved.

Why the compaction window, 2026-12-17: #456 set autoCompactWindow 400000 in the checkout's
settings, but the film session starts in /home/user and read none of it. Its main context ran
from 81K to 573K tokens with no compaction (the host default threshold there is 784K), about
$24 of the $64 night by estimate. The deck session, which starts inside its repository,
compacted at about 300K as intended. Run again
from the restored production checkout so the handler uses that checkout's ledger and inputs.
This does not authorize a capture or simulate a host event.
"""
from __future__ import annotations

import argparse
import json
import os
import shlex
import tempfile
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
SCHEMA = 'dispatch_capture_hook_registration/1'


def write_json(path, data):
    with tempfile.NamedTemporaryFile(mode='w', dir=path.parent, delete=False) as stream:
        temporary = Path(stream.name)
        try:
            stream.write(json.dumps(data, indent=2) + '\n')
            stream.flush()
            os.fsync(stream.fileno())
            if path.exists():
                os.chmod(temporary, path.stat().st_mode & 0o777)
            temporary.replace(path)
        finally:
            temporary.unlink(missing_ok=True)


def compact_window(repo):
    """The checkout's own autoCompactWindow, or None when it is absent or unusable."""
    try:
        value = json.loads((Path(repo) / '.claude/settings.json').read_text()).get('autoCompactWindow')
    except (OSError, ValueError, AttributeError):
        return None
    return value if isinstance(value, int) and not isinstance(value, bool) and 100000 <= value <= 1000000 else None


def bootstrap(workspace, repo=None, prelaunch_router=False):
    repo = Path(repo or REPO).resolve()
    workspace = Path(workspace).resolve()
    if not prelaunch_router and (workspace == repo or not repo.is_relative_to(workspace)):
        raise ValueError('the primary workspace must be an ancestor above the Dispatch checkout')
    # Do not modify tracked settings in this or another repository.
    if any((p / '.git').exists() for p in (workspace, *workspace.parents)):
        raise ValueError('the primary workspace must be outside a Git checkout')
    handler = repo / ('scripts/cloud_capture_hook.py' if prelaunch_router else 'scripts/capture_guard.py')
    if not handler.is_file():
        raise ValueError('the active checkout capture handler is missing')
    stop_handler = repo / 'scripts/routine_continuation.py'
    if prelaunch_router and not stop_handler.is_file():
        raise ValueError('the production continuation handler is missing')
    image_handler = repo / 'scripts/image_read_receipt.py'
    if prelaunch_router and not image_handler.is_file():
        raise ValueError('the image tool-delivery observer is missing')
    visual_handler = repo / 'scripts/visual_observations.py'
    start_handler = repo / 'scripts/claude_session_start.py'
    if prelaunch_router and not start_handler.is_file():
        raise ValueError('the per-session cached-tools refresh is missing')
    visual_handler = repo / 'scripts/visual_observations.py'
    if prelaunch_router and not visual_handler.is_file():
        raise ValueError('the visual observation guard and Write observer are missing')
    directory = workspace / '.claude'
    target = directory / 'settings.json'
    record = directory / 'dispatch-capture-registration.json'
    if any(not p.resolve().is_relative_to(workspace) for p in (directory, target, record)):
        raise ValueError('the primary settings paths must stay inside the primary workspace')
    current = json.loads(target.read_text()) if target.exists() else {}
    if not isinstance(current, dict):
        raise ValueError('primary settings must be a JSON object')
    hooks = current.setdefault('hooks', {})
    if not isinstance(hooks, dict):
        raise ValueError('existing hooks must be a JSON object')
    entries = hooks.setdefault('PreToolUse', [])
    if not isinstance(entries, list):
        raise ValueError('existing PreToolUse entries must be an array')
    previous = json.loads(record.read_text()) if record.exists() else None
    if previous is not None and (not isinstance(previous, dict) or previous.get('schema') != SCHEMA
                                 or not isinstance(previous.get('registration'), dict)):
        raise ValueError('the previous Dispatch registration has an unknown schema')
    command = ('python3 %s --workspace %s' % (shlex.quote(str(handler)), shlex.quote(str(workspace)))
               if prelaunch_router else 'python3 %s hook --repo-root' % shlex.quote(str(handler)))
    registration = {'matcher': 'Bash', 'hooks': [{'type': 'command', 'command': command}]}
    # Only replace the exact entry this helper previously installed. Foreign entries survive.
    if previous:
        entries[:] = [e for e in entries if e != previous.get('registration')]
    if registration not in entries:
        entries.append(registration)
    stop_registration = previous.get('stop_registration') if previous else None
    image_registration = previous.get('image_registration') if previous else None
    start_registration = previous.get('start_registration') if previous else None
    visual_guard_registration = previous.get('visual_guard_registration') if previous else None
    visual_write_registration = previous.get('visual_write_registration') if previous else None
    completion_registrations = previous.get('completion_registrations', {}) if previous else {}
    model_registration = previous.get('model_registration') if previous else None
    if prelaunch_router:
        window = compact_window(repo)
        if window:
            current['autoCompactWindow'] = window
        model_handler = repo / 'scripts/model_guard.py'
        if model_registration:
            entries[:] = [entry for entry in entries if entry != model_registration]
            model_registration = None
        if model_handler.is_file():
            model_registration = {'matcher': 'Agent|Task', 'hooks': [{'type': 'command', 'command':
                'python3 %s' % shlex.quote(str(model_handler))}]}
            if model_registration not in entries:
                entries.append(model_registration)
        stops = hooks.setdefault('Stop', [])
        if not isinstance(stops, list):
            raise ValueError('existing Stop entries must be an array')
        if stop_registration:
            stops[:] = [entry for entry in stops if entry != stop_registration]
        stop_registration = {'hooks': [{'type': 'command', 'command':
            'python3 %s --workspace %s --hook' % (shlex.quote(str(stop_handler)), shlex.quote(str(workspace)))}]}
        if stop_registration not in stops:
            stops.append(stop_registration)
        images = hooks.setdefault('PostToolUse', [])
        if not isinstance(images, list):
            raise ValueError('existing PostToolUse entries must be an array')
        if image_registration:
            images[:] = [entry for entry in images if entry != image_registration]
        image_registration = {'matcher': 'Read', 'hooks': [{'type': 'command', 'command':
            'python3 %s --workspace %s' % (shlex.quote(str(image_handler)), shlex.quote(str(workspace)))}]}
        if image_registration not in images:
            images.append(image_registration)
        # Remote hosts can ignore agent-frontmatter hooks. Register these at
        # the same primary scope as the actual Read observer before launch.
        # The router is inert for ordinary actors; visual leaves remain strict.
        if visual_guard_registration:
            entries[:] = [entry for entry in entries if entry != visual_guard_registration]
        visual_guard_registration = {'matcher': 'Read|Write', 'hooks': [{'type': 'command', 'command':
            'python3 %s pre-tool --workspace %s' % (shlex.quote(str(visual_handler)), shlex.quote(str(workspace)))}]}
        if visual_guard_registration not in entries:
            entries.append(visual_guard_registration)
        if visual_write_registration:
            images[:] = [entry for entry in images if entry != visual_write_registration]
        visual_write_registration = {'matcher': 'Write', 'hooks': [{'type': 'command', 'command':
            'python3 %s record --workspace %s' % (shlex.quote(str(visual_handler)), shlex.quote(str(workspace)))}]}
        if visual_write_registration not in images:
            images.append(visual_write_registration)
        completion = repo / 'scripts/completion_yield.py'
        if not completion.is_file():
            raise ValueError('the native scorer completion observer is missing')
        for event_name, matcher in (('SubagentStop', None), ('PostToolUse', 'SubagentHandback')):
            collection = hooks.setdefault(event_name, [])
            if not isinstance(collection, list):
                raise ValueError('existing completion hooks must be an array')
            old = completion_registrations.get(event_name)
            collection[:] = [row for row in collection if row != old]
            item = {'hooks': [{'type': 'command', 'command': 'python3 %s --workspace %s' %
                    (shlex.quote(str(completion)), shlex.quote(str(workspace)))}]}
            if matcher:
                item['matcher'] = matcher
            if item not in collection:
                collection.append(item)
            completion_registrations[event_name] = item
        # Added only by prelaunch setup. Cached environments retain this command,
        # which refreshes its owned source at every actual start or resume.
        if start_handler.is_file():
            starts = hooks.setdefault('SessionStart', [])
            if not isinstance(starts, list):
                raise ValueError('existing SessionStart entries must be an array')
            if start_registration:
                starts[:] = [entry for entry in starts if entry != start_registration]
            start_registration = {'matcher': 'startup|resume', 'hooks': [{'type': 'command',
                'timeout': 240, 'command': 'python3 %s --workspace %s' %
                (shlex.quote(str(start_handler)), shlex.quote(str(workspace)))}]}
            if start_registration not in starts:
                starts.append(start_registration)
    directory.mkdir(parents=True, exist_ok=True)
    write_json(target, current)
    saved = {'schema': SCHEMA, 'repo': str(repo), 'registration': registration}
    if stop_registration:
        saved['stop_registration'] = stop_registration
    if image_registration:
        saved['image_registration'] = image_registration
    if start_registration:
        saved['start_registration'] = start_registration
    if visual_guard_registration:
        saved['visual_guard_registration'] = visual_guard_registration
    if visual_write_registration:
        saved['visual_write_registration'] = visual_write_registration
    if completion_registrations:
        saved['completion_registrations'] = completion_registrations
    if model_registration:
        saved['model_registration'] = model_registration
    write_json(record, saved)
    return {'ok': True, 'workspace': str(workspace), 'active_checkout': str(repo),
            'capture_handler': str(handler), 'capture_authorized': False,
            'auto_compact_window': current.get('autoCompactWindow'),
            'live_hook_observed': False}


def check(workspace, repo=None):
    """What the start folder's settings hold against the checkout's own, read only.

    Logged by the film run's first commands (2026-12-17), so each night's record shows whether
    the 400K compaction window and the Opus model guard were in the settings the session reads.
    """
    repo = Path(repo or REPO).resolve()
    target = Path(workspace).resolve() / '.claude/settings.json'
    try:
        current = json.loads(target.read_text())
    except (OSError, ValueError):
        current = {}
    if not isinstance(current, dict):
        current = {}
    hooks = current.get('hooks') if isinstance(current.get('hooks'), dict) else {}
    pre = hooks.get('PreToolUse') if isinstance(hooks.get('PreToolUse'), list) else []
    guard = any(isinstance(e, dict) and e.get('matcher') == 'Agent|Task' and
                any('model_guard.py' in str(h.get('command', '')) for h in e.get('hooks', [])
                    if isinstance(h, dict)) for e in pre)
    wanted, window = compact_window(repo), current.get('autoCompactWindow')
    ok = bool(guard) and wanted is not None and window == wanted
    line = 'start-folder settings %s: compact window %s (checkout %s), model guard %s, %s' % (
        target, window, wanted, 'registered' if guard else 'missing', 'OK' if ok else 'NOT LOADED')
    return {'ok': ok, 'settings': str(target), 'auto_compact_window': window,
            'checkout_window': wanted, 'model_guard': guard, 'line': line}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--workspace', type=Path, required=True)
    parser.add_argument('--prelaunch-router', action='store_true', help='environment setup only, before Claude launches')
    parser.add_argument('--check', action='store_true', help='read only: print whether the start folder holds the window and guard')
    args = parser.parse_args(argv)
    if args.check:
        result = check(args.workspace)
        print(result['line'])
        return 0 if result['ok'] else 1
    try:
        print(json.dumps(bootstrap(args.workspace, prelaunch_router=args.prelaunch_router)))
    except (OSError, ValueError, TypeError) as exc:
        print(json.dumps({'ok': False, 'error': str(exc)}))
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
