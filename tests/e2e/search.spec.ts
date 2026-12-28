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

  test('new suggestions start at the top of a list that was scrolled', async ({ app }) => {
    await app.page.setViewportSize({ width: 700, height: 300 })
    const list = app.page.getByRole('listbox')
    const scrollTop = () => list.evaluate((element) => element.scrollTop)
    await app.search.fill('a')
    await app.search.press('ArrowUp')
    await expect.poll(scrollTop).toBeGreaterThan(0)
    await app.search.fill('an')
    await expect.poll(scrollTop).toBe(0)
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

  test('the lifted copy still shows that a Pokémon is registered, then goes away', async ({
    app,
  }) => {
    await app.seed(progressOf(['mew']))
    await app.open('#kanto')
    await app.slot('Mew').scrollIntoViewIfNeeded()
    await expect(app.slot('Mew').getByRole('presentation')).toBeVisible()
    const before = await look(app, 'Mew')
    const tick = () =>
      app.lift.evaluate(
        (lift) => getComputedStyle(lift.querySelector('.tile')!, '::after').backgroundImage,
      )

    await app.find('mew')
    await app.expectFound('Mew')
    expect(await tick()).toBe(before.backgroundImage)
    await expect(app.slot('Mew')).toHaveAttribute('aria-pressed', 'true')

    await expect(app.lift).toHaveCount(0)
    expect(await look(app, 'Mew')).toEqual(before)
  })

  for (const second of ['Mewtwo', 'Mew']) {
    test(`a second search lifts for its own full time: Mew, ${second}`, async ({ app }) => {
      await app.page.clock.install()
      await app.open('#kanto')
      await app.find('Mew')
      await app.expectFound('Mew')
      await app.page.clock.pauseAt(await app.page.evaluate(() => Date.now() + 500))

      await app.search.fill(second)
      await app.search.press('Enter')
      await app.page.clock.runFor(1000)
      await expect(app.slot(second).locator(app.lift)).toBeVisible()
      await expect(app.lift).toHaveCount(1)
      await app.page.clock.runFor(3000)
      await expect(app.lift).toHaveCount(0)
    })
  }

  for (const [from, name] of [
    ['kanto', 'Mewtwo'],
    ['paldea', 'Chikorita'],
  ]) {
    test(`the lift waits until the page is still: ${name} from ${from}`, async ({ app }) => {
      await app.open(`#${from}`)
      if (from === 'paldea') await app.page.evaluate(() => scrollTo(0, document.body.scrollHeight))
      const moves = await app.page.evaluateHandle(() => {
        const positions: number[] = []
        addEventListener('scroll', () => document.querySelector('.lift') && positions.push(scrollY))
        return positions
      })
      await app.find(name!)
      await app.expectFound(name!)
      expect(await moves.jsonValue()).toEqual([])
    })
  }

  test('a resting mouse takes neither the label nor the front', async ({ app, isMobile }) => {
    test.skip(isMobile, 'phones have no hover')
    await app.open('#kanto')
    await app.slot('Venusaur').hover()
    await app.find('Ivysaur')
    await app.expectFound('Ivysaur')
    const layer = (name: string) =>
      app.slot(name).evaluate((slot) => Number(getComputedStyle(slot).zIndex))
    expect(await layer('Ivysaur')).toBeGreaterThan(await layer('Venusaur'))

    await app.find('Mewtwo')
    await app.expectFound('Mewtwo')
    await expect(app.label('Mewtwo')).toBeVisible()
  })

  test('a moving mouse takes the label', async ({ app, isMobile }) => {
    test.skip(isMobile, 'phones have no hover')
    await app.open('#kanto')
    await app.slot('Venusaur').hover()
    await app.find('Ivysaur')
    await app.expectFound('Ivysaur')
    await app.slot('Charizard').hover()
    await expect(app.page.locator('.located')).toHaveCount(1)
    await expect(app.label('Charizard')).toBeVisible()
    await expect(app.label('Ivysaur')).toHaveCount(0)
  })

  test('whatever someone does next ends it early', async ({ app }) => {
    await app.open('#kanto')
    await app.find('Ivysaur')
    await app.expectFound('Ivysaur')
    await app.page.keyboard.press('ArrowLeft')
    await expect(app.page.locator('.located')).toHaveCount(0, { timeout: 300 })
    await expect(app.slot('Bulbasaur')).toBeFocused()

    await app.find('Ivysaur')
    await app.expectFound('Ivysaur')
    await app.press(app.slot('Ivysaur'))
    await expect(app.page.locator('.located')).toHaveCount(0, { timeout: 300 })
    await expect(app.slot('Ivysaur')).toHaveAttribute('aria-pressed', 'true')
  })
})
