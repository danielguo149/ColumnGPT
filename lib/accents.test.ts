import { expect, test } from 'vitest'
import { ACCENTS, accentForIndex } from './accents'

test('palette has 5 muted accents', () => {
  expect(ACCENTS).toHaveLength(5)
})

test('accentForIndex wraps around the palette', () => {
  expect(accentForIndex(0)).toBe(ACCENTS[0])
  expect(accentForIndex(5)).toBe(ACCENTS[0])
  expect(accentForIndex(6)).toBe(ACCENTS[1])
})
