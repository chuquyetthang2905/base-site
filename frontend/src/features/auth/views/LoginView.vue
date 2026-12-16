<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'

import { useAppToast } from '@/shared/composables/useAppToast'
import AuthLayout from '@/shared/layouts/AuthLayout.vue'
import { ROUTE_NAMES } from '@/shared/router/routeNames'
import type { FieldErrorMap } from '@/shared/types/api'
import { parseApiError } from '@/shared/utils/apiError'

import GoogleSignInButton from '../components/GoogleSignInButton.vue'
import LoginForm from '../components/LoginForm.vue'
import { useGoogleSignInFlow } from '../composables/useGoogleSignInFlow'
import { usePostLoginRedirect } from '../composables/usePostLoginRedirect'
import { useAuthStore } from '../stores/authStore'
import type { LoginPayload } from '../types'

const route = useRoute()
const toast = useAppToast()
const authStore = useAuthStore()
const { redirectAfterLogin } = usePostLoginRedirect()

const loading = ref(false)
const serverErrors = ref<FieldErrorMap>({})
const { handleGoogleCredential, handleGoogleError } = useGoogleSignInFlow(loading)

const initialEmail = computed(() =>
  typeof route.query.email === 'string' ? route.query.email : '',
)

async function handleLogin(payload: LoginPayload): Promise<void> {
  loading.value = true
  serverErrors.value = {}

  try {
    await authStore.login(payload)
    toast.success('Đăng nhập thành công', `Chào mừng ${authStore.user?.name ?? ''}`.trim())
    await redirectAfterLogin()
  } catch (error) {
    const parsedError = parseApiError(error)
    serverErrors.value = parsedError.fieldErrors
    toast.error('Đăng nhập thất bại', parsedError.message)
  } finally {
    loading.value = false
  }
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

    <template #footer>
      Chưa có tài khoản?
      <RouterLink :to="{ name: ROUTE_NAMES.AUTH_REGISTER }">Đăng ký ngay</RouterLink>
    </template>
  </AuthLayout>
</template>
