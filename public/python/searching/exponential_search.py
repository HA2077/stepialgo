LINE_INIT = 39
LINE_FIRST = 49
LINE_FIRST_FOUND = 50
LINE_GROW = 57
LINE_SKIP = 59
LINE_RANGE = 67
LINE_PROBE = 72
LINE_ELIM = 80
LINE_FOUND = 83
LINE_DONE = 85


def _emit(steps, data, counters, highlights, note, line, value=None):
    max_value = max(data) if data else 0
    tone = None
    if value is not None and max_value > 0:
        tone = min(1.0, max(0.0, value / max_value))
    steps.append(
        {
            "state": data.copy(),
            "highlights": highlights,
            "counters": counters.copy(),
            "note": note,
            "pseudoLine": line,
            "toneValue": tone,
        }
    )


def run(payload: dict) -> list[dict]:
    data = payload["array"].copy()
    target = payload["target"]
    steps = []
    counters = {"comparisons": 0, "writes": 0, "visited": 0}
    note = "Initial array"
    if data != sorted(data):
        data = sorted(data)
        note = "Array was unsorted; using a sorted copy for exponential search"
    _emit(steps, data, counters, {}, note, LINE_INIT, None)

    n = len(data)
    if n == 0:
        _emit(steps, data, counters, {}, "Target not found", LINE_DONE, None)
        return steps

    counters["visited"] += 1
    counters["comparisons"] += 1
    _emit(steps, data, counters, {"active": [0]}, "Probe index 0", LINE_FIRST, data[0])
    if data[0] == target:
        _emit(steps, data, counters, {"path": [0]}, "Found at index 0", LINE_FIRST_FOUND, data[0])
        return steps

    bound = 1
    while bound < n and data[bound] < target:
        counters["visited"] += 1
        counters["comparisons"] += 1
        _emit(steps, data, counters, {"active": [bound], "range": list(range(0, bound + 1))}, f"Grow bound {bound}", LINE_GROW, data[bound])
        counters["visited"] += 1
        _emit(steps, data, counters, {"visited": [bound], "range": list(range(0, bound + 1))}, f"Skip to {bound}", LINE_SKIP, data[bound])
        bound *= 2

    low = bound // 2
    high = min(bound, n - 1)
    found = -1
    while low <= high:
        window = list(range(low, high + 1))
        _emit(steps, data, counters, {"range": window}, f"Search window {low}..{high}", LINE_RANGE, data[(low + high) // 2])
        mid = (low + high) // 2
        counters["visited"] += 1
        counters["comparisons"] += 1
        _emit(steps, data, counters, {"active": [mid], "range": window}, f"Probe {mid}", LINE_PROBE, data[mid])
        if data[mid] == target:
            found = mid
            high = mid - 1
            continue
        if data[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
        _emit(steps, data, counters, {"visited": [mid], "range": window}, f"Eliminate {mid}", LINE_ELIM, data[mid])

    if found >= 0:
        _emit(steps, data, counters, {"path": [found]}, f"Found at index {found}", LINE_FOUND, data[found])
    else:
        _emit(steps, data, counters, {}, f"Target not found", LINE_DONE, None)
    return steps
