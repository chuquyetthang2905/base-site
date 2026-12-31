<script setup lang="ts">
import { computed } from 'vue'

import {
  currentLocale,
  setLocale,
  SUPPORTED_LOCALES,
  translate,
  type AppLocale,
} from '@/shared/i18n'

const LOCALE_LABELS: Record<AppLocale, string> = { vi: 'VI', en: 'EN' }

const options = SUPPORTED_LOCALES.map((locale) => ({
  value: locale,
  label: LOCALE_LABELS[locale],
}))

const selectedLocale = computed({ get: () => currentLocale.value, set: setLocale })
</script>

<template>
  <SelectButton
    v-model="selectedLocale"
    :options="options"
    option-label="label"
    option-value="value"
    :allow-empty="false"
    size="small"
    :aria-label="translate('common.language')"
  />
</template>
