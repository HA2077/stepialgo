LINE_INIT = 77
LINE_RANGE = 64
LINE_PIVOT = 32
LINE_COMPARE = 38
LINE_SWAP = 40
LINE_PIVOT_SWAP = 49
LINE_LOCK = 53
LINE_LEAF_LOCK = 61
LINE_DONE = 80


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


def _partition(data, low, high, steps, counters):
    pivot = data[low]
    pivot_index = low
    _emit(steps, data, counters, {"active": [pivot_index], "range": list(range(low, high + 1))}, f"Pivot {pivot_index}", LINE_PIVOT, pivot)

    i = low + 1
    for j in range(low + 1, high + 1):
        counters["comparisons"] += 1
        _emit(steps, data, counters, {"compare": [j, pivot_index], "active": [pivot_index], "range": list(range(low, high + 1))}, f"Compare {data[j]} with pivot {pivot}", LINE_COMPARE, data[j])
        if data[j] < pivot:
            if i != j:
                data[i], data[j] = data[j], data[i]
                counters["writes"] += 2
                if pivot_index == i:
                    pivot_index = j
                _emit(steps, data, counters, {"swap": [i, j], "active": [pivot_index], "range": list(range(low, high + 1))}, f"Swap {i} and {j}", LINE_SWAP, data[i])
            i += 1

    split = i - 1
    if split != pivot_index:
        data[pivot_index], data[split] = data[split], data[pivot_index]
        counters["writes"] += 2
        pivot_index = split
        _emit(steps, data, counters, {"swap": [pivot_index], "active": [pivot_index], "range": list(range(low, high + 1))}, f"Place pivot at {pivot_index}", LINE_PIVOT_SWAP, data[pivot_index])
    _emit(steps, data, counters, {"sorted": [pivot_index], "active": [pivot_index]}, f"Lock pivot {pivot_index}", LINE_LOCK, data[pivot_index])
    return pivot_index


def _sort(data, low, high, steps, counters):
    if low > high:
        return
    if low == high:
        _emit(steps, data, counters, {"sorted": [low]}, f"Lock {low}", LINE_LEAF_LOCK, data[low])
        return

    _emit(steps, data, counters, {"range": list(range(low, high + 1))}, f"Partition {low}..{high}", LINE_RANGE, data[low])
    pivot_index = _partition(data, low, high, steps, counters)
    _sort(data, low, pivot_index - 1, steps, counters)
    _sort(data, pivot_index + 1, high, steps, counters)


def run(arr: list[int]) -> list[dict]:
    data = [max(0, int(value)) for value in arr]
    note = "Initial array"
    if any(value < 0 for value in arr):
        note = "Negative values were clamped to 0"
    steps = []
    counters = {"comparisons": 0, "writes": 0, "visited": 0}
    _emit(steps, data, counters, {}, note, LINE_INIT, None)

    _sort(data, 0, len(data) - 1, steps, counters)
    _emit(steps, data, counters, {"sorted": list(range(len(data)))}, "Done", LINE_DONE, data[-1] if data else None)
    return steps
