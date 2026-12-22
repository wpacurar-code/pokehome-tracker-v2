import { reactive, readonly, ref } from 'vue'
import { knownIds } from '../data/dex'
import { onProgressChange, readProgress, writeProgress } from '../lib/storage'

const registered = reactive(new Set<string>())
const saveFailed = ref(false)
const unsaved = new Map<string, boolean>()

function set(ids: Set<string>, id: string, isRegistered: boolean) {
  if (isRegistered) ids.add(id)
  else ids.delete(id)
}

/** Applies only this tab's own edits to what is stored, so open tabs never overwrite each other. */
function sync() {
  try {
    const latest = readProgress()
    unsaved.forEach((isRegistered, id) => set(latest, id, isRegistered))

    for (const id of registered) if (!latest.has(id)) registered.delete(id)
    for (const id of latest) if (knownIds.has(id)) registered.add(id)

    if (unsaved.size > 0) writeProgress(latest)
    unsaved.clear()
    saveFailed.value = false
  } catch {
    saveFailed.value = true
  }
}

function setAll(ids: string[], isRegistered: boolean) {
  for (const id of ids) {
    set(registered, id, isRegistered)
    unsaved.set(id, isRegistered)
  }
  sync()
}

function toggle(id: string) {
  setAll([id], !registered.has(id))
}

sync()
onProgressChange(sync)

export function useProgress() {
  return { registered: readonly(registered), saveFailed: readonly(saveFailed), setAll, toggle }
}
