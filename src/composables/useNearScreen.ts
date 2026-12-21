import { onMounted, onUnmounted, ref, type ShallowRef } from 'vue'

/**
 * Turns true when the element is within half a screen of the visible area, and stays true.
 * Browsers load lazy images several screens ahead, which is megabytes of sprites on arrival.
 */
export function useNearScreen(element: Readonly<ShallowRef<HTMLElement | null>>) {
  const isNear = ref(false)

  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      isNear.value = true
      observer.disconnect()
    },
    { rootMargin: '50% 0px' },
  )

  onMounted(() => {
    if (element.value) observer.observe(element.value)
  })
  onUnmounted(() => observer.disconnect())

  return isNear
}
