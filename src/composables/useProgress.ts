import { reactive, readonly, ref } from 'vue'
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
    for (const id of latest) registered.add(id)

    if (unsaved.size > 0) writeProgress(latest)
    unsaved.clear()
    saveFailed.value = false
  } catch (error) {
    console.warn('Progress is not being saved.', error)
    saveFailed.value = true
  }
}

function toggle(id: string) {
  const isRegistered = !registered.has(id)
  set(registered, id, isRegistered)
  unsaved.set(id, isRegistered)
  sync()
}

sync()
onProgressChange(sync)

export function useProgress() {
  return { registered: readonly(registered), saveFailed: readonly(saveFailed), toggle }
}
