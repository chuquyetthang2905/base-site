import { defaultOptions, type PrimeVueLocaleOptions } from 'primevue/config'

import type { AppLocale } from '@/shared/i18n'

const ENGLISH = defaultOptions.locale as PrimeVueLocaleOptions

/** Texts of the PrimeVue components in use; the others fall back to English. */
const VIETNAMESE: PrimeVueLocaleOptions = {
  ...ENGLISH,
  accept: 'Có',
  reject: 'Không',
  choose: 'Chọn',
  cancel: 'Hủy',
  clear: 'Xóa',
  weak: 'Yếu',
  medium: 'Trung bình',
  strong: 'Mạnh',
  passwordPrompt: 'Nhập mật khẩu',
  emptyMessage: 'Không có lựa chọn nào',
  emptyFilterMessage: 'Không tìm thấy kết quả',
  emptySearchMessage: 'Không tìm thấy kết quả',
  aria: { ...ENGLISH.aria, close: 'Đóng' },
}

export const PRIMEVUE_LOCALES: Record<AppLocale, PrimeVueLocaleOptions> = {
  vi: VIETNAMESE,
  en: ENGLISH,
}
