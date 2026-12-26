// uma-engine's sample with an invented opening for its story, as long as a real one: a lamp, one fight, and then the day, where the two
// of you meet. The playthrough builds the game with this in its place (check-play.mjs).
import { story } from './fight-story'

export * from '@luismlorenzana/uma-engine/sample'
export const samplePack = () => story({ release: 'sample-opening', fights: ['opening'], meets: false })
