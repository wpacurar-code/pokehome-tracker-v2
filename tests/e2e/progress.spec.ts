import { allIds, App, expect, progressKey, progressOf, test } from './app'

const stored = (app: App, key: string) => app.page.evaluate((key) => localStorage.getItem(key), key)

test('a click registers, a second click unregisters, and both survive a reload', async ({
  app,
}) => {
  const pikachu = app.slot('Pikachu')
  await app.open()
  await app.expectCount(0)
  await expect(pikachu).toHaveAttribute('aria-pressed', 'false')

  await app.press(pikachu)
  await expect(pikachu).toHaveAttribute('aria-pressed', 'true')
  await app.expectCount(1)

  await app.page.reload()
  await expect(pikachu).toHaveAttribute('aria-pressed', 'true')
  await app.expectCount(1)

  await app.press(pikachu)
  await expect(pikachu).toHaveAttribute('aria-pressed', 'false')
  await app.expectCount(0)

  await app.page.reload()
  await expect(pikachu).toHaveAttribute('aria-pressed', 'false')
  await app.expectCount(0)
})

test('the two 10% Zygarde are registered separately', async ({ app }) => {
  const auraBreak = app.slot('Zygarde (10%, Aura Break)')
  const powerConstruct = app.slot('Zygarde (10%, Power Construct)')
  await app.open('#kalos')

  await app.press(auraBreak)
  await expect(auraBreak).toHaveAttribute('aria-pressed', 'true')
  await expect(powerConstruct).toHaveAttribute('aria-pressed', 'false')

  await app.press(powerConstruct)
  await app.press(auraBreak)
  await expect(auraBreak).toHaveAttribute('aria-pressed', 'false')
  await expect(powerConstruct).toHaveAttribute('aria-pressed', 'true')
  await app.expectCount(1)
})

test('the last Pokémon completes the collection', async ({ app }) => {
  await app.seed(progressOf(allIds.filter((id) => id !== 'zygarde-10-power-construct')))
  await app.open()
  await app.expectCount(allIds.length - 1)

  await app.press(app.slot('Zygarde (10%, Power Construct)'))
  await app.expectCount(allIds.length)
  await expect(app.page.getByRole('button', { pressed: true })).toHaveCount(allIds.length)

  await app.page.reload()
  await app.expectCount(allIds.length)
})

test('two open tabs stay in sync and lose nothing', async ({ app, context, hasTouch }) => {
  const other = new App(await context.newPage(), hasTouch)
  await app.open('#kanto')
  await other.open('#kanto')

  await app.press(app.slot('Bulbasaur'))
  await expect(other.slot('Bulbasaur')).toHaveAttribute('aria-pressed', 'true')
  await other.press(other.slot('Bulbasaur'))
  await expect(app.slot('Bulbasaur')).toHaveAttribute('aria-pressed', 'false')

  const names = ['Ivysaur', 'Venusaur', 'Charmander', 'Charmeleon', 'Charizard', 'Squirtle']
  for (const [turn, name] of names.entries()) {
    const tab = turn % 2 === 0 ? app : other
    await tab.press(tab.slot(name))
  }

  for (const tab of [app, other]) {
    await tab.expectCount(names.length)
    await tab.page.reload()
    await tab.expectCount(names.length)
  }
})

for (const raw of ['{"version":1,"regis', '{"version":1}', '["bulbasaur"]', 'null']) {
  test(`unreadable progress is set aside, not lost: ${raw}`, async ({ app }) => {
    await app.seed(raw)
    await app.open('#kanto')
    await app.expectCount(0)

    await app.press(app.slot('Bulbasaur'))
    await app.page.reload()
    await app.expectCount(1)
    expect(await stored(app, 'pokehome-tracker-v2:unreadable')).toBe(raw)
    expect(await stored(app, progressKey)).toBe(progressOf(['bulbasaur']))
  })
}

for (const blocked of ['writes', 'all storage'] as const) {
  test(`when the browser refuses ${blocked}, registering still works and a notice says so`, async ({
    app,
  }) => {
    await app.page.addInitScript((blocked) => {
      const refuse = () => {
        throw new DOMException('Refused by the test', 'QuotaExceededError')
      }
      if (blocked === 'writes') Storage.prototype.setItem = refuse
      else Object.defineProperty(window, 'localStorage', { get: refuse })
    }, blocked)
    await app.open('#kanto')

    await app.press(app.slot('Bulbasaur'))
    await app.expectInSight(app.page.getByRole('alert'))
    await expect(app.slot('Bulbasaur')).toHaveAttribute('aria-pressed', 'true')
    await app.expectCount(1)

    await app.press(app.slot('Bulbasaur'))
    await expect(app.slot('Bulbasaur')).toHaveAttribute('aria-pressed', 'false')
    await app.expectCount(0)
  })
}

test('the notice never covers the focused Pokémon', async ({ app }) => {
  await app.page.setViewportSize({ width: 390, height: 700 })
  await app.page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Refused by the test', 'QuotaExceededError')
    }
  })
  await app.open('#kanto')
  await app.press(app.slot('Bulbasaur'))
  const notice = (await app.page.getByRole('alert').boundingBox())!

  await app.slot('Nidoqueen').focus()
  for (const name of ['Vulpix', 'Oddish', 'Venomoth', 'Golduck']) {
    await app.page.keyboard.press('ArrowDown')
    await expect(app.slot(name)).toBeFocused()
    // Phones scroll a moment after the focus moves.
    await expect
      .poll(async () => {
        const slot = (await app.slot(name).boundingBox())!
        return slot.y + slot.height
      }, name)
      .toBeLessThanOrEqual(notice.y)
  }
})

test('the button in a box fills the gaps, then empties only that box', async ({ app }) => {
  await app.seed(progressOf(['bulbasaur', 'nidoqueen']))
  await app.open('#kanto')
  const kanto1 = app.box('Kanto 1')

  await app.press(kanto1.getByRole('button', { name: 'Fill Kanto 1' }))
  await app.expectCount(31)
  await expect(kanto1.getByRole('button', { pressed: true })).toHaveCount(30)
  await app.page.reload()
  await app.expectCount(31)

  await app.press(kanto1.getByRole('button', { name: 'Empty Kanto 1' }))
  await app.expectCount(1)
  await app.page.reload()
  await app.expectCount(1)
})

test('registering the last Pokémon by hand makes a box full', async ({ app }) => {
  await app.open('#kanto')
  await expect(app.slot('Fill Kanto 6')).toBeVisible()
  await app.press(app.slot('Mew'))
  await expect(app.slot('Empty Kanto 6')).toBeVisible()
})
