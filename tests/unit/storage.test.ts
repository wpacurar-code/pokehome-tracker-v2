import { beforeEach, expect, test, vi } from 'vitest'
import { readProgress, writeProgress } from '../../src/lib/storage'

const key = 'pokehome-tracker-v2:progress'
const unreadableKey = 'pokehome-tracker-v2:unreadable'

const stored = new Map<string, string>()

beforeEach(() => {
  stored.clear()
  vi.stubGlobal('localStorage', {
    getItem: (name: string) => stored.get(name) ?? null,
    setItem: (name: string, value: string) => stored.set(name, value),
  })
})

test('starts empty', () => {
  expect(readProgress()).toEqual(new Set())
  expect(stored.size).toBe(0)
})

test('saves in dex order and reads it back', () => {
  writeProgress(new Set(['mew', 'ivysaur', 'bulbasaur']))
  expect(stored.get(key)).toBe('{"version":1,"registered":["bulbasaur","ivysaur","mew"]}')
  expect(readProgress()).toEqual(new Set(['bulbasaur', 'ivysaur', 'mew']))
})

test('keeps IDs it does not know and drops anything that is not an ID', () => {
  stored.set(key, JSON.stringify({ version: 1, registered: ['missingno', 'mew', 7, null] }))
  writeProgress(readProgress())
  expect(stored.get(key)).toBe('{"version":1,"registered":["mew","missingno"]}')
})

test.each([
  'not json',
  'null',
  '[]',
  '{}',
  '{"version":1}',
  '{"version":1,"registered":"mew"}',
  '{"version":"1","registered":["mew"]}',
])('keeps a copy of unreadable data and starts empty: %s', (raw) => {
  stored.set(key, raw)
  expect(readProgress()).toEqual(new Set())
  expect(stored.get(unreadableKey)).toBe(raw)
})

test('refuses data from a newer version and leaves it alone', () => {
  const raw = '{"version":2,"registered":{"mew":true}}'
  stored.set(key, raw)
  expect(() => readProgress()).toThrow('newer version')
  expect([...stored]).toEqual([[key, raw]])
})
