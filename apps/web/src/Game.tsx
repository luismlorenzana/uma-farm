// The game: uma-kit's shell with this game's look, words and parts. Everything it does alike in all three games is there.
import '@luismlorenzana/uma-engine/engine.css'
import '@luismlorenzana/uma-engine/themes/farm.css'
import '@luismlorenzana/uma-life/life.css'
import './look/farm.css'
import { GameShell, type GameShellProps } from '@luismlorenzana/uma-kit/game'
import { use } from 'react'
import { FIREBASE } from './firebase'
import { FIRST_DAY } from './chapters'
import { EXTENSIONS, GAME, WORDS } from './settings'

/** An invented opening, played until a first pack is released. It's asked for at once, but stays out of the first load. */
const sample = import('./opening').then(({ openingPack }) => openingPack())

export default function Game({ registerSW }: Pick<GameShellProps, 'registerSW'>) {
  return <GameShell game={GAME} opening={FIRST_DAY} words={WORDS} extensions={EXTENSIONS} firebase={FIREBASE} sample={use(sample)} {...(registerSW && { registerSW })} />
}
