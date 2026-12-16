import { computed, ref, watch, type ComputedRef } from 'vue'

import type { FieldErrorMap } from '@/shared/types/api'

interface UseFormErrorsReturn {
  errors: ComputedRef<FieldErrorMap>
  /** Replaces the local errors and tells whether the form is valid. */
  applyLocalErrors: (nextErrors: FieldErrorMap) => boolean
  clearError: (field: string) => void
}

export function useFormErrors(getServerErrors: () => FieldErrorMap): UseFormErrorsReturn {
  const localErrors = ref<FieldErrorMap>({})
  const serverErrors = ref<FieldErrorMap>({})

  watch(
    getServerErrors,
    (nextErrors) => {
      serverErrors.value = { ...nextErrors }
    },
    { immediate: true },
  )

  const errors = computed(() => ({ ...serverErrors.value, ...localErrors.value }))

  function applyLocalErrors(nextErrors: FieldErrorMap): boolean {
    localErrors.value = nextErrors

    return Object.keys(nextErrors).length === 0
  }

  function clearError(field: string): void {
    delete localErrors.value[field]
    delete serverErrors.value[field]
  }

  return { errors, applyLocalErrors, clearError }
}
