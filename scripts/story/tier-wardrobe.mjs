import { FARM_BASE_SLOTS, FARM_COMBAT_OUTFITS, isFarmBaseOutfit } from '../../packages/domain/src/story/farm-base-art.ts'

const REQUIRED = Object.keys(FARM_BASE_SLOTS).filter(outfit => outfit !== 'pajamas' && !FARM_COMBAT_OUTFITS.includes(outfit))
const SHA = /^[a-f0-9]{64}$/

function imagePath(actor, slot, outfit, kind, image) {
  return `characters/${actor}/${slot}-${outfit}/${kind}.${image.sha256.slice(0, 16)}.png`
}

function samePicture(files, image, source) {
  return image?.path && files.get(image.path)?.sha256 === image.sha256 &&
    files.get(image.path)?.wardrobeSourceSha256 === source
}

export async function verifyWardrobeMaster({ catalog, members, art, files, read }) {
  if (catalog?.schemaVersion !== 1 || catalog.kind !== 'farm-wardrobe' ||
      !Array.isArray(catalog.actors) || !Array.isArray(catalog.illustratedOutfits) ||
      catalog.illustratedOutfits.some(outfit => !isFarmBaseOutfit(outfit)) ||
      new Set(catalog.illustratedOutfits).size !== catalog.illustratedOutfits.length) {
    throw new Error('Expected the standard Farm wardrobe catalog.')
  }
  const actors = new Map(catalog.actors.map(row => [row.storyId, row]))
  if (actors.size !== catalog.actors.length) throw new Error('The Farm wardrobe catalog repeats a resident.')
  const selected = new Set(catalog.illustratedOutfits)
  for (const member of members) {
    const who = actors.get(member.storyId)
    const names = new Set(who?.outfits?.map?.(row => row.outfit))
    if (!who || who.actorId !== member.rankerId || !Array.isArray(who.outfits) || names.size !== who.outfits.length ||
        [...REQUIRED, ...selected].some(outfit => !names.has(outfit))) {
      throw new Error(`The Farm wardrobe catalog is missing the exact outfit selection for resident ${member.storyId}.`)
    }
    const portraits = await read(art.dialoguePortraits?.[member.storyId])
    const illustrations = await read(art.illustrations?.[member.storyId])
    const scenes = new Map(illustrations.scenes.map(scene => [scene.id, scene]))
    if (scenes.size !== illustrations.scenes.length) throw new Error('The Farm master repeats an illustration.')
    for (const chosen of who.outfits) {
      const { outfit, base } = chosen
      const slot = isFarmBaseOutfit(outfit) ? FARM_BASE_SLOTS[outfit] : undefined
      if (!slot || chosen.slot !== slot || !SHA.test(base?.sha256) ||
          base.path !== imagePath(who.actorId, slot, outfit, 'base', base) ||
          !samePicture(files, portraits.bases?.[outfit], base.sha256)) {
        throw new Error(`The Farm master needs a dialogue portrait approved for ${member.storyId}/${slot}.`)
      }
      const splash = chosen.splash
      if (!splash && !selected.has(outfit)) continue
      const scene = scenes.get(splash?.scene)
      const sceneIds = outfit === 'pajamas' ? ['date-look-pajamas', 'pajamas-bedroom-recline'] : ['date-look-' + outfit]
      if (!SHA.test(splash?.sha256) || splash.sourceBaseSha256 !== base.sha256 ||
          splash.path !== imagePath(who.actorId, slot, outfit, 'splash', splash) || !sceneIds.includes(scene?.id) ||
          scene?.outfit !== outfit || !samePicture(files, scene, splash.sha256) ||
          !samePicture(files, scene.thumbnail, splash.sha256)) {
        throw new Error(`The Farm master needs the approved painting and its replay thumbnail for ${member.storyId}/${slot}.`)
      }
    }
  }
}
