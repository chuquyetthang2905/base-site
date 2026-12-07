import { createRouter, createWebHistory } from 'vue-router'

import { authRoutes } from '@/features/auth'

import { registerRouterGuards } from './guards'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    ...authRoutes,
    {
      path: '/',
      name: 'dashboard.home',
      component: () => import('@/features/dashboard/views/HomeView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: { name: 'dashboard.home' },
    },
  ],
})

registerRouterGuards(router)
