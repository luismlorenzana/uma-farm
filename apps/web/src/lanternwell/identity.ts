import type { MayorIdentity } from '@farm/domain'
export { MAYOR_PRONOUNS, mayorIdentity, type MayorIdentity, type MayorPronoun } from '@farm/domain'

export function mayorWords(text: string, identity?: MayorIdentity) {
  return identity ? text.replaceAll('{farmer}', () => identity.name) : text
}
