/**
 * Configuración central del cliente.
 *
 * DESARROLLO (npm run dev):
 *   El proxy de Vite (vite.config.ts) intercepta /api, /avisos y /uploads
 *   y los redirige al backend (VITE_API_URL en .env.development).
 *   El frontend solo usa rutas relativas — sin IPs hardcodeadas.
 *   El celular entra por http://<IP-DE-TU-PC>:5173 y el proxy funciona igual.
 *
 * PRODUCCIÓN (npm run build):
 *   El servidor web (nginx/caddy) hace el proxy hacia el backend.
 *   El frontend compilado tampoco necesita saber la IP del backend.
 *
 * VITE_WS_URL se usa solo en producción para el WebSocket.
 * En desarrollo, window.location.origin + proxy de Vite lo maneja.
 */
export const WS_URL_PROD = import.meta.env.VITE_WS_URL ?? ''
