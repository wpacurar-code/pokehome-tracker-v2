import { test as base, expect, type Locator, type Page } from '@playwright/test'
import dex from '../../src/data/dex.json' with { type: 'json' }

export { expect }

export const regionTitles = dex.map((region) => region.title)
export const allIds = dex.flatMap((region) =>
  region.boxes.flatMap((box) => box.entries.map((entry) => entry.id)),
)

export const progressKey = 'pokehome-tracker-v2:progress'
export const progressOf = (ids: string[]) => JSON.stringify({ version: 1, registered: ids })

/** The app as a person sees it: what is on screen and what can be done with it. */
export class App {
  readonly search: Locator
  readonly suggestions: Locator
  readonly regions: Locator
  readonly tabs: Locator
  readonly ring: Locator

  constructor(
    readonly page: Page,
    private readonly hasTouch: boolean,
  ) {
    this.search = page.getByRole('combobox')
    this.suggestions = page.getByRole('option')
    this.regions = page.getByRole('region')
    this.tabs = page.getByRole('navigation').getByRole('link')
    this.ring = page.locator('.ring')
  }

  open(hash = '') {
    return this.page.goto(`/${hash}`)
  }

  /** Stores progress as an earlier visit would have. Later saves are left alone on reload. */
  seed(raw: string) {
    return this.page.addInitScript(
      ([key, value]) => {
        if (localStorage.getItem(key!) === null) localStorage.setItem(key!, value!)
      },
      [progressKey, raw],
    )
  }

  slot(name: string) {
    return this.page.getByRole('button', { name, exact: true })
  }

  box(title: string) {
    return this.page.getByRole('group', { name: title, exact: true })
  }

  tab(title: string) {
    return this.tabs.and(this.page.getByRole('link', { name: title, exact: true }))
  }

  /** The visible name label. Slots only carry their name for assistive technology. */
  label(name: string) {
    return this.page.getByText(name, { exact: true })
  }

  /** A click or a tap, whichever the device uses. */
  press(target: Locator) {
    return this.hasTouch ? target.tap() : target.click()
  }

  async find(name: string) {
    await this.search.fill(name)
    await this.search.press('Enter')
  }

  async expectCount(count: number) {
    await expect(this.page.getByText(`${count} / ${allIds.length}`, { exact: true })).toBeVisible()
  }

  async expectView(title: string, hash: string) {
    await expect(this.page).toHaveURL((url) => url.hash === hash)
    await expect(this.page.locator('[aria-current]')).toHaveText(title)
    await expect(this.regions.getByRole('heading', { level: 2 })).toHaveText(
      title === 'National' ? regionTitles : [title],
    )
  }

  /** Fully on screen, give or take the fraction of a pixel that layouts round away. */
  expectInSight(target: Locator) {
    return expect(target).toBeInViewport({ ratio: 0.99 })
  }

  /** Waits for scrolling to end, then checks nothing cuts the target off, the header included. */
  async expectInClear(target: Locator) {
    const space = await target.evaluate(async (element) => {
      const nextFrame = () => new Promise(requestAnimationFrame)
      let top = NaN
      for (let still = 0; still < 20; still++) {
        const latest = element.getBoundingClientRect().top
        if (latest !== top) still = 0
        top = latest
        await nextFrame()
      }
      const { left, right, bottom } = element.getBoundingClientRect()
      const header = document.querySelector('header')!.getBoundingClientRect()
      return {
        belowHeader: top - header.bottom,
        aboveBottom: innerHeight - bottom,
        left,
        right: document.documentElement.clientWidth - right,
      }
    })
    for (const [side, distance] of Object.entries(space)) {
      expect.soft(distance, `space ${side}`).toBeGreaterThanOrEqual(0)
    }
  }

  async expectFound(name: string) {
    const slot = this.slot(name)
    await expect(slot).toBeFocused()
    await expect(this.ring).toHaveCount(1)
    await expect(slot.locator(this.ring)).toBeVisible()
    await expect(slot.getByRole('presentation')).toBeVisible()
    await this.expectInClear(slot)
  }
}

/** Every test also fails on any console error, console warning or uncaught exception. */
export const test = base.extend<{ app: App; cleanConsole: void }>({
  app: async ({ page, hasTouch }, use) => use(new App(page, hasTouch)),
  cleanConsole: [
    async ({ context }, use) => {
      const problems: string[] = []
      context.on('console', (message) => {
        if (['error', 'warning'].includes(message.type())) problems.push(message.text())
      })
      context.on('weberror', (webError) => problems.push(webError.error().message))
      await use()
      expect(problems, 'console errors and warnings').toEqual([])
    },
    { auto: true },
  ],
})
