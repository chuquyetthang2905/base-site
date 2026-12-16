import { describe, expect, it } from 'vitest'

import { resolveSafeInternalRedirect } from '../redirect'

describe('resolveSafeInternalRedirect', () => {
  it.each(['/', '/dashboard?tab=1', '/%2F%2Fevil.com'])('keeps the internal path %s', (path) => {
    expect(resolveSafeInternalRedirect(path)).toBe(path)
  })

  it.each([
    '//evil.com',
    '/\\evil.com',
    '/\t/evil.com',
    'https://evil.com',
    'javascript:alert(1)',
    '',
    undefined,
    ['/a'],
  ])('rejects %j', (value) => {
    expect(resolveSafeInternalRedirect(value)).toBeNull()
  })
})
