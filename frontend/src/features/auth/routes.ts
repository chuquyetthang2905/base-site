import type { RouteRecordRaw } from 'vue-router'

import { ROUTE_NAMES } from '@/shared/router/routeNames'

export const authRoutes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: ROUTE_NAMES.AUTH_LOGIN,
    component: () => import('./views/LoginView.vue'),
    meta: { guestOnly: true },
  },
  {
    path: '/register',
    name: ROUTE_NAMES.AUTH_REGISTER,
    component: () => import('./views/RegisterView.vue'),
    meta: { guestOnly: true },
  },
]
