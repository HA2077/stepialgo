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


BUBBLE, BUBBLE_PATH = load_module(
    'bubble_sort', 'public/python/sorting/bubble_sort.py'
)
INSERTION, INSERTION_PATH = load_module(
    'insertion_sort', 'public/python/sorting/insertion_sort.py'
)

MODULES = [
    pytest.param(BUBBLE, id='bubble'),
    pytest.param(INSERTION, id='insertion'),
]

CASES = [
    [],
    [5],
    [2, 1],
    [3, 1, 2],
    [1, 2, 3, 4],
    [4, 3, 2, 1],
    [3, 1, 3, 2, 1],
    [0, 0, 0],
    random.Random(7).sample(range(1, 30), 12),
]

TOKENS = {
    'bubble_sort.py': {
        'initial': 'Initial array',
        'compare': 'if data[i] > data[i + 1]:',
        'swap': 'data[i], data[i + 1] =',
        'sorted': '"sorted":',
        'done': '"Done"',
    },
    'insertion_sort.py': {
        'initial': 'Initial array',
        'active': 'Insert ',
        'compare': 'if data[j] <= key:',
        'shift': 'data[j + 1] = data[j]',
        'place': 'data[j + 1] = key',
        'sorted': '"sorted":',
        'done': '"Done"',
    },
}


def step_kind(step, index, total):
    if index == 0:
        return 'initial'
    if index == total - 1:
        return 'done'
    if 'sorted' in step['highlights']:
        return 'sorted'
    if 'compare' in step['highlights']:
        return 'compare'
    if 'active' in step['highlights']:
        return 'active'
    if 'swap' in step['highlights']:
        if step['note'].startswith('Shift'):
            return 'shift'
        if step['note'].startswith('Place'):
            return 'place'
        return 'swap'
    raise AssertionError(f'Unclassified step: {step["note"]}')


@pytest.mark.parametrize('module', MODULES)
@pytest.mark.parametrize('arr', CASES)
def test_final_state_is_sorted_without_mutating_input(module, arr):
    original = arr.copy()

    steps = module.run(arr)

    assert arr == original
    assert steps
    assert steps[0]['state']['array'] == original
    assert steps[-1]['state']['array'] == sorted(original)
    assert steps[-1]['highlights'].get('sorted') == list(range(len(original)))


@pytest.mark.parametrize('module', MODULES)
@pytest.mark.parametrize('arr', CASES)
def test_step_schema_counters_and_snapshots(module, arr):
    steps = module.run(arr)
    previous_counters = None
    previous_array = None

    for step in steps:
        assert set(step) == {
            'state',
            'highlights',
            'counters',
            'note',
            'pseudoLine',
            'toneValue',
        }
        assert set(step['state']) == {'array'}
        values = step['state']['array']
        assert isinstance(values, list)
        assert set(step['counters']) == {
            'comparisons',
            'writes',
            'visited',
        }
        assert step['counters']['visited'] == 0
        assert isinstance(step['note'], str) and step['note']
        assert isinstance(step['pseudoLine'], int)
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
            assert step['counters']['writes'] >= previous_counters['writes']
            assert values is not previous_array

        previous_counters = step['counters']
        previous_array = values


@pytest.mark.parametrize(
    'module,path',
    [
        pytest.param(BUBBLE, BUBBLE_PATH, id='bubble'),
        pytest.param(INSERTION, INSERTION_PATH, id='insertion'),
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
    for arr in ([4, 3, 2, 1], [3, 1, 3, 2, 1], [1, 2, 3, 4]):
        steps = module.run(arr)
        for index, step in enumerate(steps):
            line = step['pseudoLine']
            assert 1 <= line <= len(lines)
            source_line = lines[line - 1]
            assert source_line.strip(), f'Blank source line {line}'
            kind = step_kind(step, index, len(steps))
            assert tokens[kind] in source_line, (
                f'{path.name}: {kind} step points to line {line}: {source_line}'
            )
            used_lines.add(line)

    assert used_lines == expected_lines, (
        f'{path.name}: expected {sorted(expected_lines)}, used {sorted(used_lines)}'
    )


def test_best_case_is_linear_and_worst_case_is_quadratic():
    size = 24
    for module in (BUBBLE, INSERTION):
        best = module.run(list(range(1, size + 1)))
        worst = module.run(list(range(size, 0, -1)))
        assert len(best) <= 6 * size
        assert len(worst) >= size * size // 2


def test_write_counts_follow_assignment_semantics():
    bubble_swap = next(
        step
        for step in BUBBLE.run([2, 1])
        if 'swap' in step['highlights']
    )
    assert bubble_swap['counters']['writes'] == 2

    insertion_shift = next(
        step for step in INSERTION.run([2, 1]) if step['note'].startswith('Shift')
    )
    assert insertion_shift['counters']['writes'] == 1
