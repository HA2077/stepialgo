MAX_ROUNDS = 64

LINE_INIT = 30
LINE_RANK = 44
LINE_TAX = 59
LINE_DONE = 64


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
    bottom_count = (n * 4) // 5
    top_count = n - bottom_count
    if bottom_count == 0 or top_count == 0:
        _emit(steps, data, counters, {"sorted": []}, "No one to tax; wealth is already concentrated", LINE_DONE, data[0] if data else None)
        return steps

    for _round in range(MAX_ROUNDS):
        order = sorted(range(n), key=lambda index: data[index])
        donors = order[:bottom_count]
        recipients = order[bottom_count:]
        counters["visited"] += n
        _emit(steps, data, counters, {"range": order}, f"Round {_round + 1}: {bottom_count} bars face the tax", LINE_RANK, data[order[0]])
        progressed = False
        for donor in donors:
            amount = data[donor] // 5
            if amount <= 0 or data[donor] - amount < 1:
                continue
            share = amount // top_count
            remainder = amount % top_count
            data[donor] -= amount
            counters["writes"] += 1
            for offset, recipient in enumerate(recipients):
                gain = share + (1 if offset < remainder else 0)
                data[recipient] += gain
                counters["writes"] += 1
            counters["comparisons"] += 1
            _emit(steps, data, counters, {"swap": [donor], "active": recipients}, f"Tax {amount} from bar {donor}; split among the top {top_count}", LINE_TAX, data[donor])
            progressed = True
        if not progressed:
            break

    _emit(steps, data, counters, {"sorted": recipients}, "Wealth has concentrated; the top own everything", LINE_DONE, data[recipients[-1]])
    return steps
