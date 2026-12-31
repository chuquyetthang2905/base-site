import { afterEach, describe, expect, it } from 'vitest'

import { setLocale } from '@/shared/i18n'

import { useFormErrors } from '../useFormErrors'

describe('useFormErrors', () => {
  afterEach(() => {
    setLocale('vi')
  })

  it('retranslates visible errors when the language changes', () => {
    const { errors, applyLocalErrors } = useFormErrors(() => ({}))
    applyLocalErrors({ email: { key: 'auth.validation.emailRequired' } })
    expect(errors.value.email).toBe('Vui lòng nhập email.')

    setLocale('en')

    expect(errors.value.email).toBe('Email is required.')
  })

  it('clears both the server and the local error of a field', () => {
    const { errors, clearError } = useFormErrors(() => ({ email: 'taken', name: 'bad' }))

    clearError('email')

    expect(errors.value).toEqual({ name: 'bad' })
  })
})
