import type { LocalErrorMap } from '@/shared/composables/useFormErrors'
import type { TranslatableMessage } from '@/shared/i18n'

import type { LoginPayload, RegisterPayload } from '../types'

// Mirrors RegisterRequest on the backend, which stays the source of truth.
export const MIN_NAME_LENGTH = 2
export const MAX_NAME_LENGTH = 100
export const MAX_EMAIL_LENGTH = 255
export const MIN_PASSWORD_LENGTH = 8

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// Unicode letters and numbers, like Laravel's Password::letters()->numbers().
const LETTER_PATTERN = /\p{L}/u
const DIGIT_PATTERN = /\p{N}/u

export function validateLoginPayload(payload: LoginPayload): LocalErrorMap {
  return collectErrors({
    email: validateEmail(payload.email),
    password: payload.password === '' ? { key: 'auth.validation.passwordRequired' } : null,
  })
}

export function validateRegisterPayload(payload: RegisterPayload): LocalErrorMap {
  return collectErrors({
    name: validateName(payload.name),
    email: validateEmail(payload.email),
    password: validateNewPassword(payload.password),
    password_confirmation: validateConfirmation(payload),
  })
}

function collectErrors(results: Record<string, TranslatableMessage | null>): LocalErrorMap {
  const errors: LocalErrorMap = {}

  for (const [field, message] of Object.entries(results)) {
    if (message !== null) {
      errors[field] = message
    }
  }

  return errors
}

function validateName(rawName: string): TranslatableMessage | null {
  const name = rawName.trim()

  if (name === '') {
    return { key: 'auth.validation.nameRequired' }
  }

  if (name.length < MIN_NAME_LENGTH) {
    return { key: 'auth.validation.nameTooShort', params: { min: MIN_NAME_LENGTH } }
  }

  if (name.length > MAX_NAME_LENGTH) {
    return { key: 'auth.validation.nameTooLong', params: { max: MAX_NAME_LENGTH } }
  }

  return null
}

function validateEmail(rawEmail: string): TranslatableMessage | null {
  const email = rawEmail.trim()

  if (email === '') {
    return { key: 'auth.validation.emailRequired' }
  }

  if (!EMAIL_PATTERN.test(email) || email.length > MAX_EMAIL_LENGTH) {
    return { key: 'auth.validation.emailInvalid' }
  }

  return null
}

function isStrongPassword(password: string): boolean {
  const isLongEnough = password.length >= MIN_PASSWORD_LENGTH
  const hasLettersAndDigits = LETTER_PATTERN.test(password) && DIGIT_PATTERN.test(password)

  return isLongEnough && hasLettersAndDigits
}

function validateNewPassword(password: string): TranslatableMessage | null {
  if (password === '') {
    return { key: 'auth.validation.passwordRequired' }
  }

  if (!isStrongPassword(password)) {
    return { key: 'auth.validation.passwordWeak', params: { min: MIN_PASSWORD_LENGTH } }
  }

  return null
}

function validateConfirmation(payload: RegisterPayload): TranslatableMessage | null {
  if (payload.password_confirmation === '') {
    return { key: 'auth.validation.confirmationRequired' }
  }

  if (payload.password_confirmation !== payload.password) {
    return { key: 'auth.validation.confirmationMismatch' }
  }

  return null
}
