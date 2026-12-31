import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import { afterEach, describe, expect, it } from 'vitest'

import { currentLocale, setLocale } from '@/shared/i18n'

import LanguageSwitcher from '../LanguageSwitcher.vue'

describe('LanguageSwitcher', () => {
  afterEach(() => {
    setLocale('vi')
  })

  it('changes the language of the app', async () => {
    const wrapper = mount(LanguageSwitcher, { global: { plugins: [PrimeVue] } })
    const englishButton = wrapper.findAll('button').find((button) => button.text() === 'EN')

    await englishButton?.trigger('click')

    expect(currentLocale.value).toBe('en')
  })
})
