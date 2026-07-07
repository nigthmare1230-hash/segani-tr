<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '../stores/auth'
import AppHeader from '../components/AppHeader.vue'

interface EventoCalendario {
  idEvento: number
  titulo: string
  descripcion: string | null
  fechaInicio: string
  fechaFin: string | null
  categoria: string
  generaAviso: boolean
  avisoPublicado: boolean
  responsable: string | null
}

const authStore = useAuthStore()

const hoy = new Date()
const anioActual = ref(hoy.getFullYear())
const mesActual  = ref(hoy.getMonth() + 1)

const eventos          = ref<EventoCalendario[]>([])
const cargando         = ref(false)
const eventoSeleccionado = ref<EventoCalendario | null>(null)

// ── Modal de edición ─────────────────────────────────────────────
const modalAbierto  = ref(false)
const guardando     = ref(false)
const errorModal    = ref<string | null>(null)
const exitoModal    = ref<string | null>(null)
const eventoEditar  = ref<EventoCalendario | null>(null)

const formEdicion = ref({
  titulo: '',
  descripcion: '',
  fechaInicio: '',
  fechaFin: '',
  categoria: '',
  responsable: '',
  generaAviso: false,
})

const MESES      = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']
const DIAS_SEMANA = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb']

const CATEGORIAS_OPCIONES = [
  { value: 'ACADEMICO',      label: 'Académico' },
  { value: 'ADMINISTRATIVO', label: 'Administrativo' },
  { value: 'EXTENSION',      label: 'Extensión' },
  { value: 'RECESO',         label: 'Receso' },
  { value: 'INVESTIGACION',  label: 'Investigación' },
  { value: 'POSGRADO',       label: 'Posgrado' },
]

const COLOR_CATEGORIA: Record<string, { bg: string; text: string; border: string }> = {
  ACADEMICO:      { bg: '#dbeafe', text: '#1d4ed8', border: '#2563eb' },
  ADMINISTRATIVO: { bg: '#ede9fe', text: '#6d28d9', border: '#7c3aed' },
  EXTENSION:      { bg: '#dcfce7', text: '#15803d', border: '#16a34a' },
  RECESO:         { bg: '#f1f5f9', text: '#475569', border: '#64748b' },
  INVESTIGACION:  { bg: '#fef3c7', text: '#b45309', border: '#d97706' },
  POSGRADO:       { bg: '#fce7f3', text: '#be185d', border: '#db2777' },
}

const LABEL_CATEGORIA: Record<string, string> = {
  ACADEMICO: 'Académico', ADMINISTRATIVO: 'Administrativo',
  EXTENSION: 'Extensión', RECESO: 'Receso',
  INVESTIGACION: 'Investigación', POSGRADO: 'Posgrado',
}

// ── Grilla del mes ────────────────────────────────────────────────
const diasDelMes = computed(() => {
  const primero    = new Date(anioActual.value, mesActual.value - 1, 1)
  const ultimo     = new Date(anioActual.value, mesActual.value, 0)
  const diasPrevios = primero.getDay()
  const totalDias  = ultimo.getDate()

  const celdas: Array<{ dia: number | null; fecha: string | null }> = []
  for (let i = 0; i < diasPrevios; i++) celdas.push({ dia: null, fecha: null })
  for (let d = 1; d <= totalDias; d++) {
    const fecha = `${anioActual.value}-${String(mesActual.value).padStart(2,'0')}-${String(d).padStart(2,'0')}`
    celdas.push({ dia: d, fecha })
  }
  return celdas
})

const esHoy = (f: string | null) => !!f && f === hoy.toISOString().split('T')[0]

function eventosDelDia(fecha: string | null): EventoCalendario[] {
  if (!fecha) return []
  return eventos.value.filter(e => {
    const fin = e.fechaFin ?? e.fechaInicio
    return e.fechaInicio <= fecha && fin >= fecha
  })
}

const eventosDelMes = computed(() => {
  const inicio = `${anioActual.value}-${String(mesActual.value).padStart(2,'0')}-01`
  const ultimo = new Date(anioActual.value, mesActual.value, 0).getDate()
  const fin    = `${anioActual.value}-${String(mesActual.value).padStart(2,'0')}-${String(ultimo).padStart(2,'0')}`
  return eventos.value
    .filter(e => (e.fechaFin ?? e.fechaInicio) >= inicio && e.fechaInicio <= fin)
    .sort((a, b) => a.fechaInicio.localeCompare(b.fechaInicio))
})

// ── Navegación ────────────────────────────────────────────────────
function mesAnterior() {
  if (mesActual.value === 1) { mesActual.value = 12; anioActual.value-- }
  else mesActual.value--
  cargarEventos()
}
function mesSiguiente() {
  if (mesActual.value === 12) { mesActual.value = 1; anioActual.value++ }
  else mesActual.value++
  cargarEventos()
}
function irAHoy() {
  anioActual.value = hoy.getFullYear()
  mesActual.value  = hoy.getMonth() + 1
  cargarEventos()
}

// ── Carga ─────────────────────────────────────────────────────────
async function cargarEventos() {
  cargando.value = true
  try {
    const res = await fetch(
      `/api/calendario/mes?anio=${anioActual.value}&mes=${mesActual.value}`,
      { headers: authStore.authHeaders },
    )
    if (res.ok) eventos.value = await res.json()
  } catch { /* silencioso */ } finally { cargando.value = false }
}

// ── Toggle rápido de aviso automático ────────────────────────────
const toggleando = ref<number | null>(null) // ID del evento que está siendo toggleado

async function toggleAviso(ev: EventoCalendario) {
  toggleando.value = ev.idEvento
  try {
    const res = await fetch(`/api/calendario/${ev.idEvento}/toggle-aviso`, {
      method: 'PATCH',
      headers: authStore.authHeaders,
    })
    if (res.ok) {
      const actualizado: EventoCalendario = await res.json()
      const idx = eventos.value.findIndex(e => e.idEvento === actualizado.idEvento)
      if (idx !== -1) eventos.value[idx] = actualizado
    }
  } catch { /* silencioso */ } finally {
    toggleando.value = null
  }
}

// ── Modal edición ─────────────────────────────────────────────────
function abrirEdicion(ev: EventoCalendario) {
  eventoEditar.value = ev
  formEdicion.value = {
    titulo:      ev.titulo,
    descripcion: ev.descripcion ?? '',
    fechaInicio: ev.fechaInicio,
    fechaFin:    ev.fechaFin ?? '',
    categoria:   ev.categoria,
    responsable: ev.responsable ?? '',
    generaAviso: ev.generaAviso,
  }
  errorModal.value  = null
  exitoModal.value  = null
  modalAbierto.value = true
}

function cerrarModal() {
  modalAbierto.value = false
  eventoEditar.value = null
}

async function guardarEdicion() {
  if (!eventoEditar.value) return
  errorModal.value = null
  exitoModal.value = null
  guardando.value  = true

  try {
    const body: Record<string, any> = {
      titulo:      formEdicion.value.titulo.trim(),
      descripcion: formEdicion.value.descripcion.trim() || null,
      fechaInicio: formEdicion.value.fechaInicio,
      fechaFin:    formEdicion.value.fechaFin || null,
      categoria:   formEdicion.value.categoria,
      responsable: formEdicion.value.responsable.trim() || null,
      generaAviso: formEdicion.value.generaAviso,
    }

    const res = await fetch(`/api/calendario/${eventoEditar.value.idEvento}`, {
      method:  'PATCH',
      headers: { 'Content-Type': 'application/json', ...authStore.authHeaders },
      body:    JSON.stringify(body),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(Array.isArray(err.message) ? err.message.join(' ') : (err.message ?? `Error ${res.status}`))
    }

    const actualizado: EventoCalendario = await res.json()

    // Actualizar en la lista local sin recargar todo
    const idx = eventos.value.findIndex(e => e.idEvento === actualizado.idEvento)
    if (idx !== -1) eventos.value[idx] = actualizado

    exitoModal.value = 'Evento actualizado correctamente.'
    setTimeout(cerrarModal, 1000)
  } catch (err) {
    errorModal.value = err instanceof Error ? err.message : 'Error de conexión.'
  } finally {
    guardando.value = false
  }
}

// ── Helpers ───────────────────────────────────────────────────────
function formatearRango(ev: EventoCalendario): string {
  const fmt = (f: string) => {
    const [, m, d] = f.split('-')
    const meses = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic']
    return `${parseInt(d)} ${meses[parseInt(m)-1]}`
  }
  if (!ev.fechaFin || ev.fechaFin === ev.fechaInicio) return fmt(ev.fechaInicio)
  return `${fmt(ev.fechaInicio)} — ${fmt(ev.fechaFin)}`
}

function colorEvento(cat: string) {
  return COLOR_CATEGORIA[cat] ?? { bg: '#f1f5f9', text: '#374151', border: '#cbd5e1' }
}

onMounted(cargarEventos)
</script>

<template>
  <div class="cal-page">
    <AppHeader />

    <main class="cal-main">
      <div class="cal-layout">

        <!-- ── Grilla mensual ──────────────────────────────────── -->
        <section class="cal-grid-section">
          <div class="cal-nav">
            <button class="cal-nav__btn" type="button" @click="mesAnterior">‹</button>
            <div class="cal-nav__titulo">
              <h1 class="cal-nav__mes">{{ MESES[mesActual - 1] }}</h1>
              <p class="cal-nav__anio">{{ anioActual }}</p>
            </div>
            <button class="cal-nav__btn" type="button" @click="mesSiguiente">›</button>
          </div>
          <button class="cal-hoy-btn" type="button" @click="irAHoy">Ir a hoy</button>

          <div v-if="cargando" class="cal-loading">
            <span class="spinner"></span>
          </div>

          <div v-else class="cal-grid">
            <div v-for="dia in DIAS_SEMANA" :key="dia" class="cal-grid__dia-header">{{ dia }}</div>

            <div
              v-for="(celda, idx) in diasDelMes"
              :key="idx"
              class="cal-grid__celda"
              :class="{
                'cal-grid__celda--vacia':       !celda.dia,
                'cal-grid__celda--hoy':          esHoy(celda.fecha),
                'cal-grid__celda--con-eventos':  celda.fecha && eventosDelDia(celda.fecha).length > 0,
              }"
              @click="celda.fecha && eventosDelDia(celda.fecha).length > 0 && (eventoSeleccionado = eventosDelDia(celda.fecha)[0])"
            >
              <span v-if="celda.dia" class="cal-grid__numero">{{ celda.dia }}</span>
              <div v-if="celda.fecha" class="cal-grid__puntos">
                <span
                  v-for="ev in eventosDelDia(celda.fecha).slice(0,3)"
                  :key="ev.idEvento"
                  class="cal-grid__punto"
                  :style="{ background: colorEvento(ev.categoria).border }"
                ></span>
                <span v-if="eventosDelDia(celda.fecha).length > 3" class="cal-grid__mas">
                  +{{ eventosDelDia(celda.fecha).length - 3 }}
                </span>
              </div>
            </div>
          </div>

          <!-- Leyenda -->
          <div class="leyenda">
            <div v-for="(color, cat) in COLOR_CATEGORIA" :key="cat" class="leyenda__item">
              <span class="leyenda__dot" :style="{ background: color.border }"></span>
              <span class="leyenda__label">{{ LABEL_CATEGORIA[cat] }}</span>
            </div>
          </div>
        </section>

        <!-- ── Lista de eventos del mes ───────────────────────── -->
        <section class="cal-lista-section">
          <h2 class="cal-lista__titulo">
            Eventos de {{ MESES[mesActual - 1] }}
            <span class="cal-lista__count">({{ eventosDelMes.length }})</span>
          </h2>

          <p v-if="eventosDelMes.length === 0" class="cal-lista__vacia">Sin eventos este mes.</p>

          <ul class="cal-lista__eventos">
            <li
              v-for="ev in eventosDelMes"
              :key="ev.idEvento"
              class="evento-card"
              :style="{ borderLeftColor: colorEvento(ev.categoria).border }"
              :class="{ 'evento-card--activo': eventoSeleccionado?.idEvento === ev.idEvento }"
              @click="eventoSeleccionado = eventoSeleccionado?.idEvento === ev.idEvento ? null : ev"
            >
              <div class="evento-card__top">
                <span
                  class="badge"
                  :style="{ background: colorEvento(ev.categoria).bg, color: colorEvento(ev.categoria).text }"
                >{{ LABEL_CATEGORIA[ev.categoria] }}</span>
                <span class="evento-card__fecha">{{ formatearRango(ev) }}</span>
              </div>
              <p class="evento-card__titulo">{{ ev.titulo }}</p>

              <Transition name="expand">
                <div v-if="eventoSeleccionado?.idEvento === ev.idEvento" class="evento-card__detalle">
                  <p v-if="ev.descripcion" class="evento-card__desc">{{ ev.descripcion }}</p>
                  <p v-if="ev.responsable" class="evento-card__responsable">👤 {{ ev.responsable }}</p>
                  <!-- Toggle de aviso automático directo en la tarjeta -->
                  <div v-if="authStore.isDirector" class="aviso-toggle" @click.stop>
                    <span class="aviso-toggle__label">Aviso automático</span>
                    <button
                      class="toggle-switch"
                      :class="{ 'toggle-switch--activo': ev.generaAviso }"
                      :disabled="toggleando === ev.idEvento"
                      :title="ev.generaAviso ? 'Desactivar aviso automático' : 'Activar aviso automático'"
                      type="button"
                      @click="toggleAviso(ev)"
                    >
                      <span class="toggle-switch__thumb"></span>
                    </button>
                    <span class="aviso-toggle__estado" :class="ev.generaAviso ? 'aviso-toggle__estado--on' : 'aviso-toggle__estado--off'">
                      {{ ev.generaAviso ? 'ON' : 'OFF' }}
                    </span>
                    <span v-if="ev.avisoPublicado" class="badge-publicado">✓ Enviado</span>
                  </div>
                  <p v-else-if="ev.generaAviso" class="evento-card__aviso-auto">
                    🔔 Aviso automático activado
                    <span v-if="ev.avisoPublicado" class="badge-publicado">✓ Enviado</span>
                  </p>

                  <!-- Botón editar completo -->
                  <button
                    v-if="authStore.isDirector"
                    class="btn-editar"
                    type="button"
                    @click.stop="abrirEdicion(ev)"
                  >
                    ✏️ Editar evento
                  </button>
                </div>
              </Transition>
            </li>
          </ul>
        </section>

      </div>
    </main>

    <!-- ── Modal de edición ────────────────────────────────────── -->
    <Transition name="fade">
      <div v-if="modalAbierto" class="modal-overlay" role="dialog" aria-modal="true" aria-label="Editar evento del calendario" @click.self="cerrarModal">
        <div class="modal">
          <div class="modal__header">
            <h2 class="modal__titulo">Editar evento del calendario</h2>
            <button class="modal__cerrar" type="button" aria-label="Cerrar" @click="cerrarModal">✕</button>
          </div>

          <div class="modal__body">
            <p v-if="errorModal" class="alert alert--error" role="alert">{{ errorModal }}</p>
            <p v-if="exitoModal" class="alert alert--success" role="status">{{ exitoModal }}</p>

            <div class="form__field">
              <label for="ed-titulo" class="form__label">Título</label>
              <input id="ed-titulo" v-model="formEdicion.titulo" name="ed-titulo" type="text" class="form__input" maxlength="200" />
            </div>

            <div class="form__field">
              <label for="ed-categoria" class="form__label">Categoría</label>
              <select id="ed-categoria" v-model="formEdicion.categoria" name="ed-categoria" class="form__input">
                <option v-for="cat in CATEGORIAS_OPCIONES" :key="cat.value" :value="cat.value">{{ cat.label }}</option>
              </select>
            </div>

            <div class="form__row">
              <div class="form__field">
                <label for="ed-inicio" class="form__label">Fecha inicio</label>
                <input id="ed-inicio" v-model="formEdicion.fechaInicio" name="ed-inicio" type="date" class="form__input" />
              </div>
              <div class="form__field">
                <label for="ed-fin" class="form__label">Fecha fin <span class="form__hint-inline">(opcional)</span></label>
                <input id="ed-fin" v-model="formEdicion.fechaFin" name="ed-fin" type="date" class="form__input" />
              </div>
            </div>

            <div class="form__field">
              <label for="ed-desc" class="form__label">Descripción</label>
              <textarea id="ed-desc" v-model="formEdicion.descripcion" name="ed-desc" class="form__textarea" rows="3"></textarea>
            </div>

            <div class="form__field">
              <label for="ed-resp" class="form__label">Responsable</label>
              <input id="ed-resp" v-model="formEdicion.responsable" name="ed-resp" type="text" class="form__input" maxlength="200" />
            </div>

            <div class="form__field form__field--checkbox">
              <input id="ed-aviso" v-model="formEdicion.generaAviso" name="ed-aviso" type="checkbox" class="form__checkbox" />
              <label for="ed-aviso" class="form__label form__label--checkbox">
                Generar aviso automático el día de inicio
              </label>
            </div>
          </div>

          <div class="modal__footer">
            <button class="btn btn--ghost" type="button" :disabled="guardando" @click="cerrarModal">Cancelar</button>
            <button class="btn btn--primary" type="button" :disabled="guardando || !formEdicion.titulo.trim()" @click="guardarEdicion">
              <span v-if="guardando" class="spinner-inline"></span>
              {{ guardando ? 'Guardando…' : 'Guardar cambios' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>

  </div>
</template>

<style scoped>
.cal-page { min-height: 100vh; background: #f0f4f8; font-family: 'Inter', system-ui, sans-serif; }
.cal-main { padding: 1.25rem 1rem 3rem; max-width: 1100px; margin: 0 auto; }

.cal-layout { display: grid; grid-template-columns: 1fr; gap: 1.25rem; }
@media (min-width: 768px) { .cal-layout { grid-template-columns: minmax(300px, 420px) 1fr; align-items: start; } }

/* Sección grilla */
.cal-grid-section { background: #fff; border-radius: 12px; padding: 1.25rem; box-shadow: 0 1px 4px rgba(0,0,0,.08); }
.cal-nav { display: flex; align-items: center; justify-content: space-between; margin-bottom: .25rem; }
.cal-nav__btn { background: none; border: 1px solid #e2e8f0; border-radius: 8px; width: 36px; height: 36px; font-size: 1.2rem; cursor: pointer; color: #374151; display: flex; align-items: center; justify-content: center; transition: background .15s; }
.cal-nav__btn:hover { background: #f1f5f9; }
.cal-nav__titulo { text-align: center; }
.cal-nav__mes { font-size: 1.15rem; font-weight: 700; color: #1a3a5c; margin: 0; }
.cal-nav__anio { font-size: .8rem; color: #94a3b8; margin: 0; }
.cal-hoy-btn { display: block; margin: .5rem auto 1rem; background: none; border: 1px solid #cbd5e1; border-radius: 6px; padding: .3rem .9rem; font-size: .8rem; cursor: pointer; color: #374151; }
.cal-hoy-btn:hover { background: #f1f5f9; }

.cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; }
.cal-grid__dia-header { text-align: center; font-size: .7rem; font-weight: 600; color: #94a3b8; padding: .3rem 0; text-transform: uppercase; }
.cal-grid__celda { min-height: 44px; border-radius: 6px; padding: 3px 2px 2px; display: flex; flex-direction: column; align-items: center; cursor: default; transition: background .1s; }
.cal-grid__celda--con-eventos { cursor: pointer; }
.cal-grid__celda--con-eventos:hover { background: #f8fafc; }
.cal-grid__celda--hoy .cal-grid__numero { background: #2563eb; color: #fff; border-radius: 50%; width: 26px; height: 26px; display: flex; align-items: center; justify-content: center; font-weight: 700; }
.cal-grid__numero { font-size: .82rem; color: #374151; font-weight: 500; width: 26px; height: 26px; display: flex; align-items: center; justify-content: center; }
.cal-grid__puntos { display: flex; gap: 2px; flex-wrap: wrap; justify-content: center; margin-top: 1px; }
.cal-grid__punto { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
.cal-grid__mas { font-size: .55rem; color: #94a3b8; font-weight: 600; }

.leyenda { display: flex; flex-wrap: wrap; gap: .6rem; margin-top: 1rem; padding-top: 1rem; border-top: 1px solid #f1f5f9; }
.leyenda__item { display: flex; align-items: center; gap: .3rem; }
.leyenda__dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.leyenda__label { font-size: .72rem; color: #64748b; }

.cal-loading { display: flex; justify-content: center; padding: 2rem 0; }

/* Lista */
.cal-lista-section { background: #fff; border-radius: 12px; padding: 1.25rem; box-shadow: 0 1px 4px rgba(0,0,0,.08); }
.cal-lista__titulo { font-size: 1rem; font-weight: 700; color: #1a3a5c; margin: 0 0 1rem; }
.cal-lista__count { font-weight: 400; color: #94a3b8; font-size: .85rem; }
.cal-lista__vacia { color: #94a3b8; font-style: italic; font-size: .9rem; text-align: center; padding: 2rem 0; margin: 0; }
.cal-lista__eventos { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: .6rem; max-height: 70vh; overflow-y: auto; }

.evento-card { border-left: 3px solid #e2e8f0; border-radius: 0 8px 8px 0; padding: .7rem .85rem; cursor: pointer; background: #fff; transition: background .12s; border-top: 1px solid #f1f5f9; border-right: 1px solid #f1f5f9; border-bottom: 1px solid #f1f5f9; }
.evento-card:hover { background: #f8fafc; }
.evento-card--activo { background: #f8fafc; }
.evento-card__top { display: flex; align-items: center; gap: .5rem; margin-bottom: .3rem; flex-wrap: wrap; }
.evento-card__fecha { font-size: .75rem; color: #94a3b8; margin-left: auto; }
.evento-card__titulo { font-size: .88rem; font-weight: 600; color: #1e293b; margin: 0; line-height: 1.35; }
.evento-card__detalle { margin-top: .6rem; padding-top: .6rem; border-top: 1px dashed #e2e8f0; overflow: hidden; }
.evento-card__desc { font-size: .82rem; color: #475569; margin: 0 0 .4rem; line-height: 1.5; }
.evento-card__responsable { font-size: .78rem; color: #64748b; margin: 0 0 .3rem; }
.evento-card__aviso-auto { font-size: .75rem; color: #2563eb; margin: 0 0 .5rem; display: flex; align-items: center; gap: .4rem; flex-wrap: wrap; }
.badge-publicado { background: #dcfce7; color: #15803d; font-size: .7rem; padding: .1rem .4rem; border-radius: 999px; font-weight: 600; }

.btn-editar { margin-top: .4rem; background: none; border: 1px solid #cbd5e1; border-radius: 6px; padding: .35rem .8rem; font-size: .78rem; cursor: pointer; color: #374151; transition: background .15s; }
.btn-editar:hover { background: #f1f5f9; }

/* Toggle de aviso automático */
.aviso-toggle {
  display: flex;
  align-items: center;
  gap: .5rem;
  margin: .4rem 0;
  flex-wrap: wrap;
}
.aviso-toggle__label { font-size: .78rem; color: #374151; font-weight: 500; }
.aviso-toggle__estado { font-size: .72rem; font-weight: 700; }
.aviso-toggle__estado--on  { color: #16a34a; }
.aviso-toggle__estado--off { color: #94a3b8; }

.toggle-switch {
  position: relative;
  width: 40px;
  height: 22px;
  border-radius: 999px;
  border: none;
  background: #cbd5e1;
  cursor: pointer;
  transition: background .2s ease;
  flex-shrink: 0;
  padding: 0;
}
.toggle-switch--activo { background: #2563eb; }
.toggle-switch:disabled { opacity: .6; cursor: not-allowed; }

.toggle-switch__thumb {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0,0,0,.2);
  transition: transform .2s ease;
  display: block;
}
.toggle-switch--activo .toggle-switch__thumb { transform: translateX(18px); }

/* Modal */
.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,.45); z-index: 100; display: flex; align-items: center; justify-content: center; padding: 1rem; }
.modal { background: #fff; border-radius: 14px; width: 100%; max-width: 560px; box-shadow: 0 20px 60px rgba(0,0,0,.2); display: flex; flex-direction: column; max-height: 90vh; }
.modal__header { display: flex; justify-content: space-between; align-items: center; padding: 1.25rem 1.5rem; border-bottom: 1px solid #f1f5f9; }
.modal__titulo { font-size: 1.05rem; font-weight: 700; color: #1a3a5c; margin: 0; }
.modal__cerrar { background: none; border: none; font-size: 1rem; cursor: pointer; color: #64748b; padding: .25rem; border-radius: 4px; }
.modal__cerrar:hover { background: #f1f5f9; }
.modal__body { padding: 1.25rem 1.5rem; overflow-y: auto; display: flex; flex-direction: column; gap: 1rem; }
.modal__footer { padding: 1rem 1.5rem; border-top: 1px solid #f1f5f9; display: flex; justify-content: flex-end; gap: .75rem; }

/* Formulario dentro del modal */
.form__field { display: flex; flex-direction: column; gap: .35rem; }
.form__field--checkbox { flex-direction: row; align-items: center; gap: .6rem; }
.form__row { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
.form__label { font-size: .85rem; font-weight: 600; color: #1e293b; }
.form__label--checkbox { font-weight: 400; cursor: pointer; }
.form__hint-inline { font-weight: 400; color: #94a3b8; font-size: .75rem; }
.form__input { padding: .55rem .75rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: .9rem; font-family: inherit; background: #fff; color: #1e293b; }
.form__input:focus { outline: none; border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,.15); }
.form__textarea { padding: .55rem .75rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: .9rem; font-family: inherit; background: #fff; color: #1e293b; resize: vertical; min-height: 70px; }
.form__textarea:focus { outline: none; border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,.15); }
.form__checkbox { width: 1.1rem; height: 1.1rem; accent-color: #2563eb; cursor: pointer; }

.badge { display: inline-block; padding: .18rem .55rem; border-radius: 999px; font-size: .7rem; font-weight: 600; }

.btn { padding: .6rem 1.3rem; border-radius: 8px; font-size: .88rem; font-weight: 600; cursor: pointer; border: none; display: inline-flex; align-items: center; gap: .5rem; }
.btn--primary { background: #2563eb; color: #fff; }
.btn--primary:hover:not(:disabled) { background: #1d4ed8; }
.btn--primary:disabled { opacity: .6; cursor: not-allowed; }
.btn--ghost { background: transparent; color: #64748b; border: 1px solid #e2e8f0; }
.btn--ghost:hover:not(:disabled) { background: #f1f5f9; }

.alert { padding: .65rem .9rem; border-radius: 8px; font-size: .85rem; margin: 0; }
.alert--error { background: #fee2e2; color: #991b1b; }
.alert--success { background: #dcfce7; color: #166534; }

.spinner { display: inline-block; width: 28px; height: 28px; border: 3px solid #e2e8f0; border-top-color: #2563eb; border-radius: 50%; animation: spin .7s linear infinite; }
.spinner-inline { width: 14px; height: 14px; border: 2px solid rgba(255,255,255,.5); border-top-color: #fff; border-radius: 50%; display: inline-block; animation: spin .7s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

/* Transiciones */
.expand-enter-active, .expand-leave-active { transition: max-height .2s ease, opacity .2s ease; max-height: 400px; opacity: 1; }
.expand-enter-from, .expand-leave-to { max-height: 0; opacity: 0; }
.fade-enter-active, .fade-leave-active { transition: opacity .2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

@media (max-width: 400px) {
  .cal-grid__celda { min-height: 38px; }
  .cal-grid__numero { font-size: .72rem; width: 22px; height: 22px; }
  .cal-grid__dia-header { font-size: .6rem; }
  .form__row { grid-template-columns: 1fr; }
}
</style>
