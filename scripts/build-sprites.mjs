// Usage: node scripts/build-sprites.mjs <path to the old sprites folder>
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const SIZE = 160
const BATCH = 8

// Entries that share another entry's picture.
const sources = { 'zygarde-10-power-construct': 'zygarde-10' }

const input = process.argv[2]
const output = fileURLToPath(new URL('../public/sprites/v1', import.meta.url))
const dex = JSON.parse(await readFile(new URL('../src/data/dex.json', import.meta.url), 'utf8'))
const ids = dex.flatMap((region) => region.boxes.flatMap((box) => box.entries.map(({ id }) => id)))

const convert = (id) =>
  sharp(join(input, `${sources[id] ?? id}.png`))
    .resize(SIZE, SIZE)
    .webp({ quality: 80, alphaQuality: 80 })
    .toFile(join(output, `${id}.webp`))

await mkdir(output, { recursive: true })
for (let i = 0; i < ids.length; i += BATCH) {
  await Promise.all(ids.slice(i, i + BATCH).map(convert))
}
