// Usage: node scripts/import-dex.mjs <path to the old script.js>
import { readFileSync, writeFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

// Species with punctuation or several words in their name.
const species = {
  farfetchd: "Farfetch'd",
  'mr-mime': 'Mr. Mime',
  'ho-oh': 'Ho-Oh',
  'mime-jr': 'Mime Jr.',
  'porygon-z': 'Porygon-Z',
  flabebe: 'Flabébé',
  'type-null': 'Type: Null',
  'jangmo-o': 'Jangmo-o',
  'hakamo-o': 'Hakamo-o',
  'kommo-o': 'Kommo-o',
  'tapu-koko': 'Tapu Koko',
  'tapu-lele': 'Tapu Lele',
  'tapu-bulu': 'Tapu Bulu',
  'tapu-fini': 'Tapu Fini',
  sirfetchd: "Sirfetch'd",
  'mr-rime': 'Mr. Rime',
  'great-tusk': 'Great Tusk',
  'scream-tail': 'Scream Tail',
  'brute-bonnet': 'Brute Bonnet',
  'flutter-mane': 'Flutter Mane',
  'slither-wing': 'Slither Wing',
  'sandy-shocks': 'Sandy Shocks',
  'iron-treads': 'Iron Treads',
  'iron-bundle': 'Iron Bundle',
  'iron-hands': 'Iron Hands',
  'iron-jugulis': 'Iron Jugulis',
  'iron-moth': 'Iron Moth',
  'iron-thorns': 'Iron Thorns',
  'wo-chien': 'Wo-Chien',
  'chien-pao': 'Chien-Pao',
  'ting-lu': 'Ting-Lu',
  'chi-yu': 'Chi-Yu',
  'roaring-moon': 'Roaring Moon',
  'iron-valiant': 'Iron Valiant',
  'walking-wake': 'Walking Wake',
  'iron-leaves': 'Iron Leaves',
  'gouging-fire': 'Gouging Fire',
  'raging-bolt': 'Raging Bolt',
  'iron-boulder': 'Iron Boulder',
  'iron-crown': 'Iron Crown',
}

// Forms whose label isn't just the ID suffix capitalized.
const forms = {
  f: 'Female',
  east: 'East Sea',
  'blue-striped': 'Blue-Striped',
  'white-striped': 'White-Striped',
  'poke-ball': 'Poké Ball',
  'pom-pom': 'Pom-Pom',
  pau: "Pa'u",
  combat: 'Combat Breed',
  blaze: 'Blaze Breed',
  aqua: 'Aqua Breed',
  family4: 'Family of Four',
  'three-segment': 'Three-Segment',
}

const regionalForms = {
  alolan: 'Alolan',
  galarian: 'Galarian',
  hisuian: 'Hisuian',
  paldean: 'Paldean',
}

// Whole names that the rules in displayName would get wrong.
const names = {
  'nidoran-f': 'Nidoran♀',
  'nidoran-m': 'Nidoran♂',
  'unown-f': 'Unown (F)',
  'unown-em': 'Unown (!)',
  'unown-qm': 'Unown (?)',
  'greninja-ash': 'Ash-Greninja',
  'magearna-original': 'Magearna (Original Color)',
  'darmanitan-galarian-standard': 'Galarian Darmanitan',
  'poltchageist-antique': 'Poltchageist (Artisan)',
  'sinistcha-antique': 'Sinistcha (Masterpiece)',
  zygarde: 'Zygarde (50%, Aura Break)',
  'zygarde-50': 'Zygarde (50%, Power Construct)',
  'zygarde-10': 'Zygarde (10%, Aura Break)',
  'zygarde-10-power-construct': 'Zygarde (10%, Power Construct)',
}

const capitalize = (id) =>
  id
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')

function displayName(id) {
  if (names[id]) return names[id]

  const speciesId =
    Object.keys(species).find((key) => id === key || id.startsWith(`${key}-`)) ?? id.split('-')[0]
  const suffix = id.slice(speciesId.length + 1)

  const alcremie = suffix.match(/^(\w+-(?:cream|swirl))-(\w+)$/)
  if (alcremie) return `Alcremie (${capitalize(alcremie[1])}, ${capitalize(alcremie[2])} Sweet)`

  const [firstWord, ...otherWords] = suffix.split('-')
  const regional = regionalForms[firstWord]
  const form = regional ? otherWords.join('-') : suffix

  let name = species[speciesId] ?? capitalize(speciesId)
  if (regional) name = `${regional} ${name}`
  if (form) name += ` (${forms[form] ?? capitalize(form)})`
  return name
}

// The old list has zygarde-10 twice in this box, so the second one gets its own ID.
function uniqueIds(ids) {
  return ids.map((id, i) => (ids.indexOf(id) === i ? id : `${id}-power-construct`))
}

const source = readFileSync(process.argv[2], 'utf8')
const [, literal] = source.match(/^const regions = (\{.*?^\});/ms)
const oldRegions = runInNewContext(`(${literal})`)

const regions = Object.entries(oldRegions).map(([id, { title, boxes }]) => ({
  id,
  title,
  boxes: boxes.map((box) => ({
    title: box.title,
    entries: uniqueIds(box.pokemon).map((id) => ({ id, name: displayName(id) })),
  })),
}))

const json = JSON.stringify(regions, null, 2).replace(
  /\{\s+("id": .*?),\s+("name": .*?)\s+\}/g,
  '{ $1, $2 }',
)
writeFileSync(new URL('../src/data/dex.json', import.meta.url), json + '\n')
