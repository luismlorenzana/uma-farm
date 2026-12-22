/** Five opposed pairs. Each element is the weakness of its opposite (UC31). */
export const OPPOSITE = {
  flame: 'frost', frost: 'flame', radiance: 'shade', shade: 'radiance', storm: 'tide', tide: 'storm',
  gale: 'thorn', thorn: 'gale', steel: 'dream', dream: 'steel',
} as const
export type Element = keyof typeof OPPOSITE
export const ELEMENTS = Object.keys(OPPOSITE) as Element[]
