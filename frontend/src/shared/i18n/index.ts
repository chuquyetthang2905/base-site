import { computed } from 'vue'
import { createI18n } from 'vue-i18n'

import { loadLocale, saveLocale } from './localeStorage'
import { en } from './messages/en'
import { vi } from './messages/vi'
import type { AppLocale, MessageKey, MessageParams } from './types'

export { SUPPORTED_LOCALES } from './localeStorage'
export type { AppLocale, MessageKey, TranslatableMessage } from './types'

const { global: composer } = createI18n({
  legacy: false,
  locale: loadLocale(),
  messages: { vi, en },
})

export const currentLocale = computed<AppLocale>(() => composer.locale.value)

/**
 * The only way to read a message: unlike vue-i18n's own t(), a wrong key does not compile.
 * Reactive when called from a template or a computed.
 */
export function translate(key: MessageKey, params: MessageParams = {}): string {
  return composer.t(key, params)
}

export function setLocale(locale: AppLocale): void {
  composer.locale.value = locale
  document.documentElement.lang = locale
  saveLocale(locale)
}

// index.html is static, so a stored choice has to be applied on load.
document.documentElement.lang = currentLocale.value
