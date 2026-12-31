import { watch, type App } from 'vue'
import { definePreset } from '@primeuix/themes'
import Aura from '@primeuix/themes/aura'
import PrimeVue from 'primevue/config'
import ConfirmationService from 'primevue/confirmationservice'
import ToastService from 'primevue/toastservice'

import { currentLocale } from '@/shared/i18n'

import { PRIMEVUE_LOCALES } from './primevueLocale'

// Noir preset (tông tối giản giống primevue.org); đổi màu chủ đạo tập trung tại đây.
const AppPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '{zinc.50}',
      100: '{zinc.100}',
      200: '{zinc.200}',
      300: '{zinc.300}',
      400: '{zinc.400}',
      500: '{zinc.500}',
      600: '{zinc.600}',
      700: '{zinc.700}',
      800: '{zinc.800}',
      900: '{zinc.900}',
      950: '{zinc.950}',
    },
    colorScheme: {
      light: {
        primary: {
          color: '{zinc.950}',
          inverseColor: '#ffffff',
          hoverColor: '{zinc.800}',
          activeColor: '{zinc.700}',
        },
        highlight: {
          background: '{zinc.950}',
          focusBackground: '{zinc.700}',
          color: '#ffffff',
          focusColor: '#ffffff',
        },
      },
      dark: {
        primary: {
          color: '{zinc.50}',
          inverseColor: '{zinc.950}',
          hoverColor: '{zinc.200}',
          activeColor: '{zinc.300}',
        },
        highlight: {
          background: 'rgba(250, 250, 250, .16)',
          focusBackground: 'rgba(250, 250, 250, .24)',
          color: 'rgba(255,255,255,.87)',
          focusColor: 'rgba(255,255,255,.87)',
        },
      },
    },
  },
})

export function setupPrimeVue(app: App): void {
  app.use(PrimeVue, {
    locale: PRIMEVUE_LOCALES[currentLocale.value],
    theme: {
      preset: AppPreset,
      options: {
        darkModeSelector: '.app-dark',
      },
    },
  })

  watch(currentLocale, (locale) => {
    app.config.globalProperties.$primevue.config.locale = PRIMEVUE_LOCALES[locale]
  })

  app.use(ToastService)
  app.use(ConfirmationService)
}
