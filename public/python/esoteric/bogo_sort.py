import random

MAX_SIZE = 7
MAX_STEPS = 5000

LINE_INIT = 40
LINE_SHUFFLE = 44
LINE_CAP = 57
LINE_DONE = 54

NOTES = [
    "Shuffling again. Faith is not a sorting algorithm.",
    "Still a mess. Chance is working on it.",
    "One more shuffle; the universe owes us a permutation.",
    "No luck yet. Even randomness has standards.",
]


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
    data = arr[:MAX_SIZE].copy()
    steps = []
    counters = {"comparisons": 0, "writes": 0, "visited": 0}
    _emit(steps, data, counters, {}, "Initial array", LINE_INIT, None)

    attempts = 0
    while data != sorted(data) and len(steps) < MAX_STEPS - 1:
        random.shuffle(data)
        attempts += 1
        counters["comparisons"] += len(data)
        counters["writes"] += len(data)
        note = NOTES[(attempts - 1) % len(NOTES)]
        value = data[0] if data else None
        _emit(steps, data, counters, {"swap": list(range(len(data)))}, note, LINE_SHUFFLE, value)

    if data == sorted(data):
        value = data[0] if data else None
        _emit(steps, data, counters, {"sorted": list(range(len(data)))}, f"Sorted after {attempts} shuffles. Miracles happen.", LINE_DONE, value)
    else:
        value = data[0] if data else None
        _emit(steps, data, counters, {}, f"Gave up after {attempts} shuffles; chance has left the chat.", LINE_CAP, value)
    return steps
