import { useSyncExternalStore } from 'react'
import type { WorkerRequest, WorkerResponse } from './pyWorker'
import type { Step } from './types'

export type PyodideStatus = 'loading' | 'ready' | 'error'

interface PendingRequest {
  resolve: (result: { steps: Step<unknown>[]; sourceCode: string }) => void
  reject: (reason?: unknown) => void
}

const pending = new Map<string, PendingRequest>()
const statusListeners = new Set<() => void>()
let worker: Worker | null = null
let status: PyodideStatus = 'loading'
let requestCounter = 0

function setStatus(nextStatus: PyodideStatus): void {
  if (status === nextStatus) return
  status = nextStatus
  for (const listener of statusListeners) listener()
}

function handleMessage(event: MessageEvent<WorkerResponse>): void {
  const message = event.data

  if (message.type === 'READY') {
    setStatus('ready')
    return
  }

  if (message.type === 'ERROR') {
    if (!message.requestId) {
      setStatus('error')
      return
    }
    const request = pending.get(message.requestId)
    if (!request) return
    pending.delete(message.requestId)
    request.reject(new Error(message.error))
    return
  }

  const request = pending.get(message.requestId)
  if (!request) return
  pending.delete(message.requestId)

  try {
    const parsed: unknown = JSON.parse(message.stepsJson)
    if (!Array.isArray(parsed)) {
      throw new Error('Python result must be a JSON array')
    }
    request.resolve({
      steps: parsed as Step<unknown>[],
      sourceCode: message.sourceCode,
    })
  } catch (error) {
    request.reject(error)
  }
}

function ensureWorker(): Worker | null {
  if (worker) return worker

  try {
    worker = new Worker(new URL('./pyWorker.ts', import.meta.url), {
      type: 'module',
    })
  } catch {
    setStatus('error')
    return null
  }

  worker.onmessage = handleMessage
  worker.onerror = (event) => {
    setStatus('error')
    const error = new Error(event.message || 'Pyodide worker crashed')
    for (const request of pending.values()) request.reject(error)
    pending.clear()
  }

  return worker
}

export async function runPythonAlgorithm<Input, State>(
  pyRelPath: string,
  input: Input,
): Promise<{ steps: Step<State>[]; sourceCode: string }> {
  const activeWorker = ensureWorker()
  if (!activeWorker) throw new Error('Unable to start the Pyodide worker')

  const requestId = String(++requestCounter)
  const pyUrl = `${import.meta.env.BASE_URL}${pyRelPath}`
  const inputJson = JSON.stringify(input) ?? 'null'

  return new Promise<{ steps: Step<State>[]; sourceCode: string }>(
    (resolve, reject) => {
      pending.set(requestId, {
        resolve: (result) =>
          resolve({
            steps: result.steps as Step<State>[],
            sourceCode: result.sourceCode,
          }),
        reject,
      })
      const message: WorkerRequest = {
        type: 'RUN',
        requestId,
        pyUrl,
        inputJson,
      }
      activeWorker.postMessage(message)
    },
  )
}

function subscribeToStatus(listener: () => void): () => void {
  statusListeners.add(listener)
  ensureWorker()
  return () => {
    statusListeners.delete(listener)
  }
}

export function usePyodideStatus(): PyodideStatus {
  return useSyncExternalStore(subscribeToStatus, () => status)
}
