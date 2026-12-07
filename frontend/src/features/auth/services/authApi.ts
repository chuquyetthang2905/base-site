import { httpClient } from '@/shared/services/httpClient'
import type { ApiResponse } from '@/shared/types/api'

import type {
  AuthSession,
  GoogleLoginPayload,
  LoginPayload,
  RegisterPayload,
  User,
} from '../types'

export const authApi = {
  async login(payload: LoginPayload): Promise<AuthSession> {
    const { data } = await httpClient.post<ApiResponse<AuthSession>>('/auth/login', payload, {
      skipAuthRefresh: true,
    })
    return data.data
  },

  async register(payload: RegisterPayload): Promise<User> {
    const { data } = await httpClient.post<ApiResponse<User>>('/auth/register', payload, {
      skipAuthRefresh: true,
    })
    return data.data
  },

  async loginWithGoogle(payload: GoogleLoginPayload): Promise<AuthSession> {
    const { data } = await httpClient.post<ApiResponse<AuthSession>>('/auth/google', payload, {
      skipAuthRefresh: true,
    })
    return data.data
  },

  async refresh(): Promise<AuthSession> {
    const { data } = await httpClient.post<ApiResponse<AuthSession>>(
      '/auth/refresh',
      undefined,
      { skipAuthRefresh: true },
    )
    return data.data
  },

  async logout(): Promise<void> {
    await httpClient.post('/auth/logout', undefined, { skipAuthRefresh: true })
  },

  async me(): Promise<User> {
    const { data } = await httpClient.get<ApiResponse<User>>('/auth/me')
    return data.data
  },
}
