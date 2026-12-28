<script setup lang="ts">
import { computed, ref, useId, useTemplateRef, watch } from 'vue'
import { useLocate } from '../composables/useLocate'
import { spriteSrcset, spriteUrl, type Entry } from '../data/dex'
import { search } from '../lib/search'

const { locate } = useLocate()

const listId = useId()
const optionId = (index: number) => `${listId}-${index}`

const input = useTemplateRef('input')
const list = useTemplateRef('list')

const query = ref('')
const isOpen = ref(false)
const active = ref(-1)

const suggestions = computed(() => search(query.value))
const isExpanded = computed(() => isOpen.value && suggestions.value.length > 0)
const message = computed(() =>
  isOpen.value && query.value.trim() && suggestions.value.length === 0 ? 'No Pokémon found' : '',
)

watch(active, (index) => list.value?.children[index]?.scrollIntoView({ block: 'nearest' }), {
  flush: 'post',
})

watch(suggestions, () => list.value?.scrollTo(0, 0), { flush: 'post' })

function setOpen(open: boolean) {
  isOpen.value = open
  active.value = -1
}

function setQuery(text: string) {
  query.value = text
  setOpen(true)
}

function clear() {
  setQuery('')
  input.value?.focus()
}

function move(step: 1 | -1) {
  const count = suggestions.value.length
  if (count === 0) return
  isOpen.value = true
  const from = active.value === -1 && step === -1 ? count : active.value
  active.value = (from + step + count) % count
}

function pick(entry: Entry | undefined) {
  if (!entry) return setOpen(true)
  setQuery('')
  void locate(entry.id)
}

function dismiss() {
  if (isExpanded.value || message.value) setOpen(false)
  else setQuery('')
}

function onKeydown(event: KeyboardEvent) {
  if (event.isComposing) return
  const actions: Record<string, () => void> = {
    ArrowDown: () => move(1),
    ArrowUp: () => move(-1),
    Enter: () => pick(suggestions.value[Math.max(active.value, 0)]),
    Escape: dismiss,
  }
  const action = actions[event.key]
  if (!action) return
  event.preventDefault()
  action()
}
</script>

<template>
  <div class="search" role="search">
    <input
      ref="input"
      type="text"
      role="combobox"
      placeholder="Find a Pokémon"
      aria-label="Find a Pokémon"
      aria-autocomplete="list"
      :aria-expanded="isExpanded"
      :aria-controls="listId"
      :aria-activedescendant="active >= 0 ? optionId(active) : undefined"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      enterkeyhint="search"
      :value="query"
      @input="setQuery(($event.target as HTMLInputElement).value)"
      @keydown="onKeydown"
      @focus="setOpen(true)"
      @blur="setOpen(false)"
    />
    <button v-if="query" type="button" class="clear" aria-label="Clear search" @click="clear">
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="2" />
      </svg>
    </button>
    <ul
      v-show="isExpanded"
      :id="listId"
      ref="list"
      class="popup"
      role="listbox"
      aria-label="Suggestions"
      @mousedown.prevent
    >
      <li
        v-for="(entry, index) in suggestions"
        :id="optionId(index)"
        :key="entry.id"
        role="option"
        :aria-selected="index === active"
        @click="pick(entry)"
      >
        <img
          sizes="36px"
          :srcset="spriteSrcset(entry.id)"
          :src="spriteUrl(entry.id)"
          alt=""
          width="36"
          height="36"
        />
        {{ entry.name }}
      </li>
    </ul>
    <p class="popup message" role="status">{{ message }}</p>
  </div>
</template>

<style scoped>
.search {
  position: relative;
}

input {
  display: block;
  width: 100%;
  height: 2.5rem;
  padding: 0 40px 0 var(--space-3);
  border: 1px solid var(--field-line);
  border-radius: var(--radius-slot);
  background: var(--field);
  font-size: 1rem;
}

input::placeholder {
  color: var(--ink-soft);
  opacity: 1;
}

input:focus {
  border-color: var(--ink);
  outline: 2px solid var(--ink);
  outline-offset: -2px;
}

.clear {
  position: absolute;
  inset: 0 0 0 auto;
  display: grid;
  place-items: center;
  width: 40px;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
}

.clear:focus-visible {
  outline: 3px solid var(--ink);
  outline-offset: -3px;
}

.popup {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: var(--z-raised);
  width: calc(100cqw - 2 * var(--page-gutter));
  max-height: calc(100dvh - var(--header-stuck));
  padding: var(--space-1);
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 1px solid var(--ink);
  border-radius: var(--radius-slot);
  background: var(--field);
  list-style: none;
}

.message {
  padding: var(--space-3);
}

/* Stays in the page while empty, so screen readers announce it when it fills. */
.message:empty {
  padding: 0;
  border: 0;
}

li {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 44px;
  padding: var(--space-1) var(--space-2);
  border-radius: 2px;
  line-height: 1.25;
  text-wrap: balance;
  cursor: pointer;
}

@media (hover: hover) {
  li:hover {
    background: var(--paper);
  }
}

/* The outline only shows in high contrast mode, which removes backgrounds. */
li[aria-selected='true'] {
  outline: 2px solid transparent;
  outline-offset: -2px;
  background: var(--ink);
  color: var(--on-ink);
}

@media (min-width: 40em) {
  input {
    height: 2.25rem;
    font-size: var(--text-m);
  }

  .popup {
    width: 100%;
  }
}
</style>
