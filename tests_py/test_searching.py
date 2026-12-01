import importlib.util
from pathlib import Path
import random

import pytest

ROOT = Path(__file__).resolve().parents[1]


def load_module(name, relative_path):
    path = ROOT / relative_path
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module, path


LINEAR, LINEAR_PATH = load_module(
    'linear_search', 'public/python/searching/linear_search.py'
)
BINARY, BINARY_PATH = load_module(
    'binary_search', 'public/python/searching/binary_search.py'
)
EXPONENTIAL, EXPONENTIAL_PATH = load_module(
    'exponential_search', 'public/python/searching/exponential_search.py'
)

MODULES = [
    pytest.param(LINEAR, id='linear'),
    pytest.param(BINARY, id='binary'),
    pytest.param(EXPONENTIAL, id='exponential'),
]

PAYLOADS = [
    {'array': [], 'target': 5},
    {'array': [5], 'target': 5},
    {'array': [1, 2, 3, 4], 'target': 1},
    {'array': [1, 2, 3, 4, 5], 'target': 3},
    {'array': [1, 2, 3, 4, 5], 'target': 5},
    {'array': [3, 1, 3, 2, 3], 'target': 3},
    {'array': [5, 2, 9, 1], 'target': 9},
    {'array': [1, 3, 5], 'target': 4},
    {
        'array': random.Random(11).sample(range(1, 40), 14),
        'target': 17,
    },
]

TOKENS = {
    'linear_search.py': {
        'initial': 'Initial array',
        'probe': 'if data[i] == target:',
        'elim': '"visited": [i]',
        'found': '"path":',
        'done': 'Target not found',
    },
    'binary_search.py': {
        'initial': 'LINE_INIT, None',
        'range': 'Search window',
        'probe': 'if data[mid] == target:',
        'elim': '"visited": [mid]',
        'found': '"path":',
        'done': 'Target not found',
    },
    'exponential_search.py': {
        'initial': 'LINE_INIT, None',
        'first': 'if data[0] == target:',
        'first_found': 'Found at index 0',
        'grow': 'Grow bound',
        'skip': 'Skip to',
        'range': 'Search window',
        'probe': 'if data[mid] == target:',
        'elim': 'Eliminate {mid}',
        'found': 'Found at index {found}',
        'done': 'f"Target not found"',
    },
}


def step_kind(step, index):
    note = step['note']
    if index == 0 or 'unsorted' in note:
        return 'initial'
    if note == 'Probe index 0':
        return 'first'
    if note == 'Found at index 0':
        return 'first_found'
    if note.startswith('Grow bound'):
        return 'grow'
    if note.startswith('Skip to'):
        return 'skip'
    if note.startswith('Search window'):
        return 'range'
    if note.startswith('Probe'):
        return 'probe'
    if note.startswith('Eliminate'):
        return 'elim'
    if note == 'Target not found':
        return 'done'
    if note.startswith('Found at index'):
        return 'found'
    raise AssertionError(f'Unclassified step: {note}')


@pytest.mark.parametrize('module', MODULES)
@pytest.mark.parametrize('payload', PAYLOADS)
def test_steps_are_valid_and_input_is_immutable(module, payload):
    original = payload['array'].copy()
    original_target = payload['target']

    steps = module.run(payload)

    assert payload['array'] == original
    assert payload['target'] == original_target
    assert steps
    assert steps[0]['state'] == (
        original if module is LINEAR else sorted(original)
    )

    previous_counters = None
    previous_state = None
    for step in steps:
        assert set(step) == {
            'state',
            'highlights',
            'counters',
            'note',
            'pseudoLine',
            'toneValue',
        }
        values = step['state']
        assert isinstance(values, list)
        assert set(step['counters']) == {
            'comparisons',
            'writes',
            'visited',
        }
        assert step['counters']['writes'] == 0
        assert step['pseudoLine'] > 0
        assert step['toneValue'] is None or 0.0 <= step['toneValue'] <= 1.0
        for role, indices in step['highlights'].items():
            assert role in {
                'active',
                'compare',
                'swap',
                'range',
                'visited',
                'frontier',
                'path',
                'sorted',
            }
            assert isinstance(indices, list)
            assert all(
                isinstance(index, int) and 0 <= index < max(1, len(values))
                for index in indices
            )
        if previous_counters is not None:
            assert (
                step['counters']['comparisons']
                >= previous_counters['comparisons']
            )
            assert step['counters']['visited'] >= previous_counters['visited']
            assert values is not previous_state
        previous_counters = step['counters']
        previous_state = values


@pytest.mark.parametrize('module', MODULES)
@pytest.mark.parametrize('payload', PAYLOADS)
def test_found_index_is_first_occurrence(module, payload):
    steps = module.run(payload)
    final = steps[-1]['state']
    target = payload['target']

    if target not in final:
        assert not any('path' in step['highlights'] for step in steps)
        assert steps[-1]['note'] == 'Target not found'
        return

    path = steps[-1]['highlights'].get('path')
    assert path is not None
    assert len(path) == 1
    assert final[path[0]] == target
    assert path[0] == final.index(target)


@pytest.mark.parametrize(
    'module,path',
    [
        pytest.param(LINEAR, LINEAR_PATH, id='linear'),
        pytest.param(BINARY, BINARY_PATH, id='binary'),
        pytest.param(EXPONENTIAL, EXPONENTIAL_PATH, id='exponential'),
    ],
)
def test_pseudo_lines_point_to_expected_source(module, path):
    lines = path.read_text().splitlines()
    tokens = TOKENS[path.name]
    expected_lines = set()

    for token in tokens.values():
        matches = [index + 1 for index, line in enumerate(lines) if token in line]
        assert matches, f'{token!r} missing in {path.name}'
        expected_lines.update(matches)

    used_lines = set()
    for payload in (
        {'array': [1, 2, 3, 4], 'target': 1},
        {'array': list(range(1, 33)), 'target': 30},
        {'array': [5, 2, 9, 1], 'target': 9},
        {'array': [1, 3, 5], 'target': 4},
        {'array': [], 'target': 1},
    ):
        steps = module.run(payload)
        for index, step in enumerate(steps):
            line = step['pseudoLine']
            assert 1 <= line <= len(lines)
            source_line = lines[line - 1]
            assert source_line.strip(), f'Blank source line {line}'
            kind = step_kind(step, index)
            if kind not in tokens:
                kind = 'found'
            assert tokens[kind] in source_line, (
                f'{path.name}: {kind} step points to line {line}: {source_line}'
            )
            used_lines.add(line)

    assert used_lines == expected_lines, (
        f'{path.name}: expected {sorted(expected_lines)}, used {sorted(used_lines)}'
    )


def test_binary_and_exponential_sort_unsorted_input():
    for module in (BINARY, EXPONENTIAL):
        payload = {'array': [5, 1, 3], 'target': 3}
        steps = module.run(payload)
        assert steps[0]['state'] == [1, 3, 5]
        assert 'unsorted' in steps[0]['note']
        assert payload['array'] == [5, 1, 3]

    linear_steps = LINEAR.run({'array': [5, 1, 3], 'target': 3})
    assert linear_steps[0]['state'] == [5, 1, 3]


def test_binary_window_shrinks_and_exponential_grows():
    binary_steps = BINARY.run({'array': list(range(16)), 'target': 11})
    windows = [
        step['highlights']['range']
        for step in binary_steps
        if step['note'].startswith('Search window')
    ]
    assert len(windows) >= 2
    assert len(windows[-1]) < len(windows[0])

    exponential_steps = EXPONENTIAL.run(
        {'array': list(range(1, 33)), 'target': 30}
    )
    assert any(step['note'].startswith('Grow bound') for step in exponential_steps)


def test_probe_counters_match_probe_steps():
    for module in (LINEAR, BINARY):
        steps = module.run({'array': [1, 2, 3], 'target': 2})
        final = steps[-1]['counters']
        assert final['visited'] == final['comparisons']
        assert final['visited'] > 0

    steps = EXPONENTIAL.run({'array': list(range(1, 33)), 'target': 30})
    final = steps[-1]['counters']
    assert final['visited'] >= final['comparisons'] > 0
