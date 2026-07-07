import { ref, onMounted, onUnmounted } from 'vue'

/**
 * Composable que maneja el ciclo de vida de la PWA:
 * - Captura el evento `beforeinstallprompt` para mostrar el botón de instalación
 * - Detecta si ya está instalada (modo standalone)
 * - Permite actualizar la app cuando hay un nuevo Service Worker disponible
 */
export function usePWA() {
  // El prompt de instalación que guarda el navegador
  let installPrompt: any = null

  const puedeInstalar   = ref(false)
  const yaInstalada     = ref(false)
  const hayActualizacion = ref(false)

  function detectarModoStandalone() {
    // En Android/iOS cuando está instalada como PWA, matchMedia devuelve 'standalone'
    yaInstalada.value =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true
  }

  function onBeforeInstallPrompt(e: Event) {
    // Prevenir el banner automático del navegador — lo mostramos nosotros
    e.preventDefault()
    installPrompt = e
    puedeInstalar.value = true
  }

  function onAppInstalled() {
    puedeInstalar.value = false
    yaInstalada.value   = true
    installPrompt       = null
  }

  async function instalar(): Promise<void> {
    if (!installPrompt) return
    installPrompt.prompt()
    const { outcome } = await installPrompt.userChoice
    if (outcome === 'accepted') {
      puedeInstalar.value = false
      installPrompt       = null
    }
  }

  function recargarParaActualizar() {
    window.location.reload()
  }

  onMounted(() => {
    detectarModoStandalone()
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    window.addEventListener('appinstalled', onAppInstalled)

    // Escuchar cuando workbox detecta un nuevo Service Worker listo
    // (vite-plugin-pwa emite el evento 'vite-plugin-pwa:sw-registered')
    window.addEventListener('vite-pwa:registered', () => {
      hayActualizacion.value = false
    })
  })

  onUnmounted(() => {
    window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    window.removeEventListener('appinstalled', onAppInstalled)
  })

  return {
    puedeInstalar,
    yaInstalada,
    hayActualizacion,
    instalar,
    recargarParaActualizar,
  }
}
