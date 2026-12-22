import { nextTick, readonly, ref } from 'vue'
import { regions, spriteSizes, spriteSrcset, type Region } from '../data/dex'
import { national, useView } from './useView'

const holdDuration = 1650
const longestGlide = 1000
const longestLoad = 400
const jumpRest = 120

const { view, openView } = useView()

/** The entry last searched for, from the search until its highlight ends. */
const located = ref<string>()
/** Turns true once the page is still, which is when the slot lifts. */
const isLifted = ref(false)
let search = new AbortController()

const holds = (region: Region, id: string) =>
  region.boxes.some((box) => box.entries.some((entry) => entry.id === id))

const pause = (duration: number) => new Promise((resolve) => setTimeout(resolve, duration))

/** In view with a slot's height to spare, so the lift and the name label fit too. */
function isInView(slot: HTMLElement) {
  const { top, bottom, height } = slot.getBoundingClientRect()
  const { scrollMarginTop, scrollMarginBottom } = getComputedStyle(slot)
  return (
    top - height >= parseFloat(scrollMarginTop) &&
    bottom + height <= window.innerHeight - parseFloat(scrollMarginBottom)
  )
}

/** Scrolling shows where a nearby slot is. Across several screens it would only be a blur. */
function canGlideTo(slot: HTMLElement) {
  const isClose = Math.abs(slot.getBoundingClientRect().top) < 2 * window.innerHeight
  return isClose && !matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Settles when the slot is in place. Older Safari never says so, hence the time limit. */
async function bringIntoView(slot: HTMLElement, isNewView: boolean) {
  if (isInView(slot)) return
  if (isNewView || !canGlideTo(slot)) {
    slot.scrollIntoView({ block: 'center', behavior: 'instant' })
    // A whole new screen appeared. The eye needs a moment before anything on it moves.
    return pause(jumpRest)
  }

  const rest = new Promise((resolve) =>
    document.addEventListener('scrollend', resolve, { once: true }),
  )
  slot.scrollIntoView({ block: 'center', behavior: 'smooth' })
  await Promise.race([rest, pause(longestGlide)])
}

/** After a jump the sprite may still be loading, and an empty tile would lift. */
async function loadSprite(id: string) {
  const sprite = new Image()
  sprite.sizes = spriteSizes
  sprite.srcset = spriteSrcset(id)
  await Promise.race([sprite.decode().catch(() => {}), pause(longestLoad)])
}

function endSearch() {
  search.abort()
  located.value = undefined
  isLifted.value = false
}

/** Whatever someone does next matters more than the highlight. */
function endOnInput(signal: AbortSignal) {
  const options = { signal, capture: true, passive: true }
  for (const type of ['pointerdown', 'wheel']) window.addEventListener(type, endSearch, options)
  window.addEventListener('keydown', (event) => event.repeat || endSearch(), options)
}

/** Brings an entry into view, focuses it and lifts it for a moment. */
async function locate(id: string) {
  const region = regions.find((region) => holds(region, id))
  if (!region) throw new Error(`No region holds ${id}`)

  const isNewView = view.value !== national && view.value !== region.id
  if (isNewView) openView(region.id)

  endSearch()
  search = new AbortController()
  const { signal } = search
  await nextTick()

  const slot = document.querySelector<HTMLElement>(`[data-id="${id}"]`)
  if (!slot) throw new Error(`${id} is not on the page`)

  located.value = id
  endOnInput(signal)
  slot.focus({ preventScroll: true })
  await Promise.all([bringIntoView(slot, isNewView), loadSprite(id)])
  if (signal.aborted) return

  isLifted.value = true
  await pause(holdDuration)
  if (!signal.aborted) endSearch()
}

export function useLocate() {
  return { located: readonly(located), isLifted: readonly(isLifted), locate }
}
