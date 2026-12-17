import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Verifies the default storage client wiring against a mocked
 * `@forge/kvs`. Wrapper semantics are tested with an in-memory fake
 * (forgeStorage.test.ts); this file only proves the default seam
 * reads/writes through `kvs` (which stores JSON values natively).
 */
const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  set: vi.fn(),
  delete: vi.fn(),
}))

vi.mock('@forge/kvs', () => ({ kvs: mocks }))

import { createForgeStorage, forgeStorage } from '../../src/storage/forgeStorage.js'
import { createDefaultTeamConfig } from '../../src/types/index.js'
import { teamConfigKey } from '../../src/storage/keys.js'

import { validSnapshot } from '../types/fixtures.js'

beforeEach(() => {
  vi.clearAllMocks()
  mocks.set.mockResolvedValue(undefined)
  mocks.delete.mockResolvedValue(undefined)
})

describe('default storage client (@forge/kvs wiring)', () => {
  it('forgeStorage.getSnapshot reads + schema-parses the kvs value', async () => {
    const snapshot = validSnapshot()
    mocks.get.mockResolvedValue(snapshot)
    await expect(forgeStorage.getSnapshot('team-1', '44')).resolves.toEqual(snapshot)
    expect(mocks.get).toHaveBeenCalledWith('echo:team:team-1:sprint:44')
  })

  it('forgeStorage.setConfig writes the validated value through kvs.set under the config key', async () => {
    const config = createDefaultTeamConfig('team-1', 7)
    await forgeStorage.setConfig('team-1', config)
    expect(mocks.set).toHaveBeenCalledWith(teamConfigKey('team-1'), config)
  })

  it('forgeStorage.deleteKey deletes through kvs.delete when a value exists', async () => {
    mocks.get.mockResolvedValue({ any: 'value' })
    await expect(forgeStorage.deleteKey(teamConfigKey('team-1'))).resolves.toBe(true)
    expect(mocks.delete).toHaveBeenCalledWith(teamConfigKey('team-1'))
  })

  it('createForgeStorage() with no client uses the same default', async () => {
    mocks.get.mockResolvedValue(null)
    await expect(createForgeStorage().getResolverIndex()).resolves.toBeNull()
    expect(mocks.get).toHaveBeenCalledWith('echo:org:resolver-index')
  })
})
