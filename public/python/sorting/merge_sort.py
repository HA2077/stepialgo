LINE_INIT = 76
LINE_SPLIT = 34
LINE_COPY = 39
LINE_COMPARE = 54
LINE_WRITE = 60
LINE_SORTED = 68
LINE_DONE = 78


def _emit(steps, data, counters, highlights, note, line, value=None, aux=None):
    max_value = max(data) if data else 0
    tone = None
    if value is not None and max_value > 0:
        tone = min(1.0, max(0.0, value / max_value))
    state = {"array": data.copy()}
    if aux is not None:
        state["auxiliary"] = aux.copy()
    steps.append(
        {
            "state": state,
            "highlights": highlights,
            "counters": counters.copy(),
            "note": note,
            "pseudoLine": line,
            "toneValue": tone,
        }
    )


def _sort(data, aux, left, right, steps, counters):
    if left >= right:
        return
    mid = (left + right) // 2
    _emit(steps, data, counters, {"range": list(range(left, right + 1))}, f"Split {left}..{right}", LINE_SPLIT, data[mid], aux)
    _sort(data, aux, left, mid, steps, counters)
    _sort(data, aux, mid + 1, right, steps, counters)

    for index in range(left, right + 1):
        aux[index] = data[index]
    _emit(steps, data, counters, {"range": list(range(left, right + 1))}, f"Copy {left}..{right} to buffer", LINE_COPY, data[left], aux)

    i = left
    j = mid + 1
    for k in range(left, right + 1):
        if i > mid:
            chosen = j
            from_left = False
        elif j > right:
            chosen = i
            from_left = True
        else:
            counters["comparisons"] += 1
            _emit(steps, data, counters, {"compare": [i, j], "range": list(range(left, right + 1))}, f"Compare {aux[i]} and {aux[j]}", LINE_COMPARE, aux[i], aux)
            if aux[i] <= aux[j]:
                chosen = i
                from_left = True
            else:
                chosen = j
                from_left = False
        data[k] = aux[chosen]
        counters["writes"] += 1
        aux[chosen] = None
        if from_left:
            i += 1
        else:
            j += 1
        _emit(steps, data, counters, {"swap": [k], "range": list(range(left, right + 1))}, f"Write {data[k]} to {k}", LINE_WRITE, data[k], aux)
    _emit(steps, data, counters, {"sorted": list(range(left, right + 1)), "range": list(range(left, right + 1))}, f"Merge done {left}..{right}", LINE_SORTED, data[left], aux)


def run(arr: list[int]) -> list[dict]:
    data = arr.copy()
    aux = [None] * len(data)
    steps = []
    counters = {"comparisons": 0, "writes": 0, "visited": 0}
    _emit(steps, data, counters, {"range": list(range(len(data)))}, "Initial array", LINE_INIT, None, aux)
    _sort(data, aux, 0, len(data) - 1, steps, counters)
    _emit(steps, data, counters, {"sorted": list(range(len(data)))}, "Done", LINE_DONE, data[-1] if data else None, aux)
    return steps
