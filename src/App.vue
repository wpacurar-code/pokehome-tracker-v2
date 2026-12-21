<script setup lang="ts">
import { computed, useTemplateRef, watchEffect } from 'vue'
import AppHeader from './components/AppHeader.vue'
import RegionBand from './components/RegionBand.vue'
import { useView } from './composables/useView'
import { regions } from './data/dex'

const { view } = useView()
const main = useTemplateRef('main')

const openRegion = computed(() => regions.find((region) => region.id === view.value))
const shownRegions = computed(() => (openRegion.value ? [openRegion.value] : regions))

watchEffect(() => {
  document.title = openRegion.value
    ? `${openRegion.value.title} – Pokehome Tracker`
    : 'Pokehome Tracker'
})
</script>

<template>
  <a class="skip" href="#boxes" @click.prevent="main?.focus()">Skip to boxes</a>
  <AppHeader />
  <main id="boxes" ref="main" tabindex="-1">
    <RegionBand v-for="region in shownRegions" :key="region.id" :region />
  </main>
  <footer class="page-width">
    <p>
      An unofficial fan project, not affiliated with Nintendo or The Pokémon Company. Your progress
      is stored only in this browser.
    </p>
  </footer>
</template>

<style scoped>
.skip {
  position: fixed;
  top: var(--space-2);
  left: var(--space-2);
  z-index: var(--z-skip);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-slot);
  background: var(--ink);
  color: var(--on-ink);
}

.skip:not(:focus) {
  clip-path: inset(50%);
}

main {
  outline: none;
}

footer {
  padding-block: var(--space-5);
  color: var(--on-ink-soft);
  font-size: var(--text-s);
}
</style>
