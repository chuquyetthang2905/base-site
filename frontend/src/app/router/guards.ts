import type { Router } from 'vue-router'

import { useAuthStore } from '@/features/auth'

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    guestOnly?: boolean
  }
}

export function registerRouterGuards(router: Router): void {
  router.beforeEach(async (to) => {
    const authStore = useAuthStore()

    if (!authStore.initialized) {
      await authStore.bootstrap()
    }

    if (to.meta.requiresAuth && !authStore.isAuthenticated) {
      return {
        name: 'auth.login',
        query: to.fullPath !== '/' ? { redirect: to.fullPath } : undefined,
      }
    }

    if (to.meta.guestOnly && authStore.isAuthenticated) {
      return { name: 'dashboard.home' }
    }

    return true
  })
}
