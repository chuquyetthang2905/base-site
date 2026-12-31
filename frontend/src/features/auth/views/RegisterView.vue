<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { useAppToast } from '@/shared/composables/useAppToast'
import { translate } from '@/shared/i18n'
import AuthLayout from '@/shared/layouts/AuthLayout.vue'
import { ROUTE_NAMES } from '@/shared/router/routeNames'
import type { FieldErrorMap } from '@/shared/types/api'
import { parseApiError } from '@/shared/utils/apiError'

import GoogleSignInButton from '../components/GoogleSignInButton.vue'
import RegisterForm from '../components/RegisterForm.vue'
import { useGoogleSignInFlow } from '../composables/useGoogleSignInFlow'
import { useAuthStore } from '../stores/authStore'
import type { RegisterPayload } from '../types'

const router = useRouter()
const toast = useAppToast()
const authStore = useAuthStore()

const loading = ref(false)
const serverErrors = ref<FieldErrorMap>({})
const { handleGoogleCredential, handleGoogleError } = useGoogleSignInFlow(loading)

async function handleRegister(payload: RegisterPayload): Promise<void> {
  loading.value = true
  serverErrors.value = {}

  try {
    const user = await authStore.register(payload)
    toast.success(translate('auth.register.succeeded'), translate('auth.register.succeededDetail'))
    await router.push({ name: ROUTE_NAMES.AUTH_LOGIN, query: { email: user.email } })
  } catch (error) {
    const parsedError = parseApiError(error)
    serverErrors.value = parsedError.fieldErrors
    toast.error(translate('auth.register.failed'), parsedError.message)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthLayout
    :title="translate('auth.register.title')"
    :subtitle="translate('auth.register.subtitle')"
  >
    <RegisterForm :loading="loading" :server-errors="serverErrors" @submit="handleRegister" />

    <GoogleSignInButton
      text="signup_with"
      :disabled="loading"
      @credential="handleGoogleCredential"
      @error="handleGoogleError"
    />

    <template #footer>
      {{ translate('auth.register.hasAccount') }}
      <RouterLink :to="{ name: ROUTE_NAMES.AUTH_LOGIN }">{{
        translate('auth.register.loginLink')
      }}</RouterLink>
    </template>
  </AuthLayout>
</template>
