import { httpClient, unwrapApiResponse } from '@/shared/services/httpClient'
import type { ApiResponse } from '@/shared/types/api'

import type { AuthSession, GoogleLoginPayload, LoginPayload, RegisterPayload, User } from '../types'

const AUTH_ENDPOINTS = {
  LOGIN: '/auth/login',
  REGISTER: '/auth/register',
  GOOGLE: '/auth/google',
  REFRESH: '/auth/refresh',
  LOGOUT: '/auth/logout',
  ME: '/auth/me',
} as const

/** A hanging refresh would keep the cross-tab lock and block every other tab. */
const REFRESH_TIMEOUT_MS = 15_000

/** A 401 from these endpoints is a final answer, not an expired access token. */
const PUBLIC_REQUEST = { skipAuthRefresh: true }

export const authApi = {
  async login(payload: LoginPayload): Promise<AuthSession> {
    const response = await httpClient.post<ApiResponse<AuthSession>>(
      AUTH_ENDPOINTS.LOGIN,
      payload,
      PUBLIC_REQUEST,
    )

    return unwrapApiResponse(response)
  },

  async register(payload: RegisterPayload): Promise<User> {
    const response = await httpClient.post<ApiResponse<User>>(
      AUTH_ENDPOINTS.REGISTER,
      payload,
      PUBLIC_REQUEST,
    )

    return unwrapApiResponse(response)
  },

  async loginWithGoogle(payload: GoogleLoginPayload): Promise<AuthSession> {
    const response = await httpClient.post<ApiResponse<AuthSession>>(
      AUTH_ENDPOINTS.GOOGLE,
      payload,
      PUBLIC_REQUEST,
    )

    return unwrapApiResponse(response)
  },

  async refresh(): Promise<AuthSession> {
    const response = await httpClient.post<ApiResponse<AuthSession>>(
      AUTH_ENDPOINTS.REFRESH,
      undefined,
      { ...PUBLIC_REQUEST, timeout: REFRESH_TIMEOUT_MS },
    )

    return unwrapApiResponse(response)
  },

  async logout(): Promise<void> {
    // Not public: an expired access token is refreshed first, so the server really logs out.
    await httpClient.post(AUTH_ENDPOINTS.LOGOUT)
  },

  async me(): Promise<User> {
    const response = await httpClient.get<ApiResponse<User>>(AUTH_ENDPOINTS.ME)

    return unwrapApiResponse(response)
  },
}
