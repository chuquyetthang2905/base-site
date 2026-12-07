import axios from 'axios'

import type { ApiResponse, ParsedApiError } from '@/shared/types/api'

const DEFAULT_ERROR_MESSAGE = 'Có lỗi xảy ra, vui lòng thử lại.'

export function parseApiError(error: unknown): ParsedApiError {
  if (!axios.isAxiosError<ApiResponse<null>>(error)) {
    return { status: null, message: DEFAULT_ERROR_MESSAGE, fieldErrors: {} }
  }

  const status = error.response?.status ?? null
  const body = error.response?.data
  const fieldErrors: Record<string, string> = {}

  if (body?.errors) {
    for (const [field, messages] of Object.entries(body.errors)) {
      const firstMessage = messages[0]
      if (firstMessage) {
        fieldErrors[field] = firstMessage
      }
    }
  }

  return {
    status,
    message: body?.message || DEFAULT_ERROR_MESSAGE,
    fieldErrors,
  }
}
