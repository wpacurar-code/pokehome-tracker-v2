import { knownIds } from '../data/dex'

const key = 'pokehome-tracker-v2:progress'
const unreadableKey = 'pokehome-tracker-v2:unreadable'
const version = 1

function parse(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    return undefined
  }
}

const hasVersion = (data: unknown): data is { version: unknown } =>
  typeof data === 'object' && data !== null && 'version' in data

/** Throws when the browser blocks storage or a newer version of the app wrote the data. */
export function readProgress(): Set<string> {
  const raw = localStorage.getItem(key)
  if (raw === null) return new Set()

  const data = parse(raw)
  if (hasVersion(data)) {
    if (typeof data.version === 'number' && data.version > version) {
      throw new Error(`Progress was saved by a newer version (${data.version})`)
    }
    if (data.version === version && 'registered' in data && Array.isArray(data.registered)) {
      return new Set(data.registered.filter((id) => typeof id === 'string'))
    }
  }

  localStorage.setItem(unreadableKey, raw)
  return new Set()
}

/**
 * Writes in dex order. IDs added by a newer deploy come last, so an old tab never erases them.
 * Throws when the browser refuses to save.
 */
export function writeProgress(progress: ReadonlySet<string>) {
  const known = [...knownIds].filter((id) => progress.has(id))
  const unknown = [...progress].filter((id) => !knownIds.has(id))
  const registered = [...known, ...unknown]
  localStorage.setItem(key, JSON.stringify({ version, registered }))
}

/** Calls back when another tab saves or clears the progress. */
export function onProgressChange(callback: () => void) {
  window.addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) callback()
  })
}
