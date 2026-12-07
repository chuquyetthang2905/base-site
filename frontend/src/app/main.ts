import { createPinia } from 'pinia'
import { createApp } from 'vue'

import '@/assets/styles/main.css'
import App from '@/app/App.vue'
import { setupPrimeVue } from '@/app/providers/primevue'
import { router } from '@/app/router'
import { useAuthStore } from '@/features/auth'
import { configureHttpAuth } from '@/shared/services/httpClient'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
setupPrimeVue(app)

const authStore = useAuthStore(pinia)

configureHttpAuth({
  getAccessToken: () => authStore.accessToken,
  refreshSession: () => authStore.refresh(),
  onUnauthorized: () => {
    authStore.clearSession()
    if (router.currentRoute.value.name !== 'auth.login') {
      void router.push({ name: 'auth.login' })
    }
  },
})

app.use(router)
app.mount('#app')
