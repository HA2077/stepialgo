export function cloneState<T>(value: T): T {
  return structuredClone(value)
}
