LINE_INIT = 28
LINE_MEAN = 35
LINE_EQUALIZE = 42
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

    if not data:
        _emit(steps, data, counters, {"sorted": []}, "All bars are equal already", LINE_DONE, None)
        return steps

    mean = sum(data) // len(data)
    _emit(steps, data, counters, {}, f"The mean is {mean}; every bar shall reach it", LINE_MEAN, mean)

    for index in range(len(data)):
        counters["comparisons"] += 1
        if data[index] != mean:
            data[index] = mean
            counters["writes"] += 1
            _emit(steps, data, counters, {"active": [index]}, f"Bar {index} equalizes at {mean}", LINE_EQUALIZE, mean)
        else:
            _emit(steps, data, counters, {"active": [index]}, f"Bar {index} was already equal", LINE_EQUALIZE, mean)

    _emit(steps, data, counters, {"sorted": list(range(len(data)))}, "All bars are equal comrades now", LINE_DONE, mean)
    return steps
