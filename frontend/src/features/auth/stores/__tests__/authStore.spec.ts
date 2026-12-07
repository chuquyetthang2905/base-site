import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { authApi } from '../../services/authApi'
import type { AuthSession, User } from '../../types'
import { useAuthStore } from '../authStore'

vi.mock('../../services/authApi', () => ({
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
    loginWithGoogle: vi.fn(),
    refresh: vi.fn(),
    logout: vi.fn(),
    me: vi.fn(),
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
})
