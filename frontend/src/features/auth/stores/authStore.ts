import axios from 'axios'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { withCrossTabLock } from '@/shared/utils/crossTabLock'

import { authApi } from '../services/authApi'
import type { AuthSession, LoginPayload, RegisterPayload, User } from '../types'

const REFRESH_LOCK_NAME = 'auth-refresh'

/** Only these mean the session is over. Network errors and 5xx do not. */
const SESSION_ENDED_STATUSES = [401, 403]

function isSessionEndedError(error: unknown): boolean {
  if (!axios.isAxiosError(error) || error.response === undefined) {
    return false
  }

  return SESSION_ENDED_STATUSES.includes(error.response.status)
}

export const useAuthStore = defineStore('auth', () => {
  // State
  const user = ref<User | null>(null)
  const accessToken = ref<string | null>(null)
  const initialized = ref(false)
  let refreshInFlight: Promise<string | null> | null = null

  // Getters
  const isAuthenticated = computed(() => accessToken.value !== null && user.value !== null)

  // Internal helpers
  function setSession(session: AuthSession): void {
    accessToken.value = session.access_token
    user.value = session.user
    initialized.value = true
  }

  async function requestNewSession(): Promise<string | null> {
    try {
      const session = await withCrossTabLock(REFRESH_LOCK_NAME, () => authApi.refresh())
      setSession(session)

      return session.access_token
    } catch (error) {
      // Swallowed on purpose: callers only need to know that there is no new token.
      if (isSessionEndedError(error)) {
        clearSession()
      }

      return null
    }
  }

  // Actions
  function clearSession(): void {
    accessToken.value = null
    user.value = null
  }

  /**
   * The refresh token is single-use and replaying it revokes every session,
   * so all callers in this tab share one request.
   */
  function refresh(): Promise<string | null> {
    refreshInFlight ??= requestNewSession().finally(() => {
      refreshInFlight = null
    })

    return refreshInFlight
  }

  async function bootstrap(): Promise<void> {
    if (initialized.value) {
      return
    }

    await refresh()
    initialized.value = true
  }

  async function login(payload: LoginPayload): Promise<void> {
    setSession(await authApi.login(payload))
  }

  async function register(payload: RegisterPayload): Promise<User> {
    return authApi.register(payload)
  }

  async function loginWithGoogle(credential: string): Promise<void> {
    setSession(await authApi.loginWithGoogle({ credential }))
  }

  async function fetchMe(): Promise<User> {
    const profile = await authApi.me()
    user.value = profile

    return profile
  }

  async function logout(): Promise<void> {
    try {
      await authApi.logout()
    } finally {
      clearSession()
    }
  }

  return {
    user,
    accessToken,
    initialized,
    isAuthenticated,
    clearSession,
    bootstrap,
    login,
    register,
    loginWithGoogle,
    refresh,
    fetchMe,
    logout,
  }
})
