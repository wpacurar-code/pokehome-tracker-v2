import { beforeEach, expect, test, vi } from 'vitest'

const key = 'pokehome-tracker-v2:progress'

const stored = new Map<string, string>()
const setItem = vi.fn((name: string, value: string) => void stored.set(name, value))

const save = (...registered: string[]) =>
  stored.set(key, JSON.stringify({ version: 1, registered }))

const saved = (): unknown => JSON.parse(stored.get(key) ?? '{}').registered

async function openApp() {
  const { useProgress } = await import('../../src/composables/useProgress')
  return useProgress()
}

beforeEach(() => {
  vi.resetModules()
  setItem.mockClear()
  stored.clear()
  vi.stubGlobal('window', new EventTarget())
  vi.stubGlobal('localStorage', { getItem: (name: string) => stored.get(name) ?? null, setItem })
})

test('saves every toggle', async () => {
  const { registered, toggle } = await openApp()
  toggle('mew')
  toggle('bulbasaur')
  expect(saved()).toEqual(['bulbasaur', 'mew'])
  toggle('mew')
  expect(saved()).toEqual(['bulbasaur'])
  expect([...registered]).toEqual(['bulbasaur'])
})

test('keeps what another tab saved in the meantime', async () => {
  const { registered, toggle } = await openApp()
  save('pikachu')
  toggle('mew')
  expect(saved()).toEqual(['pikachu', 'mew'])
  expect(registered.has('pikachu')).toBe(true)
})

test('keeps IDs from a newer deploy without counting them', async () => {
  save('mew', 'missingno')
  const { registered, toggle } = await openApp()
  expect(registered.size).toBe(1)
  toggle('mewtwo')
  expect(saved()).toEqual(['mewtwo', 'mew', 'missingno'])
})

test('saves earlier changes once saving works again', async () => {
  const { registered, saveFailed, toggle } = await openApp()
  const refuse = () => {
    throw new Error('Quota exceeded')
  }
  setItem.mockImplementationOnce(refuse).mockImplementationOnce(refuse)

  toggle('mew')
  toggle('pikachu')
  expect(saveFailed.value).toBe(true)
  expect(registered.size).toBe(2)
  expect(stored.has(key)).toBe(false)

  toggle('bulbasaur')
  expect(saveFailed.value).toBe(false)
  expect(saved()).toEqual(['bulbasaur', 'pikachu', 'mew'])
})
