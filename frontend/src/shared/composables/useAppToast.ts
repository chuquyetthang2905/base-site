import type { ToastMessageOptions } from 'primevue/toast'
import { useToast } from 'primevue/usetoast'

const SHORT_TOAST_LIFE_MS = 2500
const DEFAULT_TOAST_LIFE_MS = 3000
const ERROR_TOAST_LIFE_MS = 4000

type ShowToast = (summary: string, detail?: string) => void

interface UseAppToastReturn {
  success: ShowToast
  info: ShowToast
  warn: ShowToast
  error: ShowToast
}

export function useAppToast(): UseAppToastReturn {
  const toast = useToast()

  function showAs(severity: ToastMessageOptions['severity'], life: number): ShowToast {
    return (summary, detail) => toast.add({ severity, summary, detail, life })
  }

  return {
    success: showAs('success', DEFAULT_TOAST_LIFE_MS),
    info: showAs('info', SHORT_TOAST_LIFE_MS),
    warn: showAs('warn', ERROR_TOAST_LIFE_MS),
    error: showAs('error', ERROR_TOAST_LIFE_MS),
  }
}
