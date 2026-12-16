import type { Ref } from 'vue'

import { useAppToast } from '@/shared/composables/useAppToast'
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
      toast.success('Đăng nhập Google thành công', `Chào mừng ${authStore.user?.name ?? ''}`.trim())
      await redirectAfterLogin()
    } catch (error) {
      toast.error('Đăng nhập Google thất bại', parseApiError(error).message)
    } finally {
      isLoading.value = false
    }
  }

  function handleGoogleError(message: string): void {
    toast.warn('Google Sign-In', message)
  }

  return { handleGoogleCredential, handleGoogleError }
}
