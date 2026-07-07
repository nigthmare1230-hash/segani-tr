import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { NombreRol } from '../types/domain.types'

export const useAuthStore = defineStore(
  'auth',
  () => {
    // ── Estado ──────────────────────────────────────────────────
    const token = ref<string | null>(null)
    const userId = ref<number | null>(null)
    const userName = ref<string | null>(null)
    const userEmail = ref<string | null>(null)
    const userRol = ref<NombreRol | null>(null)
    const idSemestreActivo = ref<number | null>(null)

    // ── Getters ─────────────────────────────────────────────────
    const isAuthenticated = computed(() => !!token.value)
    const isDirector = computed(() => userRol.value === 'Director')
    const isSecretaria = computed(() => userRol.value === 'Secretaria')
    const esEmisor = computed(() => isDirector.value || isSecretaria.value)

    const authHeaders = computed((): Record<string, string> => ({
      Authorization: `Bearer ${token.value ?? ''}`,
    }))

    // ── Actions ─────────────────────────────────────────────────
    // Todas las peticiones usan rutas relativas (/api/...) para que
    // pasen por el proxy de Vite en desarrollo y por el servidor
    // (nginx/caddy) en producción — sin hardcodear IPs ni puertos.
    async function login(correoInstitucional: string, password: string): Promise<void> {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correoInstitucional, password }),
      })

      if (!response.ok) {
        const err = await response.json().catch(() => ({}))
        throw new Error(err.message ?? 'Credenciales incorrectas.')
      }

      const data = await response.json()

      token.value = data.access_token
      userId.value = data.user.id
      userName.value = data.user.nombreCompleto
      userEmail.value = data.user.correoInstitucional
      userRol.value = data.user.rol
    }

    function logout(): void {
      token.value = null
      userId.value = null
      userName.value = null
      userEmail.value = null
      userRol.value = null
    }

    function actualizarNombreLocal(nuevoNombre: string): void {
      userName.value = nuevoNombre
    }

    function actualizarSemestreLocal(idSemestre: number | null): void {
      idSemestreActivo.value = idSemestre
    }

    return {
      token,
      userId,
      userName,
      userEmail,
      userRol,
      idSemestreActivo,
      isAuthenticated,
      isDirector,
      isSecretaria,
      esEmisor,
      authHeaders,
      login,
      logout,
      actualizarNombreLocal,
      actualizarSemestreLocal,
    }
  },
  {
    persist: {
      key: 'segani-auth',
      storage: localStorage,
    },
  },
)
