import AxeBuilder from '@axe-core/playwright'
import { expect, test, type App } from './app'

test.describe('axe finds nothing', () => {
  const states: Record<string, (app: App) => Promise<void>> = {
    National: async (app) => {
      await app.open()
    },
    'a region': async (app) => {
      await app.open('#kanto')
    },
    'search open': async (app) => {
      await app.open('#kanto')
      await app.search.fill('king')
      await app.search.press('ArrowDown')
      await expect(app.suggestions).toHaveCount(8)
    },
    'no match': async (app) => {
      await app.open('#kanto')
      await app.search.fill('agumon')
      await expect(app.page.getByRole('status')).not.toBeEmpty()
    },
    'saving refused': async (app) => {
      await app.page.addInitScript(() => {
        Storage.prototype.setItem = () => {
          throw new DOMException('Refused by the test', 'QuotaExceededError')
        }
      })
      await app.open('#kanto')
      await app.press(app.slot('Bulbasaur'))
      await expect(app.page.getByRole('alert')).toBeVisible()
    },
  }
  for (const [name, arrange] of Object.entries(states)) {
    test(name, async ({ app }) => {
      await arrange(app)
      const { violations } = await new AxeBuilder({ page: app.page }).analyze()
      expect(violations).toEqual([])
    })
  }
})

test('everything works from the keyboard alone', async ({ app, browserName }) => {
  const { keyboard } = app.page
  const expectFocusAfter = async (key: string, name: string) => {
    await keyboard.press(key)
    await expect(app.slot(name)).toBeFocused()
  }
  await app.open('#johto')

  const skipLink = app.page.getByRole('link', { name: /^Skip to/ })
  // Safari leaves links out of the Tab order unless its owner turns them on.
  if (browserName === 'webkit') await skipLink.focus()
  else await keyboard.press('Tab')
  await expect(skipLink).toBeFocused()
  await app.expectInSight(skipLink)
  await keyboard.press('Enter')

  // Johto 1 has no gaps. Each box takes two Tabs, its button and its slots, and remembers its place.
  await expectFocusAfter('Tab', 'Fill Johto 1')
  await expectFocusAfter('Tab', 'Chikorita')
  await expectFocusAfter('ArrowUp', 'Chikorita')
  await expectFocusAfter('ArrowLeft', 'Chikorita')
  await expectFocusAfter('ArrowRight', 'Bayleef')
  await expectFocusAfter('ArrowDown', 'Croconaw')
  await expectFocusAfter('End', 'Ampharos')
  await app.expectInClear(app.slot('Ampharos'))
  await expectFocusAfter('ArrowDown', 'Ampharos')
  await expectFocusAfter('ArrowRight', 'Ampharos')
  await expectFocusAfter('Tab', 'Fill Johto 2')
  await expectFocusAfter('Tab', 'Bellossom')
  await expectFocusAfter('Shift+Tab', 'Fill Johto 2')
  await expectFocusAfter('Shift+Tab', 'Ampharos')
  await expectFocusAfter('Home', 'Chikorita')

  await keyboard.press('Space')
  await expect(app.slot('Chikorita')).toHaveAttribute('aria-pressed', 'true')
  await keyboard.press('Enter')
  await expect(app.slot('Chikorita')).toHaveAttribute('aria-pressed', 'false')

  // Coming back up to a box's button never leaves it under the header. Holding Enter fills once.
  await app.slot('Chikorita').evaluate((slot) => slot.scrollIntoView({ block: 'start' }))
  await expectFocusAfter('Shift+Tab', 'Fill Johto 1')
  await app.expectInClear(app.slot('Fill Johto 1'))
  await keyboard.down('Enter')
  await keyboard.down('Enter')
  await keyboard.up('Enter')
  await expect(app.slot('Empty Johto 1')).toBeFocused()

  // Johto 4 holds ten, so its second row ends early.
  await app.slot('Raikou').focus()
  await expectFocusAfter('End', 'Celebi')
  await expectFocusAfter('ArrowRight', 'Celebi')
  await expectFocusAfter('ArrowDown', 'Celebi')
})

test.describe('name label', () => {
  test('shows on hover, and Escape hides it', async ({ app, isMobile }) => {
    test.skip(isMobile, 'phones have no hover')
    await app.open('#kanto')
    await expect(app.label('Bulbasaur')).toHaveCount(0)
    await app.slot('Bulbasaur').hover()
    await expect(app.label('Bulbasaur')).toBeVisible()
    await app.slot('Ivysaur').hover()
    await expect(app.label('Ivysaur')).toBeVisible()
    await expect(app.label('Bulbasaur')).toHaveCount(0)
    await app.page.keyboard.press('Escape')
    await expect(app.label('Ivysaur')).toHaveCount(0)
  })

  test('shows on keyboard focus, and Escape hides it', async ({ app }) => {
    await app.open('#kanto')
    await app.find('Ivysaur')
    await app.page.keyboard.press('ArrowLeft')
    await expect(app.label('Bulbasaur')).toBeVisible()
    await app.page.keyboard.press('Escape')
    await expect(app.label('Bulbasaur')).toHaveCount(0)
    await expect(app.slot('Bulbasaur')).toBeFocused()
  })

  test('is never cut off at the screen edges or under the header', async ({ app }) => {
    await app.page.setViewportSize({ width: 360, height: 640 })
    await app.open('#kalos')
    const slots = app.box('Kalos Alternate').locator('[data-id]')
    await expect(slots).toHaveCount(30)

    await app.find('Pyroar (Female)')
    for (const row of [0, 2]) {
      for (const column of [0, 5]) {
        const slot = slots.nth(row * 6 + column)
        // As far up as it goes without slipping under the header itself.
        await slot.evaluate((element) => {
          element.focus({ preventScroll: true })
          element.scrollIntoView({ block: 'start', behavior: 'instant' })
        })
        const label = app.label((await slot.getAttribute('aria-label'))!)
        await expect(label).toBeVisible()
        await app.expectInClear(label)
      }
    }
  })
})

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true })

  test('the name label shows after a tap and goes away by itself', async ({ app }) => {
    await app.page.clock.install()
    await app.open('#kanto')
    await app.slot('Bulbasaur').tap()
    await expect(app.label('Bulbasaur')).toBeVisible()
    await app.page.clock.fastForward(4000)
    await expect(app.label('Bulbasaur')).toHaveCount(0)
  })
})

test('reduced motion: a found Pokémon is jumped to, and nothing grows or moves', async ({
  app,
}) => {
  await app.page.emulateMedia({ reducedMotion: 'reduce' })
  await app.open()
  const jumps = await app.page.evaluateHandle(() => {
    const positions = new Set<number>()
    addEventListener('scroll', () => positions.add(scrollY))
    return positions
  })

  const animated = await app.page.evaluateHandle(() => {
    const properties = new Set<string>()
    addEventListener('transitionrun', (event) => properties.add(event.propertyName))
    addEventListener('animationstart', (event) => properties.add(event.animationName))
    return properties
  })

  await app.find('Floette (Eternal)')
  await app.expectFound('Floette (Eternal)')
  expect(await jumps.evaluate((positions) => positions.size)).toBe(1)
  await expect(app.lift).toHaveCount(0)
  const fades = ['opacity', 'outline-color']
  expect(await animated.evaluate((properties) => [...properties])).toEqual(
    expect.arrayContaining(['opacity']),
  )
  expect(
    (await animated.evaluate((properties) => [...properties])).filter((p) => !fades.includes(p)),
  ).toEqual([])
})
