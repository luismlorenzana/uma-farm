import { Public } from '@luismlorenzana/uma-server/auth'
import { Controller, Get, ServiceUnavailableException } from '@nestjs/common'
import { DERIVED_VISUALS_FILE, parseDerivedVisuals } from '@farm/domain'
import { LANTERNWELL_CONTENT } from './story/lanternwell-content'
import { OFFICIAL_VALLEY_CONTENT, REGIONAL_CONTENT } from './story/regional-content'

// Served at /api/health. Not /healthz: Cloud Run's front end reserves some paths ending in "z".
@Controller()
export class HealthController {
  @Public()
  @Get('health')
  health() {
    return { ok: true, build: process.env.BUILD_ID ?? 'local' }
  }

  @Public()
  @Get('ready')
  async ready() {
    if (!await LANTERNWELL_CONTENT.ready().catch(() => false)) {
      throw new ServiceUnavailableException('Lanternwell release is unavailable.')
    }
    const raw = await LANTERNWELL_CONTENT.read(DERIVED_VISUALS_FILE)
    const retired = raw && parseDerivedVisuals(JSON.parse(Buffer.from(raw).toString()), 'lanternwell').retired.size
    return { ...this.health(), regional: REGIONAL_CONTENT.enabled, ...(retired === null ? {} : { retiredLanternwellVisuals: retired }) }
  }

  @Public()
  @Get('ready/valley')
  async valleyReady() {
    if (!await REGIONAL_CONTENT.ready().catch(() => false)) {
      throw new ServiceUnavailableException('Farm release is unavailable.')
    }
    const [detached, officialValley] = await Promise.all([
      REGIONAL_CONTENT.detachedStandardVisuals(), OFFICIAL_VALLEY_CONTENT.officialEdition().catch(() => null),
    ])
    return { ...this.health(), regional: REGIONAL_CONTENT.enabled, ...(officialValley ? { officialValley } : {}),
      ...(detached ? { retiredStandardVisuals: detached } : {}) }
  }
}
