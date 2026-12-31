import type { Ref } from 'vue'

import { useAppToast } from '@/shared/composables/useAppToast'
import { translate } from '@/shared/i18n'
import { parseApiError } from '@/shared/utils/apiError'

import { useAuthStore } from '../stores/authStore'
import { usePostLoginRedirect } from './usePostLoginRedirect'

interface UseGoogleSignInFlowReturn {
  handleGoogleCredential: (credential: string) => Promise<void>
  handleGoogleError: (message: string) => void
}

export function useGoogleSignInFlow(isLoading: Ref<boolean>): UseGoogleSignInFlowReturn {
  const authStore = useAuthStore()
  const toast = useAppToast()
  const { redirectAfterLogin } = usePostLoginRedirect()

  async function handleGoogleCredential(credential: string): Promise<void> {
    isLoading.value = true

    try {
      await authStore.loginWithGoogle(credential)
      const userName = authStore.user?.name ?? ''
      toast.success(
        translate('auth.google.succeeded'),
        translate('auth.login.welcome', { name: userName }),
      )
      await redirectAfterLogin()
    } catch (error) {
      toast.error(translate('auth.google.failed'), parseApiError(error).message)
    } finally {
      isLoading.value = false
    }
  }

  function handleGoogleError(message: string): void {
    toast.warn(translate('auth.google.title'), message)
  }

  return { handleGoogleCredential, handleGoogleError }
}
