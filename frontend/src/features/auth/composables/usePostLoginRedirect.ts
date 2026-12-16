import { useRoute, useRouter } from 'vue-router'

import { ROUTE_NAMES } from '@/shared/router/routeNames'
import { resolveSafeInternalRedirect } from '@/shared/utils/redirect'

interface UsePostLoginRedirectReturn {
  redirectAfterLogin: () => Promise<void>
}

/** Goes back to the page that asked for the login, or to the dashboard. */
export function usePostLoginRedirect(): UsePostLoginRedirectReturn {
  const route = useRoute()
  const router = useRouter()

  async function redirectAfterLogin(): Promise<void> {
    const target = resolveSafeInternalRedirect(route.query.redirect)

    await router.replace(target ?? { name: ROUTE_NAMES.DASHBOARD_HOME })
  }

  return { redirectAfterLogin }
}
