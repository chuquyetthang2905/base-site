import { afterEach, describe, expect, it, vi as vitest } from 'vitest'

import { currentLocale, setLocale, translate } from '..'
import { en } from '../messages/en'
import { vi } from '../messages/vi'

const PLACEHOLDER_PATTERN = /\{\w+\}/g

type Catalogue = { [key: string]: string | Catalogue }

/** Lists "path {placeholders}" for every message. */
function describeMessages(catalogue: Catalogue, prefix = ''): string[] {
  return Object.entries(catalogue).flatMap(([key, value]) => {
    const path = prefix + key

    if (typeof value !== 'string') {
      return describeMessages(value, `${path}.`)
    }

    const placeholders: string[] = value.match(PLACEHOLDER_PATTERN) ?? []

    return [[path, ...[...placeholders].sort()].join(' ')]
  })
}

describe('i18n', () => {
  afterEach(() => {
    localStorage.clear()
    setLocale('vi')
  })

  it('has the same keys and placeholders in both languages', () => {
    expect(describeMessages(en)).toEqual(describeMessages(vi))
  })

  it('switches messages, <html lang> and the stored choice', () => {
    setLocale('en')

    expect(translate('auth.validation.nameTooShort', { min: 2 })).toBe(
      'Name must be at least 2 characters.',
    )
    expect(document.documentElement.lang).toBe('en')
    expect(localStorage.getItem('locale')).toBe('en')
  })

  it.each([
    { stored: 'en', expected: 'en' },
    { stored: 'fr', expected: 'vi' },
    { stored: null, expected: 'vi' },
  ])('starts in $expected when $stored is stored', async ({ stored, expected }) => {
    if (stored !== null) {
      localStorage.setItem('locale', stored)
    } else {
      localStorage.removeItem('locale')
    }
    vitest.resetModules()

    const reloaded = await import('..')

    expect(reloaded.currentLocale.value).toBe(expected)
  })

  it('defaults to Vietnamese', () => {
    expect(currentLocale.value).toBe('vi')
  })
})
