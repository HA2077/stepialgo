import type {
  AlgorithmCategory,
  GraphInput,
  InputCaseType,
} from '../core/types'

export interface SearchInput {
  array: number[]
  target: number
}

export interface QueensInput {
  n: number
}

export interface AlgorithmMeta<Input> {
  id: string
  name: string
  category: AlgorithmCategory
  pyPath: string
  timeComplexity: { best: string; average: string; worst: string }
  spaceComplexity: string
  lectureNote: string
  pseudocode: string[]
  generateInput: (caseType: InputCaseType, size: number) => Input
}

function safeSize(size: number): number {
  if (!Number.isFinite(size)) return 0
  return Math.max(0, Math.trunc(size))
}

function sortedValues(size: number): number[] {
  return Array.from({ length: safeSize(size) }, (_, index) => index + 1)
}

function reversedValues(size: number): number[] {
  return sortedValues(size).reverse()
}

function shuffledValues(size: number): number[] {
  const values = sortedValues(size)

  for (let index = values.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    const value = values[index]
    values[index] = values[swapIndex]
    values[swapIndex] = value
  }

  return values
}

function makeSortInput(caseType: InputCaseType, size: number): number[] {
  if (caseType === 'best') return sortedValues(size)
  if (caseType === 'worst') return reversedValues(size)
  return shuffledValues(size)
}

function makeQuickSortInput(caseType: InputCaseType, size: number): number[] {
  if (caseType === 'worst') return sortedValues(size)
  return shuffledValues(size)
}

function makeSearchInput(
  caseType: InputCaseType,
  size: number,
  bestTarget: (array: number[]) => number,
  requiresSorted: boolean,
): SearchInput {
  const array =
    requiresSorted || caseType !== 'random'
      ? sortedValues(size)
      : shuffledValues(size)

  if (array.length === 0) return { array, target: 0 }
  if (caseType === 'best') return { array, target: bestTarget(array) }
  if (caseType === 'worst') {
    return { array, target: array[array.length - 1] + 1 }
  }

  return {
    array,
    target: array[Math.floor(Math.random() * array.length)],
  }
}

function makeGraphInput(caseType: InputCaseType, size: number): GraphInput {
  const nodeCount = Math.max(2, safeSize(size))
  const end = nodeCount - 1
  const nodes = Array.from({ length: nodeCount }, (_, id) => ({
    id,
    x: id,
    y: 0,
  }))

  if (caseType === 'best') {
    return {
      nodes,
      edges: [{ from: 0, to: end, weight: 1 }],
      start: 0,
      end,
      directed: false,
    }
  }

  const edges = Array.from({ length: nodeCount - 1 }, (_, from) => ({
    from,
    to: from + 1,
    weight: (from % 3) + 1,
  }))

  if (caseType === 'random') {
    for (let node = 0; node < end - 1; node += 1) {
      if (Math.random() < 0.35) {
        edges.push({
          from: node,
          to: node + 2,
          weight: 1 + Math.floor(Math.random() * 5),
        })
      }
    }
  }

  return { nodes, edges, start: 0, end, directed: false }
}

function makeQueensInput(
  _caseType: InputCaseType,
  size: number,
): QueensInput {
  return { n: Math.min(8, Math.max(4, safeSize(size))) }
}

function makeCommunismInput(
  caseType: InputCaseType,
  size: number,
): number[] {
  if (caseType === 'best') {
    const length = safeSize(size)
    return Array.from({ length }, () => length)
  }
  if (caseType === 'worst') return reversedValues(size)
  return shuffledValues(size)
}

function makeCapitalismInput(
  caseType: InputCaseType,
  size: number,
): number[] {
  const length = safeSize(size)
  if (length === 0) return []
  if (caseType === 'best') return Array.from({ length }, () => length)
  if (caseType === 'worst') {
    return [length * 2, ...Array.from({ length: length - 1 }, () => 1)]
  }
  return shuffledValues(size)
}

export const ALGORITHMS: AlgorithmMeta<unknown>[] = [
  {
    id: 'bubble-sort',
    name: 'Bubble Sort',
    category: 'sorting',
    pyPath: 'python/sorting/bubble_sort.py',
    timeComplexity: { best: 'O(n)', average: 'O(n²)', worst: 'O(n²)' },
    spaceComplexity: 'O(1)',
    lectureNote:
      'Repeatedly swaps adjacent out-of-order elements; large values bubble to the end.',
    pseudocode: [
      'for end from n - 1 down to 1:',
      '  for i from 0 to end - 1:',
      '    if a[i] > a[i + 1]:',
      '      swap a[i], a[i + 1]',
      'return a',
    ],
    generateInput: makeSortInput,
  },
  {
    id: 'insertion-sort',
    name: 'Insertion Sort',
    category: 'sorting',
    pyPath: 'python/sorting/insertion_sort.py',
    timeComplexity: { best: 'O(n)', average: 'O(n²)', worst: 'O(n²)' },
    spaceComplexity: 'O(1)',
    lectureNote:
      'Builds a sorted prefix by inserting each new value into its correct place.',
    pseudocode: [
      'for i from 1 to n - 1:',
      '  key = a[i]',
      '  j = i - 1',
      '  while j >= 0 and a[j] > key:',
      '    a[j + 1] = a[j]',
      '    j = j - 1',
      '  a[j + 1] = key',
    ],
    generateInput: makeSortInput,
  },
  {
    id: 'merge-sort',
    name: 'Merge Sort',
    category: 'sorting',
    pyPath: 'python/sorting/merge_sort.py',
    timeComplexity: {
      best: 'O(n log n)',
      average: 'O(n log n)',
      worst: 'O(n log n)',
    },
    spaceComplexity: 'O(n)',
    lectureNote: 'Recursively splits the array and merges sorted halves.',
    pseudocode: [
      'if length <= 1: return a',
      'mid = length / 2',
      'left = merge_sort(a[0..mid])',
      'right = merge_sort(a[mid..])',
      'return merge(left, right)',
    ],
    generateInput: makeSortInput,
  },
  {
    id: 'selection-sort',
    name: 'Selection Sort',
    category: 'sorting',
    pyPath: 'python/sorting/selection_sort.py',
    timeComplexity: { best: 'O(n²)', average: 'O(n²)', worst: 'O(n²)' },
    spaceComplexity: 'O(1)',
    lectureNote:
      'Selects the smallest remaining element and moves it into the next sorted slot.',
    pseudocode: [
      'for i from 0 to n - 1:',
      '  min_index = i',
      '  for j from i + 1 to n - 1:',
      '    if a[j] < a[min_index]: min_index = j',
      '  swap a[i], a[min_index]',
    ],
    generateInput: makeSortInput,
  },
  {
    id: 'quick-sort',
    name: 'Quick Sort',
    category: 'sorting',
    pyPath: 'python/sorting/quick_sort.py',
    timeComplexity: {
      best: 'O(n log n)',
      average: 'O(n log n)',
      worst: 'O(n²)',
    },
    spaceComplexity: 'O(log n) average; O(n) worst',
    lectureNote:
      'Partitions around a pivot, then recursively sorts the two partitions.',
    pseudocode: [
      'if length <= 1: return a',
      'pivot = choose_pivot(a)',
      'left, right = partition(a, pivot)',
      'return quick_sort(left) + [pivot] + quick_sort(right)',
    ],
    generateInput: makeQuickSortInput,
  },
  {
    id: 'counting-sort',
    name: 'Counting Sort',
    category: 'sorting',
    pyPath: 'python/sorting/counting_sort.py',
    timeComplexity: {
      best: 'O(n + k)',
      average: 'O(n + k)',
      worst: 'O(n + k)',
    },
    spaceComplexity: 'O(k)',
    lectureNote:
      'Counts occurrences of each value, then rebuilds the array in order.',
    pseudocode: [
      'counts = array of zeros up to max(a)',
      'for value in a: counts[value] += 1',
      'for value in 0..max(a):',
      '  append value counts[value] times',
      'return result',
    ],
    generateInput: makeSortInput,
  },
  {
    id: 'tim-sort',
    name: 'Tim Sort',
    category: 'sorting',
    pyPath: 'python/sorting/tim_sort.py',
    timeComplexity: {
      best: 'O(n)',
      average: 'O(n log n)',
      worst: 'O(n log n)',
    },
    spaceComplexity: 'O(n)',
    lectureNote:
      'Combines insertion-sort runs with merge steps to exploit existing order.',
    pseudocode: [
      'split a into small runs',
      'sort each run with insertion sort',
      'repeatedly merge adjacent runs',
      'return a',
    ],
    generateInput: makeSortInput,
  },
  {
    id: 'linear-search',
    name: 'Linear Search',
    category: 'searching',
    pyPath: 'python/searching/linear_search.py',
    timeComplexity: { best: 'O(1)', average: 'O(n)', worst: 'O(n)' },
    spaceComplexity: 'O(1)',
    lectureNote:
      'Checks each element in order until the target is found.',
    pseudocode: [
      'for i from 0 to n - 1:',
      '  if a[i] == target: return i',
      'return -1',
    ],
    generateInput: (caseType, size) =>
      makeSearchInput(caseType, size, (array) => array[0], false),
  },
  {
    id: 'binary-search',
    name: 'Binary Search',
    category: 'searching',
    pyPath: 'python/searching/binary_search.py',
    timeComplexity: {
      best: 'O(1)',
      average: 'O(log n)',
      worst: 'O(log n)',
    },
    spaceComplexity: 'O(1)',
    lectureNote: 'Repeatedly halves a sorted search window.',
    pseudocode: [
      'low = 0; high = n - 1',
      'while low <= high:',
      '  mid = (low + high) / 2',
      '  if a[mid] == target: return mid',
      '  if a[mid] < target: low = mid + 1',
      '  else: high = mid - 1',
      'return -1',
    ],
    generateInput: (caseType, size) =>
      makeSearchInput(
        caseType,
        size,
        (array) => array[Math.floor(array.length / 2)],
        true,
      ),
  },
  {
    id: 'exponential-search',
    name: 'Exponential Search',
    category: 'searching',
    pyPath: 'python/searching/exponential_search.py',
    timeComplexity: {
      best: 'O(1)',
      average: 'O(log n)',
      worst: 'O(log n)',
    },
    spaceComplexity: 'O(1)',
    lectureNote:
      'Finds a range by doubling the bound, then binary-searches inside it.',
    pseudocode: [
      'if a[0] == target: return 0',
      'bound = 1',
      'while bound < n and a[bound] < target: bound *= 2',
      'binary search a[bound / 2..min(bound, n - 1)]',
    ],
    generateInput: (caseType, size) =>
      makeSearchInput(caseType, size, (array) => array[0], true),
  },
  {
    id: 'bfs',
    name: 'Breadth-First Search',
    category: 'graph',
    pyPath: 'python/graph/bfs.py',
    timeComplexity: {
      best: 'O(V + E)',
      average: 'O(V + E)',
      worst: 'O(V + E)',
    },
    spaceComplexity: 'O(V)',
    lectureNote: 'Explores the graph level by level using a queue.',
    pseudocode: [
      'queue = [start]; visited = {start}',
      'while queue not empty:',
      '  node = queue.pop_front()',
      '  for neighbor in graph[node]:',
      '    if neighbor not visited:',
      '      visited.add(neighbor); queue.push_back(neighbor)',
    ],
    generateInput: makeGraphInput,
  },
  {
    id: 'dfs',
    name: 'Depth-First Search',
    category: 'graph',
    pyPath: 'python/graph/dfs.py',
    timeComplexity: {
      best: 'O(V + E)',
      average: 'O(V + E)',
      worst: 'O(V + E)',
    },
    spaceComplexity: 'O(V)',
    lectureNote: 'Explores as deep as possible before backtracking.',
    pseudocode: [
      'stack = [start]; visited = set()',
      'while stack not empty:',
      '  node = stack.pop()',
      '  if node in visited: continue',
      '  visited.add(node)',
      '  push unvisited neighbors',
    ],
    generateInput: makeGraphInput,
  },
  {
    id: 'dijkstra',
    name: "Dijkstra's Algorithm",
    category: 'graph',
    pyPath: 'python/graph/dijkstra.py',
    timeComplexity: {
      best: 'O((V + E) log V)',
      average: 'O((V + E) log V)',
      worst: 'O((V + E) log V)',
    },
    spaceComplexity: 'O(V + E)',
    lectureNote:
      'Grows the shortest-path tree using a min-priority queue.',
    pseudocode: [
      'dist[start] = 0',
      'heap = [(0, start)]',
      'while heap not empty:',
      '  d, node = heappop(heap)',
      '  for neighbor, weight in graph[node]:',
      '    if d + weight < dist[neighbor]:',
      '      dist[neighbor] = d + weight',
      '      heappush(heap, (dist[neighbor], neighbor))',
    ],
    generateInput: makeGraphInput,
  },
  {
    id: 'astar',
    name: 'A* Search',
    category: 'graph',
    pyPath: 'python/graph/astar.py',
    timeComplexity: {
      best: 'O(E)',
      average: 'O(E log V)',
      worst: 'O(E log V)',
    },
    spaceComplexity: 'O(V)',
    lectureNote:
      "Dijkstra's algorithm guided by a heuristic estimate toward the goal.",
    pseudocode: [
      'open = priority queue containing start',
      'g[start] = 0; f[start] = heuristic(start, end)',
      'while open not empty:',
      '  node = open.pop_min()',
      '  if node == end: return path',
      '  for neighbor, weight in graph[node]:',
      '    update g and f; push neighbor',
    ],
    generateInput: makeGraphInput,
  },
  {
    id: 'n-queens',
    name: 'N-Queens',
    category: 'backtracking',
    pyPath: 'python/backtracking/n_queens.py',
    timeComplexity: { best: 'O(n)', average: 'O(n!)', worst: 'O(n!)' },
    spaceComplexity: 'O(n)',
    lectureNote:
      'Places queens row by row, backtracking whenever a column or diagonal conflicts.',
    pseudocode: [
      'place queens from row 0 to n - 1',
      'for each column in row:',
      '  if column and diagonals are safe:',
      '    place queen; recurse to next row',
      '    remove queen if the branch fails',
    ],
    generateInput: makeQueensInput,
  },
  {
    id: 'bogo-sort',
    name: 'Bogo Sort',
    category: 'esoteric',
    pyPath: 'python/esoteric/bogo_sort.py',
    timeComplexity: {
      best: 'O(n)',
      average: 'O(n · n!)',
      worst: 'Unbounded (capped at 5,000 steps)',
    },
    spaceComplexity: 'O(1)',
    lectureNote: 'Shuffles randomly until the array happens to be sorted.',
    pseudocode: ['while a is not sorted:', '  shuffle(a)', 'return a'],
    generateInput: makeSortInput,
  },
  {
    id: 'stalin-sort',
    name: 'Stalin Sort',
    category: 'esoteric',
    pyPath: 'python/esoteric/stalin_sort.py',
    timeComplexity: { best: 'O(n)', average: 'O(n)', worst: 'O(n)' },
    spaceComplexity: 'O(n)',
    lectureNote:
      'Keeps a running maximum and removes any element that fails to reach it.',
    pseudocode: [
      'result = []',
      'current_max = -infinity',
      'for value in a:',
      '  if value >= current_max:',
      '    current_max = value',
      '    result.append(value)',
      'return result',
    ],
    generateInput: makeSortInput,
  },
  {
    id: 'communism-sort',
    name: 'Communism Sort',
    category: 'esoteric',
    pyPath: 'python/esoteric/communism_sort.py',
    timeComplexity: { best: 'O(n)', average: 'O(n)', worst: 'O(n)' },
    spaceComplexity: 'O(1)',
    lectureNote:
      'Computes the mean and equalizes every element step by step.',
    pseudocode: [
      'mean = sum(a) / n',
      'for i from 0 to n - 1:',
      '  move a[i] toward mean',
      'return a',
    ],
    generateInput: makeCommunismInput,
  },
  {
    id: 'capitalism-sort',
    name: 'Capitalism Sort',
    category: 'esoteric',
    pyPath: 'python/esoteric/capitalism_sort.py',
    timeComplexity: { best: 'O(n)', average: 'O(n²)', worst: 'O(n²)' },
    spaceComplexity: 'O(1)',
    lectureNote:
      'Repeatedly transfers value from the bottom 80% toward the top 20%.',
    pseudocode: [
      'while wealth can still be concentrated:',
      '  sort or bucket values by wealth',
      '  move value from lower group to upper group',
      'return a',
    ],
    generateInput: makeCapitalismInput,
  },
]

export function getAlgorithmsByCategory(
  category: AlgorithmCategory,
): AlgorithmMeta<unknown>[] {
  return ALGORITHMS.filter((algorithm) => algorithm.category === category)
}

export function getAlgorithmById(
  id: string,
): AlgorithmMeta<unknown> | undefined {
  return ALGORITHMS.find((algorithm) => algorithm.id === id)
}
