export const MAYOR_PRONOUNS = ['they', 'she', 'he'] as const
export type MayorPronoun = typeof MAYOR_PRONOUNS[number]
export interface MayorIdentity { name: string; pronouns: MayorPronoun }

export function mayorIdentity(input: unknown): MayorIdentity {
  const row = input as Partial<MayorIdentity> | null
  const name = typeof row?.name === 'string' ? row.name.trim().normalize('NFC') : ''
  if (!name || [...name].length > 32 || /[\p{Cc}\p{Cf}]/u.test(name)) {
    throw new Error('Enter a name of 1 to 32 characters.')
  }
  const pronouns = MAYOR_PRONOUNS.find(value => value === row?.pronouns)
  if (!pronouns) throw new Error('Choose they, she or he.')
  return { name, pronouns }
}

export function mayorWords(text: string, identity?: MayorIdentity) {
  return identity ? text.replaceAll('{farmer}', () => identity.name) : text
}
