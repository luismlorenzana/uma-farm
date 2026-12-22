import { BadRequestException, Body, ConflictException, Controller, Get, Header, Inject, PayloadTooLargeException, Put } from '@nestjs/common'
import { parseCanonRevision, parseCanonSave } from '@farm/domain'
import { CurrentUid } from '@luismlorenzana/uma-server/auth'
import { CANON_SAVE_REPOSITORY, CanonCloudSizeError, CanonRevisionConflict, type CanonSaveRepository } from './canon-save.repository'

@Controller('save/lanternwell-souls')
export class CanonSaveController {
  constructor(@Inject(CANON_SAVE_REPOSITORY) private readonly saves: CanonSaveRepository) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  load(@CurrentUid() owner: string) {
    return this.saves.load(owner)
  }

  @Put()
  @Header('Cache-Control', 'private, no-store')
  async put(@CurrentUid() owner: string, @Body() body: unknown) {
    const request = body as { baseRevision?: unknown; save?: unknown } | null
    let revision, save
    try {
      revision = parseCanonRevision(request?.baseRevision)
      save = parseCanonSave(request?.save, owner)
    } catch (error) {
      throw new BadRequestException(error instanceof Error ? error.message : 'Invalid Lanternwell save.')
    }
    try {
      return await this.saves.put(owner, revision, save)
    } catch (error) {
      if (error instanceof CanonRevisionConflict) throw new ConflictException({ message: error.message, current: error.current })
      if (error instanceof CanonCloudSizeError) throw new PayloadTooLargeException('The Lanternwell save is too large to sync.')
      throw error
    }
  }
}
