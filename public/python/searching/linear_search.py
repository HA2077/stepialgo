LINE_INIT = 30
LINE_PROBE = 36
LINE_FOUND = 37
LINE_ELIM = 39
LINE_DONE = 41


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
    _emit(steps, data, counters, {}, "Initial array", LINE_INIT, None)

    for i in range(len(data)):
        counters["visited"] += 1
        counters["comparisons"] += 1
        _emit(steps, data, counters, {"active": [i]}, f"Probe {i}", LINE_PROBE, data[i])
        if data[i] == target:
            _emit(steps, data, counters, {"path": [i]}, f"Found at index {i}", LINE_FOUND, data[i])
            return steps
        _emit(steps, data, counters, {"visited": [i]}, f"Eliminate {i}", LINE_ELIM, data[i])

    _emit(steps, data, counters, {}, "Target not found", LINE_DONE, None)
    return steps
