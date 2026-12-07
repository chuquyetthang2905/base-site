<script setup lang="ts">
import { useToast } from 'primevue/usetoast'
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AuthLayout from '@/shared/layouts/AuthLayout.vue'
import { parseApiError } from '@/shared/utils/apiError'

import GoogleSignInButton from '../components/GoogleSignInButton.vue'
import LoginForm from '../components/LoginForm.vue'
import { useAuthStore } from '../stores/authStore'
import type { LoginPayload } from '../types'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()

const loading = ref(false)
const serverErrors = ref<Record<string, string>>({})

const initialEmail = computed(() =>
  typeof route.query.email === 'string' ? route.query.email : '',
)

function getPostLoginTarget(): string | { name: 'dashboard.home' } {
  const redirect = route.query.redirect
  if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
    return redirect
  }
  return { name: 'dashboard.home' }
}

async function handleLogin(payload: LoginPayload): Promise<void> {
  loading.value = true
  serverErrors.value = {}

  try {
    await authStore.login(payload)
    toast.add({
      severity: 'success',
      summary: 'Đăng nhập thành công',
      detail: `Chào mừng ${authStore.user?.name ?? ''}`.trim(),
      life: 3000,
    })
    await router.replace(getPostLoginTarget())
  } catch (error) {
    const parsed = parseApiError(error)
    serverErrors.value = parsed.fieldErrors
    toast.add({
      severity: 'error',
      summary: 'Đăng nhập thất bại',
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
    await router.replace(getPostLoginTarget())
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
  <AuthLayout title="Đăng nhập" subtitle="Chào mừng bạn quay lại Base Site">
    <LoginForm
      :initial-email="initialEmail"
      :loading="loading"
      :server-errors="serverErrors"
      @submit="handleLogin"
    />

    <GoogleSignInButton
      text="signin_with"
      :disabled="loading"
      @credential="handleGoogleCredential"
      @error="handleGoogleError"
    />

    <p class="auth-footer">
      Chưa có tài khoản?
      <RouterLink :to="{ name: 'auth.register' }">Đăng ký ngay</RouterLink>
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
