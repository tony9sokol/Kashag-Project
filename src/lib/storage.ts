export function readStoredValue(key: string): unknown {
  try {
    const storedText = window.localStorage.getItem(key)
    return storedText === null ? null : JSON.parse(storedText)
  } catch {
    return null
  }
}

export function writeStoredValue(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    return
  }
}
