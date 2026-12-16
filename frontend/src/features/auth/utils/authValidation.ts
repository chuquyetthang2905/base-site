import type { FieldErrorMap } from '@/shared/types/api'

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

export function validateLoginPayload(payload: LoginPayload): FieldErrorMap {
  return collectErrors({
    email: validateEmail(payload.email),
    password: payload.password === '' ? 'Vui lòng nhập mật khẩu.' : null,
  })
}

export function validateRegisterPayload(payload: RegisterPayload): FieldErrorMap {
  return collectErrors({
    name: validateName(payload.name),
    email: validateEmail(payload.email),
    password: validateNewPassword(payload.password),
    password_confirmation: validateConfirmation(payload),
  })
}

function collectErrors(results: Record<string, string | null>): FieldErrorMap {
  const errors: FieldErrorMap = {}

  for (const [field, message] of Object.entries(results)) {
    if (message !== null) {
      errors[field] = message
    }
  }

  return errors
}

function validateName(rawName: string): string | null {
  const name = rawName.trim()

  if (name === '') {
    return 'Vui lòng nhập họ tên.'
  }

  if (name.length < MIN_NAME_LENGTH) {
    return `Họ tên phải có ít nhất ${MIN_NAME_LENGTH} ký tự.`
  }

  if (name.length > MAX_NAME_LENGTH) {
    return `Họ tên không được vượt quá ${MAX_NAME_LENGTH} ký tự.`
  }

  return null
}

function validateEmail(rawEmail: string): string | null {
  const email = rawEmail.trim()

  if (email === '') {
    return 'Vui lòng nhập email.'
  }

  if (!EMAIL_PATTERN.test(email) || email.length > MAX_EMAIL_LENGTH) {
    return 'Email không đúng định dạng.'
  }

  return null
}

function isStrongPassword(password: string): boolean {
  const isLongEnough = password.length >= MIN_PASSWORD_LENGTH
  const hasLettersAndDigits = LETTER_PATTERN.test(password) && DIGIT_PATTERN.test(password)

  return isLongEnough && hasLettersAndDigits
}

function validateNewPassword(password: string): string | null {
  if (password === '') {
    return 'Vui lòng nhập mật khẩu.'
  }

  if (!isStrongPassword(password)) {
    return `Mật khẩu tối thiểu ${MIN_PASSWORD_LENGTH} ký tự, bao gồm cả chữ và số.`
  }

  return null
}

function validateConfirmation(payload: RegisterPayload): string | null {
  if (payload.password_confirmation === '') {
    return 'Vui lòng xác nhận mật khẩu.'
  }

  if (payload.password_confirmation !== payload.password) {
    return 'Mật khẩu xác nhận không khớp.'
  }

  return null
}
