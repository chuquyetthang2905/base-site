<script setup lang="ts">
import { computed, reactive } from 'vue'

import type { RegisterPayload } from '../types'

const props = withDefaults(
  defineProps<{
    loading?: boolean
    serverErrors?: Record<string, string>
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

const localErrors = reactive<Record<string, string>>({})

const errors = computed(() => ({
  ...props.serverErrors,
  ...localErrors,
}))

function clearError(field: keyof RegisterPayload): void {
  delete localErrors[field]
}

function validate(): boolean {
  delete localErrors.name
  delete localErrors.email
  delete localErrors.password
  delete localErrors.password_confirmation

  const name = form.name.trim()
  if (!name) {
    localErrors.name = 'Vui lòng nhập họ tên.'
  } else if (name.length < 2) {
    localErrors.name = 'Họ tên phải có ít nhất 2 ký tự.'
  }

  const email = form.email.trim()
  if (!email) {
    localErrors.email = 'Vui lòng nhập email.'
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    localErrors.email = 'Email không đúng định dạng.'
  }

  if (!form.password) {
    localErrors.password = 'Vui lòng nhập mật khẩu.'
  } else if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
    localErrors.password = 'Mật khẩu tối thiểu 8 ký tự, bao gồm cả chữ và số.'
  }

  if (!form.password_confirmation) {
    localErrors.password_confirmation = 'Vui lòng xác nhận mật khẩu.'
  } else if (form.password_confirmation !== form.password) {
    localErrors.password_confirmation = 'Mật khẩu xác nhận không khớp.'
  }

  return Object.keys(localErrors).length === 0
}

function handleSubmit(): void {
  if (!validate()) return

  emit('submit', {
    name: form.name.trim(),
    email: form.email.trim(),
    password: form.password,
    password_confirmation: form.password_confirmation,
  })
}
</script>

<template>
  <form class="auth-form" novalidate @submit.prevent="handleSubmit">
    <div class="field">
      <label for="register-name">Họ tên</label>
      <InputText
        id="register-name"
        v-model="form.name"
        autocomplete="name"
        placeholder="Nguyễn Văn A"
        fluid
        :invalid="Boolean(errors.name)"
        :disabled="loading"
        @input="clearError('name')"
      />
      <Message v-if="errors.name" severity="error" size="small" variant="simple">
        {{ errors.name }}
      </Message>
    </div>

    <div class="field">
      <label for="register-email">Email</label>
      <InputText
        id="register-email"
        v-model="form.email"
        type="email"
        autocomplete="email"
        placeholder="you@example.com"
        fluid
        :invalid="Boolean(errors.email)"
        :disabled="loading"
        @input="clearError('email')"
      />
      <Message v-if="errors.email" severity="error" size="small" variant="simple">
        {{ errors.email }}
      </Message>
    </div>

    <div class="field">
      <label for="register-password">Mật khẩu</label>
      <Password
        input-id="register-password"
        v-model="form.password"
        toggle-mask
        autocomplete="new-password"
        placeholder="Tối thiểu 8 ký tự gồm chữ và số"
        fluid
        :invalid="Boolean(errors.password)"
        :disabled="loading"
        @update:model-value="clearError('password')"
      />
      <Message v-if="errors.password" severity="error" size="small" variant="simple">
        {{ errors.password }}
      </Message>
    </div>

    <div class="field">
      <label for="register-password-confirm">Xác nhận mật khẩu</label>
      <Password
        input-id="register-password-confirm"
        v-model="form.password_confirmation"
        :feedback="false"
        toggle-mask
        autocomplete="new-password"
        placeholder="Nhập lại mật khẩu"
        fluid
        :invalid="Boolean(errors.password_confirmation)"
        :disabled="loading"
        @update:model-value="clearError('password_confirmation')"
      />
      <Message v-if="errors.password_confirmation" severity="error" size="small" variant="simple">
        {{ errors.password_confirmation }}
      </Message>
    </div>

    <Button type="submit" label="Đăng ký" icon="pi pi-user-plus" fluid :loading="loading" />
  </form>
</template>

<style scoped>
.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.field label {
  font-size: 0.9rem;
  font-weight: 500;
}
</style>
