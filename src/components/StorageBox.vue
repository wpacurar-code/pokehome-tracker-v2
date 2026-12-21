<script setup lang="ts">
import { ref, useId, useTemplateRef } from 'vue'
import { useNearScreen } from '../composables/useNearScreen'
import type { Box } from '../data/dex'
import DexSlot from './DexSlot.vue'

const columns = 6
const positions = 30

const { box } = defineProps<{ box: Box }>()

const titleId = useId()
const grid = useTemplateRef('grid')
const tabStop = ref(0)
const isNearScreen = useNearScreen(grid)

const slotButtons = () => [...(grid.value?.querySelectorAll('button') ?? [])]

function rememberFocus(event: FocusEvent) {
  tabStop.value = slotButtons().findIndex((button) => button === event.target)
}

function targetOf(key: string, from: number) {
  const column = from % columns
  switch (key) {
    case 'ArrowLeft':
      return column > 0 ? from - 1 : from
    case 'ArrowRight':
      return column < columns - 1 ? from + 1 : from
    case 'ArrowUp':
      return from - columns
    case 'ArrowDown':
      return from + columns
    case 'Home':
      return 0
    case 'End':
      return box.entries.length - 1
  }
}

function moveFocus(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey) return
  const target = targetOf(event.key, tabStop.value)
  if (target === undefined) return
  event.preventDefault()
  slotButtons()[target]?.focus()
}

/** Holding Enter, for example after a search, must not flip the slot over and over. */
function ignoreHeldEnter(event: KeyboardEvent) {
  if (event.repeat) event.preventDefault()
}
</script>

<template>
  <div class="box" role="group" :aria-labelledby="titleId">
    <h3 :id="titleId">{{ box.title }}</h3>
    <div
      ref="grid"
      class="grid"
      @focusin="rememberFocus"
      @keydown="moveFocus"
      @keydown.enter="ignoreHeldEnter"
    >
      <DexSlot
        v-for="(entry, index) in box.entries"
        :key="entry.id"
        :entry
        :shows-sprite="isNearScreen"
        :tabindex="index === tabStop ? 0 : -1"
      />
      <div
        v-for="position in positions - box.entries.length"
        :key="position"
        class="empty"
        aria-hidden="true"
      />
    </div>
  </div>
</template>

<style scoped>
.box {
  padding: 0 var(--box-pad) var(--box-pad);
  border-radius: var(--radius-tray);
  background: var(--tray);
}

h3 {
  padding-block: 7px 8px;
  text-align: center;
}

/* Every box is 6 columns by 5 rows at every size. Never make this responsive. */
.grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  grid-template-rows: repeat(5, auto);
  gap: var(--slot-gap);
}

.empty {
  aspect-ratio: 1;
  border-radius: var(--radius-slot);
  background: var(--slot-empty);
}
</style>
