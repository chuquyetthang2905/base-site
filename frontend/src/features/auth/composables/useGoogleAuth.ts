import { currentLocale, translate } from '@/shared/i18n'

interface GoogleCredentialResponse {
  credential?: string
}

interface GoogleButtonConfiguration {
  type?: 'standard' | 'icon'
  theme?: 'outline' | 'filled_blue' | 'filled_black'
  size?: 'large' | 'medium' | 'small'
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'
  shape?: 'rectangular' | 'pill' | 'circle' | 'square'
  width?: number
  locale?: string
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string
    callback: (response: GoogleCredentialResponse) => void
  }) => void
  renderButton: (parent: HTMLElement, options: GoogleButtonConfiguration) => void
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId
      }
    }
  }
}

const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'
const DEFAULT_BUTTON_WIDTH_PX = 360
const MAX_BUTTON_WIDTH_PX = 400
let scriptPromise: Promise<void> | null = null

function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts?.id) {
    return Promise.resolve()
  }

  if (!scriptPromise) {
    scriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = GIS_SCRIPT_SRC
      script.async = true
      script.defer = true
      script.onload = () => resolve()
      script.onerror = () => {
        scriptPromise = null
        reject(new Error(translate('auth.google.scriptFailed')))
      }
      document.head.appendChild(script)
    })
  }

  return scriptPromise
}

export type GoogleButtonText = NonNullable<GoogleButtonConfiguration['text']>

interface UseGoogleAuthReturn {
  isConfigured: boolean
  renderGoogleButton: (
    container: HTMLElement,
    onCredential: (credential: string) => void,
    text: GoogleButtonText,
  ) => Promise<void>
}

function initializeGoogle(
  googleId: GoogleAccountsId,
  clientId: string,
  onCredential: (credential: string) => void,
): void {
  googleId.initialize({
    client_id: clientId,
    callback: (response) => {
      if (response.credential) {
        onCredential(response.credential)
      }
    },
  })
}

function drawButton(
  googleId: GoogleAccountsId,
  container: HTMLElement,
  text: GoogleButtonText,
): void {
  const availableWidth = container.clientWidth || DEFAULT_BUTTON_WIDTH_PX

  container.replaceChildren()
  googleId.renderButton(container, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
    text,
    shape: 'rectangular',
    width: Math.min(availableWidth, MAX_BUTTON_WIDTH_PX),
    locale: currentLocale.value,
  })
}

export function useGoogleAuth(): UseGoogleAuthReturn {
  const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim()
  const isConfigured = clientId !== ''

  const renderGoogleButton: UseGoogleAuthReturn['renderGoogleButton'] = async (
    container,
    onCredential,
    text,
  ) => {
    if (!isConfigured) {
      return
    }

    await loadGoogleScript()
    const googleId = window.google?.accounts?.id

    // The component may have been unmounted while the script was loading.
    if (googleId === undefined || !container.isConnected) {
      return
    }

    initializeGoogle(googleId, clientId, onCredential)
    drawButton(googleId, container, text)
  }

  return { isConfigured, renderGoogleButton }
}
