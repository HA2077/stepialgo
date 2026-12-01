LINE_INIT = 31
LINE_KEY = 36
LINE_COMPARE = 40
LINE_SHIFT = 42
LINE_PLACE = 46
LINE_SORTED = 49
LINE_DONE = 51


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

    for i in range(1, len(data)):
        key = data[i]
        j = i - 1
        _emit(steps, data, counters, {"active": [i]}, f"Insert {key}", LINE_KEY, key)
        while j >= 0:
            counters["comparisons"] += 1
            _emit(steps, data, counters, {"compare": [j, j + 1]}, f"Compare {data[j]} and {key}", LINE_COMPARE, data[j])
            if data[j] <= key:
                break
            data[j + 1] = data[j]
            counters["writes"] += 1
            _emit(steps, data, counters, {"swap": [j, j + 1]}, f"Shift {data[j + 1]}", LINE_SHIFT, data[j + 1])
            j -= 1
        data[j + 1] = key
        counters["writes"] += 1
        _emit(steps, data, counters, {"swap": [j + 1]}, f"Place {key} at {j + 1}", LINE_PLACE, key)
        _emit(steps, data, counters, {"sorted": list(range(i + 1))}, f"Lock prefix 0..{i}", LINE_SORTED, key)

    _emit(steps, data, counters, {"sorted": list(range(len(data)))}, "Done", LINE_DONE, data[-1] if data else None)
    return steps
