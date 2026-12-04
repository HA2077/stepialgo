import importlib.util
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]


def load_module(name, relative_path):
    path = ROOT / relative_path
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module, path


BOGO, BOGO_PATH = load_module('bogo_sort', 'public/python/esoteric/bogo_sort.py')
STALIN, STALIN_PATH = load_module(
    'stalin_sort', 'public/python/esoteric/stalin_sort.py'
)
COMMUNISM, COMMUNISM_PATH = load_module(
    'communism_sort', 'public/python/esoteric/communism_sort.py'
)
CAPITALISM, CAPITALISM_PATH = load_module(
    'capitalism_sort', 'public/python/esoteric/capitalism_sort.py'
)

MODULES = [
    pytest.param(BOGO, BOGO_PATH, id='bogo'),
    pytest.param(STALIN, STALIN_PATH, id='stalin'),
    pytest.param(COMMUNISM, COMMUNISM_PATH, id='communism'),
    pytest.param(CAPITALISM, CAPITALISM_PATH, id='capitalism'),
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
]

ROLES = {
    'active',
    'compare',
    'swap',
    'range',
    'visited',
    'frontier',
    'path',
    'sorted',
}

TOKENS = {
    'bogo_sort.py': [
        'Initial array',
        'random.shuffle(',
        'Gave up',
        'Sorted after',
    ],
    'stalin_sort.py': [
        'Initial array',
        'if value >= current_max:',
        'data[index] = 0',
        'survivors remain',
    ],
    'communism_sort.py': [
        'Initial array',
        'The mean is',
        'equaliz',
        'All bars are equal',
    ],
    'capitalism_sort.py': [
        'Initial array',
        'Round {',
        'Tax {',
        'concentrated',
    ],
}


@pytest.mark.parametrize('module,path', MODULES)
@pytest.mark.parametrize('arr', CASES)
def test_step_schema_and_snapshots(module, path, arr):
    original = arr.copy()
    lines = path.read_text().splitlines()

    steps = module.run(arr)

    assert arr == original
    assert steps
    assert steps[0]['note'] == 'Initial array'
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
        assert set(step['counters']) == {'comparisons', 'writes', 'visited'}
        assert isinstance(step['note'], str) and step['note']
        assert 1 <= step['pseudoLine'] <= len(lines)
        assert lines[step['pseudoLine'] - 1].strip()
        assert step['toneValue'] is None or 0.0 <= step['toneValue'] <= 1.0
        for role, indices in step['highlights'].items():
            assert role in ROLES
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

    final = steps[-1]
    assert 'sorted' in final['highlights'] or 'Gave up' in final['note']


@pytest.mark.parametrize('module,path', MODULES)
def test_pseudo_lines_point_to_expected_source(module, path):
    lines = path.read_text().splitlines()
    tokens = TOKENS[path.name]
    expected = {
        index + 1
        for index, line in enumerate(lines)
        if any(token in line for token in tokens)
    }
    used = set()

    for arr in ([], [1, 2, 3], [4, 3, 2, 1], [3, 1, 3, 2, 1]):
        for step in module.run(arr):
            line = step['pseudoLine']
            assert any(token in lines[line - 1] for token in tokens)
            used.add(line)

    assert used <= expected


def test_bogo_clamps_to_first_seven_and_never_exceeds_cap(monkeypatch):
    monkeypatch.setattr(BOGO.random, 'shuffle', lambda data: None)
    arr = list(range(12, 0, -1))

    steps = BOGO.run(arr)

    assert arr == list(range(12, 0, -1))
    assert all(len(step['state']['array']) == 7 for step in steps)
    assert steps[0]['state']['array'] == arr[:7]
    assert len(steps) == 5000
    assert 'Gave up' in steps[-1]['note']


def test_bogo_reports_success_on_sorted_input():
    steps = BOGO.run([1, 2, 3])

    assert steps[-1]['state']['array'] == [1, 2, 3]
    assert 'Sorted after' in steps[-1]['note']
    assert steps[-1]['highlights']['sorted'] == [0, 1, 2]


@pytest.mark.parametrize(
    'arr',
    [[], [7], [7, 6, 5, 4, 3, 2, 1], [5] * 200, list(range(200))],
)
def test_stalin_runs_in_linear_steps(arr):
    steps = STALIN.run(arr)

    assert len(steps) == len(arr) + 2


def test_stalin_purges_below_running_max():
    steps = STALIN.run([3, 1, 2, 4, 0, 5])

    purged = [step for step in steps if 'swap' in step['highlights']]
    assert len(purged) == 3
    assert all(
        step['state']['array'][step['highlights']['swap'][0]] == 0
        for step in purged
    )
    assert steps[-1]['state']['array'] == [3, 0, 0, 4, 0, 5]
    assert steps[-1]['highlights']['sorted'] == [0, 3, 5]
    assert any('Purge' in step['note'] for step in purged)


@pytest.mark.parametrize(
    'arr',
    [[], [7], [1, 2, 3, 4], [4, 3, 2, 1], [9, 1, 9, 1], [10, 0, 5, 3, 2]],
)
def test_communism_equalizes_every_bar_to_floor_mean(arr):
    original = arr.copy()

    steps = COMMUNISM.run(arr)

    assert arr == original
    assert steps[-1]['highlights']['sorted'] == list(range(len(original)))
    if original:
        mean = sum(original) // len(original)
        assert steps[-1]['state']['array'] == [mean] * len(original)
        assert len(steps) == len(original) + 3
        assert steps[1]['note'].startswith('The mean is')
    else:
        assert steps[-1]['state']['array'] == []


def test_communism_moves_one_bar_per_step():
    steps = COMMUNISM.run([9, 1, 5])

    moving = [step for step in steps if 'active' in step['highlights']]
    assert len(moving) == 3
    assert all(len(step['highlights']['active']) == 1 for step in moving)
    assert steps[-1]['counters']['writes'] == 2


@pytest.mark.parametrize(
    'arr',
    [
        [],
        [5],
        [2, 1],
        [1, 2, 3, 4, 5],
        [10, 10, 10, 10, 10],
        [20, 1, 1, 1, 1],
        [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
    ],
)
def test_capitalism_terminates_and_conserves_wealth(arr):
    original = arr.copy()

    steps = CAPITALISM.run(arr)

    assert arr == original
    assert len(steps) <= CAPITALISM.MAX_ROUNDS * (len(arr) + 2) + 2
    final = steps[-1]['state']['array']
    assert sum(final) == sum(original)
    assert all(value >= 0 for value in final)
    if original:
        assert max(final) >= max(original)
        assert 'sorted' in steps[-1]['highlights']


def test_capitalism_taxes_bottom_and_enriches_top():
    steps = CAPITALISM.run([10, 5, 2, 1])

    taxes = [step for step in steps if 'Tax ' in step['note']]
    assert len(taxes) == 1
    assert 'swap' in taxes[0]['highlights']
    assert 'active' in taxes[0]['highlights']
    assert steps[-1]['state']['array'] == [11, 4, 2, 1]
    assert steps[-1]['highlights']['sorted'] == [0]
    assert 'concentrated' in steps[-1]['note']


def test_capitalism_splits_remainder_evenly():
    steps = CAPITALISM.run([25, 24, 15, 1, 1, 1, 1])

    first_tax = next(step for step in steps if 'Tax ' in step['note'])
    values = first_tax['state']['array']
    assert values[:3] == [26, 26, 12]
    assert sum(values) == 68


@pytest.mark.parametrize(
    'arr',
    [list(range(10, 0, -1)), [12] * 12],
)
def test_capitalism_transfers_wealth_on_typical_inputs(arr):
    steps = CAPITALISM.run(arr)

    taxes = [step for step in steps if 'Tax ' in step['note']]
    assert taxes
    assert len(steps) > 4
    assert sum(steps[-1]['state']['array']) == sum(arr)
    assert max(steps[-1]['state']['array']) > max(arr)
