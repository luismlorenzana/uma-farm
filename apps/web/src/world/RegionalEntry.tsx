import { isRegionalSave, touched } from '@farm/domain'
import { commit, openCurrentEdition, useGame } from '../save/game'
import { currentEdition } from '../story/story'
import RegionPage from './RegionPage'

export default function RegionalEntry({ entry }: { entry?: 'town' }) {
  const save = useGame(state => state.save)
  if (!save || !isRegionalSave(save) || !save.region.edition || !currentEdition()) return null
  return <RegionPage entry={entry} account={{
    save,
    commit: async next => {
      if (useGame.getState().save !== save) throw new Error('The valley changed. Try the action again.')
      await commit(touched(next, new Date().toISOString()))
      if (next.calendar.day !== save.calendar.day) await openCurrentEdition()
    },
  }} />
}
