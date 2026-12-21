<script setup lang="ts">
import { onMounted, onUnmounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { useView } from '../composables/useView'

const gap = 8
const edge = 4
const tapDuration = 1500

const { view } = useView()

const label = useTemplateRef('label')
const slot = shallowRef<HTMLElement | null>(null)
const position = ref({ left: '0', top: '0' })
let tapTimer: number | undefined

const slotOf = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLElement>('[data-id]') : null

const focusedSlot = () => slotOf(document.querySelector(':focus-visible'))

function show(next: HTMLElement | null) {
  clearTimeout(tapTimer)
  slot.value = next
}

/** Uses page coordinates, so the label moves with its slot while scrolling. */
function place() {
  if (!slot.value || !label.value) return
  const { left, top, bottom, width } = slot.value.getBoundingClientRect()
  const { offsetWidth, offsetHeight } = label.value
  const root = document.documentElement

  const above = top - gap - offsetHeight
  const isUnderHeader = above < parseFloat(getComputedStyle(slot.value).scrollMarginTop)
  const centred = left + (width - offsetWidth) / 2
  const rightmost = root.clientWidth - offsetWidth - edge

  position.value = {
    left: `${Math.max(edge, Math.min(centred, rightmost))}px`,
    top: `${window.scrollY + (isUnderHeader ? bottom + gap : above)}px`,
  }
}

function onPointerover(event: PointerEvent) {
  if (event.pointerType === 'mouse') show(slotOf(event.target) ?? focusedSlot())
}

function onPointerleave(event: PointerEvent) {
  if (event.pointerType === 'mouse') show(focusedSlot())
}

function onPointerdown(event: PointerEvent) {
  if (event.pointerType !== 'mouse') show(null)
}

function onPointerup(event: PointerEvent) {
  if (event.pointerType === 'mouse') return
  show(slotOf(event.target))
  tapTimer = window.setTimeout(() => show(null), tapDuration)
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') show(null)
}

function onFocusin(event: FocusEvent) {
  if (event.target === document.querySelector(':focus-visible')) show(slotOf(event.target))
}

function onFocusout(event: FocusEvent) {
  if (event.target === slot.value && !slot.value?.matches(':hover')) show(null)
}

watch(view, () => show(null))
watch(slot, place, { flush: 'post' })

const listeners = new AbortController()

onMounted(() => {
  const options = { signal: listeners.signal }
  document.addEventListener('pointerover', onPointerover, options)
  document.addEventListener('pointerdown', onPointerdown, options)
  document.addEventListener('pointerup', onPointerup, options)
  document.addEventListener('focusin', onFocusin, options)
  document.addEventListener('focusout', onFocusout, options)
  document.addEventListener('keydown', onKeydown, options)
  document.documentElement.addEventListener('pointerleave', onPointerleave, options)
  window.addEventListener('scroll', place, options)
  window.addEventListener('resize', place, options)
})

onUnmounted(() => listeners.abort())
</script>

<template>
  <div v-if="slot" ref="label" class="label" aria-hidden="true" :style="position">
    {{ slot.ariaLabel }}
  </div>
</template>

<style scoped>
.label {
  position: absolute;
  z-index: var(--z-label);
  width: max-content;
  max-width: min(260px, 100vw - 24px);
  padding: 3px 8px 4px;
  border-radius: var(--radius-slot);
  background: var(--ink);
  color: var(--on-ink);
  font-size: var(--text-s);
  line-height: 1.3;
  text-wrap: balance;
  pointer-events: none;
}
</style>
