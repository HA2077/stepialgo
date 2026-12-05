<div align="center">

<img src="public/logo-dark.svg" alt="SteπAlgo Logo" width="84" height="84" />

# SteπAlgo

### **Real Python Algorithms. Zero Backend. Step-by-Step Visual Mastery.**
### **It's called Step-BY-Algo btw**

[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-ha2077.github.io%2Fstepialgo-6366f1?style=for-the-badge&logo=githubpages&logoColor=white)](https://ha2077.github.io/stepialgo/)
[![Python 3 / Pyodide](https://img.shields.io/badge/Python_3.12-Pyodide_v0.27_WASM-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://pyodide.org/)
[![React 19](https://img.shields.io/badge/React_19-TypeScript-087EA4?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![Vite 8](https://img.shields.io/badge/Vite_8-Tailwind_CSS_v4-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=for-the-badge)](LICENSE)

*Watch real, standard-library Python algorithms execute inside your browser via WebAssembly
emitting synchronized state snapshots, live line-by-line code highlights, Web Audio sonification, interactive visualizations across arrays, mazes, weighted networks and chessboards.*

[Explore Live App](https://ha2077.github.io/stepialgo/) · [Implemented Algorithms](#-implemented-algorithms-18) · [Architecture](#️-architecture--step-contract) · [Local Setup](#-local-development--testing)

</div>

---

## ✨ Key Features

- **🐍 True In-Browser Python Execution:** Every algorithm is written in pure Python (`public/python/`) and executed client-side inside a dedicated **Pyodide Web Worker** (`src/core/pyWorker.ts`). No mocked TypeScript animations what you see on screen is the exact trace produced by the Python code.

- **5 Purpose-Built Visualizers:**
  - **`BarsView`** — Animated bar charts for sorting algorithms, including a dedicated auxiliary array row for Merge Sort.
  - **`CellsView`** — Indexed array blocks highlighting active `[low, high]` search bounds, midpoints, and target probes.
  - **`GridView`** — Interactive 2D pathfinding canvas supporting obstacle walls, weighted terrain (`cost = 5`), **Recursive Division** maze generation, and random terrain presets.
  - **`NetworkView`** — Interactive directed/undirected graph editor (add/drag/delete nodes and weighted edges) plus classic graph topologies (*Diamond*, *Trap*, *Grid 3×3*, *Clusters*).
  - **`BoardView`** — Dynamic $N \times N$ chessboard ($N \in [4, 8]$) displaying queen placements, conflict lines, threatened squares, and recursive backtracking.

- **🔍 Live Source & Pseudocode Sync:** Inspect the actual Python implementation alongside clean textbook pseudocode. As each step plays, the active line (`pseudoLine`) highlights in real time alongside a human-readable execution note and Big-O complexity breakdown.

- **🏁 Side-by-Side Race Mode:** Pit any two algorithms from the same category against each other on identical cloned inputs (arrays, mazes, networks, or boards) with live step and comparison counters.

- **🎛️ Full Playback & Input Control:**
  - One-click **Random**, **Best Case**, and **Worst Case** input presets, plus custom comma-separated array and search target inputs.
  - Scrubbable timeline, step forward/backward, playback speeds from `0.25×` to `4×`, and keyboard shortcuts (`Space` to play/pause, `←` / `→` to step).
  - **Web Audio Sonification** mapping array values and graph costs to pitch-scaled tones, plus **Dark / Light** theme switching.

---

## 🧠 Implemented Algorithms (18)

| Category | Algorithm | Source File | Best Time | Average Time | Worst Time | Space |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| **Sorting** | Bubble Sort | [`bubble_sort.py`](public/python/sorting/bubble_sort.py) | $O(n)$ | $O(n^2)$ | $O(n^2)$ | $O(1)$ |
| **Sorting** | Insertion Sort | [`insertion_sort.py`](public/python/sorting/insertion_sort.py) | $O(n)$ | $O(n^2)$ | $O(n^2)$ | $O(1)$ |
| **Sorting** | Selection Sort | [`selection_sort.py`](public/python/sorting/selection_sort.py) | $O(n^2)$ | $O(n^2)$ | $O(n^2)$ | $O(1)$ |
| **Sorting** | Merge Sort | [`merge_sort.py`](public/python/sorting/merge_sort.py) | $O(n \log n)$ | $O(n \log n)$ | $O(n \log n)$ | $O(n)$ |
| **Sorting** | Quick Sort | [`quick_sort.py`](public/python/sorting/quick_sort.py) | $O(n \log n)$ | $O(n \log n)$ | $O(n^2)$ | $O(\log n)$ |
| **Sorting** | Tim Sort | [`tim_sort.py`](public/python/sorting/tim_sort.py) | $O(n)$ | $O(n \log n)$ | $O(n \log n)$ | $O(n)$ |
| **Searching** | Linear Search | [`linear_search.py`](public/python/searching/linear_search.py) | $O(1)$ | $O(n)$ | $O(n)$ | $O(1)$ |
| **Searching** | Binary Search | [`binary_search.py`](public/python/searching/binary_search.py) | $O(1)$ | $O(\log n)$ | $O(\log n)$ | $O(1)$ |
| **Searching** | Exponential Search | [`exponential_search.py`](public/python/searching/exponential_search.py) | $O(1)$ | $O(\log i)$ | $O(\log n)$ | $O(1)$ |
| **Graph** | Breadth-First Search (BFS) | [`bfs.py`](public/python/graph/bfs.py) | $O(V + E)$ | $O(V + E)$ | $O(V + E)$ | $O(V)$ |
| **Graph** | Depth-First Search (DFS) | [`dfs.py`](public/python/graph/dfs.py) | $O(V + E)$ | $O(V + E)$ | $O(V + E)$ | $O(V)$ |
| **Graph** | Dijkstra's Algorithm | [`dijkstra.py`](public/python/graph/dijkstra.py) | $O((V+E)\log V)$ | $O((V+E)\log V)$ | $O((V+E)\log V)$ | $O(V)$ |
| **Graph** | A* Search | [`astar.py`](public/python/graph/astar.py) | $O(E)$ | $O(E \log V)$ | $O(b^d)$ | $O(V)$ |
| **Backtracking** | N-Queens | [`n_queens.py`](public/python/backtracking/n_queens.py) | $O(N!)$ | $O(N!)$ | $O(N!)$ | $O(N)$ |
| **Esoteric** | Bogo Sort *(5,000-step cap)* | [`bogo_sort.py`](public/python/esoteric/bogo_sort.py) | $O(n)$ | $O((n+1)!)$ | $O(\infty)$ | $O(1)$ |
| **Esoteric** | Stalin Sort | [`stalin_sort.py`](public/python/esoteric/stalin_sort.py) | $O(n)$ | $O(n)$ | $O(n)$ | $O(n)$ |
| **Esoteric** | Communism Sort | [`communism_sort.py`](public/python/esoteric/communism_sort.py) | $O(n)$ | $O(n)$ | $O(n)$ | $O(1)$ |
| **Esoteric** | Capitalism Sort | [`capitalism_sort.py`](public/python/esoteric/capitalism_sort.py) | $O(n \log n)$ | $O(n \log n)$ | $O(n \log n)$ | $O(n)$ |

---

## 🏗️ Architecture & Step Contract

SteπAlgo decouples **algorithm logic** (Python) from **rendering and playback** (React + TypeScript) using a strict JSON snapshot contract (`src/core/types.ts`). Every `.py` module exposes a `run(...)` function returning a `list[dict]` where each step conforms to:

```json
{
  "state": [3, 1, 4, 2],
  "highlights": { "comparing": [0, 1], "sorted": [3] },
  "counters": { "comparisons": 4, "swaps": 2 },
  "note": "Compare arr[0] (3) > arr[1] (1) and swap",
  "pseudoLine": 7,
  "toneValue": 3
}
```

### Repository Structure

```text
stepialgo/
├── public/python/              # Pure Python 3 algorithms loaded dynamically by Pyodide
│   ├── sorting/                # Bubble, Insertion, Selection, Merge, Quick, Tim Sort
│   ├── searching/              # Linear, Binary, Exponential Search
│   ├── graph/                  # BFS, DFS, Dijkstra, A* (Grid & Network modes)
│   ├── backtracking/           # N-Queens solver
│   └── esoteric/               # Bogo, Stalin, Communism, Capitalism Sort
├── src/
│   ├── core/                   # Pyodide Worker bridge, step player hook, Web Audio engine
│   ├── data/                   # Central algorithm metadata & complexity registry (registry.ts)
│   ├── renderers/              # BarsView, CellsView, GridView, NetworkView, BoardView
│   ├── components/             # Navbar, PlaybackBar, InputControls, PseudocodePanel, ComplexityPanel
│   ├── pages/                  # Single-algorithm visualizer & side-by-side RacePage
│   ├── utils/                  # Recursive Division maze generator & graph adapters
│   └── tests/                  # 13 Vitest & React Testing Library suites
├── tests_py/                   # 6 pytest suites validating correctness & step schema contracts
└── .github/workflows/          # Automated GitHub Pages CI/CD pipeline
```

---

## Local Development & Testing

### Prerequisites
- **Node.js** `20+` and **npm**
- **Python** `3.10+` with `pytest` (for running Python algorithm unit and contract tests)

### Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/ha2077/stepialgo.git
cd stepialgo

# 2. Install frontend dependencies
npm install

# 3. Start the Vite development server
npm run dev
```

### Verification & Test Suites

```bash
# Run frontend unit & component tests (Vitest)
npm test

# Run Python algorithm & step-contract tests (pytest)
python3 -m pytest tests_py

# Lint and type-check
npm run lint
npx tsc --noEmit -p tsconfig.app.json

# Create production bundle
npm run build
```

---

## 🧩 Adding a New Algorithm

1. **Write the Python Implementation:** Create `public/python/<category>/<algorithm>.py` with a `run(...)` function that emits valid step dictionaries (using only the Python standard library).

2. **Add Contract & Correctness Tests:** Add test coverage in `tests_py/` verifying both algorithmic output and compliance with `tests_py/test_contract.py`.

3. **Register Metadata:** Add an `AlgorithmMeta` entry in `src/data/registry.ts` specifying its `id`, `category`, `renderer`, `pythonFile`, `pseudocode`, `defaultInput`, and `complexity`.

---

## 👥 Contributors

<a href="https://github.com/ha2077/stepialgo/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=ha2077/stepialgo" alt="Contributors" />
</a>

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for details.

<div align="center">

---

### *Made for learners, by learners*

</div>