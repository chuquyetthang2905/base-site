<script setup lang="ts">
import { useToast } from 'primevue/usetoast'
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import AuthLayout from '@/shared/layouts/AuthLayout.vue'
import { parseApiError } from '@/shared/utils/apiError'

import GoogleSignInButton from '../components/GoogleSignInButton.vue'
import RegisterForm from '../components/RegisterForm.vue'
import { useAuthStore } from '../stores/authStore'
import type { RegisterPayload } from '../types'

const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()

const loading = ref(false)
const serverErrors = ref<Record<string, string>>({})

async function handleRegister(payload: RegisterPayload): Promise<void> {
  loading.value = true
  serverErrors.value = {}

  try {
    const user = await authStore.register(payload)
    toast.add({
      severity: 'success',
      summary: 'Đăng ký thành công',
      detail: 'Tài khoản đã được tạo. Vui lòng đăng nhập.',
      life: 4000,
    })
    await router.push({
      name: 'auth.login',
      query: { email: user.email },
    })
  } catch (error) {
    const parsed = parseApiError(error)
    serverErrors.value = parsed.fieldErrors
    toast.add({
      severity: 'error',
      summary: 'Đăng ký thất bại',
      detail: parsed.message,
      life: 4000,
    })
  } finally {
    loading.value = false
  }
}

async function handleGoogleCredential(credential: string): Promise<void> {
  loading.value = true
  serverErrors.value = {}

  try {
    await authStore.loginWithGoogle(credential)
    toast.add({
      severity: 'success',
      summary: 'Đăng nhập Google thành công',
      detail: `Chào mừng ${authStore.user?.name ?? ''}`.trim(),
      life: 3000,
    })
    await router.replace({ name: 'dashboard.home' })
  } catch (error) {
    const parsed = parseApiError(error)
    toast.add({
      severity: 'error',
      summary: 'Đăng nhập Google thất bại',
      detail: parsed.message,
      life: 4000,
    })
  } finally {
    loading.value = false
  }
}

function handleGoogleError(message: string): void {
  toast.add({
    severity: 'warn',
    summary: 'Google Sign-In',
    detail: message,
    life: 4000,
  })
}
</script>

<template>
  <AuthLayout title="Đăng ký" subtitle="Tạo tài khoản mới để sử dụng hệ thống">
    <RegisterForm :loading="loading" :server-errors="serverErrors" @submit="handleRegister" />

    <GoogleSignInButton
      text="signup_with"
      :disabled="loading"
      @credential="handleGoogleCredential"
      @error="handleGoogleError"
    />

    <p class="auth-footer">
      Đã có tài khoản?
      <RouterLink :to="{ name: 'auth.login' }">Đăng nhập</RouterLink>
    </p>
  </AuthLayout>
</template>

<style scoped>
.auth-footer {
  margin: 1.25rem 0 0;
  text-align: center;
  font-size: 0.9rem;
  color: var(--p-text-muted-color);
}

.auth-footer a {
  color: var(--p-primary-color);
  font-weight: 500;
  text-decoration: none;
}

.auth-footer a:hover {
  text-decoration: underline;
}
</style>
