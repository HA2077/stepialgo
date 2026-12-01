LINE_INIT = 29
LINE_COMPARE = 37
LINE_SWAP = 38
LINE_SORTED = 42
LINE_DONE = 46


def _emit(steps, data, counters, highlights, note, line, value=None):
    max_value = max(data) if data else 0
    tone = None
    if value is not None and max_value > 0:
        tone = min(1.0, max(0.0, value / max_value))
    steps.append(
        {
            "state": {"array": data.copy()},
            "highlights": highlights,
            "counters": counters.copy(),
            "note": note,
            "pseudoLine": line,
            "toneValue": tone,
        }
    )


def run(arr: list[int]) -> list[dict]:
    data = arr.copy()
    steps = []
    counters = {"comparisons": 0, "writes": 0, "visited": 0}
    _emit(steps, data, counters, {}, "Initial array", LINE_INIT, None)

    n = len(data)
    for end in range(n - 1, 0, -1):
        swapped = False
        for i in range(end):
            counters["comparisons"] += 1
            _emit(steps, data, counters, {"compare": [i, i + 1]}, f"Compare {data[i]} and {data[i + 1]}", LINE_COMPARE, data[i])
            if data[i] > data[i + 1]:
                data[i], data[i + 1] = data[i + 1], data[i]
                counters["writes"] += 2
                swapped = True
                _emit(steps, data, counters, {"swap": [i, i + 1]}, f"Swap {data[i + 1]} and {data[i]}", LINE_SWAP, data[i + 1])
        _emit(steps, data, counters, {"sorted": list(range(end, n))}, f"Lock index {end}", LINE_SORTED, data[end])
        if not swapped:
            break

    _emit(steps, data, counters, {"sorted": list(range(n))}, "Done", LINE_DONE, data[-1] if data else None)
    return steps
