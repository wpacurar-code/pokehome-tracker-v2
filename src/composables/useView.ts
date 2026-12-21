import { readonly, ref } from 'vue'
import { regions } from '../data/dex'

export const national = 'national'

const views = new Set([national, ...regions.map((region) => region.id)])

function viewFromHash() {
  const id = location.hash.slice(1)
  return views.has(id) ? id : national
}

const view = ref(viewFromHash())

window.addEventListener('popstate', () => {
  view.value = viewFromHash()
})

function openView(id: string) {
  if (id === view.value) return
  location.hash = id
  view.value = id
}

export function useView() {
  return { view: readonly(view), openView }
}
