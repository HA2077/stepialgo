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
SELECTION, SELECTION_PATH = load_module(
    'selection_sort', 'public/python/sorting/selection_sort.py'
)
MERGE, MERGE_PATH = load_module(
    'merge_sort', 'public/python/sorting/merge_sort.py'
)
QUICK, QUICK_PATH = load_module(
    'quick_sort', 'public/python/sorting/quick_sort.py'
)
TIM, TIM_PATH = load_module(
    'tim_sort', 'public/python/sorting/tim_sort.py'
)

MODULES = [
    pytest.param(BUBBLE, id='bubble'),
    pytest.param(INSERTION, id='insertion'),
    pytest.param(SELECTION, id='selection'),
    pytest.param(MERGE, id='merge'),
    pytest.param(QUICK, id='quick'),
    pytest.param(TIM, id='tim'),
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

NEGATIVE_CASES = [
    [],
    [-5],
    [-2, 3, -1, 0],
    [4, -3, 4, -1],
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
    'selection_sort.py': {
        'initial': 'Initial array',
        'compare': 'if data[j] < data[min_index]:',
        'active': '"active":',
        'swap': 'data[i], data[min_index] =',
        'sorted': '"sorted":',
        'done': '"Done"',
    },
    'merge_sort.py': {
        'initial': 'Initial array',
        'split': 'Split ',
        'copy': 'aux[index] = data[index]',
        'compare': 'if aux[i] <= aux[j]:',
        'write': 'data[k] = aux[chosen]',
        'sorted': '"sorted":',
        'done': '"Done"',
    },
    'quick_sort.py': {
        'initial': 'LINE_INIT, None',
        'range': 'Partition ',
        'pivot': 'Pivot ',
        'compare': 'if data[j] < pivot:',
        'swap': 'data[i], data[j] =',
        'pivot_swap': 'data[pivot_index], data[split] =',
        'lock': 'Lock pivot',
        'leaf_lock': 'Lock {low}',
        'done': '"Done"',
    },
    'tim_sort.py': {
        'initial': 'LINE_INIT, None',
        'run': 'Sort run',
        'run_compare': 'if data[j] <= key:',
        'shift': 'data[j + 1] = data[j]',
        'place': 'data[j + 1] = key',
        'run_done': 'Run sorted',
        'merge': 'Merge {left}..{right}',
        'merge_compare': 'if buffer[i] <= buffer[j]:',
        'write': 'data[k] = buffer[chosen]',
        'merge_done': 'Merge sorted',
        'done': '"Done"',
    },
}


def step_kind(step, index, total, module_name):
    if index == 0:
        return 'initial'
    if index == total - 1:
        return 'done'
    note = step['note']

    if module_name == 'quick_sort.py':
        if note.startswith('Partition'):
            return 'range'
        if note.startswith('Pivot'):
            return 'pivot'
        if note.startswith('Compare'):
            return 'compare'
        if note.startswith('Swap'):
            return 'swap'
        if note.startswith('Place pivot'):
            return 'pivot_swap'
        if note.startswith('Lock pivot'):
            return 'lock'
        if note.startswith('Lock'):
            return 'leaf_lock'
        raise AssertionError(f'Unclassified step: {note}')

    if module_name == 'tim_sort.py':
        if note.startswith('Sort run'):
            return 'run'
        if note.startswith('Merge sorted'):
            return 'merge_done'
        if note.startswith('Merge compare'):
            return 'merge_compare'
        if note.startswith('Merge write'):
            return 'write'
        if note.startswith('Merge'):
            return 'merge'
        if note.startswith('Compare'):
            return 'run_compare'
        if note.startswith('Shift'):
            return 'shift'
        if note.startswith('Place'):
            return 'place'
        if note.startswith('Run sorted'):
            return 'run_done'
        raise AssertionError(f'Unclassified step: {note}')

    if note.startswith('Split'):
        return 'split'
    if note.startswith('Copy'):
        return 'copy'
    if note.startswith('Write'):
        return 'write'
    if note.startswith('Shift'):
        return 'shift'
    if note.startswith('Place'):
        return 'place'
    if 'sorted' in step['highlights']:
        return 'sorted'
    if 'compare' in step['highlights']:
        return 'compare'
    if 'active' in step['highlights']:
        return 'active'
    if 'swap' in step['highlights']:
        return 'swap'
    raise AssertionError(f'Unclassified step: {note}')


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
    previous_aux = None

    for step in steps:
        assert set(step) == {
            'state',
            'highlights',
            'counters',
            'note',
            'pseudoLine',
            'toneValue',
        }
        expected_keys = {'array', 'auxiliary'} if module is MERGE else {'array'}
        assert set(step['state']) == expected_keys
        values = step['state']['array']
        assert isinstance(values, list)
        if module is MERGE:
            aux = step['state']['auxiliary']
            assert isinstance(aux, list) and len(aux) == len(values)
            assert all(value is None or isinstance(value, int) for value in aux)
            assert aux is not previous_aux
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
        previous_aux = step['state'].get('auxiliary')


@pytest.mark.parametrize(
    'module,path',
    [
        pytest.param(BUBBLE, BUBBLE_PATH, id='bubble'),
        pytest.param(INSERTION, INSERTION_PATH, id='insertion'),
        pytest.param(SELECTION, SELECTION_PATH, id='selection'),
        pytest.param(MERGE, MERGE_PATH, id='merge'),
        pytest.param(QUICK, QUICK_PATH, id='quick'),
        pytest.param(TIM, TIM_PATH, id='tim'),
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
    for arr in (
        [4, 3, 2, 1],
        [3, 1, 3, 2, 1],
        [1, 2, 3, 4],
        list(range(1, 13)),
        list(range(12, 0, -1)),
    ):
        steps = module.run(arr)
        for index, step in enumerate(steps):
            line = step['pseudoLine']
            assert 1 <= line <= len(lines)
            source_line = lines[line - 1]
            assert source_line.strip(), f'Blank source line {line}'
            kind = step_kind(step, index, len(steps), path.name)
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


def test_selection_emits_one_swap_step_per_pass():
    steps = SELECTION.run([3, 1, 2])
    swap_steps = [
        step
        for step in steps
        if 'swap' in step['highlights'] and not step['note'].startswith('Lock')
    ]
    assert len(swap_steps) == 2
    final_writes = steps[-1]['counters']['writes']
    assert final_writes == 4


def test_selection_marks_running_minimum():
    steps = SELECTION.run([3, 1, 2])
    active_steps = [step for step in steps if 'active' in step['highlights']]
    assert active_steps
    assert all(len(step['highlights']['active']) == 1 for step in active_steps)


def test_merge_auxiliary_fills_and_drains():
    steps = MERGE.run([3, 1, 2])
    copy_step = next(step for step in steps if step['note'].startswith('Copy'))
    written = next(step for step in steps if step['note'].startswith('Write'))

    initial_empty = sum(
        value is None for value in steps[0]['state']['auxiliary']
    )
    copied_empty = sum(
        value is None for value in copy_step['state']['auxiliary']
    )
    written_empty = sum(
        value is None for value in written['state']['auxiliary']
    )

    assert initial_empty == 3
    assert copied_empty < initial_empty
    assert written_empty == copied_empty + 1


def test_complexity_of_selection_and_merge():
    size = 24
    for arr in (
        list(range(1, size + 1)),
        list(range(size, 0, -1)),
    ):
        steps = SELECTION.run(arr)
        assert len(steps) >= size * size // 2

    for arr in (
        list(range(1, size + 1)),
        list(range(size, 0, -1)),
        [1, 1] * (size // 2),
    ):
        steps = MERGE.run(arr)
        assert len(steps) <= 20 * size


@pytest.mark.parametrize('module', [QUICK, TIM], ids=['quick', 'tim'])
@pytest.mark.parametrize('arr', NEGATIVE_CASES)
def test_quick_and_tim_clamp_negative_values(module, arr):
    original = arr.copy()

    steps = module.run(arr)

    assert arr == original
    normalized = [max(0, value) for value in arr]
    assert steps[0]['state']['array'] == normalized
    assert steps[-1]['state']['array'] == sorted(normalized)
    if any(value < 0 for value in arr):
        assert 'clamped' in steps[0]['note']


def test_quick_sort_median_first_best_case_is_realistic():
    size = 16

    def median_first(values):
        result = []

        def place(low, high):
            if low > high:
                return
            mid = (low + high) // 2
            result.append(values[mid])
            place(low, mid - 1)
            place(mid + 1, high)

        place(0, len(values) - 1)
        return result

    best = QUICK.run(median_first(list(range(1, size + 1))))
    worst = QUICK.run(list(range(1, size + 1)))

    assert len(best) < len(worst)
    assert len(best) <= 30 * size
    assert len(worst) >= size * size // 2


def test_tim_sort_uses_runs_and_merge_passes():
    size = 12
    steps = TIM.run(list(range(size, 0, -1)))
    notes = [step['note'] for step in steps]

    assert any(note.startswith('Sort run') for note in notes)
    assert any(note.startswith('Merge ') for note in notes)
    assert any(note.startswith('Shift') for note in notes)
    assert steps[-1]['state']['array'] == list(range(1, size + 1))
