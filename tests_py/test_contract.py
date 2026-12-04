import copy
import importlib.util
import json
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
PYTHON_ROOT = ROOT / 'public' / 'python'
CATEGORIES = ('sorting', 'searching', 'graph', 'backtracking', 'esoteric')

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

ARRAY = [5, 2, 7, 1, 9, 3, 6]
SORTED_ARRAY = sorted(ARRAY)
SEARCH_INPUT = {'array': [1, 2, 3, 4, 5, 6, 7, 8], 'target': 5}
GRAPH_INPUT = {
    'nodes': [
        {'id': 0, 'x': 0, 'y': 0},
        {'id': 1, 'x': 3, 'y': 0},
        {'id': 2, 'x': 3, 'y': 2},
        {'id': 3, 'x': 6, 'y': 2},
    ],
    'edges': [
        {'from': 0, 'to': 1, 'weight': 1},
        {'from': 1, 'to': 2, 'weight': 2},
        {'from': 2, 'to': 3, 'weight': 1},
    ],
    'start': 0,
    'end': 3,
    'directed': False,
}
QUEENS_INPUT = {'n': 4}


def load_modules():
    cases = []

    for category in CATEGORIES:
        for path in sorted((PYTHON_ROOT / category).glob('*.py')):
            name = f'stepialgo_contract_{category}_{path.stem}'
            spec = importlib.util.spec_from_file_location(name, path)
            module = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(module)
            cases.append(
                pytest.param(
                    (category, path.stem, module),
                    id=f'{category}/{path.stem}',
                )
            )

    return cases


MODULES = load_modules()


def input_for(category, stem):
    if category in ('sorting', 'esoteric'):
        if stem == 'bogo_sort':
            return list(SORTED_ARRAY)
        return list(ARRAY)
    if category == 'searching':
        return copy.deepcopy(SEARCH_INPUT)
    if category == 'graph':
        return copy.deepcopy(GRAPH_INPUT)
    return copy.deepcopy(QUEENS_INPUT)


def expected_initial_state(category, stem, payload):
    if category in ('sorting', 'esoteric'):
        state = {'array': list(payload)}
        if stem == 'merge_sort':
            state['auxiliary'] = [None] * len(payload)
        return state
    if category == 'searching':
        return list(payload['array'])
    if category == 'graph':
        size = max(node['id'] for node in payload['nodes']) + 1
        distances = [-1] * size
        distances[payload['start']] = 0
        return {**payload, 'distances': distances}
    return {'n': payload['n'], 'queens': [-1] * payload['n']}


def primary_snapshot(category, state):
    if category == 'searching':
        return state
    if category == 'graph':
        return state['distances']
    if category == 'backtracking':
        return state['queens']
    return state['array']


def highlight_bound(category, state):
    if category in ('sorting', 'esoteric'):
        return max(1, len(state['array']))
    if category == 'searching':
        return max(1, len(state))
    if category == 'graph':
        return len(state['distances'])
    return state['n'] * state['n']


def run_case(case):
    category, stem, module = case
    payload = input_for(category, stem)
    original = copy.deepcopy(payload)
    steps = module.run(payload)
    return category, stem, payload, original, steps


def test_contract_discovers_every_algorithm():
    assert len(MODULES) == 18
    assert len({case.id for case in MODULES}) == 18


@pytest.mark.parametrize('case', MODULES)
def test_contract_records_at_least_initial_step(case):
    _, _, _, _, steps = run_case(case)

    assert len(steps) >= 1


@pytest.mark.parametrize('case', MODULES)
def test_contract_initial_state_matches_input_without_mutating_it(case):
    category, stem, payload, original, steps = run_case(case)

    assert steps[0]['state'] == expected_initial_state(category, stem, original)
    assert payload == original


@pytest.mark.parametrize('case', MODULES)
def test_contract_counters_never_decrease(case):
    _, _, _, _, steps = run_case(case)

    for previous, current in zip(steps, steps[1:]):
        for key in ('comparisons', 'writes', 'visited'):
            before = previous['counters'][key]
            after = current['counters'][key]
            assert isinstance(before, int) and isinstance(after, int)
            assert before >= 0 and after >= before


@pytest.mark.parametrize('case', MODULES)
def test_contract_snapshots_are_isolated(case):
    category, _, _, _, steps = run_case(case)

    assert len(steps) >= 2
    first = primary_snapshot(category, steps[0]['state'])
    second = primary_snapshot(category, steps[1]['state'])
    expected_second = copy.deepcopy(second)

    assert first is not second
    if first:
        first[0] = 'MUTATED'
    assert second == expected_second


@pytest.mark.parametrize('case', MODULES)
def test_contract_steps_are_json_serializable_with_bounded_highlights(case):
    category, _, _, _, steps = run_case(case)

    json.dumps(steps)

    for step in steps:
        bound = highlight_bound(category, step['state'])
        for role, indices in step['highlights'].items():
            assert role in ROLES
            assert isinstance(indices, list)
            for index in indices:
                assert isinstance(index, int) and not isinstance(index, bool)
                assert 0 <= index < bound
