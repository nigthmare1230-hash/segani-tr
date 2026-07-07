import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/login' },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
      meta: { requiresGuest: true },
    },
    {
      path: '/feed',
      name: 'feed',
      component: () => import('../views/FeedView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/publicar',
      name: 'publicar-aviso',
      component: () => import('../views/PublicarAvisoView.vue'),
      meta: { requiresAuth: true, roles: ['Director', 'Secretaria'] },
    },
    {
      path: '/calendario',
      name: 'calendario',
      component: () => import('../views/CalendarioView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/importacion',
      name: 'importacion',
      component: () => import('../views/ImportacionView.vue'),
      meta: { requiresAuth: true, roles: ['Director'] },
    },
    {
      path: '/auditoria',
      name: 'auditoria',
      component: () => import('../views/AuditoriaView.vue'),
      meta: { requiresAuth: true, roles: ['Director'] },
    },
    {
      path: '/perfil',
      name: 'perfil',
      component: () => import('../views/PerfilView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../views/NotFoundView.vue'),
    },
  ],
})

router.beforeEach((to) => {
  const authStore = useAuthStore()

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  if (to.meta.roles && Array.isArray(to.meta.roles)) {
    const rolesRequeridos = to.meta.roles as string[]
    if (authStore.userRol && !rolesRequeridos.includes(authStore.userRol)) {
      return { name: 'feed' }
    }
  }

  if (to.meta.requiresGuest && authStore.isAuthenticated) {
    return { name: 'feed' }
  }

  return true
})

export default router
