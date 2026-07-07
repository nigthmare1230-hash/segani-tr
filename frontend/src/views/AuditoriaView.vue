<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import AppHeader from '../components/AppHeader.vue'

interface LogAuditoria {
  idLog: number
  accion: string
  entidad: string
  entidadId: string | null
  idUsuario: number | null
  usuario: { idUsuario: number; nombreCompleto: string; correoInstitucional: string } | null
  detalles: Record<string, any> | null
  fecha: string
}

const authStore = useAuthStore()
const router = useRouter()

const logs = ref<LogAuditoria[]>([])
const cargando = ref(true)
const error = ref<string | null>(null)

const filtroAccion = ref('')

const ACCIONES = [
  'LOGIN',
  'CREAR_AVISO',
  'EDITAR_AVISO',
  'ELIMINAR_AVISO',
  'EDITAR_PERFIL',
  'CAMBIAR_CONTRASENIA',
]

async function cargarLogs(): Promise<void> {
  cargando.value = true
  error.value = null

  try {
    const params = new URLSearchParams()
    if (filtroAccion.value) params.set('accion', filtroAccion.value)

    const res = await fetch(`/api/auditoria?${params.toString()}`, {
      headers: authStore.authHeaders,
    })

    if (!res.ok) {
      if (res.status === 401) {
        authStore.logout()
        router.push({ name: 'login' })
        return
      }
      throw new Error(`Error ${res.status} al cargar la auditoría.`)
    }

    logs.value = await res.json()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Error de conexión con el servidor.'
  } finally {
    cargando.value = false
  }
}

function formatearFecha(fechaStr: string): string {
  return new Date(fechaStr).toLocaleString('es-BO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function colorAccion(accion: string): string {
  if (accion === 'ELIMINAR_AVISO') return '#dc2626'
  if (accion === 'CREAR_AVISO') return '#16a34a'
  if (accion === 'EDITAR_AVISO' || accion === 'EDITAR_PERFIL') return '#d97706'
  if (accion === 'LOGIN') return '#2563eb'
  return '#64748b'
}

onMounted(cargarLogs)
</script>

<template>
  <div class="auditoria-page">
    <AppHeader />

    <main class="auditoria">
      <header class="auditoria__header">
        <h1 class="auditoria__title">Auditoría del sistema</h1>
        <p class="auditoria__subtitle">Historial de acciones registradas (últimos 200 eventos).</p>
      </header>

      <section class="filters">
        <div class="filters__group">
          <label for="filtro-accion" class="filters__label">Filtrar por acción</label>
          <select id="filtro-accion" v-model="filtroAccion" name="filtro-accion" class="filters__select" @change="cargarLogs">
            <option value="">Todas las acciones</option>
            <option v-for="a in ACCIONES" :key="a" :value="a">{{ a.replace('_', ' ') }}</option>
          </select>
        </div>
        <button class="btn btn--ghost" type="button" @click="cargarLogs">↺ Actualizar</button>
      </section>

      <div v-if="cargando" class="state-message" role="status" aria-live="polite">
        <span class="spinner" aria-hidden="true"></span>
        <p>Cargando registros…</p>
      </div>

      <div v-else-if="error" class="state-message state-message--error" role="alert">
        <p>{{ error }}</p>
        <button class="btn btn--secondary" type="button" @click="cargarLogs">Reintentar</button>
      </div>

      <div v-else class="table-wrapper">
        <table class="table" aria-label="Registros de auditoría">
          <thead>
            <tr>
              <th scope="col">Fecha</th>
              <th scope="col">Acción</th>
              <th scope="col">Entidad</th>
              <th scope="col">Usuario</th>
              <th scope="col">Detalles</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="logs.length === 0">
              <td colspan="5" class="table__empty">No hay registros para los filtros aplicados.</td>
            </tr>
            <tr v-for="log in logs" :key="log.idLog">
              <td class="table__fecha">{{ formatearFecha(log.fecha) }}</td>
              <td>
                <span class="badge" :style="{ background: colorAccion(log.accion) + '1A', color: colorAccion(log.accion) }">
                  {{ log.accion.replace('_', ' ') }}
                </span>
              </td>
              <td>{{ log.entidad }} <span v-if="log.entidadId" class="table__id">#{{ log.entidadId }}</span></td>
              <td>{{ log.usuario?.nombreCompleto ?? '—' }}</td>
              <td class="table__detalles">
                <pre v-if="log.detalles">{{ JSON.stringify(log.detalles, null, 0) }}</pre>
                <span v-else>—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  </div>
</template>

<style scoped>
.auditoria-page { min-height: 100vh; background: #f0f4f8; font-family: 'Inter', system-ui, sans-serif; }
.auditoria { max-width: 1100px; margin: 0 auto; padding: 2rem 1.5rem 4rem; }
.auditoria__header { margin-bottom: 1.5rem; }
.auditoria__title { font-size: 1.5rem; font-weight: 700; color: #1a3a5c; margin: 0 0 0.3rem; }
.auditoria__subtitle { color: #64748b; margin: 0; font-size: 0.9rem; }

.filters { display: flex; align-items: flex-end; gap: 1rem; margin-bottom: 1.5rem; flex-wrap: wrap; }
.filters__group { display: flex; flex-direction: column; gap: 0.25rem; }
.filters__label { font-size: 0.8rem; color: #374151; font-weight: 500; }
.filters__select { padding: 0.5rem 0.75rem; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 0.9rem; min-width: 220px; background: #fff; }

.table-wrapper { background: #fff; border-radius: 10px; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08); overflow-x: auto; }
.table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
.table thead { background: #f8fafc; border-bottom: 2px solid #e2e8f0; }
.table th { padding: 0.7rem 1rem; text-align: left; font-weight: 600; color: #374151; font-size: 0.75rem; text-transform: uppercase; }
.table td { padding: 0.7rem 1rem; border-bottom: 1px solid #f1f5f9; color: #1e293b; vertical-align: top; }
.table__fecha { white-space: nowrap; color: #64748b; font-size: 0.8rem; }
.table__id { color: #94a3b8; font-size: 0.78rem; }
.table__empty { text-align: center; padding: 2.5rem !important; color: #94a3b8; font-style: italic; }
.table__detalles pre { font-size: 0.72rem; color: #64748b; white-space: pre-wrap; max-width: 320px; margin: 0; }

.badge { display: inline-block; padding: 0.2rem 0.6rem; border-radius: 999px; font-size: 0.72rem; font-weight: 600; }

.btn { padding: 0.5rem 1rem; border-radius: 6px; font-size: 0.85rem; font-weight: 500; cursor: pointer; border: none; }
.btn--ghost { background: transparent; color: #374151; border: 1px solid #e2e8f0; }
.btn--ghost:hover { background: #f1f5f9; }
.btn--secondary { background: #2563eb; color: #fff; }

.state-message { display: flex; flex-direction: column; align-items: center; gap: 1rem; padding: 3rem; color: #64748b; background: #fff; border-radius: 10px; }
.state-message--error { color: #dc2626; }
.spinner { width: 32px; height: 32px; border: 3px solid #e2e8f0; border-top-color: #2563eb; border-radius: 50%; animation: spin 0.7s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
</style>
