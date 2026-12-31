<script setup lang="ts">
import { reactive, watch } from 'vue'

import FormField from '@/shared/components/FormField.vue'
import { useFormErrors } from '@/shared/composables/useFormErrors'
import { translate } from '@/shared/i18n'
import type { FieldErrorMap } from '@/shared/types/api'

import type { LoginPayload } from '../types'
import { validateLoginPayload } from '../utils/authValidation'

const props = withDefaults(
  defineProps<{
    initialEmail?: string
    loading?: boolean
    serverErrors?: FieldErrorMap
  }>(),
  {
    initialEmail: '',
    loading: false,
    serverErrors: () => ({}),
  },
)

const emit = defineEmits<{
  submit: [payload: LoginPayload]
}>()

const form = reactive<LoginPayload>({
  email: props.initialEmail,
  password: '',
})

const { errors, applyLocalErrors, clearError } = useFormErrors(() => props.serverErrors)

watch(
  () => props.initialEmail,
  (email) => {
    if (email !== '' && form.email === '') {
      form.email = email
    }
  },
)

function handleSubmit(): void {
  const payload: LoginPayload = { email: form.email.trim(), password: form.password }

  if (applyLocalErrors(validateLoginPayload(payload))) {
    emit('submit', payload)
  }
}
</script>

<template>
  <form class="auth-form" novalidate @submit.prevent="handleSubmit">
    <FormField input-id="login-email" :label="translate('auth.fields.email')" :error="errors.email">
      <InputText
        id="login-email"
        v-model="form.email"
        type="email"
        autocomplete="email"
        placeholder="you@example.com"
        fluid
        :invalid="Boolean(errors.email)"
        :disabled="loading"
        @input="clearError('email')"
      />
    </FormField>

    <FormField
      input-id="login-password"
      :label="translate('auth.fields.password')"
      :error="errors.password"
    >
      <Password
        v-model="form.password"
        input-id="login-password"
        :feedback="false"
        toggle-mask
        autocomplete="current-password"
        :placeholder="translate('auth.placeholders.password')"
        fluid
        :invalid="Boolean(errors.password)"
        :disabled="loading"
        @update:model-value="clearError('password')"
      />
    </FormField>

    <Button
      type="submit"
      :label="translate('auth.login.submit')"
      icon="pi pi-sign-in"
      fluid
      :loading="loading"
    />
  </form>
</template>

<style scoped>
.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}
</style>
