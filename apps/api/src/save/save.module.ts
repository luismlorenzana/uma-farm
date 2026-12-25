import { resolve } from 'node:path'
import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { FirestoreSaveRepository } from './firestore-save.repository'
import { LocalSaveRepository } from './local-save.repository'
import { CanonSaveController } from './canon-save.controller'
import { CANON_SAVE_REPOSITORY, FirestoreCanonSaves, LocalCanonSaves } from './canon-save.repository'
import { SaveController } from './save.controller'
import { OFFICIAL_VALLEY_SAVE_REPOSITORY, SAVE_REPOSITORY, VALLEY_SAVE_ACCESS, type SaveRepository } from './save.repository'

@Module({
  controllers: [SaveController, CanonSaveController],
  providers: [
    {
      provide: CANON_SAVE_REPOSITORY,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => (config.get<string>('PERSISTENCE') ?? 'local') === 'firestore'
        ? new FirestoreCanonSaves(config.get<string>('FIRESTORE_DATABASE') ?? 'farm')
        : new LocalCanonSaves(resolve(process.cwd(), (config.get<string>('LOCAL_SAVE_FILE') ?? '.data/save.json') + '.lanternwell-canon-souls')),
    },
    { provide: VALLEY_SAVE_ACCESS, useValue: false },
    {
      provide: SAVE_REPOSITORY,
      inject: [ConfigService],
      useFactory: (config: ConfigService): SaveRepository =>
        (config.get<string>('PERSISTENCE') ?? 'local') === 'firestore'
          ? new FirestoreSaveRepository(config.get<string>('FIRESTORE_DATABASE') ?? 'farm')
          : new LocalSaveRepository(resolve(process.cwd(), config.get<string>('LOCAL_SAVE_FILE') ?? '.data/save.json')),
    },
    {
      provide: OFFICIAL_VALLEY_SAVE_REPOSITORY,
      inject: [ConfigService],
      useFactory: (config: ConfigService): SaveRepository =>
        (config.get<string>('PERSISTENCE') ?? 'local') === 'firestore'
          ? new FirestoreSaveRepository(config.get<string>('FIRESTORE_DATABASE') ?? 'farm', 'official')
          : new LocalSaveRepository(resolve(process.cwd(), (config.get<string>('LOCAL_SAVE_FILE') ?? '.data/save.json') + '.official')),
    },
  ],
  exports: [SAVE_REPOSITORY],
})
export class SaveModule {}
