LINE_INIT = 30
LINE_COMPARE = 38
LINE_ACTIVE = 40
LINE_SWAP = 42
LINE_SORTED = 47
LINE_DONE = 49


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
    for i in range(n - 1):
        min_index = i
        for j in range(i + 1, n):
            counters["comparisons"] += 1
            _emit(steps, data, counters, {"compare": [j, min_index]}, f"Compare {data[j]} with min {data[min_index]}", LINE_COMPARE, data[j])
            if data[j] < data[min_index]:
                min_index = j
                _emit(steps, data, counters, {"active": [min_index]}, f"New min {data[min_index]} at {min_index}", LINE_ACTIVE, data[min_index])
        if min_index != i:
            data[i], data[min_index] = data[min_index], data[i]
            counters["writes"] += 2
            _emit(steps, data, counters, {"swap": [i, min_index]}, f"Swap {data[i]} and {data[min_index]}", LINE_SWAP, data[i])
        else:
            _emit(steps, data, counters, {"swap": [i]}, f"Already in place at {i}", LINE_SWAP, data[i])
        _emit(steps, data, counters, {"sorted": [i]}, f"Lock index {i}", LINE_SORTED, data[i])

    _emit(steps, data, counters, {"sorted": list(range(n))}, "Done", LINE_DONE, data[-1] if data else None)
    return steps
