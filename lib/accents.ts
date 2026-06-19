// Muted, desaturated tones that sit calmly on the warm-gray Quiet Canvas field.
export const ACCENTS = [
  '#5b7a9d', // slate blue
  '#7a8a6d', // sage
  '#a5816b', // clay
  '#8d7a99', // mauve
  '#6d9a94', // teal
] as const

export function accentForIndex(i: number): string {
  return ACCENTS[i % ACCENTS.length]
}
