import { ref, watch, type ShallowRef } from 'vue'

// Arriving loads little more than the first view. Once someone scrolls, stay a full screen ahead.
const screensAhead = ref(0.5)
window.addEventListener('scroll', () => (screensAhead.value = 1), { once: true })

/** Turns true when the element is close to the visible area, and stays true. */
export function useNearScreen(element: Readonly<ShallowRef<HTMLElement | null>>) {
  const isNear = ref(false)

  watch(
    [element, screensAhead],
    ([target, screens], _, onCleanup) => {
      if (!target || isNear.value) return
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) isNear.value = true
        },
        { rootMargin: `${screens * 100}% 0px` },
      )
      observer.observe(target)
      onCleanup(() => observer.disconnect())
    },
    { flush: 'post' },
  )

  return isNear
}
