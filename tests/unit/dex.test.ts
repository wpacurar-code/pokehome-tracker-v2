import { readdirSync } from 'node:fs'
import { expect, test } from 'vitest'
import { entries, regions, total } from '../../src/data/dex'
import oldLayout from '../fixtures/old-layout.json'

const boxes = regions.flatMap((region) => region.boxes)

function box(title: string) {
  const ids = boxes.find((box) => box.title === title)?.entries.map((entry) => entry.id)
  if (!ids) throw new Error(`No box called ${title}`)
  return ids
}

// The only entries that differ from the old app. Their positions are unchanged.
const replaced = [
  { box: 'Kalos Alternate 2', index: 2, from: 'zygarde-10', to: 'zygarde-10-power-construct' },
  { box: 'Paldea Alternate', index: 1, from: 'maushold-family4', to: 'maushold-family3' },
]

test('every Pokémon is in the same position as in the old app', () => {
  const expected = structuredClone(oldLayout)
  for (const { box, index, from, to } of replaced) {
    const { ids } = expected.flatMap((region) => region.boxes).find(({ title }) => title === box)!
    expect(ids[index]).toBe(from)
    ids[index] = to
  }

  const actual = regions.map(({ id, title, boxes }) => ({
    id,
    title,
    boxes: boxes.map(({ title, entries }) => ({ title, ids: entries.map((entry) => entry.id) })),
  }))
  expect(actual).toEqual(expected)
})

test('there are 9 regions, 64 boxes and 1395 Pokémon', () => {
  expect(regions).toHaveLength(9)
  expect(boxes).toHaveLength(64)
  expect(total).toBe(1395)
})

test('every box holds 1 to 30 Pokémon', () => {
  for (const { title, entries } of boxes) {
    expect(entries.length, title).toBeGreaterThanOrEqual(1)
    expect(entries.length, title).toBeLessThanOrEqual(30)
  }
})

test('Kanto 1 is full and Kanto 6 holds only Mew', () => {
  expect(box('Kanto 1')).toHaveLength(30)
  expect(box('Kanto 6')).toEqual(['mew'])
})

test('IDs and names are unique', () => {
  expect(new Set(entries.map((entry) => entry.id)).size).toBe(total)
  expect(new Set(entries.map((entry) => entry.name)).size).toBe(total)
})

test.each(['v1', 'v1-small'])(
  'every Pokémon has a sprite in %s and there are no extra files',
  (folder) => {
    const files = readdirSync(`public/sprites/${folder}`).sort()
    expect(files).toEqual(entries.map((entry) => `${entry.id}.webp`).sort())
  },
)

test.each([
  ['nidoran-f', 'Nidoran♀'],
  ['nidoran-m', 'Nidoran♂'],
  ['venusaur-f', 'Venusaur (Female)'],
  ['unown-f', 'Unown (F)'],
  ['unown-m', 'Unown (M)'],
  ['unown-em', 'Unown (!)'],
  ['unown-qm', 'Unown (?)'],
  ['farfetchd-galarian', "Galarian Farfetch'd"],
  ['mr-mime', 'Mr. Mime'],
  ['mime-jr', 'Mime Jr.'],
  ['ho-oh', 'Ho-Oh'],
  ['porygon-z', 'Porygon-Z'],
  ['flabebe', 'Flabébé'],
  ['type-null', 'Type: Null'],
  ['kommo-o', 'Kommo-o'],
  ['tapu-koko', 'Tapu Koko'],
  ['chien-pao', 'Chien-Pao'],
  ['great-tusk', 'Great Tusk'],
  ['raichu-alolan', 'Alolan Raichu'],
  ['sneasel-hisuian-f', 'Hisuian Sneasel (Female)'],
  ['tauros-paldean-blaze', 'Paldean Tauros (Blaze Breed)'],
  ['vivillon-poke-ball', 'Vivillon (Poké Ball)'],
  ['alcremie-ruby-cream-berry', 'Alcremie (Ruby Cream, Berry Sweet)'],
  ['maushold', 'Maushold'],
  ['maushold-family3', 'Maushold (Family of Three)'],
  ['zygarde', 'Zygarde (50%, Aura Break)'],
  ['zygarde-50', 'Zygarde (50%, Power Construct)'],
  ['zygarde-10', 'Zygarde (10%, Aura Break)'],
  ['zygarde-10-power-construct', 'Zygarde (10%, Power Construct)'],
])('%s is called %s', (id, name) => {
  expect(entries.find((entry) => entry.id === id)?.name).toBe(name)
})
