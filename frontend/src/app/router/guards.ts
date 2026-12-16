import type { RouteLocationRaw, Router } from 'vue-router'

import { useAuthStore } from '@/features/auth'
import { ROUTE_NAMES } from '@/shared/router/routeNames'

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    guestOnly?: boolean
  }
}

/** Remembers the requested page so the login can send the user back to it. */
export function buildLoginRedirect(requestedPath: string): RouteLocationRaw {
  const query = requestedPath === '/' ? undefined : { redirect: requestedPath }

  return { name: ROUTE_NAMES.AUTH_LOGIN, query }
}

export function registerRouterGuards(router: Router): void {
  router.beforeEach(async (to) => {
    const authStore = useAuthStore()

    await authStore.bootstrap()

    if (to.meta.requiresAuth && !authStore.isAuthenticated) {
      return buildLoginRedirect(to.fullPath)
    }

    if (to.meta.guestOnly && authStore.isAuthenticated) {
      return { name: ROUTE_NAMES.DASHBOARD_HOME }
    }

    return true
  })
}
