import type { vi } from './messages/vi'

export type AppLocale = 'vi' | 'en'

export type MessageSchema = typeof vi

type LeafPath<T> = {
  [Key in keyof T & string]: T[Key] extends string ? Key : `${Key}.${LeafPath<T[Key]>}`
}[keyof T & string]

/** Dotted path to a message, e.g. "auth.login.title". */
export type MessageKey = LeafPath<MessageSchema>

export type MessageParams = Record<string, string | number>

/** A message that is translated when displayed, so it follows a language change. */
export interface TranslatableMessage {
  key: MessageKey
  params?: MessageParams
}
