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
        reject(new Error('Không thể tải Google Identity Services.'))
      }
      document.head.appendChild(script)
    })
  }

  return scriptPromise
}

export function useGoogleAuth() {
  const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim()
  const isConfigured = Boolean(clientId)

  async function renderGoogleButton(
    container: HTMLElement,
    onCredential: (credential: string) => void,
    text: GoogleButtonConfiguration['text'] = 'continue_with',
  ): Promise<void> {
    if (!isConfigured) return

    await loadGoogleScript()

    const googleId = window.google?.accounts?.id
    if (!googleId) return

    googleId.initialize({
      client_id: clientId,
      callback: (response) => {
        if (response.credential) {
          onCredential(response.credential)
        }
      },
    })

    container.innerHTML = ''
    googleId.renderButton(container, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text,
      shape: 'rectangular',
      width: Math.min(container.clientWidth || 360, 400),
    })
  }

  return {
    isConfigured,
    renderGoogleButton,
  }
}
