import { computed, ref, watch, type ComputedRef } from 'vue'

import { translate, type TranslatableMessage } from '@/shared/i18n'
import type { FieldErrorMap } from '@/shared/types/api'

/** Kept as keys, so visible errors follow a language change. */
export type LocalErrorMap = Record<string, TranslatableMessage>

interface UseFormErrorsReturn {
  errors: ComputedRef<FieldErrorMap>
  /** Replaces the local errors and tells whether the form is valid. */
  applyLocalErrors: (nextErrors: LocalErrorMap) => boolean
  clearError: (field: string) => void
}

function translateErrors(errors: LocalErrorMap): FieldErrorMap {
  const translatedErrors: FieldErrorMap = {}

  for (const [field, { key, params }] of Object.entries(errors)) {
    translatedErrors[field] = translate(key, params)
  }

  return translatedErrors
}

export function useFormErrors(getServerErrors: () => FieldErrorMap): UseFormErrorsReturn {
  const localErrors = ref<LocalErrorMap>({})
  const serverErrors = ref<FieldErrorMap>({})

  watch(
    getServerErrors,
    (nextErrors) => {
      serverErrors.value = { ...nextErrors }
    },
    { immediate: true },
  )

  const errors = computed(() => ({
    ...serverErrors.value,
    ...translateErrors(localErrors.value),
  }))

  function applyLocalErrors(nextErrors: LocalErrorMap): boolean {
    localErrors.value = nextErrors

    return Object.keys(nextErrors).length === 0
  }

  function clearError(field: string): void {
    delete localErrors.value[field]
    delete serverErrors.value[field]
  }

  return { errors, applyLocalErrors, clearError }
}
