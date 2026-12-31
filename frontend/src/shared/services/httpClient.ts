import axios, { type AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'

import { currentLocale } from '@/shared/i18n'
import type { ApiResponse } from '@/shared/types/api'

declare module 'axios' {
  export interface AxiosRequestConfig {
    skipAuthRefresh?: boolean
    hasRetriedAuthRefresh?: boolean
  }
}

interface HttpAuthHooks {
  getAccessToken: () => string | null
  /** Must be single-flight: many failed requests call it at the same time. */
  refreshSession: () => Promise<string | null>
  onUnauthorized: () => void
}

let authHooks: HttpAuthHooks | null = null

export function configureHttpAuth(hooks: HttpAuthHooks): void {
  authHooks = hooks
}

export const httpClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

export function unwrapApiResponse<T>(response: AxiosResponse<ApiResponse<T>>): T {
  return response.data.data
}

function shouldAttemptTokenRefresh(
  error: AxiosError,
  request: InternalAxiosRequestConfig | undefined,
): request is InternalAxiosRequestConfig {
  if (error.response?.status !== 401 || request === undefined) {
    return false
  }

  return !request.hasRetriedAuthRefresh && !request.skipAuthRefresh
}

async function retryWithFreshToken(error: AxiosError): Promise<AxiosResponse> {
  const request = error.config

  if (authHooks === null || !shouldAttemptTokenRefresh(error, request)) {
    throw error
  }

  request.hasRetriedAuthRefresh = true
  const newToken = await authHooks.refreshSession()

  if (newToken === null) {
    // A token that is still there means the refresh failed temporarily: keep the session.
    if (authHooks.getAccessToken() === null) {
      authHooks.onUnauthorized()
    }

    throw error
  }

  request.headers.Authorization = `Bearer ${newToken}`

  return httpClient(request)
}

httpClient.interceptors.request.use((config) => {
  config.headers['Accept-Language'] = currentLocale.value
  const token = authHooks?.getAccessToken()

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

httpClient.interceptors.response.use((response) => response, retryWithFreshToken)
