import { entries, type Entry } from '../data/dex'

const limit = 8

const symbols: Record<string, string> = {
  '♀': ' female ',
  '♂': ' male ',
  '?': ' question mark ',
  '!': ' exclamation mark ',
}

/** "Flabébé (Yellow)" → ["flabebe", "yellow"], "Farfetch'd" → ["farfetchd"] */
function toWords(text: string): string[] {
  const plain = text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[♀♂?!]/g, (symbol) => symbols[symbol] ?? '')
    .replace(/[\p{M}'’]/gu, '')
  return plain.match(/[\p{L}\p{N}]+/gu) ?? []
}

const index = entries.map((entry) => {
  const words = toWords(entry.name)
  return { entry, words, joined: words.join('') }
})

/** Best match first: the exact name, the start of a name, words in any order, any part of a name. */
export function search(query: string): Entry[] {
  const queryWords = toWords(query)
  const queryJoined = queryWords.join('')
  if (!queryJoined) return []

  const exact: Entry[] = []
  const starts: Entry[] = []
  const anyOrder: Entry[] = []
  const contains: Entry[] = []

  for (const { entry, words, joined } of index) {
    if (joined === queryJoined) exact.push(entry)
    else if (joined.startsWith(queryJoined)) starts.push(entry)
    else if (queryWords.every((part) => words.some((word) => word.startsWith(part))))
      anyOrder.push(entry)
    else if (joined.includes(queryJoined)) contains.push(entry)
  }
  return [...exact, ...starts, ...anyOrder, ...contains].slice(0, limit)
}
