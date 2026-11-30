import { register } from 'node:module'

register(new URL('../story/resolve-ts.mjs', import.meta.url))

export const domain = path => import(new URL('../../packages/domain/src/' + path + '.ts', import.meta.url).href)
