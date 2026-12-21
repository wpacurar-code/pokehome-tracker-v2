import { nextTick, readonly, ref } from 'vue'
import { regions, type Region } from '../data/dex'
import { national, useView } from './useView'

const ringDuration = 4000

const { view, openView } = useView()

const located = ref<string>()
let ringTimer: number | undefined

const holds = (region: Region, id: string) =>
  region.boxes.some((box) => box.entries.some((entry) => entry.id === id))

/** Brings an entry into view, focuses it and rings it for a moment. */
async function locate(id: string) {
  const region = regions.find((region) => holds(region, id))
  if (!region) throw new Error(`No region holds ${id}`)

  const changesView = view.value !== national && view.value !== region.id
  if (changesView) openView(region.id)

  clearTimeout(ringTimer)
  located.value = undefined
  await nextTick()

  const slot = document.querySelector<HTMLElement>(`[data-id="${id}"]`)
  if (!slot) throw new Error(`${id} is not on the page`)

  const isInstant = changesView || matchMedia('(prefers-reduced-motion: reduce)').matches
  slot.focus({ preventScroll: true })
  slot.scrollIntoView({ block: 'center', behavior: isInstant ? 'instant' : 'smooth' })

  located.value = id
  ringTimer = window.setTimeout(() => (located.value = undefined), ringDuration)
}

export function useLocate() {
  return { located: readonly(located), locate }
}
