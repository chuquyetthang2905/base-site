import type { RouteRecordRaw } from 'vue-router'

import { ROUTE_NAMES } from '@/shared/router/routeNames'

export const dashboardRoutes: RouteRecordRaw[] = [
  {
    path: '/',
    name: ROUTE_NAMES.DASHBOARD_HOME,
    component: () => import('./views/HomeView.vue'),
    meta: { requiresAuth: true },
  },
]
