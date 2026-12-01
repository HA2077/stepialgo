import heapq

LINE_GUARD = 70
LINE_INIT = 77
LINE_SETTLE = 84
LINE_RELAX = 116
LINE_UNREACHABLE = 136
LINE_PATH = 148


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

    scale = 1
    distances[start] = 0
    counters["writes"] += 1
    heap = [(0, start)]
    settled = []
    settled_set = set()

    _emit(steps, base, distances, counters, {"frontier": [start]}, "Start at the source node", LINE_INIT)

    while heap:
        current_distance, node = heapq.heappop(heap)
        if node in settled_set:
            continue

        settled_set.add(node)
        settled.append(node)
        counters["visited"] += 1
        scale = max(scale, current_distance)

        _emit(
            steps,
            base,
            distances,
            counters,
            {"active": [node], "visited": list(settled), "frontier": [entry[1] for entry in heap]},
            f"Settle node {node} at distance {current_distance}",
            LINE_SETTLE,
            current_distance,
            scale,
        )

        if node == end:
            break

        for neighbor, weight in adjacency[node]:
            counters["comparisons"] += 1
            candidate = current_distance + weight

            if distances[neighbor] == -1 or candidate < distances[neighbor]:
                distances[neighbor] = candidate
                parent[neighbor] = node
                counters["writes"] += 1
                heapq.heappush(heap, (candidate, neighbor))
                scale = max(scale, candidate)

                _emit(
                    steps,
                    base,
                    distances,
                    counters,
                    {
                        "active": [node],
                        "compare": [neighbor],
                        "visited": list(settled),
                        "frontier": [entry[1] for entry in heap],
                    },
                    f"Relax edge {node} -> {neighbor} to distance {candidate}",
                    LINE_RELAX,
                    candidate,
                    scale,
                )

    if distances[end] == -1:
        _emit(
            steps,
            base,
            distances,
            counters,
            {"visited": list(settled)},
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
        {"path": path, "visited": list(settled)},
        f"Shortest path costs {distances[end]} with {len(path) - 1} edges",
        LINE_PATH,
        distances[end],
        scale,
    )

    return steps
