import 'reflect-metadata'
import { BadRequestException } from '@nestjs/common'
import { HEADERS_METADATA } from '@nestjs/common/constants'
import { expect, it, vi } from 'vitest'
import { AccountPreferencesController } from './account-preferences'

it('loads and updates only the signed-in account’s private-splash preference', async () => {
  const load = vi.fn(async () => ({ privateSplashes: false, revision: 0 }))
  const update = vi.fn(async () => ({ privateSplashes: true, revision: 1 }))
  const controller = new AccountPreferencesController({ load, update })
  expect(await controller.load('owner')).toEqual({ privateSplashes: false, revision: 0 })
  expect(load).toHaveBeenCalledWith('owner')
  expect(() => controller.update('owner', { uid: 'other', privateSplashes: true, revision: 0 })).toThrow(BadRequestException)
  expect(update).not.toHaveBeenCalled()
  expect(await controller.update('owner', { privateSplashes: true, revision: 0 })).toEqual({ privateSplashes: true, revision: 1 })
  expect(update).toHaveBeenCalledWith('owner', { privateSplashes: true, revision: 0 })
  expect(Reflect.getMetadata(HEADERS_METADATA, controller.load)).toContainEqual({ name: 'Cache-Control', value: 'private, no-store' })
})
