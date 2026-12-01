# SteπAlgo — Architecture & Technical Specification

**Course:** Algorithms Final Project  
**Deliverable:** Interactive Web Application (Python 3 via Pyodide + TypeScript + React + Vite + Tailwind CSS)  
**Repository & Hosting:** `stepialgo` on GitHub Pages  
**Team Size:** 6 Members  

---

## 1. Project Overview

**SteπAlgo** is an interactive, step-by-step algorithm visualizer built around a pure **Step-Recorder Engine**. Every algorithm is implemented in **pure Python 3** inside `public/python/` and executed directly in the browser via **Pyodide** (CPython compiled to WebAssembly inside a Web Worker). 

Each Python algorithm receives an input payload and returns a JSON-serialized list of immutable execution snapshots (`Step<State>[]`). The React + TypeScript frontend consumes those snapshots to drive 5 interactive visualizers, Web Audio API sound synthesis, live Python source-code line highlighting, and side-by-side **Race Mode** comparisons—with zero backend servers required.

---

## 2. Agent & Developer Guardrails

When using AI coding agents or opening pull requests, follow these strict rules:

1. **Single-Issue Focus:** Only implement the exact issue requested. Do not refactor unrelated modules or modify the roadmap.
2. **Frozen Core Contract:** Never modify `src/core/types.ts` or the Python `Step` dictionary schema in feature branches without full team approval.
3. **Pure Python Algorithms Only:** Every algorithm under `public/python/` must be pure standard-library Python 3 (`json`, `math`, `heapq`, `collections`, `random` only—no `pip` packages, no `print()` spam, no DOM/JS calls). Every file must expose `def run(input_data):` returning `list[dict]`.
4. **Immutable Snapshots:** Inside Python, always append `.copy()` / `copy.deepcopy()` when recording `state` into `steps`. Step `0` must be the initial state, and the final step must be the completed state.
5. **Safe Asset URLs:** Always fetch Python files using `${import.meta.env.BASE_URL}python/...` so paths work identically in local `vite dev` and on GitHub Pages (`/stepialgo/`).
6. **Tailwind CSS Only:** Use Tailwind CSS utility classes exclusively for all styling and dark/light themes (`dark:` variant). Do not create separate custom `.css` files per component.

---

## 3. Algorithm Scope (All Implemented in Python 3)

### A. Core Lecture Algorithms (Milestone 1 — Must Have)
* **Sorting:** Bubble Sort, Insertion Sort, Merge Sort, Selection Sort
* **Searching:** Linear Search, Binary Search, Exponential Search
* **Graph / Pathfinding:** Breadth-First Search (BFS), Depth-First Search (DFS), Dijkstra's Algorithm
* **Backtracking:** N-Queens Problem ($N = 4$ to $8$)

### B. Extended Algorithms (Milestone 2 — Must Have)
* **Sorting (Standard):** Quick Sort, Counting Sort, Tim Sort
* **Pathfinding:** A\* Search (Manhattan / Euclidean heuristics)

### C. Esoteric & Meme Sorting Lab (Milestone 3 — Fun Tab)
* **Bogo Sort:** Randomly shuffles until sorted (hard-capped at $N \le 7$ with a safety limit of $5{,}000$ steps).
* **Stalin Sort:** Single $O(n)$ pass that eliminates any element smaller than the current running maximum.
* **Communism Sort:** Calculates the array mean and equalizes every element step-by-step so all bars share the exact same value.
* **Capitalism Sort:** Iteratively transfers value from the bottom $80\%$ of elements to the top $20\%$ until wealth concentration peaks.

### Out of Scope
* Backend HTTP servers (FastAPI/Flask), databases, or user authentication
* Multi-language (Arabic/English) UI toggle (English-only for v1)
* Hover tooltips or extra color-legend clutter (keep the canvas clean and minimal)

---

## 4. Core Features

1. **4 Interactive Visualizers:**
   * **Bars View (Sorting & Esoteric):** Animated bars with color-coded semantic states (`compare`, `swap`, `active`, `sorted`) plus an auxiliary array row for Merge and Counting Sort.
   * **Cells View (Searching):** Indexed array blocks highlighting active probe, eliminated bounds, and search window (`low..high` for Binary and Exponential Search).
   * **Dual Graph View (Grid + Node-Edge Toggle):**
     * *2D Grid Mode:* Click and drag to draw walls, place weighted terrain ($w > 1$), drag start/end nodes, or generate 1-click **Recursive Division Mazes** and **Weighted Terrain** presets.
     * *Node-Edge Network Mode:* Click to add vertices, connect weighted directed/undirected edges, drag nodes, or load lecture graph presets.
   * **Chessboard View (N-Queens):** $N \times N$ board showing placed queens, active candidate square, threatened rows/columns/diagonals, and backtracking removals.
2. **In-Browser Python Engine + Live Python Source Inspector:**
   * Executes real `.py` files in a background Web Worker via Pyodide so heavy runs (e.g., Bogo Sort or $N=8$ N-Queens) never freeze the UI.
   * **Live Code & Pseudocode Panel:** Displays the actual fetched `.py` source code with the active executing line highlighted (`pseudoLine`), plus a quick toggle to view simplified lecture pseudocode.
3. **Web Audio API Sound Synthesizer ("Sound of Sorting"):**
   * Maps active array values or graph node distances (`toneValue` in $[0, 1]$) to clean oscillator frequencies ($200\text{ Hz}$ to $900\text{ Hz}$) on each step, with a quick **Mute / Unmute** toggle in the playback bar.
4. **Smart Input Cases & Clear Controls:**
   * **Case Presets (`Random`, `Best Case`, `Worst Case`):** Dynamically generates the true best or worst input for whichever algorithm is selected.
   * **Custom Input & Clear Button:** Comma-separated custom input parser, array size slider, and a **Clear** button to instantly wipe grid walls/weights, reset custom arrays, or clear the N-Queens board.
5. **Universal Playback Controls & Keyboard Shortcuts:**
   * Play, Pause, Step Forward, Step Backward, Timeline Scrubber, Speed Slider ($0.25\times$ to $4\times$), and Reset.
   * Keyboard shortcuts: `Space` (Play/Pause) and `ArrowLeft` / `ArrowRight` (Step Back / Forward).
6. **Race Mode (Order of Growth Comparator):**
   * Run any two Python algorithms from the same category side by side on the exact same cloned input (e.g., *Insertion Sort vs. Merge Sort*, *Dijkstra vs. A\**, or *Bubble vs. Stalin Sort*) with live step and comparison counters.

---

## 5. Technical Architecture

### Tech Stack
* **Algorithm Language:** **Python 3** (standard library only, tested natively with `pytest`)
* **Python Runtime in Browser:** **Pyodide** running inside a dedicated Web Worker (`src/core/pyWorker.ts`)
* **Frontend Framework:** Vite + React + TypeScript (`strict: true`)
* **Styling:** **Tailwind CSS** (class-based dark mode defaulting to dark theme, plus clean light mode)
* **Audio:** Native browser `AudioContext` (zero external audio dependencies)
* **Testing:** `pytest` for all Python algorithms + `vitest` for TypeScript playback and graph adapters
* **Hosting & CI:** **GitHub Pages** (`https://<username>.github.io/stepialgo/`) configured in Milestone 4 after local verification

### Day-1 Frozen Data Contract (TypeScript & Python)

**TypeScript (`src/core/types.ts`):**
```ts
export type AlgorithmCategory = 'sorting' | 'searching' | 'graph' | 'backtracking' | 'esoteric';

export type InputCaseType = 'random' | 'best' | 'worst';

export type HighlightRole =
  | 'active'     // current element, node, or queen candidate
  | 'compare'    // elements being compared
  | 'swap'       // elements swapped, overwritten, or eliminated
  | 'range'      // active search window [low, high]
  | 'visited'    // explored graph nodes / threatened board cells
  | 'frontier'   // queue / stack / priority queue frontier
  | 'path'       // final shortest path or valid N-Queens placement
  | 'sorted';    // element locked in final position

export interface Counters {
  comparisons: number;
  writes: number;
  visited: number;
}

export interface Step<State> {
  state: State;                                         // deep-cloned snapshot
  highlights: Partial<Record<HighlightRole, number[]>>; // flat indices (row * cols + col for 2D)
  counters: Counters;
  note: string;                                         // human-readable explanation of step
  pseudoLine?: number;                                  // 1-based line number in the .py source file
  toneValue?: number;                                   // normalized 0..1 pitch value for Web Audio
}

export interface SortState {
  array: number[];
  auxiliary?: number[];                                 // optional second row (Merge / Counting Sort)
}
```

**Python Step Dictionary Schema (`public/python/**/*.py`):**
Every `.py` file must define `def run(input_data) -> list[dict]:` where each returned dictionary matches:
```python
{
    "state": ...,          # list[int] for search, dict for graph/queens,
                           # {"array": [...], "auxiliary": [...]?} for sort
    "highlights": {...},   # dict[str, list[int]] using HighlightRole keys
    "counters": {
        "comparisons": int,
        "writes": int,
        "visited": int,
    },
    "note": str,           # plain-English step description
    "pseudoLine": int,     # 1-based line number in this .py file
    "toneValue": float | None,  # 0.0 to 1.0 (or None)
}
```

### Pyodide Web Worker Bridge (`src/core/pyWorker.ts` & `src/core/pyRunner.ts`)
To prevent memory leaks from Pyodide `PyProxy` objects and keep the UI responsive at 60 FPS:
1. `pyWorker.ts` loads Pyodide once from CDN (`https://cdn.jsdelivr.net/pyodide/v0.27.0/full/pyodide.js`) and posts `{ type: 'READY' }`.
2. When `runPythonAlgorithm(pyPath, input)` is called, the worker fetches the `.py` source text, injects `input_json = json.dumps(input)`, executes `json.dumps(run(json.loads(input_json)))` inside Python, and posts back a pure JSON string (`{ type: 'RESULT', stepsJson, sourceCode }`).
3. `pyRunner.ts` parses `stepsJson` into `Step<State>[]` and caches fetched `.py` source strings so switching steps or re-running is instantaneous.

### Unified Graph Model (Powers Both Grid & Node-Edge Views)
* **Grid Mode** compiles the 2D grid (`rows * cols`) into nodes with `(x: col, y: row)` coordinates and weighted edges to valid neighbors.
* **Node-Edge Mode** passes user-created vertices `(x, y)` and weighted edges directly into the same `GraphInput` dictionary passed to Python.
* Both renderers (`GridView.tsx` and `NetworkView.tsx`) read the exact same `Step<GraphState>` snapshots.

---

## 6. Folder Structure

```text
stepialgo/
├── .github/
│   └── workflows/
│       └── deploy.yml           # Added in Milestone 4 to deploy dist/ to GitHub Pages
├── public/
│   └── python/                  # Pure Python 3 algorithm implementations (bundled into dist/)
│       ├── sorting/             # bubble_sort.py, insertion_sort.py, merge_sort.py, selection_sort.py, quick_sort.py, counting_sort.py, tim_sort.py
│       ├── esoteric/            # bogo_sort.py, stalin_sort.py, communism_sort.py, capitalism_sort.py
│       ├── searching/           # linear_search.py, binary_search.py, exponential_search.py
│       ├── graph/               # bfs.py, dfs.py, dijkstra.py, astar.py
│       └── backtracking/        # n_queens.py
├── tests_py/                    # pytest unit & contract suites for all Python algorithms
│   ├── test_contract.py
│   ├── test_sorting.py
│   ├── test_searching.py
│   ├── test_graph.py
│   ├── test_n_queens.py
│   └── test_esoteric.py
├── src/
│   ├── core/
│   │   ├── types.ts             # Frozen Step, Counters, Graph, Queens & Algorithm contracts
│   │   ├── clone.ts             # structuredClone helpers for UI inputs
│   │   ├── pyWorker.ts          # Web Worker running Pyodide WASM + JSON bridge
│   │   ├── pyRunner.ts          # Promise wrapper, Python source cache & runtime status hook
│   │   ├── sound.ts             # Web Audio API oscillator helper + mute state
│   │   └── useStepPlayer.ts     # Playback hook (play, pause, step, back, keyboard shortcuts)
│   ├── utils/
│   │   ├── gridToGraphAdapter.ts # Compiles 2D grid cells into GraphInput JSON for Python
│   │   └── mazeGen.ts           # Recursive Division maze & weighted terrain generators
│   ├── data/
│   │   └── registry.ts          # Central metadata (pyPath, Big-O, pseudocode, best/worst case generators)
│   ├── renderers/
│   │   ├── BarsView.tsx         # Sorting & Esoteric visualizer
│   │   ├── CellsView.tsx        # Searching visualizer
│   │   ├── GridView.tsx         # 2D Grid pathfinding visualizer
│   │   ├── NetworkView.tsx      # SVG Node-Edge graph visualizer
│   │   └── BoardView.tsx        # N-Queens chessboard visualizer
│   ├── components/
│   │   ├── Navbar.tsx           # Brand, Visualizer/Race tabs, Python runtime badge, Dark/Light toggle
│   │   ├── AlgorithmPicker.tsx
│   │   ├── PlaybackBar.tsx      # Includes Mute toggle & keyboard shortcut bindings
│   │   ├── InputControls.tsx    # Random / Best / Worst case buttons, custom input, Clear button
│   │   ├── ComplexityPanel.tsx
│   │   └── PseudocodePanel.tsx  # Displays live .py source code with active line highlight + pseudocode toggle
│   ├── pages/
│   │   ├── VisualizerPage.tsx   # Single-algorithm interactive workspace
│   │   └── RacePage.tsx         # Side-by-side Race Mode (Order of Growth demo)
│   └── tests/                   # Vitest suites for TS core & adapters
├── vite.config.ts               # Configured with Tailwind CSS & base: '/stepialgo/'
├── AGENTS.md                    # Agent instructions, coding conventions, and workflow rules
├── DESIGN.md                    # UI/UX system, Tailwind color tokens, and layout specs
├── Plan.md                      # Architecture and technical specification
└── README.md                    # Project setup, live link, and contribution guide
```