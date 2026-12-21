import { BadRequestException, Body, ConflictException, Controller, Get, GoneException, Inject, Logger, NotFoundException, Put } from '@nestjs/common'
import { parseSavePut, SaveParseError, versionOf, type SaveEnvelope } from '@farm/domain'
import { CurrentUid } from '@luismlorenzana/uma-server/auth'
import { OFFICIAL_VALLEY_SAVE_REPOSITORY, RevisionConflict, SAVE_REPOSITORY, VALLEY_SAVE_ACCESS, type SaveRepository } from './save.repository'

// GET and PUT /api/save, behind the owner guard (copied from uma-rpg at 30a322a).
// Canon closes both retired Valley routes before they can read a record, validate
// a request or create a save or rescue. The authenticated Lanternwell route is separate.
@Controller('save')
export class SaveController {
  private readonly logger = new Logger(SaveController.name)

  constructor(@Inject(SAVE_REPOSITORY) private readonly saves: SaveRepository,
    @Inject(OFFICIAL_VALLEY_SAVE_REPOSITORY) private readonly official?: SaveRepository,
    @Inject(VALLEY_SAVE_ACCESS) private readonly valleyAccess = false) {}

  private officialSaves(): SaveRepository {
    if (!this.official) throw new NotFoundException()
    return this.official
  }

  private requireValley(): void {
    if (!this.valleyAccess) throw new GoneException('This Valley save has retired.')
  }

  @Get()
  load(@CurrentUid() uid: string): Promise<SaveEnvelope> {
    this.requireValley()
    return this.saves.load(uid)
  }

  @Get('official-valley')
  loadOfficial(@CurrentUid() uid: string): Promise<SaveEnvelope> {
    this.requireValley()
    return this.officialSaves().load(uid)
  }

  @Put('official-valley')
  putOfficial(@CurrentUid() uid: string, @Body() body: unknown): Promise<SaveEnvelope> {
    this.requireValley()
    return this.store(this.officialSaves(), uid, body, 'official')
  }

  /** 409 carries the stored envelope so the client can reconcile and retry. */
  @Put()
  put(@CurrentUid() uid: string, @Body() body: unknown): Promise<SaveEnvelope> {
    this.requireValley()
    return this.store(this.saves, uid, body)
  }

  private async store(saves: SaveRepository, uid: string, body: unknown, family?: 'official'): Promise<SaveEnvelope> {
    let request: ReturnType<typeof parseSavePut>
    try {
      request = parseSavePut(body)
    } catch (err) {
      await this.keepRefused(saves, uid, body, err)
      if (err instanceof SaveParseError) throw new BadRequestException(err.message)
      throw err
    }
    if (request.save.account.uid !== uid) {
      await this.keepRefused(saves, uid, body, new Error('save belongs to another account'))
      throw new BadRequestException('save belongs to another account')
    }
    const savedFamily = request.save.version === 9 ? request.save.region?.family : undefined
    if (savedFamily !== family) throw new BadRequestException('save belongs to another Valley profile')
    try {
      return await saves.put(uid, request.baseRevision, request.save)
    } catch (err) {
      if (err instanceof RevisionConflict) {
        // A stale revision just syncs again; an older version may hold play that can never be uploaded, so it's kept.
        if (request.save.version < versionOf(err.current.save)) await this.keepRefused(saves, uid, body, new Error(`save version ${request.save.version} is older than the stored ${versionOf(err.current.save)}`))
        throw new ConflictException({ message: 'revision conflict', current: err.current })
      }
      await this.keepRefused(saves, uid, body, err)
      throw err
    }
  }

  /** A refused upload may be the only copy of days of play, so it's kept, and failing to keep it never
   * hides why. */
  private async keepRefused(saves: SaveRepository, uid: string, body: unknown, err: unknown): Promise<void> {
    const reason = err instanceof Error ? err.message : String(err)
    this.logger.error(`Save upload refused: ${reason}`)
    try {
      await saves.rescue(uid, body, reason)
    } catch (failure) {
      this.logger.error(`Save rescue failed: ${failure instanceof Error ? failure.message : String(failure)}`)
    }
  }
}
