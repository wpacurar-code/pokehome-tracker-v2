import { expect, test, type Page } from '@playwright/test'
import oldLayout from '../fixtures/old-layout.json' with { type: 'json' }

/*
 * The most important rule of the app: every box is 6 columns by 5 rows, with every Pokémon in the
 * owner's exact position. Positions are read from where things are on screen, not from the markup.
 */

const widths = [320, 360, 768, 1024, 1440, 1920]
const columns = 6
const rows = 5

/** The only two entries that differ from the old app. Their positions are unchanged. */
const replaced: Record<string, { index: number; id: string }> = {
  'Kalos Alternate 2': { index: 2, id: 'zygarde-10-power-construct' },
  'Paldea Alternate': { index: 1, id: 'maushold-family3' },
}

/** Every region with its boxes. Each box is 30 positions, and null is an empty one. */
const expected = oldLayout.map((region) => ({
  title: region.title,
  boxes: region.boxes.map(({ title, ids }) => {
    const positions = Array.from({ length: columns * rows }, (_, i) => ids[i] ?? null)
    const change = replaced[title]
    if (change) positions[change.index] = change.id
    return { title, positions }
  }),
}))

async function open(page: Page, view = 'national') {
  await page.goto(`/#${view}`)
  await expect(page.getByRole('group').first()).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

/** Measures every box on the page in one go. */
function measure(page: Page) {
  return page.evaluate(() => {
    const rect = (element: Element) => {
      const { x, y, width, height, right, bottom } = element.getBoundingClientRect()
      return { x, y: y + scrollY, width, height, right, bottom: bottom + scrollY }
    }
    const isCutOff = (element: Element) =>
      element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight

    return {
      pageWidth: document.documentElement.scrollWidth,
      regions: [...document.querySelectorAll('main section')].map((section) => ({
        title: section.querySelector('h2')!.innerText,
        boxes: [...section.querySelectorAll('[role=group]')].map((box) => {
          const title = box.querySelector('h3')!
          return {
            title: title.innerText,
            isTitleCutOff: isCutOff(title),
            rect: rect(box),
            slots: [...box.querySelector('button')!.parentElement!.children].map((slot) => ({
              ...rect(slot),
              id: slot.getAttribute('data-id'),
            })),
          }
        }),
      })),
    }
  })
}

type Layout = Awaited<ReturnType<typeof measure>>
type MeasuredBox = Layout['regions'][number]['boxes'][number]

const distinct = (values: number[]) =>
  [...new Set(values.map((value) => Math.round(value * 10) / 10))].sort((a, b) => a - b)

/** The largest difference between any two values. */
const spread = (values: number[]) => Math.max(...values) - Math.min(...values)

const steps = (values: number[]) => values.slice(1).map((value, i) => value - values[i]!)

/** Checks that a box is an even 6 by 5 grid and returns what is at each position on screen. */
function readBox({ title, isTitleCutOff, rect, slots }: MeasuredBox) {
  expect(slots, `${title}: positions`).toHaveLength(columns * rows)
  const xs = distinct(slots.map((slot) => slot.x))
  const ys = distinct(slots.map((slot) => slot.y))
  expect(xs, `${title}: columns`).toHaveLength(columns)
  expect(ys, `${title}: rows`).toHaveLength(rows)

  const sides = slots.flatMap((slot) => [slot.width, slot.height])
  expect(spread(sides), `${title}: slots are equal squares`).toBeLessThan(1)
  expect(spread([...steps(xs), ...steps(ys)]), `${title}: even gaps`).toBeLessThan(1)
  expect(isTitleCutOff, `${title}: title is cut off`).toBe(false)
  for (const slot of slots) {
    const isInside =
      slot.x >= rect.x && slot.right <= rect.right && slot.y >= rect.y && slot.bottom <= rect.bottom
    expect(isInside, `${title}: slots are inside the box`).toBe(true)
  }

  const positions = ys.flatMap((y) =>
    xs.map((x) => slots.find((slot) => Math.hypot(slot.x - x, slot.y - y) < 1)?.id),
  )
  return { title, positions }
}

function checkLayout({ pageWidth, regions }: Layout, wanted: typeof expected, width: number) {
  expect(regions.map(({ title, boxes }) => ({ title, boxes: boxes.map(readBox) }))).toEqual(wanted)

  const boxes = regions.flatMap((region) => region.boxes)
  const inReadingOrder = boxes.toSorted((a, b) => a.rect.y - b.rect.y || a.rect.x - b.rect.x)
  expect(inReadingOrder.map((box) => box.title)).toEqual(boxes.map((box) => box.title))

  expect(pageWidth, 'the page scrolls sideways').toBeLessThanOrEqual(width)
  for (const { title, rect } of boxes) {
    expect(rect.x >= 0 && rect.right <= width, `${title}: is off the screen`).toBe(true)
  }
}

for (const width of widths) {
  test(`every box is 6 by 5 and in order at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await open(page)
    const layout = await measure(page)
    checkLayout(layout, expected, width)

    if (width === 360) {
      const slots = layout.regions.flatMap((region) => region.boxes.flatMap((box) => box.slots))
      expect(Math.min(...slots.map((slot) => slot.width))).toBeGreaterThanOrEqual(44)
    }
  })
}

test('a region tab shows only the boxes of that region', async ({ page }) => {
  const { width } = page.viewportSize()!
  await open(page)
  for (const region of expected) {
    await page.getByRole('navigation').getByRole('link', { name: region.title }).click()
    await expect(page.getByRole('heading', { level: 2 })).toHaveText([region.title])
    checkLayout(await measure(page), [region], width)
  }
})

test('boxes are filled by category, never topped up from the next one', async ({ page }) => {
  await open(page, 'kanto')
  const [kanto] = (await measure(page)).regions
  const contents = Object.fromEntries(
    kanto!.boxes.map((box) => {
      const { title, positions } = readBox(box)
      return [title, positions]
    }),
  )
  expect(contents['Kanto 1']).not.toContain(null)
  expect(contents['Kanto 6']).toEqual(['mew', ...Array(29).fill(null)])
  expect(contents['Kanto Females']?.[0]).toBe('venusaur-f')
  expect(contents['Cap Pikachu']?.[0]).toBe('pikachu-original-cap')
})

for (const width of [1440, 768, 360]) {
  test.describe(`at 200% zoom in a ${width}px window`, () => {
    test.use({ viewport: { width: width / 2, height: 450 }, deviceScaleFactor: 2 })

    test('every box is 6 by 5', async ({ page }) => {
      await open(page)
      checkLayout(await measure(page), expected, width / 2)
    })

    test('the longest name fits on the screen', async ({ page }) => {
      await open(page, 'galar')
      const name = 'Alcremie (Vanilla Cream, Strawberry Sweet)'
      await page.getByRole('button', { name }).hover()
      const label = (await page.getByText(name).boundingBox())!
      expect(label.x).toBeGreaterThanOrEqual(0)
      expect(label.x + label.width).toBeLessThanOrEqual(width / 2)
    })
  })
}

for (const width of [320, 360, 1440]) {
  test(`every box is 6 by 5 with text at 200% at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await open(page)
    await page.addStyleTag({ content: 'html { font-size: 200% }' })
    checkLayout(await measure(page), expected, width)
  })
}

test('every position shows its own picture', async ({ page }) => {
  await open(page)
  const pictures = await page.evaluate(async () => {
    const shown: { id: string; picture: string | undefined }[] = []
    for (const box of document.querySelectorAll('main [role=group]')) {
      box.scrollIntoView({ behavior: 'instant', block: 'center' })
      const slots = [...box.querySelectorAll('button')]
      const isLoaded = (slot: Element) => !!slot.querySelector('img')?.naturalWidth
      const deadline = performance.now() + 3000
      while (!slots.every(isLoaded) && performance.now() < deadline) {
        await new Promise(requestAnimationFrame)
      }
      for (const slot of slots) {
        const url = isLoaded(slot) ? slot.querySelector('img')!.currentSrc : undefined
        shown.push({ id: slot.dataset.id!, picture: url?.split('/').at(-1) })
      }
    }
    return shown
  })
  expect(pictures).toHaveLength(1395)
  expect(pictures.filter(({ id, picture }) => picture !== `${id}.webp`)).toEqual([])
})
