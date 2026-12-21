import { expect, regionTitles, test, type App } from './app'

const scrollY = (app: App) => app.page.evaluate(() => window.scrollY)
const scrollDown = (app: App) => app.page.evaluate(() => window.scrollTo(0, 1500))

test('National is the default and shows all nine regions', async ({ app }) => {
  await app.open()
  await expect(app.tabs).toHaveText(['National', ...regionTitles])
  await expect(app.regions).toHaveCount(9)
  await app.expectView('National', '')
})

test('each region tab shows only its region, and its tab stays in sight', async ({ app }) => {
  await app.open()
  for (const title of [...regionTitles, 'National']) {
    await app.press(app.tab(title))
    await app.expectView(title, `#${title.toLowerCase()}`)
    await app.expectInSight(app.tab(title))
  }
})

test('a link to a region opens it, also after a reload', async ({ app }) => {
  await app.open('#paldea')
  await app.expectView('Paldea', '#paldea')
  await app.expectInSight(app.tab('Paldea'))

  await app.page.reload()
  await app.expectView('Paldea', '#paldea')
})

test('browser history moves between tabs', async ({ app }) => {
  await app.open()
  await app.press(app.tab('Johto'))
  await app.press(app.tab('Unova'))
  await app.expectView('Unova', '#unova')

  await app.page.goBack()
  await app.expectView('Johto', '#johto')
  await app.page.goBack()
  await app.expectView('National', '')
  await app.page.goForward()
  await app.expectView('Johto', '#johto')
})

for (const hash of ['#orre', '#constructor', '#%E0%A4%A']) {
  test(`an unknown address opens National: ${hash}`, async ({ app }) => {
    await app.open(hash)
    await app.expectView('National', hash)
  })
}

test('choosing the open tab adds nothing to the history', async ({ app }) => {
  await app.open()
  await app.press(app.tab('National'))
  await app.press(app.page.getByRole('link', { name: 'Pokehome Tracker' }))
  await app.expectView('National', '')
})

test('choosing a tab goes to the top, even the current one', async ({ app }) => {
  await app.open()
  for (const title of ['Kanto', 'Kanto', 'National', 'National']) {
    await scrollDown(app)
    expect(await scrollY(app)).toBeGreaterThan(0)
    await app.press(app.tab(title))
    await expect.poll(() => scrollY(app)).toBe(0)
    await expect(app.tab(title)).toHaveAttribute('aria-current', 'page')
  }
})
