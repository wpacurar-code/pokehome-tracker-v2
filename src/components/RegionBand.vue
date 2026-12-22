<script setup lang="ts">
import { useId } from 'vue'
import type { Region } from '../data/dex'
import StorageBox from './StorageBox.vue'

defineProps<{ region: Region }>()

const titleId = useId()
</script>

<template>
  <section :data-region="region.id" :aria-labelledby="titleId">
    <div class="title">
      <h2 :id="titleId" class="page-width">{{ region.title }}</h2>
    </div>
    <div class="wall">
      <div class="page-width boxes">
        <StorageBox v-for="box in region.boxes" :key="box.title" :box />
      </div>
    </div>
  </section>
</template>

<style scoped>
.title {
  padding-block: var(--space-3);
  background: var(--wall-deep);
  color: var(--on-ink);
  font-size: 1.25rem;
  line-height: 1;
}

.wall {
  /* A lifted slot glows past the edge of a phone. */
  overflow-x: clip;
  padding-block: var(--space-4);
}

.boxes {
  display: grid;
  grid-template-columns: repeat(var(--boxes-across), minmax(0, 1fr));
  gap: var(--boxes-gap);
}

@media (min-width: 40em) {
  .title {
    padding-block: var(--space-4);
    font-size: var(--text-xl);
  }

  .wall {
    padding-block: var(--space-5) var(--space-6);
  }
}
</style>
