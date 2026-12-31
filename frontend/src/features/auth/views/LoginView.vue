<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'

import { useAppToast } from '@/shared/composables/useAppToast'
import { translate } from '@/shared/i18n'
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
    const userName = authStore.user?.name ?? ''
    toast.success(
      translate('auth.login.succeeded'),
      translate('auth.login.welcome', { name: userName }),
    )
    await redirectAfterLogin()
  } catch (error) {
    const parsedError = parseApiError(error)
    serverErrors.value = parsedError.fieldErrors
    toast.error(translate('auth.login.failed'), parsedError.message)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthLayout :title="translate('auth.login.title')" :subtitle="translate('auth.login.subtitle')">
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
      {{ translate('auth.login.noAccount') }}
      <RouterLink :to="{ name: ROUTE_NAMES.AUTH_REGISTER }">{{
        translate('auth.login.registerLink')
      }}</RouterLink>
    </template>
  </AuthLayout>
</template>
