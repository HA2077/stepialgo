from collections import deque

LINE_GUARD = 70
LINE_INIT = 78
LINE_DEQUEUE = 84
LINE_DISCOVER = 112
LINE_UNREACHABLE = 131
LINE_PATH = 143


def _adjacency(nodes, edges, directed):
    adjacency = {node["id"]: [] for node in nodes}

    for edge in edges:
        weight = edge.get("weight", 1)
        adjacency.setdefault(edge["from"], []).append((edge["to"], weight))
        if not directed:
            adjacency.setdefault(edge["to"], []).append((edge["from"], weight))

    return adjacency


def _emit(steps, base, distances, counters, highlights, note, line, value=None, scale=None):
    tone = None
    if value is not None and scale:
        tone = round(min(1.0, max(0.0, value / scale)), 3)
    steps.append(
        {
            "state": {**base, "distances": list(distances)},
            "highlights": highlights,
            "counters": dict(counters),
            "note": note,
            "pseudoLine": line,
            "toneValue": tone,
        }
    )


def _rebuild_path(parent, end):
    path = []
    cursor = end
    while cursor != -1:
        path.append(cursor)
        cursor = parent[cursor]
    path.reverse()
    return path


def run(input_data: dict) -> list[dict]:
    nodes = input_data.get("nodes") or []
    edges = input_data.get("edges") or []
    start = input_data.get("start", 0)
    end = input_data.get("end", 0)
    directed = bool(input_data.get("directed", False))
    base = {
        "nodes": nodes,
        "edges": edges,
        "start": start,
        "end": end,
        "directed": directed,
    }

    adjacency = _adjacency(nodes, edges, directed)
    size = max((node["id"] for node in nodes), default=-1) + 1
    distances = [-1] * size
    parent = [-1] * size
    counters = {"comparisons": 0, "writes": 0, "visited": 0}
    steps = []

    if start not in adjacency:
        _emit(steps, base, distances, counters, {}, "Start node is not part of the graph", LINE_GUARD)
        return steps

    scale = max(1, size - 1)
    discovered = {start}
    distances[start] = 0
    counters["writes"] += 1
    queue = deque([start])
    visited = []

    _emit(steps, base, distances, counters, {"frontier": [start]}, "Start at the source node", LINE_INIT)

    while queue:
        node = queue.popleft()
        visited.append(node)
        counters["visited"] += 1

        _emit(
            steps,
            base,
            distances,
            counters,
            {"active": [node], "visited": list(visited), "frontier": list(queue)},
            f"Dequeue node {node} at distance {distances[node]}",
            LINE_DEQUEUE,
            distances[node],
            scale,
        )

        if node == end:
            break

        for neighbor, _weight in adjacency[node]:
            counters["comparisons"] += 1
            if neighbor in discovered:
                continue

            discovered.add(neighbor)
            distances[neighbor] = distances[node] + 1
            parent[neighbor] = node
            counters["writes"] += 1
            queue.append(neighbor)

            _emit(
                steps,
                base,
                distances,
                counters,
                {
                    "active": [node],
                    "compare": [neighbor],
                    "visited": list(visited),
                    "frontier": list(queue),
                },
                f"Discover node {neighbor} at distance {distances[neighbor]}",
                LINE_DISCOVER,
                distances[neighbor],
                scale,
            )

    if distances[end] == -1:
        _emit(
            steps,
            base,
            distances,
            counters,
            {"visited": list(visited)},
            "Goal is unreachable from the start",
            LINE_UNREACHABLE,
        )
        return steps

    path = _rebuild_path(parent, end)

    _emit(
        steps,
        base,
        distances,
        counters,
        {"path": path, "visited": list(visited)},
        f"Shortest path takes {len(path) - 1} edges",
        LINE_PATH,
        distances[end],
        scale,
    )

    return steps
