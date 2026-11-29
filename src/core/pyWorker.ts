export interface RunRequest {
  type: 'RUN'
  requestId: string
  pyUrl: string
  inputJson: string
}

export interface ReadyResponse {
  type: 'READY'
}

export interface ResultResponse {
  type: 'RESULT'
  requestId: string
  stepsJson: string
  sourceCode: string
}

export interface ErrorResponse {
  type: 'ERROR'
  requestId: string
  error: string
}

export type WorkerRequest = RunRequest
export type WorkerResponse = ReadyResponse | ResultResponse | ErrorResponse

const PYODIDE_BASE = 'https://cdn.jsdelivr.net/pyodide/v0.27.0/full/'

interface WorkerScope {
  postMessage: (message: WorkerResponse) => void
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null
}

const workerScope = self as unknown as WorkerScope

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

const pyodidePromise = (async () => {
  const pyodideModule = await import(/* @vite-ignore */ `${PYODIDE_BASE}pyodide.mjs`)
  return pyodideModule.loadPyodide({ indexURL: PYODIDE_BASE })
})()

pyodidePromise.then(
  () => workerScope.postMessage({ type: 'READY' }),
  (error: unknown) =>
    workerScope.postMessage({
      type: 'ERROR',
      requestId: '',
      error: errorMessage(error),
    }),
)

let queue: Promise<void> = Promise.resolve()

async function executeRun(request: RunRequest): Promise<void> {
  const pyodide = await pyodidePromise
  const response = await fetch(request.pyUrl)
  if (!response.ok) {
    throw new Error(
      `Failed to fetch ${request.pyUrl}: ${response.status} ${response.statusText}`,
    )
  }
  const sourceCode = await response.text()
  pyodide.globals.set('__stepialgo_input_json', request.inputJson)
  const stepsJson = await pyodide.runPythonAsync(
    `${sourceCode}\n\nimport json\njson.dumps(run(json.loads(__stepialgo_input_json)))`,
  )
  if (typeof stepsJson !== 'string') {
    throw new Error('Python run() did not return JSON text')
  }
  workerScope.postMessage({
    type: 'RESULT',
    requestId: request.requestId,
    stepsJson,
    sourceCode,
  })
}

workerScope.onmessage = (event) => {
  const request = event.data
  if (request.type !== 'RUN') return
  queue = queue.then(async () => {
    try {
      await executeRun(request)
    } catch (error) {
      workerScope.postMessage({
        type: 'ERROR',
        requestId: request.requestId,
        error: errorMessage(error),
      })
    }
  })
}
