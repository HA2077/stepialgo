import copy
import importlib.util
import json
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
MODULE_PATH = ROOT / "public" / "python" / "backtracking" / "n_queens.py"
ROLES = {
    "active",
    "compare",
    "swap",
    "range",
    "visited",
    "frontier",
    "path",
    "sorted",
}
TOKENS = {
    "initial": "Empty board",
    "try": "for col in range(n):",
    "conflict": "if blocker != -1:",
    "place": "queens[row] = col",
    "remove": "queens[row] = -1",
    "solved": "Solved with",
    "none": "No placement exists",
}
NOTES = {
    "try": "Try row",
    "conflict": "Conflict at row",
    "place": "Place a queen",
    "remove": "Backtrack: remove",
}


def load_module():
    spec = importlib.util.spec_from_file_location("stepialgo_n_queens", MODULE_PATH)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


MODULE = load_module()
SIZES = [pytest.param(size, id=f"n{size}") for size in range(4, 9)]


def source_lines():
    return MODULE_PATH.read_text(encoding="utf-8").split("\n")


def step_kind(step, index, total):
    if index == 0:
        return "initial"
    if index == total - 1:
        note = step["note"]
        return "solved" if note.startswith("Solved") else "none"
    note = step["note"]
    for kind in ("try", "conflict", "place", "remove"):
        if note.startswith(NOTES[kind]):
            return kind
    raise AssertionError(f"Unclassified step: {note}")


def assert_valid_solution(size, queens):
    assert len(queens) == size
    assert sorted(queens) == list(range(size))

    for row, col in enumerate(queens):
        for other in range(row):
            assert queens[other] != col
            assert abs(queens[other] - col) != row - other


@pytest.mark.parametrize("size", SIZES)
def test_solves_every_lecture_size(size):
    steps = MODULE.run({"n": size})
    final = steps[-1]
    queens = final["state"]["queens"]

    assert final["note"].startswith("Solved")
    assert final["highlights"]["path"] == [
        row * size + queens[row] for row in range(size)
    ]
    assert_valid_solution(size, queens)


@pytest.mark.parametrize("size", [pytest.param(2, id="n2"), pytest.param(3, id="n3")])
def test_impossible_sizes_report_no_placement(size):
    steps = MODULE.run({"n": size})
    final = steps[-1]

    assert final["note"] == f"No placement exists for {size} queens"
    assert "path" not in final["highlights"]
    assert final["state"]["queens"] == [-1] * size


@pytest.mark.parametrize("size", SIZES)
def test_step_schema_counters_and_snapshots(size):
    steps = MODULE.run({"n": size})
    lines = source_lines()
    previous = {"comparisons": 0, "writes": 0, "visited": 0}
    previous_queens = None

    assert len(steps) > 1
    for step in steps:
        assert set(step) == {
            "state",
            "highlights",
            "counters",
            "note",
            "pseudoLine",
            "toneValue",
        }
        assert set(step["state"]) == {"n", "queens"}
        assert step["state"]["n"] == size
        queens = step["state"]["queens"]
        assert isinstance(queens, list) and len(queens) == size
        assert all(isinstance(value, int) and -1 <= value < size for value in queens)
        assert queens is not previous_queens

        counters = step["counters"]
        assert set(counters) == {"comparisons", "writes", "visited"}
        for key, value in counters.items():
            assert isinstance(value, int) and value >= 0
            assert value >= previous[key], "counters must never decrease"
            previous[key] = value

        assert isinstance(step["note"], str) and step["note"].strip()

        line = step["pseudoLine"]
        assert isinstance(line, int)
        assert 1 <= line <= len(lines)
        assert lines[line - 1].strip(), "pseudoLine must not point at a blank line"

        tone = step["toneValue"]
        assert tone is None or (isinstance(tone, float) and 0.0 <= tone <= 1.0)

        for role, indices in step["highlights"].items():
            assert role in ROLES
            assert isinstance(indices, list)
            assert all(
                isinstance(index, int) and 0 <= index < size * size
                for index in indices
            )

        json.dumps(step)
        previous_queens = queens


def test_first_step_is_an_empty_board():
    steps = MODULE.run({"n": 4})
    first = steps[0]

    assert first["note"] == "Empty board"
    assert first["state"] == {"n": 4, "queens": [-1, -1, -1, -1]}
    assert first["counters"] == {"comparisons": 0, "writes": 0, "visited": 0}
    assert first["highlights"] == {}


def test_empty_board_size_returns_a_single_step():
    steps = MODULE.run({"n": 0})

    assert len(steps) == 1
    assert steps[0]["state"] == {"n": 0, "queens": []}
    assert steps[0]["note"] == "Empty board"


@pytest.mark.parametrize("size", SIZES)
def test_input_is_not_mutated(size):
    payload = {"n": size}
    original = copy.deepcopy(payload)

    MODULE.run(payload)

    assert payload == original


def test_backtracking_removes_queens():
    steps = MODULE.run({"n": 4})
    removals = [step for step in steps if "swap" in step["highlights"]]

    assert removals
    for step in removals:
        assert step["note"].startswith("Backtrack: remove")
        assert len(step["highlights"]["swap"]) == 1
        cell = step["highlights"]["swap"][0]
        row, col = divmod(cell, 4)
        assert step["state"]["queens"][row] == -1
        assert all(
            step["state"]["queens"][other] != col for other in range(4)
        )


def test_conflicts_are_reported_against_placed_queens():
    steps = MODULE.run({"n": 4})
    conflicts = [step for step in steps if step["note"].startswith("Conflict")]

    assert conflicts
    for step in conflicts:
        cell = step["highlights"]["active"][0]
        row, col = divmod(cell, 4)
        queens = step["state"]["queens"]

        assert queens[row] == -1
        assert any(
            taken == col or abs(taken - col) == abs(other - row)
            for other, taken in enumerate(queens)
            if taken >= 0
        )


def test_eight_queens_stays_within_a_small_step_budget():
    steps = MODULE.run({"n": 8})

    assert len(steps) < 5000
    assert steps[-1]["note"].startswith("Solved")


def test_pseudo_lines_point_to_expected_source():
    lines = source_lines()
    expected_lines = set()

    for token in TOKENS.values():
        matches = [index + 1 for index, line in enumerate(lines) if token in line]
        assert matches, f"{token!r} missing in {MODULE_PATH.name}"
        expected_lines.update(matches)

    used_lines = set()
    for size in (2, 3, 4):
        steps = MODULE.run({"n": size})
        for index, step in enumerate(steps):
            line = step["pseudoLine"]
            assert 1 <= line <= len(lines)
            source = lines[line - 1]
            assert source.strip(), f"Blank source line {line}"
            kind = step_kind(step, index, len(steps))
            assert TOKENS[kind] in source, (
                f"{kind} step points to line {line}: {source}"
            )
            used_lines.add(line)

    assert used_lines == expected_lines


def test_line_constants_are_resolved_to_real_statements():
    lines = source_lines()
    constants = {
        key: value for key, value in vars(MODULE).items() if key.startswith("LINE_")
    }

    assert len(constants) == len(TOKENS)
    for key, value in constants.items():
        assert isinstance(value, int) and value > 0, f"{key} was not resolved"
        assert value <= len(lines), f"{key} points past the file"
        assert lines[value - 1].strip(), f"{key} points at a blank line"
