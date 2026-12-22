<script setup lang="ts">
import { computed } from 'vue'
import { useLocate } from '../composables/useLocate'
import { useProgress } from '../composables/useProgress'
import { spriteSizes, spriteSrcset, spriteUrl, type Entry } from '../data/dex'

const { entry } = defineProps<{ entry: Entry; showsSprite: boolean }>()

const { registered, toggle } = useProgress()
const { located, isLifted } = useLocate()

const isLocated = computed(() => located.value === entry.id)
</script>

<template>
  <button
    type="button"
    class="slot"
    :class="{ located: isLocated }"
    :data-id="entry.id"
    :aria-label="entry.name"
    :aria-pressed="registered.has(entry.id)"
    @click="toggle(entry.id)"
  >
    <img
      v-if="showsSprite"
      :sizes="spriteSizes"
      :srcset="spriteSrcset(entry.id)"
      :src="spriteUrl(entry.id)"
      alt=""
      width="160"
      height="160"
      decoding="async"
    />
    <Transition name="lift">
      <span v-if="isLocated && isLifted" class="lift" aria-hidden="true">
        <img class="glow" :sizes="spriteSizes" :srcset="spriteSrcset(entry.id)" alt="" />
        <span class="tile">
          <img :sizes="spriteSizes" :srcset="spriteSrcset(entry.id)" alt="" />
        </span>
      </span>
    </Transition>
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

.slot[aria-pressed='true'] > img {
  opacity: 1;
}

.slot[aria-pressed='true']::after,
.slot[aria-pressed='true'] .tile::after {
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
  outline: 2px solid var(--ink);
  outline-offset: 0;
}

/* The lift shows where the focus is. The outline takes over as the slot settles. */
.slot.located {
  outline-color: transparent;
}

.slot:has(.lift) {
  z-index: var(--z-lift);
  transition: outline-color 200ms 250ms;
}

/* A copy of the slot, so the slot itself keeps its size and its clicks. Laid out at its
   lifted size and shrunk to start with, because a sprite that is scaled up turns soft. */
.lift {
  position: absolute;
  inset: calc((1 - var(--lift)) * 50%);
  z-index: 1;
  transition:
    transform 450ms var(--spring-snappy),
    opacity 120ms;
  pointer-events: none;
}

.lift-leave-active {
  transition:
    transform 450ms var(--spring-smooth),
    opacity 250ms 150ms;
}

.lift-enter-from,
.lift-leave-to {
  opacity: 0;
}

.tile {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  border-radius: 8px;
  background: var(--field);
  box-shadow:
    0 0 1px rgb(0 0 0 / 0.4),
    0 1px 3px rgb(0 0 0 / 0.2),
    0 8px 20px rgb(0 0 0 / 0.3);
}

.slot[aria-pressed='true'] .tile::after {
  inset: 0 0 auto auto;
  width: 17px;
  height: 17px;
  border-radius: 0 8px 0 var(--radius-slot);
}

/* The shadow gives white Pokémon an edge on the white tile. */
.tile img {
  filter: drop-shadow(0 1px 1.5px rgb(0 0 0 / 0.25));
  opacity: 1;
}

/* The Pokémon's own colours, spilling out from under the tile. */
.glow {
  position: absolute;
  inset: 0;
  width: 100%;
  opacity: 0.85;
  filter: blur(14px) saturate(2) brightness(1.15);
  transform: translateY(4%) scale(1.75);
  transition: opacity 500ms 100ms;
}

.lift-enter-from .glow,
.lift-leave-to .glow {
  opacity: 0;
}

.lift-leave-active .glow {
  transition: opacity 300ms;
}

@media (prefers-reduced-motion: no-preference) {
  .slot > img {
    transition: transform 90ms;
  }

  .slot:active > img {
    transform: scale(0.94);
  }

  .lift-enter-from,
  .lift-leave-to {
    transform: scale(calc(1 / var(--lift)));
  }
}
</style>
