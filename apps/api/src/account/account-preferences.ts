import { getApps, initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { CurrentUid, authMode } from '@luismlorenzana/uma-server/auth'
import { BadRequestException, Body, ConflictException, Controller, Get, Header, Inject, Module, NotFoundException, Patch } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

interface Preferences { privateSplashes: boolean; revision: number }
const defaults: Preferences = { privateSplashes: false, revision: 0 }
const PREFS = Symbol('accountPreferences')
interface AccountPreferences {
  load(uid: string): Promise<Preferences>
  update(uid: string, desired: Preferences): Promise<Preferences>
}

function applyPreference(current: Preferences, desired: Preferences) {
  if (current.privateSplashes === desired.privateSplashes) return current
  if (current.revision !== desired.revision) throw new ConflictException('The preference changed. Reload it and try again.')
  return { privateSplashes: desired.privateSplashes, revision: current.revision + 1 }
}

function repository(config: ConfigService): AccountPreferences {
  if (authMode(config.get('AUTH_MODE')) !== 'enabled') return {
    async load() { return defaults },
    async update() { throw new NotFoundException() },
  }
  const database = config.get<string>('FIRESTORE_DATABASE') ?? 'farm'
  const db = () => getFirestore(getApps()[0] ?? initializeApp(), database)
  const decode = (value: FirebaseFirestore.DocumentData | undefined): Preferences => {
    if (typeof value?.privateSplashes === 'boolean' && Number.isSafeInteger(value.revision) && value.revision > 0) {
      return { privateSplashes: value.privateSplashes, revision: value.revision }
    }
    return defaults
  }
  return {
    async load(uid) { return decode((await db().collection('accountPreferences').doc(uid).get()).data()) },
    update(uid, desired) {
      const store = db()
      const ref = store.collection('accountPreferences').doc(uid)
      return store.runTransaction(async transaction => {
        const current = decode((await transaction.get(ref)).data())
        const next = applyPreference(current, desired)
        if (next !== current) transaction.set(ref, next)
        return next
      })
    },
  }
}

@Controller('account/preferences')
export class AccountPreferencesController {
  constructor(@Inject(PREFS) private readonly preferences: AccountPreferences) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  load(@CurrentUid() uid: string) { return this.preferences.load(uid) }

  @Patch()
  @Header('Cache-Control', 'private, no-store')
  update(@CurrentUid() uid: string, @Body() body: unknown) {
    const row = body as Partial<Preferences> | null
    if (!row || typeof row !== 'object' || Array.isArray(row) || Object.keys(row).length !== 2
      || typeof row.privateSplashes !== 'boolean' || typeof row.revision !== 'number' || !Number.isSafeInteger(row.revision) || row.revision < 0) {
      throw new BadRequestException('Expected a private-art preference and its revision.')
    }
    return this.preferences.update(uid, { privateSplashes: row.privateSplashes, revision: row.revision })
  }
}

@Module({ controllers: [AccountPreferencesController], providers: [{ provide: PREFS, inject: [ConfigService], useFactory: repository }] })
export class AccountPreferencesModule {}
