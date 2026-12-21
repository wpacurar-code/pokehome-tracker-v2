import { nextTick, readonly, ref } from 'vue'
import { regions, type Region } from '../data/dex'
import { national, useView } from './useView'

const ringDuration = 4000

const { view, openView } = useView()

const located = ref<string>()
let ringTimer: number | undefined

const holds = (region: Region, id: string) =>
  region.boxes.some((box) => box.entries.some((entry) => entry.id === id))

/** Scrolling shows where a nearby slot is. Across several screens it would only be a blur. */
function canGlideTo(slot: HTMLElement) {
  const isClose = Math.abs(slot.getBoundingClientRect().top) < 2 * window.innerHeight
  return isClose && !matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Brings an entry into view, focuses it and rings it for a moment. */
async function locate(id: string) {
  const region = regions.find((region) => holds(region, id))
  if (!region) throw new Error(`No region holds ${id}`)

  if (view.value !== national && view.value !== region.id) openView(region.id)

  clearTimeout(ringTimer)
  located.value = undefined
  await nextTick()

  const slot = document.querySelector<HTMLElement>(`[data-id="${id}"]`)
  if (!slot) throw new Error(`${id} is not on the page`)

  slot.focus({ preventScroll: true })
  slot.scrollIntoView({ block: 'center', behavior: canGlideTo(slot) ? 'smooth' : 'instant' })

  located.value = id
  ringTimer = window.setTimeout(() => (located.value = undefined), ringDuration)
}

export function useLocate() {
  return { located: readonly(located), locate }
}
