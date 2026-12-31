import axios from 'axios'

import { translate } from '@/shared/i18n'
import type {
  ApiResponse,
  FieldErrorMap,
  ParsedApiError,
  ValidationErrors,
} from '@/shared/types/api'

export function parseApiError(error: unknown): ParsedApiError {
  if (!axios.isAxiosError<ApiResponse>(error)) {
    return { status: null, message: translate('errors.unexpected'), fieldErrors: {} }
  }

  if (error.response === undefined) {
    return { status: null, message: translate('errors.network'), fieldErrors: {} }
  }

  const { status, data: body } = error.response

  return {
    status,
    message: body?.message || translate('errors.unexpected'),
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
