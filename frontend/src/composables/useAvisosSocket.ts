import { ref, onUnmounted, type Ref } from 'vue'
import { io, type Socket } from 'socket.io-client'
import { useAuthStore } from '../stores/auth'
import type { AvisoTiempoReal } from '../types/domain.types'

/**
 * En desarrollo, el proxy de Vite (vite.config.ts) redirige /avisos al backend.
 * Por eso usamos window.location.origin como base — el celular usa su propia
 * IP para conectarse al Vite dev server, y Vite reenvía el WebSocket al backend.
 *
 * En producción (cuando sirves el dist desde un servidor), apunta directamente
 * al backend via VITE_WS_URL (que puede ser el mismo dominio con nginx proxy).
 */
const WS_BASE = import.meta.env.VITE_WS_URL ?? window.location.origin

export interface UseAvisosSocketReturn {
  socket: Ref<Socket | null>
  conectado: Ref<boolean>
  errorConexion: Ref<string | null>
  conectar: () => void
  desconectar: () => void
  onNuevoAviso: (callback: (aviso: AvisoTiempoReal) => void) => void
  onAvisoActualizado: (
    callback: (payload: { idAviso: number; titulo: string; contenido: string }) => void,
  ) => void
  onAvisoEliminado: (callback: (payload: { idAviso: number }) => void) => void
}

export function useAvisosSocket(): UseAvisosSocketReturn {
  const authStore = useAuthStore()
  const socket = ref<any>(null) as Ref<Socket | null>
  const conectado = ref(false)
  const errorConexion = ref<string | null>(null)

  function conectar(): void {
    if (!authStore.token) {
      errorConexion.value = 'No hay sesión activa para conectar el socket.'
      return
    }

    socket.value = io(`${WS_BASE}/avisos`, {
      auth: { token: authStore.token },
      transports: ['websocket'],
      path: '/socket.io',
    })

    socket.value.on('connect', () => {
      conectado.value = true
      errorConexion.value = null
    })

    socket.value.on('disconnect', () => {
      conectado.value = false
    })

    socket.value.on('error_auth', (payload: { mensaje: string }) => {
      errorConexion.value = payload.mensaje
      conectado.value = false
    })

    socket.value.on('connect_error', (err) => {
      errorConexion.value = `No se pudo conectar al servidor en tiempo real: ${err.message}`
      conectado.value = false
    })
  }

  function desconectar(): void {
    socket.value?.disconnect()
    socket.value = null
    conectado.value = false
  }

  function onNuevoAviso(callback: (aviso: AvisoTiempoReal) => void): void {
    socket.value?.on('nuevo_aviso', callback)
  }

  function onAvisoActualizado(
    callback: (payload: { idAviso: number; titulo: string; contenido: string }) => void,
  ): void {
    socket.value?.on('aviso_actualizado', callback)
  }

  function onAvisoEliminado(callback: (payload: { idAviso: number }) => void): void {
    socket.value?.on('aviso_eliminado', callback)
  }

  onUnmounted(() => {
    desconectar()
  })

  return {
    socket,
    conectado,
    errorConexion,
    conectar,
    desconectar,
    onNuevoAviso,
    onAvisoActualizado,
    onAvisoEliminado,
  }
}
