import { AxiosError, AxiosHeaders } from 'axios'
import { describe, expect, it } from 'vitest'

import { parseApiError } from '../apiError'

function createAxiosError(status: number, data: unknown): AxiosError {
  const headers = new AxiosHeaders()
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    statusText: 'Error',
    headers,
    config: { headers },
    data,
  })
}

describe('parseApiError', () => {
  it('extracts message and first field error from Laravel 422 response', () => {
    const error = createAxiosError(422, {
      success: false,
      message: 'Validation failed',
      data: null,
      errors: {
        email: ['This email address is already registered.', 'Second error'],
        password: ['Password confirmation does not match.'],
      },
    })

    const parsed = parseApiError(error)

    expect(parsed).toEqual({
      status: 422,
      message: 'Validation failed',
      fieldErrors: {
        email: 'This email address is already registered.',
        password: 'Password confirmation does not match.',
      },
    })
  })

  it('extracts message from non-validation API errors', () => {
    const error = createAxiosError(401, {
      success: false,
      message: 'Invalid credentials',
      data: null,
      errors: null,
    })

    const parsed = parseApiError(error)

    expect(parsed).toEqual({
      status: 401,
      message: 'Invalid credentials',
      fieldErrors: {},
    })
  })

  it('returns fallback error for unknown non-Axios errors', () => {
    const parsed = parseApiError(new Error('Unexpected'))

    expect(parsed.status).toBeNull()
    expect(parsed.fieldErrors).toEqual({})
    expect(parsed.message).toBeTruthy()
  })

  it('reports a network error when there is no response', () => {
    const parsed = parseApiError(new AxiosError('Network Error', 'ERR_NETWORK'))

    expect(parsed.status).toBeNull()
    expect(parsed.message).toContain('Không thể kết nối')
  })
})
