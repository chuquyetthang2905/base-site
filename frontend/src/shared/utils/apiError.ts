import axios from 'axios'

import type {
  ApiResponse,
  FieldErrorMap,
  ParsedApiError,
  ValidationErrors,
} from '@/shared/types/api'

const DEFAULT_ERROR_MESSAGE = 'Có lỗi xảy ra, vui lòng thử lại.'
const NETWORK_ERROR_MESSAGE = 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng.'

export function parseApiError(error: unknown): ParsedApiError {
  if (!axios.isAxiosError<ApiResponse>(error)) {
    return { status: null, message: DEFAULT_ERROR_MESSAGE, fieldErrors: {} }
  }

  if (error.response === undefined) {
    return { status: null, message: NETWORK_ERROR_MESSAGE, fieldErrors: {} }
  }

  const { status, data: body } = error.response

  return {
    status,
    message: body?.message || DEFAULT_ERROR_MESSAGE,
    fieldErrors: toFieldErrors(body?.errors),
  }
}

function toFieldErrors(errors: ValidationErrors | null | undefined): FieldErrorMap {
  const fieldErrors: FieldErrorMap = {}

  for (const [field, messages] of Object.entries(errors ?? {})) {
    const firstMessage = messages[0]

    if (firstMessage !== undefined) {
      fieldErrors[field] = firstMessage
    }
  }

  return fieldErrors
}
