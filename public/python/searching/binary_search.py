LINE_INIT = 35
LINE_RANGE = 42
LINE_PROBE = 47
LINE_ELIM = 55
LINE_FOUND = 58
LINE_DONE = 60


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
        note = "Array was unsorted; using a sorted copy for binary search"
    _emit(steps, data, counters, {}, note, LINE_INIT, None)

    low = 0
    high = len(data) - 1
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
        _emit(steps, data, counters, {}, "Target not found", LINE_DONE, None)
    return steps
