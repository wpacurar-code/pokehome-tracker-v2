<script setup lang="ts">
import { computed, useTemplateRef, watchEffect } from 'vue'
import AppHeader from './components/AppHeader.vue'
import NameLabel from './components/NameLabel.vue'
import RegionBand from './components/RegionBand.vue'
import { useProgress } from './composables/useProgress'
import { useView } from './composables/useView'
import { regions } from './data/dex'

const { saveFailed } = useProgress()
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
      is stored only in this browser. Safari erases it after 7 days away, unless this site is on
      your Home Screen.
    </p>
  </footer>
  <p v-if="saveFailed" class="notice" role="alert">
    Your changes can’t be saved in this browser. They’ll be lost when you close this page.
  </p>
  <NameLabel />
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

/* Keeps focused slots clear of the notice, which takes up to three lines on phones. */
main:has(~ .notice) {
  --notice-room: 6rem;
}

footer {
  padding-block: var(--space-5);
  color: var(--on-ink-soft);
  font-size: var(--text-s);
}

.notice {
  position: sticky;
  bottom: 0;
  z-index: var(--z-header);
  padding: var(--space-3) var(--page-gutter) max(var(--space-3), env(safe-area-inset-bottom));
  background: var(--find);
  font-weight: var(--weight-bold);
  text-align: center;
  text-wrap: balance;
}
</style>
