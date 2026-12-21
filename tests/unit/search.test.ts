import { expect, test } from 'vitest'
import { entries } from '../../src/data/dex'
import { search } from '../../src/lib/search'

const names = (query: string) => search(query).map((entry) => entry.name)

test.each([
  ['mr mime', 'Mr. Mime'],
  ['MRMIME', 'Mr. Mime'],
  ['farfetchd', "Farfetch'd"],
  ['farfetch’d', "Farfetch'd"],
  ['flabebe', 'Flabébé'],
  ['Flabébé', 'Flabébé'],
  ['ho oh', 'Ho-Oh'],
  ['hooh', 'Ho-Oh'],
  ['type null', 'Type: Null'],
  ['nidoran f', 'Nidoran♀'],
  ['nidoran female', 'Nidoran♀'],
  ['nidoran♀', 'Nidoran♀'],
  ['nidoran m', 'Nidoran♂'],
  ['nidoran male', 'Nidoran♂'],
  ['unown ?', 'Unown (?)'],
  ['unown !', 'Unown (!)'],
  ['unown question mark', 'Unown (?)'],
  ['unown f', 'Unown (F)'],
  ['alolan raichu', 'Alolan Raichu'],
  ['raichu alolan', 'Alolan Raichu'],
  ['female pikachu', 'Pikachu (Female)'],
  ['matcha star alcremie', 'Alcremie (Matcha Cream, Star Sweet)'],
  ['zygarde 10%', 'Zygarde (10%, Aura Break)'],
  ['mew', 'Mew'],
])('%s finds %s first', (query, name) => {
  expect(names(query)[0]).toBe(name)
})

test('names that start with the query come before other matches', () => {
  expect(names('char')).toEqual([
    'Charmander',
    'Charmeleon',
    'Charizard',
    'Charjabug',
    'Charcadet',
    'Chimchar',
    'Pecharunt',
  ])
  expect(names('mime')).toEqual(['Mime Jr.', 'Mr. Mime', 'Galarian Mr. Mime'])
})

test('finds a part of a name', () => {
  expect(names('zard')).toEqual(['Charizard'])
})

test('returns at most 8 suggestions', () => {
  expect(search('a')).toHaveLength(8)
})

test.each(['', '   ', '-', 'missingno', 'ピカチュウ'])('"%s" finds nothing', (query) => {
  expect(search(query)).toEqual([])
})

test('every full name finds its own entry first', () => {
  for (const entry of entries) expect(search(entry.name)[0]).toBe(entry)
})
