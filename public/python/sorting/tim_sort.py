LINE_INIT = 89
LINE_RUN = 94
LINE_RUN_COMPARE = 40
LINE_SHIFT = 42
LINE_PLACE = 46
LINE_RUN_DONE = 49
LINE_MERGE = 104
LINE_MERGE_COMPARE = 66
LINE_WRITE = 72
LINE_MERGE_DONE = 79
LINE_DONE = 108

RUN = 4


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


def _insertion_run(data, left, right, steps, counters):
    for i in range(left + 1, right + 1):
        key = data[i]
        j = i - 1
        while j >= left:
            counters["comparisons"] += 1
            _emit(steps, data, counters, {"compare": [j, j + 1], "range": list(range(left, right + 1))}, f"Compare {data[j]} with {key}", LINE_RUN_COMPARE, data[j])
            if data[j] <= key:
                break
            data[j + 1] = data[j]
            counters["writes"] += 1
            _emit(steps, data, counters, {"swap": [j, j + 1], "range": list(range(left, right + 1))}, f"Shift {data[j + 1]}", LINE_SHIFT, data[j + 1])
            j -= 1
        data[j + 1] = key
        counters["writes"] += 1
        _emit(steps, data, counters, {"swap": [j + 1], "range": list(range(left, right + 1))}, f"Place {key}", LINE_PLACE, key)
    _emit(steps, data, counters, {"sorted": list(range(left, right + 1))}, f"Run sorted {left}..{right}", LINE_RUN_DONE, data[left])


def _merge(data, left, mid, right, steps, counters):
    buffer = data[left:right + 1].copy()
    i = 0
    j = mid - left + 1
    for k in range(left, right + 1):
        if i > mid - left:
            chosen = j
            from_left = False
        elif j > right - left:
            chosen = i
            from_left = True
        else:
            counters["comparisons"] += 1
            _emit(steps, data, counters, {"compare": [left + i, left + j], "range": list(range(left, right + 1))}, f"Merge compare {buffer[i]} and {buffer[j]}", LINE_MERGE_COMPARE, buffer[i])
            if buffer[i] <= buffer[j]:
                chosen = i
                from_left = True
            else:
                chosen = j
                from_left = False
        data[k] = buffer[chosen]
        counters["writes"] += 1
        if from_left:
            i += 1
        else:
            j += 1
        _emit(steps, data, counters, {"swap": [k], "range": list(range(left, right + 1))}, f"Merge write {data[k]}", LINE_WRITE, data[k])
    _emit(steps, data, counters, {"sorted": list(range(left, right + 1))}, f"Merge sorted {left}..{right}", LINE_MERGE_DONE, data[left])


def run(arr: list[int]) -> list[dict]:
    data = [max(0, int(value)) for value in arr]
    note = "Initial array"
    if any(value < 0 for value in arr):
        note = "Negative values were clamped to 0"
    steps = []
    counters = {"comparisons": 0, "writes": 0, "visited": 0}
    _emit(steps, data, counters, {}, note, LINE_INIT, None)

    n = len(data)
    for left in range(0, n, RUN):
        right = min(left + RUN - 1, n - 1)
        _emit(steps, data, counters, {"range": list(range(left, right + 1))}, f"Sort run {left}..{right}", LINE_RUN, data[left])
        _insertion_run(data, left, right, steps, counters)

    width = RUN
    while width < n:
        for left in range(0, n, 2 * width):
            mid = min(left + width - 1, n - 1)
            right = min(left + 2 * width - 1, n - 1)
            if mid >= right:
                continue
            _emit(steps, data, counters, {"range": list(range(left, right + 1))}, f"Merge {left}..{right}", LINE_MERGE, data[left])
            _merge(data, left, mid, right, steps, counters)
        width *= 2

    _emit(steps, data, counters, {"sorted": list(range(n))}, "Done", LINE_DONE, data[-1] if data else None)
    return steps
