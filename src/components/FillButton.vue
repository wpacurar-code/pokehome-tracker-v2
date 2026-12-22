<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const { isFull, boxTitle } = defineProps<{ isFull: boolean; boxTitle: string }>()

const label = computed(() => `${isFull ? 'Empty' : 'Fill'} ${boxTitle}`)

/** Wobbles when the box becomes full, but not when a full box first appears. */
const wobbles = ref(false)
watch(
  () => isFull,
  (now) => (wobbles.value = now),
)

/** Holding Enter must not fill and empty the box over and over. */
function ignoreHeldEnter(event: KeyboardEvent) {
  if (event.repeat) event.preventDefault()
}
</script>

<template>
  <button type="button" :aria-label="label" :title="label" @keydown.enter="ignoreHeldEnter">
    <svg viewBox="0 0 24 24" aria-hidden="true" :class="{ full: isFull, wobbles }">
      <path class="base" d="M3 12a9 9 0 0 0 18 0z" />
      <path class="lid" d="M3 12a9 9 0 0 1 18 0z" />
      <circle class="catch" cx="12" cy="12" r="2.75" />
    </svg>
  </button>
</template>

<style scoped>
button {
  display: grid;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: var(--radius-tray);
  background: none;
  color: var(--wall-deep);
  scroll-margin-block: var(--header-stuck) var(--notice-room, 0px);
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

button:focus-visible {
  outline: 3px solid var(--ink);
  outline-offset: -3px;
}

/* A Poké Ball: open while the box has gaps, closed and coloured in once it is full. */
svg {
  width: 24px;
  height: 24px;
  overflow: visible;
  fill: var(--field);
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linejoin: round;
  transform: translateY(2px);
  transform-origin: 50% 88%;
}

.lid {
  transform: rotate(-30deg);
  transform-origin: 3px 12px;
}

.full {
  transform: none;
}

.full .lid {
  fill: currentColor;
  transform: none;
}

@media (hover: hover) {
  button:hover svg:not(.full) .lid {
    transform: rotate(-16deg);
  }

  button:hover .full .lid {
    transform: rotate(-10deg);
  }
}

@media (prefers-reduced-motion: no-preference) {
  svg {
    transition: transform 200ms;
  }

  .lid {
    transition:
      transform 260ms cubic-bezier(0.3, 1.6, 0.6, 1),
      fill 160ms;
  }

  .wobbles {
    animation: wobble 620ms 140ms ease-in-out;
  }
}

@keyframes wobble {
  20% {
    transform: rotate(-20deg);
  }
  45% {
    transform: rotate(16deg);
  }
  70% {
    transform: rotate(-9deg);
  }
  88% {
    transform: rotate(4deg);
  }
}
</style>
