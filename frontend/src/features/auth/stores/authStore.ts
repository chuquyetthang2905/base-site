import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { authApi } from '../services/authApi'
import type { AuthSession, LoginPayload, RegisterPayload, User } from '../types'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const accessToken = ref<string | null>(null)
  const initialized = ref(false)

  const isAuthenticated = computed(() => Boolean(accessToken.value && user.value))

  function setSession(session: AuthSession): void {
    accessToken.value = session.access_token
    user.value = session.user
  }

  function clearSession(): void {
    accessToken.value = null
    user.value = null
  }

  async function bootstrap(): Promise<void> {
    if (initialized.value) return
    try {
      await refresh()
    } finally {
      initialized.value = true
    }
  }

  async function login(payload: LoginPayload): Promise<void> {
    const session = await authApi.login(payload)
    setSession(session)
    initialized.value = true
  }

  async function register(payload: RegisterPayload): Promise<User> {
    return authApi.register(payload)
  }

  async function loginWithGoogle(credential: string): Promise<void> {
    const session = await authApi.loginWithGoogle({ credential })
    setSession(session)
    initialized.value = true
  }

  async function refresh(): Promise<string | null> {
    try {
      const session = await authApi.refresh()
      setSession(session)
      return session.access_token
    } catch {
      clearSession()
      return null
    }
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
