import { expect, progressOf, test, type App } from './app'

test.describe('suggestions', () => {
  test.beforeEach(({ app }) => app.open('#kanto'))

  test('there are at most eight, names starting with the query first', async ({ app }) => {
    await app.search.fill('king')
    await expect(app.suggestions).toHaveCount(8)

    const startsWithQuery = (await app.suggestions.allInnerTexts()).map((name) =>
      /^king/i.test(name),
    )
    expect(startsWithQuery).toContain(true)
    expect(startsWithQuery).toContain(false)
    expect(startsWithQuery).toEqual(startsWithQuery.toSorted().reverse())
  })

  for (const [query, name] of [
    ['mr mime', 'Mr. Mime'],
    ["farfetch'd", "Farfetch'd"],
    ['farfetch’d', "Farfetch'd"],
    ['flabebe', 'Flabébé'],
    ['alolan raichu', 'Alolan Raichu'],
    ['unown ?', 'Unown (?)'],
    ['nidoran female', 'Nidoran♀'],
    ['  PIKACHU ', 'Pikachu'],
  ] as const) {
    test(`"${query}" finds ${name}`, async ({ app }) => {
      await app.search.fill(query)
      await expect(app.suggestions.first()).toHaveText(name)
    })
  }

  test('arrow keys wrap around, and Enter picks the highlighted one', async ({ app }) => {
    const highlighted = app.page.getByRole('option', { selected: true })
    await app.search.fill('king')
    await expect(app.suggestions).toHaveCount(8)
    await expect(highlighted).toHaveCount(0)
    const names = await app.suggestions.allInnerTexts()

    for (const [key, index] of [
      ['ArrowUp', 7],
      ['ArrowDown', 0],
      ['ArrowUp', 7],
      ['ArrowDown', 0],
      ['ArrowDown', 1],
    ] as const) {
      await app.search.press(key)
      await expect(highlighted).toHaveText(names[index]!)
      const id = await highlighted.getAttribute('id')
      await expect(app.search).toHaveAttribute('aria-activedescendant', id!)
    }

    await app.search.press('Enter')
    await app.expectFound(names[1]!)
  })

  test('Enter alone takes the exact name, otherwise the first suggestion', async ({ app }) => {
    await app.find('mew')
    await app.expectFound('Mew')
    await app.find('charm')
    await app.expectFound('Charmander')
  })

  test('Escape closes them', async ({ app }) => {
    await app.search.fill('char')
    await expect(app.search).toHaveAttribute('aria-expanded', 'true')
    await app.search.press('Escape')
    await expect(app.suggestions).toHaveCount(0)
    await expect(app.search).toHaveAttribute('aria-expanded', 'false')
    await expect(app.search).toBeFocused()
  })

  test('typing leaves the page where it is', async ({ app }) => {
    const scrollY = () => app.page.evaluate(() => window.scrollY)
    await app.page.evaluate(() => window.scrollTo(0, 500))
    await app.search.click()
    const before = await scrollY()

    await app.search.pressSequentially('pika')
    await app.search.press('Backspace')
    await expect(app.suggestions).not.toHaveCount(0)
    expect(await scrollY()).toBe(before)
  })

  test('× clears the search and keeps the cursor in it', async ({ app }) => {
    const clear = app.page.getByRole('button', { name: 'Clear search' })
    await expect(clear).toBeHidden()
    await app.search.fill('char')
    await app.press(clear)
    await expect(app.search).toHaveValue('')
    await expect(app.search).toBeFocused()
    await expect(app.suggestions).toHaveCount(0)
  })

  test('a click or tap picks one', async ({ app }) => {
    await app.search.fill('mew')
    await app.press(app.suggestions.getByText('Mewtwo', { exact: true }))
    await app.expectFound('Mewtwo')
    await expect(app.suggestions).toHaveCount(0)
  })

  test('no match says so, and Enter leaves everything as it is', async ({ app }) => {
    await app.search.fill('agumon')
    await expect(app.page.getByRole('status')).toHaveText(/^No Pokémon/)
    await expect(app.suggestions).toHaveCount(0)
    await app.search.press('Enter')
    await expect(app.search).toHaveValue('agumon')
    await app.expectView('Kanto', '#kanto')

    await app.search.fill('mew')
    await expect(app.page.getByRole('status')).toBeEmpty()
  })
})

test.describe('finding', () => {
  test('a Pokémon from another region opens its tab', async ({ app }) => {
    await app.open('#kanto')
    await app.find('Floette (Eternal)')
    await app.expectView('Paldea', '#paldea')
    await app.expectFound('Floette (Eternal)')

    await app.page.goBack()
    await app.expectView('Kanto', '#kanto')
  })

  test('National stays open and scrolls the whole way, in both directions', async ({ app }) => {
    await app.open()
    for (const name of [
      'Floette (Eternal)',
      'Bulbasaur',
      'Hisuian Decidueye',
      'Mew',
      'Sprigatito',
    ]) {
      await app.find(name)
      await app.expectFound(name)
    }
    await app.expectView('National', '')
  })

  test('holding Enter does not register the found Pokémon', async ({ app }) => {
    const { keyboard } = app.page
    await app.open('#kanto')
    await app.search.fill('Mew')
    await keyboard.down('Enter')
    await app.expectFound('Mew')
    await keyboard.down('Enter')
    await keyboard.up('Enter')
    await expect(app.slot('Mew')).toHaveAttribute('aria-pressed', 'false')
  })

  const look = (app: App, name: string) =>
    app.slot(name).evaluate((slot) => {
      const { backgroundColor, borderColor } = getComputedStyle(slot)
      const { content, width, backgroundImage } = getComputedStyle(slot, '::after')
      const { opacity } = getComputedStyle(slot.querySelector('img')!)
      return { backgroundColor, borderColor, content, width, backgroundImage, opacity }
    })

  test('the ring lasts about four seconds and hides nothing', async ({ app }) => {
    await app.page.clock.install()
    await app.seed(progressOf(['mew']))
    await app.open('#kanto')
    await app.slot('Mew').scrollIntoViewIfNeeded()
    await expect(app.slot('Mew').getByRole('presentation')).toBeVisible()
    const before = await look(app, 'Mew')

    await app.find('mew')
    await app.expectFound('Mew')
    expect(await look(app, 'Mew')).toEqual(before)
    await expect(app.slot('Mew')).toHaveAttribute('aria-pressed', 'true')

    await app.page.clock.fastForward(5000)
    await expect(app.ring).toHaveCount(0)
  })

  for (const second of ['Mewtwo', 'Mew']) {
    test(`a second search moves the ring for its own four seconds: Mew, ${second}`, async ({
      app,
    }) => {
      await app.page.clock.install()
      await app.open('#kanto')
      await app.find('Mew')
      await app.expectFound('Mew')
      await app.page.clock.pauseAt(await app.page.evaluate(() => Date.now() + 2000))

      await app.search.fill(second)
      await app.search.press('Enter')
      await expect(app.slot(second).locator(app.ring)).toBeVisible()
      await expect(app.ring).toHaveCount(1)

      await app.page.clock.runFor(3000)
      await expect(app.slot(second).locator(app.ring)).toBeVisible()
      await app.page.clock.runFor(2000)
      await expect(app.ring).toHaveCount(0)
    })
  }
})
