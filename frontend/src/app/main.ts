import { createPinia, type Pinia } from 'pinia'
import { createApp } from 'vue'

import '@/assets/styles/main.css'
import App from '@/app/App.vue'
import { setupPrimeVue } from '@/app/providers/primevue'
import { router } from '@/app/router'
import { buildLoginRedirect } from '@/app/router/guards'
import { useAuthStore } from '@/features/auth'
import { ROUTE_NAMES } from '@/shared/router/routeNames'
import { configureHttpAuth } from '@/shared/services/httpClient'

/** Connects the HTTP client to the auth store and router without importing them there. */
function setupHttpAuthentication(pinia: Pinia): void {
  const authStore = useAuthStore(pinia)

  configureHttpAuth({
    getAccessToken: () => authStore.accessToken,
    refreshSession: () => authStore.refresh(),
    onUnauthorized: () => {
      authStore.clearSession()
      const currentRoute = router.currentRoute.value

      if (currentRoute.name !== ROUTE_NAMES.AUTH_LOGIN) {
        void router.push(buildLoginRedirect(currentRoute.fullPath))
      }
    },
  })
}

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
setupPrimeVue(app)
setupHttpAuthentication(pinia)
app.use(router)
app.mount('#app')
