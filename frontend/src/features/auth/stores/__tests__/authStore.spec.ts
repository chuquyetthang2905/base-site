import { AxiosError, AxiosHeaders } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { authApi } from '../../services/authApi'
import type { AuthSession, User } from '../../types'
import { useAuthStore } from '../authStore'

vi.mock('../../services/authApi', () => ({
  authApi: {
    login: vi.fn<() => Promise<unknown>>(),
    register: vi.fn<() => Promise<unknown>>(),
    loginWithGoogle: vi.fn<() => Promise<unknown>>(),
    refresh: vi.fn<() => Promise<unknown>>(),
    logout: vi.fn<() => Promise<unknown>>(),
    me: vi.fn<() => Promise<unknown>>(),
  },
}))

const mockUser: User = {
  id: 1,
  name: 'Test User',
  email: 'test@example.com',
  is_active: true,
  email_verified_at: null,
  created_at: '2026-01-01T00:00:00Z',
}

const mockSession: AuthSession = {
  access_token: 'jwt-access-token',
  token_type: 'Bearer',
  user: mockUser,
}

function createHttpError(status: number): AxiosError {
  const headers = new AxiosHeaders()

  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    statusText: 'Error',
    headers,
    config: { headers },
    data: null,
  })
}

describe('useAuthStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('stores access token in memory and user on login', async () => {
    vi.mocked(authApi.login).mockResolvedValue(mockSession)
    const store = useAuthStore()

    await store.login({ email: 'test@example.com', password: 'Password1' })

    expect(store.accessToken).toBe('jwt-access-token')
    expect(store.user).toEqual(mockUser)
    expect(store.isAuthenticated).toBe(true)
    expect(store.initialized).toBe(true)
  })

  it('registers without automatically opening a session', async () => {
    vi.mocked(authApi.register).mockResolvedValue(mockUser)
    const store = useAuthStore()

    const created = await store.register({
      name: 'Test User',
      email: 'test@example.com',
      password: 'Password1',
      password_confirmation: 'Password1',
    })

    expect(created).toEqual(mockUser)
    expect(store.isAuthenticated).toBe(false)
  })

  it('authenticates via Google credential', async () => {
    vi.mocked(authApi.loginWithGoogle).mockResolvedValue(mockSession)
    const store = useAuthStore()

    await store.loginWithGoogle('google-id-token')

    expect(authApi.loginWithGoogle).toHaveBeenCalledWith({ credential: 'google-id-token' })
    expect(store.isAuthenticated).toBe(true)
  })

  it('runs bootstrap only once and restores session on valid refresh', async () => {
    vi.mocked(authApi.refresh).mockResolvedValue(mockSession)
    const store = useAuthStore()

    await store.bootstrap()
    await store.bootstrap()

    expect(authApi.refresh).toHaveBeenCalledTimes(1)
    expect(store.isAuthenticated).toBe(true)
    expect(store.initialized).toBe(true)
  })

  it('marks initialized and keeps session empty when bootstrap refresh fails', async () => {
    vi.mocked(authApi.refresh).mockRejectedValue(new Error('Unauthorized'))
    const store = useAuthStore()

    await store.bootstrap()

    expect(store.isAuthenticated).toBe(false)
    expect(store.accessToken).toBeNull()
    expect(store.initialized).toBe(true)
  })

  it('always clears session on logout even if API call fails', async () => {
    vi.mocked(authApi.login).mockResolvedValue(mockSession)
    vi.mocked(authApi.logout).mockRejectedValue(new Error('Network error'))
    const store = useAuthStore()

    await store.login({ email: 'test@example.com', password: 'Password1' })
    await expect(store.logout()).rejects.toThrow('Network error')

    expect(store.accessToken).toBeNull()
    expect(store.user).toBeNull()
    expect(store.isAuthenticated).toBe(false)
  })

  it('shares one refresh request between bootstrap and parallel callers', async () => {
    vi.mocked(authApi.refresh).mockResolvedValue(mockSession)
    const store = useAuthStore()

    await Promise.all([store.bootstrap(), store.refresh(), store.refresh()])

    expect(authApi.refresh).toHaveBeenCalledTimes(1)
  })

  it.each([
    { status: 401, keepsSession: false },
    { status: 403, keepsSession: false },
    { status: 500, keepsSession: true },
  ])('keeps the session after a $status refresh: $keepsSession', async (testCase) => {
    vi.mocked(authApi.login).mockResolvedValue(mockSession)
    vi.mocked(authApi.refresh).mockRejectedValue(createHttpError(testCase.status))
    const store = useAuthStore()
    await store.login({ email: 'test@example.com', password: 'Password1' })

    await expect(store.refresh()).resolves.toBeNull()

    expect(store.isAuthenticated).toBe(testCase.keepsSession)
  })
})
