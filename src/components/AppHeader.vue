<script setup lang="ts">
import { onMounted, onUnmounted, useTemplateRef, watch } from 'vue'
import { useProgress } from '../composables/useProgress'
import { national, useView } from '../composables/useView'
import { regions, total } from '../data/dex'
import SearchBox from './SearchBox.vue'

const tabs = [{ id: national, title: 'National' }, ...regions]

const { registered } = useProgress()
const { view, openView } = useView()
const strip = useTemplateRef('strip')

function openAtTop(id: string) {
  openView(id)
  window.scrollTo(0, 0)
}

function revealCurrentTab() {
  const tab = strip.value?.querySelector<HTMLElement>('[aria-current]')
  if (!strip.value || !tab) return
  strip.value.scrollLeft = tab.offsetLeft - (strip.value.clientWidth - tab.offsetWidth) / 2
}

// Tabs change width when the web font loads, the strip when the screen turns.
const sizes = new ResizeObserver(revealCurrentTab)
onMounted(() => {
  if (!strip.value) return
  for (const element of [strip.value, ...strip.value.children]) sizes.observe(element)
})
onUnmounted(() => sizes.disconnect())
watch(view, revealCurrentTab, { flush: 'post' })
</script>

<template>
  <header>
    <div class="page-width bar">
      <h1>
        <a :href="`#${view}`" @click.exact.prevent="openAtTop(view)">Pokehome Tracker</a>
      </h1>
      <SearchBox />
      <p class="progress">
        <span aria-hidden="true">
          <b>{{ registered.size }}</b> / {{ total }}
        </span>
        <span class="visually-hidden">{{ registered.size }} of {{ total }} registered</span>
      </p>
    </div>
    <nav ref="strip" class="page-width tabs" aria-label="Regions">
      <a
        v-for="tab in tabs"
        :key="tab.id"
        :href="`#${tab.id}`"
        :data-region="tab.id"
        :aria-current="tab.id === view ? 'page' : undefined"
        @click.exact.prevent="openAtTop(tab.id)"
      >
        {{ tab.title }}
      </a>
    </nav>
  </header>
</template>

<style scoped>
/* On phones the title row scrolls away. Search, progress and tabs stay. */
header {
  --title-row: 2.5rem;

  position: sticky;
  top: calc(-1 * var(--title-row));
  z-index: var(--z-header);
  container-type: inline-size;
  background: var(--paper);
}

.bar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-rows: var(--title-row) var(--header-row);
  align-items: center;
  column-gap: var(--space-3);
}

h1 {
  grid-column: 1 / -1;
  justify-self: start;
  padding-top: 6px;
  font-size: var(--text-l);
  line-height: 1.1;
}

h1 a:focus-visible {
  outline: 3px solid var(--ink);
  outline-offset: 2px;
}

.progress {
  position: relative;
  white-space: nowrap;
}

.tabs {
  position: relative;
  display: flex;
  height: var(--tabs-row);
  overflow-x: auto;
  scrollbar-width: none;
}

.tabs a {
  flex: 1 0 auto;
  display: grid;
  place-items: center;
  padding-inline: var(--space-3);
  border-radius: var(--radius-tray) var(--radius-tray) 0 0;
}

@media (hover: hover) {
  .tabs a:hover {
    background: var(--tray);
  }
}

.tabs a[aria-current] {
  background: var(--wall-deep);
  color: var(--on-ink);
  font-weight: var(--weight-bold);
}

.tabs a:focus-visible {
  outline: 3px solid var(--ink);
  outline-offset: -3px;
}

.tabs a[aria-current]:focus-visible {
  outline-color: var(--on-ink);
}

@media (width < 40em) {
  .tabs {
    padding-inline: 0;
  }
}

@media (min-width: 40em) {
  header {
    top: 0;
  }

  .bar {
    grid-template-columns: minmax(max-content, 1fr) minmax(0, 400px) minmax(max-content, 1fr);
    grid-template-rows: var(--header-row);
    column-gap: var(--space-4);
  }

  h1 {
    grid-column: auto;
    padding-top: 0;
  }

  .progress {
    justify-self: end;
    font-size: var(--text-l);
  }
}
</style>
