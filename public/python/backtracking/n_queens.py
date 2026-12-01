LINE_INIT = 58
LINE_TRY = 67
LINE_CONFLICT = 83
LINE_PLACE = 96
LINE_REMOVE = 112
LINE_SOLVED = 135
LINE_NONE = 130


def _emit(steps, n, queens, counters, highlights, note, line, value=None):
    tone = None
    if value is not None and n > 1:
        tone = round(min(1.0, max(0.0, value / (n - 1))), 3)
    steps.append(
        {
            "state": {"n": n, "queens": list(queens)},
            "highlights": highlights,
            "counters": dict(counters),
            "note": note,
            "pseudoLine": line,
            "toneValue": tone,
        }
    )


def _blocker(queens, row, col):
    checks = 0
    for other in range(row):
        checks += 1
        taken = queens[other]
        if taken == col or abs(taken - col) == row - other:
            return other, checks
    return -1, checks


def _attacked(n, queens):
    attacked = set()

    for row, col in enumerate(queens):
        if col < 0:
            continue
        for offset in range(-n + 1, n):
            for target in ((row + offset, col + offset), (row + offset, col - offset)):
                target_row, target_col = target
                if 0 <= target_row < n and 0 <= target_col < n:
                    attacked.add(target_row * n + target_col)

    occupied = {row * n + col for row, col in enumerate(queens) if col >= 0}
    return sorted(attacked - occupied)


def run(input_data: dict) -> list[dict]:
    n = int(input_data.get("n", 4))
    steps = []
    counters = {"comparisons": 0, "writes": 0, "visited": 0}
    queens = [-1] * max(0, n)

    _emit(steps, n, queens, counters, {}, "Empty board", LINE_INIT)

    if n < 1:
        return steps

    def solve(row):
        if row == n:
            return True

        for col in range(n):
            counters["visited"] += 1
            _emit(
                steps,
                n,
                queens,
                counters,
                {"active": [row * n + col], "visited": _attacked(n, queens)},
                f"Try row {row + 1}, column {col + 1}",
                LINE_TRY,
                row,
            )

            blocker, checks = _blocker(queens, row, col)
            counters["comparisons"] += checks

            if blocker != -1:
                _emit(
                    steps,
                    n,
                    queens,
                    counters,
                    {"active": [row * n + col], "visited": _attacked(n, queens)},
                    f"Conflict at row {row + 1}, column {col + 1} with the queen in row {blocker + 1}",
                    LINE_CONFLICT,
                    row,
                )
                continue

            queens[row] = col
            counters["writes"] += 1
            _emit(
                steps,
                n,
                queens,
                counters,
                {"active": [row * n + col], "visited": _attacked(n, queens)},
                f"Place a queen in row {row + 1}, column {col + 1}",
                LINE_PLACE,
                row,
            )

            if solve(row + 1):
                return True

            queens[row] = -1
            counters["writes"] += 1
            _emit(
                steps,
                n,
                queens,
                counters,
                {"swap": [row * n + col]},
                f"Backtrack: remove the queen from row {row + 1}, column {col + 1}",
                LINE_REMOVE,
                row,
            )

        return False

    solved = solve(0)

    if not solved:
        _emit(steps, n, queens, counters, {}, f"No placement exists for {n} queens", LINE_NONE)
        return steps

    cells = [row * n + queens[row] for row in range(n)]
    label = "queen" if n == 1 else "queens"
    _emit(steps, n, queens, counters, {"path": cells}, f"Solved with {n} {label}", LINE_SOLVED, n - 1)
    return steps
