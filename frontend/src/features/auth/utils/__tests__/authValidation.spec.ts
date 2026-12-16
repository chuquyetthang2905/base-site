import { describe, expect, it } from 'vitest'

import { validateLoginPayload, validateRegisterPayload } from '../authValidation'

const validRegistration = {
  name: 'Jane',
  email: 'jane@example.com',
  password: 'mậtkhẩu1',
  password_confirmation: 'mậtkhẩu1',
}

describe('validateLoginPayload', () => {
  it('requires a well-formed email and a password', () => {
    const errors = validateLoginPayload({ email: 'nope', password: '' })

    expect(Object.keys(errors)).toEqual(['email', 'password'])
  })
})

describe('validateRegisterPayload', () => {
  it('accepts Unicode letters like the backend does', () => {
    expect(validateRegisterPayload(validRegistration)).toEqual({})
  })

  it.each([
    { field: 'name', value: 'J' },
    { field: 'name', value: 'J'.repeat(101) },
    { field: 'password', value: 'abcdefgh' },
    { field: 'password_confirmation', value: 'other' },
  ])('rejects $field = $value', ({ field, value }) => {
    const errors = validateRegisterPayload({ ...validRegistration, [field]: value })

    expect(errors).toHaveProperty(field)
  })
})
