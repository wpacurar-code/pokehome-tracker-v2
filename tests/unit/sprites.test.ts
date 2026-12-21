import { readdirSync } from 'node:fs'
import { expect, test } from 'vitest'

test('every sprite has a small version', () => {
  expect(readdirSync('public/sprites/v1-small')).toEqual(readdirSync('public/sprites/v1'))
})
