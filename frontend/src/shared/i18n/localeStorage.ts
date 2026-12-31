import type { AppLocale } from './types'

export const SUPPORTED_LOCALES: readonly AppLocale[] = ['vi', 'en']

const DEFAULT_LOCALE: AppLocale = 'vi'
const LOCALE_STORAGE_KEY = 'locale'

/** Storage throws when the browser blocks site data; the app must still start. */
export function loadLocale(): AppLocale {
  try {
    const storedLocale = localStorage.getItem(LOCALE_STORAGE_KEY)

    return SUPPORTED_LOCALES.find((locale) => locale === storedLocale) ?? DEFAULT_LOCALE
  } catch {
    return DEFAULT_LOCALE
  }
}

export function saveLocale(locale: AppLocale): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  } catch {
    // The choice then only lasts until the page is reloaded.
  }
}
