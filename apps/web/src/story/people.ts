// Anyone the game names, as a scene, the town or a profile shows her: a cast Uma (master data's name through the cast's
// lens), a sister (the pack's name, else her elder's, as her sister), one of the town's roles (the Uma who plays it,
// else the role in words: "The smith"), or any other character of master data's. Names come from master data and the
// pack at run time, never from git. Loaded with the screens that name people.
import { CAST, castEntry, eventOf, isCastId, isSister, sisterNameOf, sisterOutfit, speakerId, townOf, type PlayedEvent, type StoryPack } from '@farm/domain'
import { masterReady, type MasterView } from '../master/master'
import { unknownName } from './story'

/** Her event as the game plays it (`eventOf`: her route's, else the default story's), the default filled in with her name
 * as the screens know it (master data's, once it's in). */
export async function herEventOf(pack: StoryPack, id: string, event: string): Promise<PlayedEvent> {
  const view = await masterReady().catch(() => null)
  return eventOf(pack, id, event, nameOfAnyone(view, pack, id))
}

type NamesView = Pick<MasterView, 'album' | 'names' | 'outfits'>

/** Who a `say` (or a tie, or a spot's keeper) is once the town's roles are filled: the Uma who plays a role, else the
 * role; anyone else is herself. */
export const whoIs = (pack: StoryPack | null, who: string): string => (pack ? speakerId(pack, who) : who)

/** Her name: see the top. "An Uma" (or a stand-in's "Stand-in 1") for someone neither master data nor the pack holds. */
export function nameOfAnyone(view: NamesView | null, pack: StoryPack | null, who: string): string {
  const id = whoIs(pack, who)
  if (isCastId(id)) return CAST[id].role
  const authored = pack?.world?.expansionCast?.includes(id) ? castEntry(pack, id)?.name : undefined
  if (authored) return authored
  const name = view?.names?.get(id)
  const row = view?.album.get(id)?.name
  if (row && row !== unknownName(id)) return row
  if (isSister(id)) {
    const elder = view?.outfits.get(sisterOutfit(id))?.characterId
    return (pack ? sisterNameOf(pack, id, elder ? view?.names?.get(elder) ?? null : null) : null) ?? unknownName(id)
  }
  if (name) return name
  const castName = pack && castEntry(pack, id)?.name
  if (castName) return castName
  const role = pack && townOf(pack).byId.get(id)?.role
  return role ? CAST[role].role : unknownName(id)
}

/** `nameOfAnyone` bound to a view and a pack: the players' and the town's `nameOf`. */
export const namer = (view: NamesView | null, pack: StoryPack | null) => (who: string): string => nameOfAnyone(view, pack, who)
