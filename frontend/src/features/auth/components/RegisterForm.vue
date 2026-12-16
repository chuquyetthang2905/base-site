<script setup lang="ts">
import { reactive } from 'vue'

import FormField from '@/shared/components/FormField.vue'
import { useFormErrors } from '@/shared/composables/useFormErrors'
import type { FieldErrorMap } from '@/shared/types/api'

import type { RegisterPayload } from '../types'
import { MAX_EMAIL_LENGTH, MAX_NAME_LENGTH, validateRegisterPayload } from '../utils/authValidation'

const props = withDefaults(
  defineProps<{
    loading?: boolean
    serverErrors?: FieldErrorMap
  }>(),
  {
    loading: false,
    serverErrors: () => ({}),
  },
)

const emit = defineEmits<{
  submit: [payload: RegisterPayload]
}>()

const form = reactive<RegisterPayload>({
  name: '',
  email: '',
  password: '',
  password_confirmation: '',
})

const { errors, applyLocalErrors, clearError } = useFormErrors(() => props.serverErrors)

function handleSubmit(): void {
  const payload: RegisterPayload = {
    ...form,
    name: form.name.trim(),
    email: form.email.trim(),
  }

  if (applyLocalErrors(validateRegisterPayload(payload))) {
    emit('submit', payload)
  }
}
</script>

<template>
  <form class="auth-form" novalidate @submit.prevent="handleSubmit">
    <FormField input-id="register-name" label="Họ tên" :error="errors.name">
      <InputText
        id="register-name"
        v-model="form.name"
        autocomplete="name"
        :maxlength="MAX_NAME_LENGTH"
        placeholder="Nguyễn Văn A"
        fluid
        :invalid="Boolean(errors.name)"
        :disabled="loading"
        @input="clearError('name')"
      />
    </FormField>

    <FormField input-id="register-email" label="Email" :error="errors.email">
      <InputText
        id="register-email"
        v-model="form.email"
        type="email"
        autocomplete="email"
        :maxlength="MAX_EMAIL_LENGTH"
        placeholder="you@example.com"
        fluid
        :invalid="Boolean(errors.email)"
        :disabled="loading"
        @input="clearError('email')"
      />
    </FormField>

    <FormField input-id="register-password" label="Mật khẩu" :error="errors.password">
      <Password
        v-model="form.password"
        input-id="register-password"
        toggle-mask
        autocomplete="new-password"
        placeholder="Tối thiểu 8 ký tự gồm chữ và số"
        fluid
        :invalid="Boolean(errors.password)"
        :disabled="loading"
        @update:model-value="clearError('password')"
      />
    </FormField>

    <FormField
      input-id="register-password-confirm"
      label="Xác nhận mật khẩu"
      :error="errors.password_confirmation"
    >
      <Password
        v-model="form.password_confirmation"
        input-id="register-password-confirm"
        :feedback="false"
        toggle-mask
        autocomplete="new-password"
        placeholder="Nhập lại mật khẩu"
        fluid
        :invalid="Boolean(errors.password_confirmation)"
        :disabled="loading"
        @update:model-value="clearError('password_confirmation')"
      />
    </FormField>

    <Button type="submit" label="Đăng ký" icon="pi pi-user-plus" fluid :loading="loading" />
  </form>
</template>

<style scoped>
.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}
</style>
