<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useAvisosSocket } from '../composables/useAvisosSocket'
import AppHeader from '../components/AppHeader.vue'
import type { Aviso, AvisoTiempoReal, CategoriaAviso } from '../types/domain.types'
import { CATEGORIAS_REQUIEREN_REPOSICION } from '../types/domain.types'

const authStore = useAuthStore()
const router = useRouter()
const { conectado, errorConexion, conectar, desconectar, onNuevoAviso, onAvisoActualizado, onAvisoEliminado } =
  useAvisosSocket()

const avisos = ref<Aviso[]>([])
const cargando = ref(true)
const error    = ref<string | null>(null)
const vistosLocalmente = ref<Set<number>>(new Set())

// Toast de alta prioridad
const toastActivo  = ref<AvisoTiempoReal | null>(null)
let toastTimeoutId: ReturnType<typeof setTimeout> | null = null

// Filtros
const filtroCategoria = ref<CategoriaAviso | ''>('')
const filtroBusqueda  = ref('')

// ── Modal edición de aviso ─────────────────────────────────────
const modalAvisoAbierto = ref(false)
const guardandoAviso    = ref(false)
const errorAviso        = ref<string | null>(null)
const exitoAviso        = ref<string | null>(null)
const avisoEditando     = ref<Aviso | null>(null)

const formAviso = ref({
  titulo: '',
  contenido: '',
  categoria: '' as CategoriaAviso | '',
  prioridadAlerta: false,
  aulaReposicion: '',
  enlaceVirtual: '',
})

// ── Modal confirmación eliminar ────────────────────────────────
const modalEliminarAbierto = ref(false)
const eliminando           = ref(false)
const avisoAEliminar       = ref<Aviso | null>(null)

const CATEGORIAS_LABEL: Record<CategoriaAviso, string> = {
  ACADEMICO: 'Académico', INSTITUCIONAL: 'Institucional',
  EVENTO: 'Evento', SUSPENSION: 'Suspensión', CAMBIO_HORARIO: 'Cambio de Horario',
}

const CATEGORIAS_SELECT: { value: CategoriaAviso; label: string }[] = [
  { value: 'ACADEMICO',      label: 'Académico' },
  { value: 'INSTITUCIONAL',  label: 'Institucional' },
  { value: 'EVENTO',         label: 'Evento' },
  { value: 'SUSPENSION',     label: 'Suspensión' },
  { value: 'CAMBIO_HORARIO', label: 'Cambio de Horario' },
]

/**
 * Color del borde izquierdo de la tarjeta según el ROL del emisor.
 * Permite distinguir visualmente si el aviso viene del Director
 * (azul oscuro institucional) o de la Secretaria (violeta).
 * Los estudiantes ven a primera vista quién emitió el aviso.
 */
const COLOR_POR_EMISOR: Record<string, string> = {
  Director:   '#1a3a5c', // azul UATF — autoridad máxima
  Secretaria: '#7c3aed', // violeta — secretaría / centro de estudiantes
  Estudiante: '#16a34a', // verde — si en el futuro pueden publicar
  Docente:    '#d97706', // ámbar
}

const LABEL_EMISOR: Record<string, string> = {
  Director:   '🏛 Dirección',
  Secretaria: '📋 Secretaría',
}

function colorBordeAviso(aviso: Aviso): string {
  return COLOR_POR_EMISOR[aviso.emisor.rol.nombreRol] ?? '#e2e8f0'
}

function etiquetaEmisor(aviso: Aviso): string {
  return LABEL_EMISOR[aviso.emisor.rol.nombreRol] ?? aviso.emisor.rol.nombreRol
}

const COLOR_POR_CATEGORIA: Record<CategoriaAviso, string> = {
  ACADEMICO: '#2563eb', INSTITUCIONAL: '#7c3aed',
  EVENTO: '#16a34a', SUSPENSION: '#dc2626', CAMBIO_HORARIO: '#d97706',
}

const requiereReposicionEdicion = computed(() =>
  !!formAviso.value.categoria && CATEGORIAS_REQUIEREN_REPOSICION.includes(formAviso.value.categoria as CategoriaAviso)
)

// ── Feed filtrado ──────────────────────────────────────────────
const avisosFiltrados = computed(() =>
  avisos.value.filter(a => {
    // Filtro manual por categoría y búsqueda
    const coincideCategoria = !filtroCategoria.value || a.categoria === filtroCategoria.value
    const coincideBusqueda  = a.titulo.toLowerCase().includes(filtroBusqueda.value.toLowerCase())

    // Filtro automático por semestre activo del perfil del estudiante.
    // Solo aplica si: el usuario tiene semestre configurado Y no es emisor
    // (Director y Secretaria ven todos los avisos siempre).
    // Un aviso pasa el filtro si:
    //   a) Va al semestre GLOBAL, o
    //   b) Incluye el semestre activo del estudiante en AVISO_SEMESTRE
    let coincideSemestre = true
    const idSemestreActivo = authStore.idSemestreActivo
    if (idSemestreActivo && !authStore.esEmisor) {
      const destinos = a.semestres.map(s => s.semestre.nombreSemestre)
      coincideSemestre = destinos.includes('GLOBAL') ||
        a.semestres.some(s => s.idSemestre === idSemestreActivo)
    }

    return coincideCategoria && coincideBusqueda && coincideSemestre
  })
)

// Indica si el filtro de semestre está activo para mostrarlo en la UI
const filtroSemestreActivo = computed(() =>
  !!authStore.idSemestreActivo && !authStore.esEmisor
)

// ── Permisos: puede editar/eliminar un aviso ───────────────────
function puedeModificar(aviso: Aviso): boolean {
  return authStore.isDirector || aviso.emisor.idUsuario === authStore.userId
}

// ── Carga inicial ──────────────────────────────────────────────
async function cargarAvisos() {
  cargando.value = true
  error.value    = null
  try {
    const res = await fetch('/api/avisos', { headers: authStore.authHeaders })
    if (!res.ok) {
      if (res.status === 401) { authStore.logout(); router.push({ name: 'login' }); return }
      throw new Error(`Error ${res.status} al cargar los avisos.`)
    }
    avisos.value = await res.json()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Error de conexión con el servidor.'
  } finally { cargando.value = false }
}

// ── Tiempo real ────────────────────────────────────────────────
function manejarNuevoAviso(payload: AvisoTiempoReal) {
  const avisoParaFeed: Aviso = {
    idAviso: payload.idAviso, titulo: payload.titulo, contenido: payload.contenido,
    categoria: payload.categoria, prioridadAlerta: payload.prioridadAlerta,
    aulaReposicion: payload.aulaReposicion, enlaceVirtual: payload.enlaceVirtual,
    fechaPublicacion: payload.fechaPublicacion, fechaActualizacion: payload.fechaPublicacion,
    emisor: { idUsuario: payload.emisor.id, nombreCompleto: payload.emisor.nombreCompleto, rol: { nombreRol: payload.emisor.rol } },
    adjuntos: [], semestres: [],
  }
  avisos.value.unshift(avisoParaFeed)
  if (payload.alertaSonora) mostrarToast(payload)
}

function manejarAvisoActualizado(payload: { idAviso: number; titulo: string; contenido: string }) {
  const idx = avisos.value.findIndex(a => a.idAviso === payload.idAviso)
  if (idx !== -1) {
    avisos.value[idx] = { ...avisos.value[idx], titulo: payload.titulo, contenido: payload.contenido }
  }
}

function manejarAvisoEliminado(payload: { idAviso: number }) {
  avisos.value = avisos.value.filter(a => a.idAviso !== payload.idAviso)
}

function mostrarToast(payload: AvisoTiempoReal) {
  toastActivo.value = payload
  if (toastTimeoutId) clearTimeout(toastTimeoutId)
  toastTimeoutId = setTimeout(() => { toastActivo.value = null }, 6000)
}

// ── Marcar como leído ──────────────────────────────────────────
async function marcarComoLeido(idAviso: number) {
  if (vistosLocalmente.value.has(idAviso)) return
  vistosLocalmente.value.add(idAviso)
  try {
    await fetch(`/api/avisos/${idAviso}/leido`, { method: 'POST', headers: authStore.authHeaders })
  } catch { /* silencioso */ }
}

// ── Edición ────────────────────────────────────────────────────
function abrirEdicion(aviso: Aviso) {
  avisoEditando.value = aviso
  formAviso.value = {
    titulo:          aviso.titulo,
    contenido:       aviso.contenido,
    categoria:       aviso.categoria,
    prioridadAlerta: aviso.prioridadAlerta,
    aulaReposicion:  aviso.aulaReposicion ?? '',
    enlaceVirtual:   aviso.enlaceVirtual  ?? '',
  }
  errorAviso.value       = null
  exitoAviso.value       = null
  modalAvisoAbierto.value = true
}

function cerrarModalAviso() {
  modalAvisoAbierto.value = false
  avisoEditando.value     = null
}

async function guardarEdicionAviso() {
  if (!avisoEditando.value) return
  errorAviso.value = null
  exitoAviso.value = null
  guardandoAviso.value = true

  try {
    const body: Record<string, any> = {
      titulo:          formAviso.value.titulo.trim(),
      contenido:       formAviso.value.contenido.trim(),
      categoria:       formAviso.value.categoria,
      prioridadAlerta: formAviso.value.prioridadAlerta,
    }
    if (formAviso.value.aulaReposicion.trim()) body.aulaReposicion = formAviso.value.aulaReposicion.trim()
    if (formAviso.value.enlaceVirtual.trim())  body.enlaceVirtual  = formAviso.value.enlaceVirtual.trim()

    const res = await fetch(`/api/avisos/${avisoEditando.value.idAviso}`, {
      method:  'PATCH',
      headers: { 'Content-Type': 'application/json', ...authStore.authHeaders },
      body:    JSON.stringify(body),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(Array.isArray(err.message) ? err.message.join(' ') : (err.message ?? `Error ${res.status}`))
    }

    const actualizado: Aviso = await res.json()
    const idx = avisos.value.findIndex(a => a.idAviso === actualizado.idAviso)
    if (idx !== -1) avisos.value[idx] = actualizado

    exitoAviso.value = 'Aviso actualizado correctamente.'
    setTimeout(cerrarModalAviso, 1000)
  } catch (err) {
    errorAviso.value = err instanceof Error ? err.message : 'Error de conexión.'
  } finally { guardandoAviso.value = false }
}

// ── Eliminación ────────────────────────────────────────────────
function confirmarEliminacion(aviso: Aviso) {
  avisoAEliminar.value      = aviso
  modalEliminarAbierto.value = true
}

function cerrarModalEliminar() {
  modalEliminarAbierto.value = false
  avisoAEliminar.value       = null
}

async function eliminarAviso() {
  if (!avisoAEliminar.value) return
  eliminando.value = true
  try {
    const res = await fetch(`/api/avisos/${avisoAEliminar.value.idAviso}`, {
      method:  'DELETE',
      headers: authStore.authHeaders,
    })
    if (!res.ok && res.status !== 204) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.message ?? `Error ${res.status}`)
    }
    avisos.value = avisos.value.filter(a => a.idAviso !== avisoAEliminar.value!.idAviso)
    cerrarModalEliminar()
  } catch (err) {
    alert(err instanceof Error ? err.message : 'Error al eliminar.')
  } finally { eliminando.value = false }
}

function formatearFecha(fechaStr: string): string {
  return new Date(fechaStr).toLocaleDateString('es-BO', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

onMounted(async () => {
  await cargarAvisos()
  conectar()
  onNuevoAviso(manejarNuevoAviso)
  onAvisoActualizado(manejarAvisoActualizado)
  onAvisoEliminado(manejarAvisoEliminado)
})

onUnmounted(() => {
  desconectar()
  if (toastTimeoutId) clearTimeout(toastTimeoutId)
})
</script>

<template>
  <div class="feed">
    <AppHeader />

    <!-- Toast alta prioridad -->
    <Transition name="toast">
      <div v-if="toastActivo" class="toast" role="alert" aria-live="assertive">
        <div class="toast__icon">⚠</div>
        <div class="toast__body">
          <p class="toast__titulo">{{ toastActivo.titulo }}</p>
          <p class="toast__emisor">{{ toastActivo.emisor.nombreCompleto }}</p>
        </div>
        <button class="toast__cerrar" type="button" @click="toastActivo = null">✕</button>
      </div>
    </Transition>

    <main class="feed__main">
      <!-- Indicador WS -->
      <div class="conexion-indicador" :class="{ 'conexion-indicador--activa': conectado }">
        <span class="conexion-dot"></span>
        {{ conectado ? 'Conectado en tiempo real' : (errorConexion ?? 'Conectando…') }}
      </div>

      <!-- Filtros -->
      <section class="filters">
        <div class="filters__group">
          <label for="filtro-busqueda" class="filters__label">Buscar</label>
          <input id="filtro-busqueda" v-model="filtroBusqueda" name="filtro-busqueda" type="search" placeholder="Buscar por título…" class="filters__input" />
        </div>
        <div class="filters__group">
          <label for="filtro-categoria" class="filters__label">Categoría</label>
          <select id="filtro-categoria" v-model="filtroCategoria" name="filtro-categoria" class="filters__select">
            <option value="">Todas</option>
            <option v-for="cat in CATEGORIAS_SELECT" :key="cat.value" :value="cat.value">{{ cat.label }}</option>
          </select>
        </div>
        <button class="btn btn--ghost" type="button" @click="cargarAvisos">↺ Actualizar</button>
      </section>

      <!-- Indicador de filtro de semestre activo -->
      <div v-if="filtroSemestreActivo" class="semestre-filtro-badge">
        🎓 Mostrando avisos de tu semestre + Globales
        <button class="semestre-filtro-badge__quitar" type="button" @click="authStore.actualizarSemestreLocal(null)">
          Quitar filtro
        </button>
      </div>

      <!-- Estados -->
      <div v-if="cargando" class="state-message" role="status">
        <span class="spinner"></span><p>Cargando avisos…</p>
      </div>
      <div v-else-if="error" class="state-message state-message--error" role="alert">
        <p>{{ error }}</p>
        <button class="btn btn--secondary" type="button" @click="cargarAvisos">Reintentar</button>
      </div>
      <p v-else-if="avisosFiltrados.length === 0" class="state-message">No hay avisos que coincidan.</p>

      <!-- Feed -->
      <ul v-else class="feed__list">
        <li
          v-for="aviso in avisosFiltrados"
          :key="aviso.idAviso"
          class="card"
          :style="{ borderLeftColor: colorBordeAviso(aviso) }"
          @click="marcarComoLeido(aviso.idAviso)"
        >
          <div class="card__top">
            <!-- Badge de emisor con color según el rol -->
            <span
              class="badge badge--emisor"
              :style="{
                background: colorBordeAviso(aviso) + '18',
                color: colorBordeAviso(aviso),
                borderColor: colorBordeAviso(aviso) + '40'
              }"
            >
              {{ etiquetaEmisor(aviso) }}
            </span>
            <span class="badge" :style="{ background: COLOR_POR_CATEGORIA[aviso.categoria] + '1A', color: COLOR_POR_CATEGORIA[aviso.categoria] }">
              {{ CATEGORIAS_LABEL[aviso.categoria] }}
            </span>
            <span v-if="aviso.prioridadAlerta" class="badge badge--red">⚠ Alta prioridad</span>
            <span class="card__fecha">{{ formatearFecha(aviso.fechaPublicacion) }}</span>

            <!-- Botones editar/eliminar — solo para el emisor o Director -->
            <div v-if="puedeModificar(aviso)" class="card__acciones" @click.stop>
              <button class="btn-accion btn-accion--editar" type="button" title="Editar aviso" @click="abrirEdicion(aviso)">✏️</button>
              <button class="btn-accion btn-accion--eliminar" type="button" title="Eliminar aviso" @click="confirmarEliminacion(aviso)">🗑️</button>
            </div>
          </div>

          <h2 class="card__titulo">{{ aviso.titulo }}</h2>
          <p class="card__contenido">{{ aviso.contenido }}</p>
          <p v-if="aviso.aulaReposicion" class="card__detalle">📍 Aula de reposición: {{ aviso.aulaReposicion }}</p>
          <p v-if="aviso.enlaceVirtual" class="card__detalle">
            🔗 <a :href="aviso.enlaceVirtual" target="_blank" rel="noopener noreferrer" @click.stop>{{ aviso.enlaceVirtual }}</a>
          </p>
          <div v-if="aviso.adjuntos.length > 0" class="card__adjuntos">
            <a v-for="adj in aviso.adjuntos" :key="adj.idAdjunto" :href="`${adj.urlArchivo}`" target="_blank" rel="noopener noreferrer" class="card__archivo" @click.stop>
              📎 {{ adj.nombreOriginal ?? 'Ver archivo' }}
            </a>
          </div>
          <p class="card__emisor">
            <strong>{{ aviso.emisor.nombreCompleto }}</strong> ({{ aviso.emisor.rol.nombreRol }})
          </p>
        </li>
      </ul>
    </main>

    <!-- ── Modal edición de aviso ──────────────────────────────── -->
    <Transition name="fade">
      <div v-if="modalAvisoAbierto" class="modal-overlay" role="dialog" aria-modal="true" @click.self="cerrarModalAviso">
        <div class="modal">
          <div class="modal__header">
            <h2 class="modal__titulo">Editar aviso</h2>
            <button class="modal__cerrar" type="button" @click="cerrarModalAviso">✕</button>
          </div>
          <div class="modal__body">
            <p v-if="errorAviso" class="alert alert--error" role="alert">{{ errorAviso }}</p>
            <p v-if="exitoAviso" class="alert alert--success" role="status">{{ exitoAviso }}</p>

            <div class="form__field">
              <label for="ea-titulo" class="form__label">Título <span class="req">*</span></label>
              <input id="ea-titulo" v-model="formAviso.titulo" name="ea-titulo" type="text" class="form__input" maxlength="150" />
            </div>

            <div class="form__field">
              <label for="ea-categoria" class="form__label">Categoría <span class="req">*</span></label>
              <select id="ea-categoria" v-model="formAviso.categoria" name="ea-categoria" class="form__input">
                <option v-for="cat in CATEGORIAS_SELECT" :key="cat.value" :value="cat.value">{{ cat.label }}</option>
              </select>
            </div>

            <!-- Campos condicionales -->
            <div v-if="requiereReposicionEdicion" class="form__row form__row--condicional">
              <div class="form__field">
                <label for="ea-aula" class="form__label">Aula de reposición</label>
                <input id="ea-aula" v-model="formAviso.aulaReposicion" name="ea-aula" type="text" class="form__input" maxlength="100" />
              </div>
              <div class="form__field">
                <label for="ea-enlace" class="form__label">Enlace virtual</label>
                <input id="ea-enlace" v-model="formAviso.enlaceVirtual" name="ea-enlace" type="url" class="form__input" maxlength="255" />
              </div>
            </div>

            <div class="form__field">
              <label for="ea-contenido" class="form__label">Contenido <span class="req">*</span></label>
              <textarea id="ea-contenido" v-model="formAviso.contenido" name="ea-contenido" class="form__textarea" rows="6"></textarea>
            </div>

            <div class="form__field form__field--checkbox">
              <input id="ea-prioridad" v-model="formAviso.prioridadAlerta" name="ea-prioridad" type="checkbox" class="form__checkbox" />
              <label for="ea-prioridad" class="form__label form__label--checkbox">Alta prioridad</label>
            </div>
          </div>
          <div class="modal__footer">
            <button class="btn btn--ghost" type="button" :disabled="guardandoAviso" @click="cerrarModalAviso">Cancelar</button>
            <button class="btn btn--primary" type="button" :disabled="guardandoAviso || !formAviso.titulo.trim() || !formAviso.contenido.trim()" @click="guardarEdicionAviso">
              <span v-if="guardandoAviso" class="spinner-inline"></span>
              {{ guardandoAviso ? 'Guardando…' : 'Guardar cambios' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- ── Modal confirmación eliminar ──────────────────────────── -->
    <Transition name="fade">
      <div v-if="modalEliminarAbierto" class="modal-overlay" role="dialog" aria-modal="true" @click.self="cerrarModalEliminar">
        <div class="modal modal--chico">
          <div class="modal__header">
            <h2 class="modal__titulo">¿Eliminar aviso?</h2>
            <button class="modal__cerrar" type="button" @click="cerrarModalEliminar">✕</button>
          </div>
          <div class="modal__body">
            <p class="eliminar__desc">
              Estás a punto de eliminar el aviso <strong>"{{ avisoAEliminar?.titulo }}"</strong>.
              Esta acción es permanente y no se puede deshacer.
            </p>
          </div>
          <div class="modal__footer">
            <button class="btn btn--ghost" type="button" :disabled="eliminando" @click="cerrarModalEliminar">Cancelar</button>
            <button class="btn btn--danger" type="button" :disabled="eliminando" @click="eliminarAviso">
              <span v-if="eliminando" class="spinner-inline spinner-inline--rojo"></span>
              {{ eliminando ? 'Eliminando…' : 'Sí, eliminar' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>

  </div>
</template>

<style scoped>
.feed { min-height: 100vh; background: #f0f4f8; font-family: 'Inter', system-ui, sans-serif; }
.feed__main { max-width: 800px; margin: 0 auto; padding: 1.5rem 1.5rem 3rem; }

.conexion-indicador { display: inline-flex; align-items: center; gap: .4rem; font-size: .78rem; color: #94a3b8; margin-bottom: 1rem; }
.conexion-indicador--activa { color: #16a34a; }
.conexion-dot { width: 8px; height: 8px; border-radius: 50%; background: currentColor; }

.filters { display: flex; align-items: flex-end; gap: 1rem; margin-bottom: 1.5rem; flex-wrap: wrap; }
.filters__group { display: flex; flex-direction: column; gap: .25rem; }
.filters__label { font-size: .8rem; color: #374151; font-weight: 500; }
.filters__input, .filters__select { padding: .5rem .75rem; border: 1px solid #cbd5e1; border-radius: 6px; font-size: .9rem; min-width: 200px; background: #fff; }

.feed__list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 1rem; }

.card { background: #fff; border-radius: 10px; padding: 1.25rem 1.5rem; box-shadow: 0 1px 4px rgba(0,0,0,.08); cursor: pointer; border-left: 4px solid #e2e8f0; transition: box-shadow .15s; }
.card:hover { box-shadow: 0 3px 10px rgba(0,0,0,.1); }
.card__top { display: flex; align-items: center; gap: .5rem; margin-bottom: .5rem; flex-wrap: wrap; }
.card__fecha { font-size: .8rem; color: #94a3b8; }
.card__titulo { font-size: 1.05rem; font-weight: 700; color: #1e293b; margin: 0 0 .4rem; }
.card__contenido { font-size: .9rem; color: #475569; margin: 0 0 .5rem; white-space: pre-wrap; }
.card__detalle { font-size: .85rem; color: #374151; margin: .2rem 0; }
.card__detalle a { color: #2563eb; }
.card__adjuntos { display: flex; flex-wrap: wrap; gap: .5rem; margin: .5rem 0; }
.card__archivo { font-size: .82rem; color: #2563eb; text-decoration: none; }
.card__archivo:hover { text-decoration: underline; }
.card__emisor { font-size: .78rem; color: #94a3b8; margin-top: .5rem; }

/* Acciones editar/eliminar — aparecen a la derecha en la fila superior */
.card__acciones { display: flex; gap: .25rem; margin-left: auto; }
.btn-accion { background: none; border: 1px solid #e2e8f0; border-radius: 6px; padding: .25rem .45rem; font-size: .85rem; cursor: pointer; transition: background .12s; line-height: 1; }
.btn-accion--editar:hover  { background: #eff6ff; border-color: #93c5fd; }
.btn-accion--eliminar:hover { background: #fee2e2; border-color: #fca5a5; }

.badge { display: inline-block; padding: .2rem .6rem; border-radius: 999px; font-size: .75rem; font-weight: 600; background: #e2e8f0; color: #374151; }
.badge--red { background: #fee2e2; color: #991b1b; }
.badge--emisor {
  border: 1px solid transparent;
  font-size: .72rem;
  font-weight: 700;
  letter-spacing: 0.02em;
}

/* Indicador de filtro de semestre activo */
.semestre-filtro-badge {
  display: flex;
  align-items: center;
  gap: .6rem;
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: 8px;
  padding: .5rem .85rem;
  font-size: .82rem;
  color: #1d4ed8;
  margin-bottom: 1rem;
  flex-wrap: wrap;
}
.semestre-filtro-badge__quitar {
  background: none;
  border: none;
  color: #2563eb;
  font-size: .78rem;
  cursor: pointer;
  text-decoration: underline;
  padding: 0;
  margin-left: auto;
}

.btn { padding: .6rem 1.3rem; border-radius: 8px; font-size: .88rem; font-weight: 600; cursor: pointer; border: none; display: inline-flex; align-items: center; gap: .5rem; }
.btn--ghost { background: transparent; color: #64748b; border: 1px solid #e2e8f0; }
.btn--ghost:hover:not(:disabled) { background: #f1f5f9; }
.btn--secondary { background: #2563eb; color: #fff; }
.btn--primary { background: #2563eb; color: #fff; }
.btn--primary:hover:not(:disabled) { background: #1d4ed8; }
.btn--primary:disabled { opacity: .6; cursor: not-allowed; }
.btn--danger { background: #dc2626; color: #fff; }
.btn--danger:hover:not(:disabled) { background: #b91c1c; }
.btn--danger:disabled { opacity: .6; cursor: not-allowed; }

.state-message { display: flex; flex-direction: column; align-items: center; gap: 1rem; padding: 3rem; color: #64748b; background: #fff; border-radius: 10px; }
.state-message--error { color: #dc2626; }

/* Modal */
.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,.45); z-index: 100; display: flex; align-items: center; justify-content: center; padding: 1rem; }
.modal { background: #fff; border-radius: 14px; width: 100%; max-width: 580px; box-shadow: 0 20px 60px rgba(0,0,0,.2); display: flex; flex-direction: column; max-height: 90vh; }
.modal--chico { max-width: 420px; }
.modal__header { display: flex; justify-content: space-between; align-items: center; padding: 1.25rem 1.5rem; border-bottom: 1px solid #f1f5f9; }
.modal__titulo { font-size: 1.05rem; font-weight: 700; color: #1a3a5c; margin: 0; }
.modal__cerrar { background: none; border: none; font-size: 1rem; cursor: pointer; color: #64748b; padding: .25rem; border-radius: 4px; }
.modal__cerrar:hover { background: #f1f5f9; }
.modal__body { padding: 1.25rem 1.5rem; overflow-y: auto; display: flex; flex-direction: column; gap: 1rem; }
.modal__footer { padding: 1rem 1.5rem; border-top: 1px solid #f1f5f9; display: flex; justify-content: flex-end; gap: .75rem; }

.form__field { display: flex; flex-direction: column; gap: .35rem; }
.form__field--checkbox { flex-direction: row; align-items: center; gap: .6rem; }
.form__row { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
.form__row--condicional { background: #fff7ed; padding: .85rem; border-radius: 8px; border: 1px solid #fed7aa; }
.form__label { font-size: .85rem; font-weight: 600; color: #1e293b; }
.form__label--checkbox { font-weight: 400; cursor: pointer; }
.req { color: #dc2626; }
.form__input { padding: .55rem .75rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: .9rem; font-family: inherit; background: #fff; color: #1e293b; }
.form__input:focus { outline: none; border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,.15); }
.form__textarea { padding: .55rem .75rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: .9rem; font-family: inherit; resize: vertical; min-height: 100px; }
.form__textarea:focus { outline: none; border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,.15); }
.form__checkbox { width: 1.1rem; height: 1.1rem; accent-color: #2563eb; cursor: pointer; }

.alert { padding: .65rem .9rem; border-radius: 8px; font-size: .85rem; margin: 0; }
.alert--error { background: #fee2e2; color: #991b1b; }
.alert--success { background: #dcfce7; color: #166534; }

.eliminar__desc { font-size: .9rem; color: #374151; line-height: 1.6; margin: 0; }

/* Toast */
.toast { position: fixed; top: 1rem; right: 1rem; z-index: 200; display: flex; align-items: flex-start; gap: .75rem; background: #1e293b; color: #fff; padding: 1rem 1.25rem; border-radius: 10px; box-shadow: 0 8px 30px rgba(0,0,0,.3); max-width: 360px; border-left: 4px solid #dc2626; }
.toast__icon { font-size: 1.3rem; }
.toast__titulo { font-weight: 700; margin: 0 0 .2rem; font-size: .95rem; }
.toast__emisor { font-size: .78rem; opacity: .8; margin: 0; }
.toast__cerrar { background: none; border: none; color: #fff; opacity: .7; cursor: pointer; font-size: .9rem; }
.toast__cerrar:hover { opacity: 1; }

.spinner { display: inline-block; width: 32px; height: 32px; border: 3px solid #e2e8f0; border-top-color: #2563eb; border-radius: 50%; animation: spin .7s linear infinite; }
.spinner-inline { width: 14px; height: 14px; border: 2px solid rgba(255,255,255,.5); border-top-color: #fff; border-radius: 50%; display: inline-block; animation: spin .7s linear infinite; }
.spinner-inline--rojo { border-color: rgba(220,38,38,.3); border-top-color: #fff; }
@keyframes spin { to { transform: rotate(360deg); } }

.toast-enter-active, .toast-leave-active { transition: all .25s ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(-10px); }
.fade-enter-active, .fade-leave-active { transition: opacity .2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

@media (max-width: 640px) {
  .filters { flex-direction: column; align-items: stretch; }
  .filters__input, .filters__select { min-width: unset; }
  .form__row { grid-template-columns: 1fr; }
  .card__acciones { margin-left: 0; }
}
</style>
