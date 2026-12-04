LINE_INIT = 28
LINE_KEEP = 34
LINE_PURGE = 39
LINE_DONE = 43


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

    current_max = float("-inf")
    survivors = []
    for index, value in enumerate(data):
        counters["comparisons"] += 1
        if value >= current_max:
            current_max = value
            survivors.append(index)
            _emit(steps, data, counters, {"active": [index]}, f"Keep {value} at {index}: it clears the bar", LINE_KEEP, value)
        else:
            data[index] = 0
            counters["writes"] += 1
            _emit(steps, data, counters, {"swap": [index]}, f"Purge {value} at {index}: it failed the bar", LINE_PURGE, value)

    _emit(steps, data, counters, {"sorted": survivors}, f"Done: {len(survivors)} survivors remain standing", LINE_DONE, data[-1] if data else None)
    return steps
