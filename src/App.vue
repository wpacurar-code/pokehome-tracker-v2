<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import RegionBand from './components/RegionBand.vue'
import { useView } from './composables/useView'
import { regions } from './data/dex'

const { view } = useView()

const openRegion = computed(() => regions.find((region) => region.id === view.value))
const shownRegions = computed(() => (openRegion.value ? [openRegion.value] : regions))

watchEffect(() => {
  document.title = openRegion.value
    ? `${openRegion.value.title} – Pokehome Tracker`
    : 'Pokehome Tracker'
})
</script>

<template>
  <main>
    <RegionBand v-for="region in shownRegions" :key="region.id" :region />
  </main>
</template>
