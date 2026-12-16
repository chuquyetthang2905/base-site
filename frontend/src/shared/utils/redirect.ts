/** Control characters are stripped by browsers, which can turn "/\t/host" into "//host". */
// oxlint-disable-next-line no-control-regex
const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001F\u007F]/

/**
 * Returns the path only when it stays on this site (open-redirect protection).
 * Browsers treat both "//host" and "/\host" as another origin.
 */
export function resolveSafeInternalRedirect(rawRedirect: unknown): string | null {
  if (typeof rawRedirect !== 'string' || !rawRedirect.startsWith('/')) {
    return null
  }

  const secondCharacter = rawRedirect.charAt(1)
  const leavesSite = secondCharacter === '/' || secondCharacter === '\\'

  if (leavesSite || CONTROL_CHARACTER_PATTERN.test(rawRedirect)) {
    return null
  }

  return rawRedirect
}
