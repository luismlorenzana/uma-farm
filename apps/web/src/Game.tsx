// The game: uma-kit's shell with this game's look, words and parts. Everything it does alike in all three games is there.
import '@luismlorenzana/uma-engine/engine.css'
import '@luismlorenzana/uma-engine/themes/farm.css'
import '@luismlorenzana/uma-life/life.css'
import './look/farm.css'
import { GameShell, type GameShellProps } from '@luismlorenzana/uma-kit/game'
import { use } from 'react'
import { FIREBASE, LOCAL_OPENING } from './firebase'
import { FIRST_DAY } from './chapters'
import { EXTENSIONS, GAME, WORDS } from './settings'

// Phone tests and local development are the only callers of the sample.
const sample = LOCAL_OPENING ? import('./opening').then(({ openingPack }) => openingPack()) : undefined

const record = () => import('./sides')

export default function Game({ registerSW }: Pick<GameShellProps, 'registerSW'>) {
  return <GameShell record={record} game={GAME} opening={FIRST_DAY} words={WORDS} extensions={EXTENSIONS} firebase={FIREBASE} {...(sample && { sample: use(sample) })} {...(registerSW && { registerSW })} />
}
