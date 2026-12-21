<script setup lang="ts">
import { computed } from 'vue'
import { useLocate } from '../composables/useLocate'
import { useProgress } from '../composables/useProgress'
import { spriteSrcset, spriteUrl, type Entry } from '../data/dex'

const { entry } = defineProps<{ entry: Entry; showsSprite: boolean }>()

const { registered, toggle } = useProgress()
const { located } = useLocate()

const isLocated = computed(() => located.value === entry.id)
</script>

<template>
  <button
    type="button"
    class="slot"
    :data-id="entry.id"
    :aria-label="entry.name"
    :aria-pressed="registered.has(entry.id)"
    @click="toggle(entry.id)"
  >
    <img
      v-if="showsSprite"
      sizes="(min-width: 62.5em) 60px, (min-width: 40em) 8vw, 16vw"
      :srcset="spriteSrcset(entry.id)"
      :src="spriteUrl(entry.id)"
      alt=""
      width="160"
      height="160"
      decoding="async"
    />
    <span v-if="isLocated" class="ring" />
  </button>
</template>

<style scoped>
.slot {
  position: relative;
  display: grid;
  place-items: center;
  min-width: 0;
  aspect-ratio: 1;
  padding: 0;
  border: 1px solid var(--tray-line);
  border-radius: var(--radius-slot);
  background: none;
  scroll-margin-block: var(--header-stuck) var(--notice-room, 0px);
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

img {
  display: block;
  width: 96%;
  height: auto;
  opacity: 0.65;
}

@media (prefers-contrast: more) {
  .slot {
    border-color: var(--ink);
  }
}

.slot[aria-pressed='true'] {
  border-color: var(--slot-filled);
  background: var(--slot-filled);
}

.slot[aria-pressed='true'] img {
  opacity: 1;
}

.slot[aria-pressed='true']::after {
  content: '';
  position: absolute;
  top: -1px;
  right: -1px;
  width: 12px;
  height: 12px;
  border-radius: 0 var(--radius-slot);
  background: var(--wall-deep)
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 14 14'%3E%3Cpath d='M3.5 7.2l2.5 2.5l4.5-5.2' fill='none' stroke='%23fff' stroke-width='1.8'/%3E%3C/svg%3E");
  forced-color-adjust: none;
}

@media (hover: hover) {
  .slot:hover {
    z-index: var(--z-raised);
    outline: 2px solid var(--ink);
    outline-offset: -1px;
  }
}

.slot:focus-visible {
  z-index: var(--z-raised);
  outline: 3px solid var(--ink);
  outline-offset: 0;
}

.slot:has(.ring) {
  z-index: var(--z-raised);
}

/* Yellow between two ink lines, so it stands out on any tray. */
.ring {
  position: absolute;
  inset: -6px;
  border: 5px solid var(--find);
  border-radius: 7px;
  outline: 2px solid var(--ink);
  pointer-events: none;
}

@media (prefers-reduced-motion: no-preference) {
  .slot img {
    transition: transform 90ms;
  }

  .slot:active img {
    transform: scale(0.94);
  }

  .ring {
    animation: pulse 1s ease-in-out infinite;
  }
}

@keyframes pulse {
  50% {
    transform: scale(1.08);
  }
}
</style>
