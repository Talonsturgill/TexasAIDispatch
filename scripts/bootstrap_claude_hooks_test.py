"""Primary-workspace hook registration is scoped, additive and idempotent."""
import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import bootstrap_claude_hooks as boot
import capture_guard as guard


class BootstrapTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.workspace = Path(self.temp.name) / 'workspace'
        self.repo = self.workspace / 'Dispatch'
        (self.repo / 'scripts').mkdir(parents=True)
        (self.repo / 'scripts/capture_guard.py').write_text('# fixture\n')
        (self.repo / 'scripts/completion_yield.py').write_text('# fixture\n')
        self.directory = self.workspace / '.claude'
        self.directory.mkdir()
        self.target = self.directory / 'settings.json'
        self.foreign = {'matcher': 'Write', 'hooks': [{'type': 'command', 'command': 'foreign'}]}
        self.settings = {'model': 'unrelated-model', 'effortLevel': 'max',
                         'env': {'KEEP': 'private-fixture'}, 'permissions': {'deny': ['Read(private)']},
                         'hooks': {'PreToolUse': [self.foreign], 'Stop': [{'hooks': []}]}}
        self.target.write_text(json.dumps(self.settings))

    def load(self):
        return json.loads(self.target.read_text())

    def test_preserves_settings_and_unrelated_hooks(self):
        result = boot.bootstrap(self.workspace, self.repo)
        after = self.load()
        for key in ('model', 'effortLevel', 'env', 'permissions'):
            self.assertEqual(after[key], self.settings[key])
        self.assertEqual(after['hooks']['Stop'], self.settings['hooks']['Stop'])
        self.assertIn(self.foreign, after['hooks']['PreToolUse'])
        self.assertFalse(result['capture_authorized'])
        self.assertFalse(result['live_hook_observed'])

    def test_idempotent(self):
        boot.bootstrap(self.workspace, self.repo)
        before = self.target.read_bytes()
        boot.bootstrap(self.workspace, self.repo)
        self.assertEqual(self.target.read_bytes(), before)
        self.assertEqual(len(self.load()['hooks']['PreToolUse']), 2)

    def test_restored_checkout_replaces_only_previous_registration(self):
        boot.bootstrap(self.workspace, self.repo)
        restored = self.workspace / 'restore/pilot'
        (restored / 'scripts').mkdir(parents=True)
        (restored / 'scripts/capture_guard.py').write_text('# fixture\n')
        result = boot.bootstrap(self.workspace, restored)
        entries = self.load()['hooks']['PreToolUse']
        self.assertEqual(len(entries), 2)
        self.assertIn(self.foreign, entries)
        self.assertIn(str(restored), entries[-1]['hooks'][0]['command'])
        self.assertNotIn(str(self.repo), entries[-1]['hooks'][0]['command'])
        self.assertEqual(result['active_checkout'], str(restored.resolve()))

    def test_paths_with_spaces_are_quoted(self):
        spaced = self.workspace / 'restore/my pilot'
        (spaced / 'scripts').mkdir(parents=True)
        (spaced / 'scripts/capture_guard.py').write_text('# fixture\n')
        boot.bootstrap(self.workspace, spaced)
        self.assertIn("'", self.load()['hooks']['PreToolUse'][-1]['hooks'][0]['command'])

    def test_repo_or_nonancestor_workspace_refused(self):
        before = self.target.read_bytes()
        for workspace in (self.repo, self.workspace.parent / 'foreign'):
            with self.assertRaises(ValueError):
                boot.bootstrap(workspace, self.repo)
        self.assertEqual(self.target.read_bytes(), before)

    def test_git_workspace_refused(self):
        (self.workspace / '.git').mkdir()
        before = self.target.read_bytes()
        with self.assertRaises(ValueError):
            boot.bootstrap(self.workspace, self.repo)
        self.assertEqual(self.target.read_bytes(), before)

    def test_symlink_outside_workspace_refused(self):
        foreign = Path(self.temp.name) / 'private.json'
        foreign.write_text('{}')
        self.target.unlink()
        self.target.symlink_to(foreign)
        with self.assertRaises(ValueError):
            boot.bootstrap(self.workspace, self.repo)
        self.assertEqual(foreign.read_text(), '{}')

    def test_invalid_settings_and_registration_preserved(self):
        for text in ('not-json', '[]', '{"hooks": []}', '{"hooks": {"PreToolUse": {}}}'):
            self.target.write_text(text)
            with self.assertRaises(ValueError):
                boot.bootstrap(self.workspace, self.repo)
            self.assertEqual(self.target.read_text(), text)
        self.target.write_text(json.dumps(self.settings))
        record = self.directory / 'dispatch-capture-registration.json'
        record.write_text('{"schema": "other"}')
        before = self.target.read_bytes()
        with self.assertRaises(ValueError):
            boot.bootstrap(self.workspace, self.repo)
        self.assertEqual(self.target.read_bytes(), before)

    def test_missing_handler_refused(self):
        (self.repo / 'scripts/capture_guard.py').unlink()
        with self.assertRaises(ValueError):
            boot.bootstrap(self.workspace, self.repo)

    def test_explicit_checkout_overrides_primary_project_scope(self):
        payload = {'tool_name': 'Bash', 'cwd': str(self.workspace),
                   'tool_input': {'command': 'remotion still --help'}}
        with patch('sys.stdin', io.StringIO(json.dumps(payload))), patch('sys.stdout', io.StringIO()), \
             patch.dict('os.environ', {'CLAUDE_PROJECT_DIR': str(self.workspace)}), \
             patch.object(guard, 'decide', return_value=None) as decide:
            guard.hook(str(self.repo))
        self.assertEqual(decide.call_args.args[1], str(self.repo))

    def test_unregistered_capture_is_still_denied(self):
        payload = {'tool_name': 'Bash', 'cwd': str(self.repo),
                   'tool_input': {'command': 'remotion still --help'}}
        self.assertIn('no current capture authorization', guard.decide(payload, str(self.repo)))

    def test_hook_cli_selects_its_own_checkout(self):
        with patch.object(guard, 'hook', return_value=0) as hook:
            self.assertEqual(guard.main(['hook', '--repo-root']), 0)
        hook.assert_called_once_with(str(guard.REPO))

    def test_prelaunch_image_observer_is_additive_idempotent_and_does_not_change_permissions(self):
        for name in ('cloud_capture_hook.py', 'routine_continuation.py', 'image_read_receipt.py', 'claude_session_start.py',
                     'visual_observations.py'):
            (self.repo / 'scripts' / name).write_text('# fixture\n')
        foreign = {'matcher': 'Read', 'hooks': [{'type': 'command', 'command': 'keep-foreign-reader'}]}
        value = self.load(); value['hooks']['PostToolUse'] = [foreign]
        self.target.write_text(json.dumps(value))
        boot.bootstrap(self.workspace, self.repo, prelaunch_router=True)
        before = self.target.read_bytes()
        boot.bootstrap(self.workspace, self.repo, prelaunch_router=True)
        self.assertEqual(before, self.target.read_bytes())
        result = self.load()
        self.assertIn(foreign, result['hooks']['PostToolUse'])
        self.assertEqual(len(result['hooks']['PostToolUse']), 4)
        self.assertIn('image_read_receipt.py', result['hooks']['PostToolUse'][1]['hooks'][0]['command'])
        self.assertEqual(result['hooks']['PostToolUse'][2]['matcher'], 'Write')
        self.assertIn('visual_observations.py record --workspace',
                      result['hooks']['PostToolUse'][2]['hooks'][0]['command'])
        self.assertEqual(result['hooks']['PreToolUse'][-1]['matcher'], 'Read|Write')
        self.assertIn('visual_observations.py pre-tool --workspace',
                      result['hooks']['PreToolUse'][-1]['hooks'][0]['command'])
        self.assertEqual(len(result['hooks']['SessionStart']), 1)
        self.assertEqual(len(result['hooks']['SubagentStop']), 1)
        self.assertIn('completion_yield.py', result['hooks']['SubagentStop'][0]['hooks'][0]['command'])
        self.assertEqual(result['hooks']['PostToolUse'][-1]['matcher'], 'SubagentHandback')
        self.assertIn('claude_session_start.py', result['hooks']['SessionStart'][0]['hooks'][0]['command'])
        for key in ('model', 'effortLevel', 'env', 'permissions'):
            self.assertEqual(result[key], self.settings[key])

    def test_prelaunch_registers_visual_write_recorder_with_primary_guard(self):
        for name in ('cloud_capture_hook.py', 'routine_continuation.py', 'image_read_receipt.py',
                     'claude_session_start.py', 'visual_observations.py'):
            (self.repo / 'scripts' / name).write_text('# fixture\n')
        boot.bootstrap(self.workspace, self.repo, prelaunch_router=True)
        before = self.target.read_bytes()
        boot.bootstrap(self.workspace, self.repo, prelaunch_router=True)
        self.assertEqual(before, self.target.read_bytes())
        result = self.load()
        writes = [e for e in result['hooks']['PostToolUse'] if e.get('matcher') == 'Write']
        self.assertEqual(len(writes), 1)
        self.assertIn('visual_observations.py record --workspace', writes[0]['hooks'][0]['command'])
        self.assertIn('pre-tool --workspace', json.dumps(result['hooks']['PreToolUse']))
        for key in ('model', 'effortLevel', 'env', 'permissions'):
            self.assertEqual(result[key], self.settings[key])

    def test_recorder_only_registration_upgrades_without_duplicate_or_foreign_hook_loss(self):
        for name in ('cloud_capture_hook.py', 'routine_continuation.py', 'image_read_receipt.py',
                     'claude_session_start.py', 'visual_observations.py'):
            (self.repo / 'scripts' / name).write_text('# fixture\n')
        boot.bootstrap(self.workspace, self.repo, prelaunch_router=True)
        marker = self.directory / 'dispatch-capture-registration.json'
        previous = json.loads(marker.read_text())
        previous['visual_registration'] = previous.pop('visual_write_registration')
        data = self.load()
        data['hooks']['PreToolUse'].remove(previous.pop('visual_guard_registration'))
        self.target.write_text(json.dumps(data)); marker.write_text(json.dumps(previous))
        boot.bootstrap(self.workspace, self.repo, prelaunch_router=True)
        result = self.load()
        self.assertEqual(len([e for e in result['hooks']['PostToolUse'] if e.get('matcher') == 'Write']), 1)
        self.assertIn(self.foreign, result['hooks']['PreToolUse'])
        self.assertNotIn('visual_registration', json.loads(marker.read_text()))
        self.assertIn('pre-tool --workspace', json.dumps(result['hooks']['PreToolUse']))
        for key in ('model', 'effortLevel', 'env', 'permissions'):
            self.assertEqual(result[key], self.settings[key])

    def test_missing_image_observer_refuses_prelaunch_without_writing_settings(self):
        for name in ('cloud_capture_hook.py', 'routine_continuation.py'):
            (self.repo / 'scripts' / name).write_text('# fixture\n')
        before = self.target.read_bytes()
        with self.assertRaisesRegex(ValueError, 'image tool-delivery observer is missing'):
            boot.bootstrap(self.workspace, self.repo, prelaunch_router=True)
        self.assertEqual(before, self.target.read_bytes())

    def test_missing_visual_observer_refuses_prelaunch_without_writing_settings(self):
        for name in ('cloud_capture_hook.py', 'routine_continuation.py', 'image_read_receipt.py', 'claude_session_start.py'):
            (self.repo / 'scripts' / name).write_text('# fixture\n')
        before = self.target.read_bytes()
        with self.assertRaisesRegex(ValueError, 'visual observation guard'):
            boot.bootstrap(self.workspace, self.repo, prelaunch_router=True)
        self.assertEqual(before, self.target.read_bytes())

    def test_prelaunch_mirrors_checkout_compact_window_and_model_guard(self):
        # The film session starts above the checkout, so the checkout's own settings never load.
        for name in ('cloud_capture_hook.py', 'routine_continuation.py', 'image_read_receipt.py',
                     'claude_session_start.py', 'visual_observations.py', 'model_guard.py'):
            (self.repo / 'scripts' / name).write_text('# fixture\n')
        (self.repo / '.claude').mkdir()
        (self.repo / '.claude/settings.json').write_text(json.dumps({'autoCompactWindow': 400000}))
        result = boot.bootstrap(self.workspace, self.repo, prelaunch_router=True)
        before = self.target.read_bytes()
        boot.bootstrap(self.workspace, self.repo, prelaunch_router=True)
        self.assertEqual(before, self.target.read_bytes())
        settings = self.load()
        self.assertEqual(settings['autoCompactWindow'], 400000)
        self.assertEqual(result['auto_compact_window'], 400000)
        guards = [e for e in settings['hooks']['PreToolUse'] if e.get('matcher') == 'Agent|Task']
        self.assertEqual(len(guards), 1)
        self.assertIn('model_guard.py', guards[0]['hooks'][0]['command'])
        self.assertIn(self.foreign, settings['hooks']['PreToolUse'])
        for key in ('model', 'effortLevel', 'env', 'permissions'):
            self.assertEqual(settings[key], self.settings[key])
        # An unusable window in the checkout leaves the primary settings window alone.
        (self.repo / '.claude/settings.json').write_text(json.dumps({'autoCompactWindow': 'big'}))
        boot.bootstrap(self.workspace, self.repo, prelaunch_router=True)
        self.assertEqual(self.load()['autoCompactWindow'], 400000)
        self.assertIsNone(boot.compact_window(self.workspace / 'missing'))

    def test_check_reports_whether_the_start_folder_holds_window_and_guard(self):
        (self.repo / '.claude').mkdir()
        (self.repo / '.claude/settings.json').write_text(json.dumps({'autoCompactWindow': 400000}))
        before = self.target.read_bytes()
        result = boot.check(self.workspace, self.repo)
        self.assertFalse(result['ok'])
        self.assertIn('NOT LOADED', result['line'])
        self.assertEqual(before, self.target.read_bytes())  # read only
        for name in ('cloud_capture_hook.py', 'routine_continuation.py', 'image_read_receipt.py',
                     'claude_session_start.py', 'visual_observations.py', 'model_guard.py'):
            (self.repo / 'scripts' / name).write_text('# fixture\n')
        boot.bootstrap(self.workspace, self.repo, prelaunch_router=True)
        result = boot.check(self.workspace, self.repo)
        self.assertTrue(result['ok'], result['line'])
        self.assertEqual((result['auto_compact_window'], result['model_guard']), (400000, True))
        self.assertFalse(boot.check(self.workspace / 'missing', self.repo)['ok'])

    def test_hook_only_bootstrap_never_sets_a_compact_window(self):
        (self.repo / '.claude').mkdir()
        (self.repo / '.claude/settings.json').write_text(json.dumps({'autoCompactWindow': 400000}))
        boot.bootstrap(self.workspace, self.repo)
        self.assertNotIn('autoCompactWindow', self.load())


if __name__ == '__main__':
    unittest.main()
