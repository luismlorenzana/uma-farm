import { resolve } from 'node:path'
import { AuthModule, authMode } from '@luismlorenzana/uma-server/auth'
import { DirectoryReleaseSource, fileSource, ReleaseProxyModule } from '@luismlorenzana/uma-server/content'
import { NextModule } from '@luismlorenzana/uma-server/next'
import { Module } from '@nestjs/common'
import { calendarArtModule } from './art/calendar-art'
import { PrivateSplashModule } from './art/private-splashes'
import { AccountPreferencesModule } from './account/account-preferences'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { HealthController } from './health.controller'
import { PingController, PING_VERIFIER, googleVerifier } from './post/ping.controller'
import { PushModule } from './push/push.module'
import { SaveModule } from './save/save.module'
import { lanternwellContentModule } from './story/lanternwell-content'
import { storyPackModule } from './story/story-pack'
import { REGIONAL_CONTENT, regionalContentModule } from './story/regional-content'

const master = fileSource({ bucket: process.env.MASTER_BUCKET, dir: resolve(process.cwd(), process.env.MASTER_DIR ?? '../../../uma-platform/content/release') },
  dir => new DirectoryReleaseSource(dir))

// Every route sits behind the shared owner guard: a Firebase ID token for the owner's email, or the
// fixed local user with AUTH_MODE=disabled. `@Public()` opens a route: /api/health, and the parcel ping and the push tick
// which check their own tokens. The retained Valley client reads scoped master data through uma-server's proxy.
// Lanternwell reads its own book and standard art. The story pack is the farm's one private pack, at
// `/api/content/…`: `STORY_BUCKET` in production, `STORY_DIR` locally, 404 with neither.
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AuthModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({ mode: authMode(config.get<string>('AUTH_MODE')), allowedEmail: config.get<string>('ALLOWED_EMAIL') ?? '' }),
    }),
    ReleaseProxyModule.forRoot({
      route: 'master',
      source: { read: path => REGIONAL_CONTENT.readMaster(path, master) },
    }),
    storyPackModule(),
    regionalContentModule(),
    regionalContentModule('official'),
    lanternwellContentModule(),
    calendarArtModule(),
    PrivateSplashModule,
    AccountPreferencesModule,
    // The new edition's own saves and content at /api/next/… (uma-platform P263), apart from every live route: its packs are
    // under `next/` in the game's private bucket, or in the ignored `content/next/` folder locally.
    NextModule.forRoot({
      game: 'farm',
      content: { bucket: process.env.STORY_BUCKET, dir: resolve(process.cwd(), process.env.NEXT_DIR ?? '../../content/next') },
      saves: process.env.PERSISTENCE === 'firestore' ? { database: process.env.FIRESTORE_DATABASE }
        : { file: resolve(process.cwd(), `${process.env.LOCAL_SAVE_FILE ?? '.data/save.json'}.next`) },
    }),
    SaveModule,
    PushModule,
  ],
  controllers: [HealthController, PingController],
  providers: [{ provide: PING_VERIFIER, useFactory: googleVerifier }],
})
export class AppModule {}
