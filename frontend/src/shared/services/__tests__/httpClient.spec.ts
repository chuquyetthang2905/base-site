import { AxiosError, type AxiosAdapter } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { setLocale } from '@/shared/i18n'

import { configureHttpAuth, httpClient } from '../httpClient'

interface HttpAuthHooksMock {
  getAccessToken: () => string | null
  refreshSession: () => Promise<string | null>
  onUnauthorized: () => void
}

/** Answers 401 unless the request carries the fresh token. */
const adapter: AxiosAdapter = async (config) => {
  const isFresh = config.headers.Authorization === 'Bearer fresh'
  const response = { data: null, status: isFresh ? 200 : 401, statusText: '', headers: {}, config }

  if (!isFresh) {
    throw new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, response)
  }

  return response
}

function setupHooks(token: string | null, refreshedToken: string | null): HttpAuthHooksMock {
  const hooks = {
    getAccessToken: vi.fn<() => string | null>(() => token),
    refreshSession: vi.fn<() => Promise<string | null>>(async () => refreshedToken),
    onUnauthorized: vi.fn<() => void>(),
  }
  configureHttpAuth(hooks)

  return hooks
}

describe('httpClient', () => {
  beforeEach(() => {
    httpClient.defaults.adapter = adapter
  })

  it('retries the request with the refreshed token', async () => {
    // No stored token: the request interceptor must not overwrite the retried header.
    const hooks = setupHooks(null, 'fresh')

    await expect(httpClient.get('/x')).resolves.toMatchObject({ status: 200 })
    expect(hooks.refreshSession).toHaveBeenCalledTimes(1)
  })

  it('asks for responses in the current language', async () => {
    setupHooks('fresh', null)
    setLocale('en')

    const response = await httpClient.get('/x')
    setLocale('vi')

    expect(response.config.headers['Accept-Language']).toBe('en')
  })

  it('reports an ended session', async () => {
    const hooks = setupHooks(null, null)

    await expect(httpClient.get('/x')).rejects.toThrow('Unauthorized')
    expect(hooks.onUnauthorized).toHaveBeenCalledOnce()
  })

  it('keeps the session when the refresh failed temporarily', async () => {
    const hooks = setupHooks('stale', null)

    await expect(httpClient.get('/x')).rejects.toThrow('Unauthorized')
    expect(hooks.onUnauthorized).not.toHaveBeenCalled()
  })

  it('does not refresh for public requests', async () => {
    const hooks = setupHooks(null, 'fresh')

    await expect(httpClient.post('/x', null, { skipAuthRefresh: true })).rejects.toThrow(
      'Unauthorized',
    )
    expect(hooks.refreshSession).not.toHaveBeenCalled()
  })
})
