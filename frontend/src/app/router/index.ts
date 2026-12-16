import { createRouter, createWebHistory } from 'vue-router'

import { authRoutes } from '@/features/auth'
import { dashboardRoutes } from '@/features/dashboard'
import { ROUTE_NAMES } from '@/shared/router/routeNames'

import { registerRouterGuards } from './guards'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    ...authRoutes,
    ...dashboardRoutes,
    {
      path: '/:pathMatch(.*)*',
      redirect: { name: ROUTE_NAMES.DASHBOARD_HOME },
    },
  ],
})

registerRouterGuards(router)
