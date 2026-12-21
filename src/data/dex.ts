import dex from './dex.json'

export interface Entry {
  id: string
  name: string
}

export interface Box {
  title: string
  entries: Entry[]
}

export interface Region {
  id: string
  title: string
  boxes: Box[]
}

export const regions: Region[] = dex

export const entries = regions.flatMap((region) => region.boxes.flatMap((box) => box.entries))

export const knownIds = new Set(entries.map((entry) => entry.id))

export const total = entries.length

export const spriteUrl = (id: string) => `/sprites/v1/${id}.webp`

export const spriteSrcset = (id: string) =>
  `/sprites/v1-small/${id}.webp 80w, ${spriteUrl(id)} 160w`
