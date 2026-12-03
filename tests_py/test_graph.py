import copy
import importlib.util
import json
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
GRAPH_DIR = ROOT / "public" / "python" / "graph"
ALGORITHMS = ["bfs", "dfs", "dijkstra", "astar"]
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


def load(name):
    spec = importlib.util.spec_from_file_location(
        f"stepialgo_{name}", GRAPH_DIR / f"{name}.py"
    )
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def source_lines(name):
    return (GRAPH_DIR / f"{name}.py").read_text(encoding="utf-8").split("\n")


def chain_graph():
    return {
        "nodes": [{"id": index, "x": index, "y": 0} for index in range(4)],
        "edges": [
            {"from": 0, "to": 1, "weight": 1},
            {"from": 1, "to": 2, "weight": 5},
            {"from": 2, "to": 3, "weight": 1},
        ],
        "start": 0,
        "end": 3,
        "directed": False,
    }


def weighted_graph():
    return {
        "nodes": [{"id": index, "x": index, "y": 0} for index in range(4)],
        "edges": [
            {"from": 0, "to": 1, "weight": 1},
            {"from": 1, "to": 3, "weight": 10},
            {"from": 0, "to": 2, "weight": 2},
            {"from": 2, "to": 3, "weight": 2},
        ],
        "start": 0,
        "end": 3,
        "directed": False,
    }


def split_graph():
    return {
        "nodes": [{"id": index, "x": index, "y": 0} for index in range(4)],
        "edges": [
            {"from": 0, "to": 1, "weight": 1},
            {"from": 2, "to": 3, "weight": 1},
        ],
        "start": 0,
        "end": 3,
        "directed": False,
    }


def grid_graph():
    nodes = [
        {"id": index, "x": index % 3, "y": index // 3, "weight": 1}
        for index in range(9)
        if index != 4
    ]
    edges = [
        {"from": 0, "to": 1, "weight": 1},
        {"from": 1, "to": 2, "weight": 1},
        {"from": 0, "to": 3, "weight": 1},
        {"from": 2, "to": 5, "weight": 1},
        {"from": 3, "to": 6, "weight": 1},
        {"from": 5, "to": 8, "weight": 1},
        {"from": 6, "to": 7, "weight": 1},
        {"from": 7, "to": 8, "weight": 1},
    ]
    return {"nodes": nodes, "edges": edges, "start": 0, "end": 8, "directed": False}


def open_grid(rows=5, cols=5):
    nodes = [
        {"id": index, "x": index % cols, "y": index // cols}
        for index in range(rows * cols)
    ]
    edges = []
    for index in range(rows * cols):
        row, col = divmod(index, cols)
        if col + 1 < cols:
            edges.append({"from": index, "to": index + 1, "weight": 1})
        if row + 1 < rows:
            edges.append({"from": index, "to": index + cols, "weight": 1})
    return {
        "nodes": nodes,
        "edges": edges,
        "start": 0,
        "end": rows * cols - 1,
        "directed": False,
    }


@pytest.fixture(scope="module", params=ALGORITHMS)
def algorithm(request):
    return request.param, load(request.param)


def check_contract(name, steps, input_data):
    lines = source_lines(name)
    assert steps, "run() must return at least one step"

    previous = {"comparisons": 0, "writes": 0, "visited": 0}
    for index, step in enumerate(steps):
        assert set(step) == {
            "state",
            "highlights",
            "counters",
            "note",
            "pseudoLine",
            "toneValue",
        }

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
        assert not lines[line - 1].startswith(("LINE_", "#")), "pseudoLine must point at logic"

        tone = step["toneValue"]
        assert tone is None or (isinstance(tone, float) and 0.0 <= tone <= 1.0)

        for role, indices in step["highlights"].items():
            assert role in ROLES
            assert isinstance(indices, list)
            assert all(isinstance(value, int) and value >= 0 for value in indices)

        state = step["state"]
        assert set(state) == {
            "nodes",
            "edges",
            "start",
            "end",
            "directed",
            "distances",
        }
        assert state["nodes"] == input_data["nodes"]
        assert state["edges"] == input_data["edges"]
        assert state["start"] == input_data["start"]
        assert state["end"] == input_data["end"]

        largest_id = max((node["id"] for node in state["nodes"]), default=-1)
        assert len(state["distances"]) == largest_id + 1
        assert all(isinstance(value, int) for value in state["distances"])

        json.dumps(step)

    assert steps[0]["state"]["distances"][input_data["start"]] == 0
    assert steps[0]["counters"]["visited"] == 0


@pytest.mark.parametrize("name", ALGORITHMS)
def test_line_constants_are_resolved_to_real_statements(name):
    module = load(name)
    lines = source_lines(name)
    constants = {
        key: value for key, value in vars(module).items() if key.startswith("LINE_")
    }

    assert constants
    for key, value in constants.items():
        assert isinstance(value, int) and value > 0, f"{name}: {key} was not resolved"
        assert value <= len(lines), f"{name}: {key} points past the file"
        assert lines[value - 1].strip(), f"{name}: {key} points at a blank line"


@pytest.mark.parametrize("name", ALGORITHMS)
def test_contract_on_every_fixture(name):
    module = load(name)
    for builder in (chain_graph, weighted_graph, split_graph, grid_graph):
        data = builder()
        original = copy.deepcopy(data)
        steps = module.run(data)
        check_contract(name, steps, original)
        assert data == original, "run() must not mutate its input"


@pytest.mark.parametrize("name", ALGORITHMS)
def test_final_step_reports_a_path_when_reachable(name):
    module = load(name)
    steps = module.run(chain_graph())
    path = steps[-1]["highlights"]["path"]

    assert path[0] == 0
    assert path[-1] == 3
    assert len(set(path)) == len(path)


@pytest.mark.parametrize("name", ALGORITHMS)
def test_final_step_marks_unreachable_goals(name):
    module = load(name)
    steps = module.run(split_graph())

    assert steps[-1]["highlights"].get("path") is None
    assert steps[-1]["state"]["distances"][3] == -1
    assert "unreachable" in steps[-1]["note"].lower()


def test_bfs_counts_hops():
    steps = load("bfs").run(weighted_graph())
    distances = steps[-1]["state"]["distances"]

    assert distances[3] == 2
    assert steps[-1]["highlights"]["path"] == [0, 1, 3]


def test_dijkstra_minimises_weighted_distance():
    steps = load("dijkstra").run(weighted_graph())
    distances = steps[-1]["state"]["distances"]

    assert distances[3] == 4
    assert steps[-1]["highlights"]["path"] == [0, 2, 3]


def test_dfs_explores_depth_first_and_stops_at_the_goal():
    steps = load("dfs").run(weighted_graph())
    visited = steps[-1]["highlights"]["visited"]

    assert visited == [0, 1, 3]
    assert steps[-1]["state"]["distances"][3] != -1


@pytest.mark.parametrize("name", ALGORITHMS)
def test_sparse_grid_ids_keep_a_flat_distance_array(name):
    steps = load(name).run(grid_graph())
    distances = steps[-1]["state"]["distances"]

    assert len(distances) == 9
    assert distances[4] == -1
    assert distances[8] != -1


@pytest.mark.parametrize("name", ALGORITHMS)
def test_directed_edges_only_flow_one_way(name):
    module = load(name)
    forward = {
        "nodes": [{"id": index, "x": index, "y": 0} for index in range(3)],
        "edges": [
            {"from": 0, "to": 1, "weight": 1},
            {"from": 1, "to": 2, "weight": 1},
        ],
        "start": 0,
        "end": 2,
        "directed": True,
    }
    backward = {**forward, "start": 2, "end": 0}

    assert module.run(forward)[-1]["state"]["distances"][2] != -1
    assert module.run(backward)[-1]["state"]["distances"][0] == -1


@pytest.mark.parametrize("name", ALGORITHMS)
def test_missing_start_node_returns_a_single_step(name):
    module = load(name)
    data = {**chain_graph(), "start": 99, "end": 3}
    steps = module.run(data)

    assert len(steps) == 1
    assert "not part of the graph" in steps[0]["note"]


def test_astar_matches_dijkstra_cost_and_visits_fewer_on_open_grid():
    data = open_grid()
    astar_steps = load("astar").run(data)
    dijkstra_steps = load("dijkstra").run(data)
    end = data["end"]

    astar_cost = astar_steps[-1]["state"]["distances"][end]
    dijkstra_cost = dijkstra_steps[-1]["state"]["distances"][end]
    assert astar_cost == dijkstra_cost

    astar_visited = astar_steps[-1]["counters"]["visited"]
    dijkstra_visited = dijkstra_steps[-1]["counters"]["visited"]
    assert astar_visited <= dijkstra_visited

    path = astar_steps[-1]["highlights"]["path"]
    assert path[0] == data["start"]
    assert path[-1] == end


@pytest.mark.parametrize("mode", ["grid", "network"])
def test_astar_heuristic_mode_keeps_optimal_cost(mode):
    data = {**open_grid(4, 4), "mode": mode}
    steps = load("astar").run(data)

    assert mode in steps[0]["note"]
    assert steps[-1]["state"]["distances"][data["end"]] == 6
