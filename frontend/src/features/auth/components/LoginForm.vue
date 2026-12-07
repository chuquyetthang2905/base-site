<script setup lang="ts">
import { computed, reactive, watch } from 'vue'

import type { LoginPayload } from '../types'

const props = withDefaults(
  defineProps<{
    initialEmail?: string
    loading?: boolean
    serverErrors?: Record<string, string>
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

const localErrors = reactive<Record<string, string>>({})

watch(
  () => props.initialEmail,
  (email) => {
    if (email && !form.email) {
      form.email = email
    }
  },
)

const errors = computed(() => ({
  ...props.serverErrors,
  ...localErrors,
}))

function clearError(field: keyof LoginPayload): void {
  delete localErrors[field]
}

function validate(): boolean {
  delete localErrors.email
  delete localErrors.password

  const email = form.email.trim()
  if (!email) {
    localErrors.email = 'Vui lòng nhập email.'
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    localErrors.email = 'Email không đúng định dạng.'
  }

  if (!form.password) {
    localErrors.password = 'Vui lòng nhập mật khẩu.'
  }

  return Object.keys(localErrors).length === 0
}

function handleSubmit(): void {
  if (!validate()) return

  emit('submit', {
    email: form.email.trim(),
    password: form.password,
  })
}
</script>

<template>
  <form class="auth-form" novalidate @submit.prevent="handleSubmit">
    <div class="field">
      <label for="login-email">Email</label>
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
      <Message v-if="errors.email" severity="error" size="small" variant="simple">
        {{ errors.email }}
      </Message>
    </div>

    <div class="field">
      <label for="login-password">Mật khẩu</label>
      <Password
        input-id="login-password"
        v-model="form.password"
        :feedback="false"
        toggle-mask
        autocomplete="current-password"
        placeholder="Nhập mật khẩu"
        fluid
        :invalid="Boolean(errors.password)"
        :disabled="loading"
        @update:model-value="clearError('password')"
      />
      <Message v-if="errors.password" severity="error" size="small" variant="simple">
        {{ errors.password }}
      </Message>
    </div>

    <Button type="submit" label="Đăng nhập" icon="pi pi-sign-in" fluid :loading="loading" />
  </form>
</template>

<style scoped>
.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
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
