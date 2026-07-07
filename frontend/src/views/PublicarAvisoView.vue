<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import AppHeader from '../components/AppHeader.vue'
import type { CategoriaAviso, Semestre } from '../types/domain.types'
import { CATEGORIAS_REQUIEREN_REPOSICION } from '../types/domain.types'

const router = useRouter()
const authStore = useAuthStore()

const CATEGORIAS: { value: CategoriaAviso; label: string }[] = [
  { value: 'ACADEMICO', label: 'Académico' },
  { value: 'INSTITUCIONAL', label: 'Institucional' },
  { value: 'EVENTO', label: 'Evento' },
  { value: 'SUSPENSION', label: 'Suspensión' },
  { value: 'CAMBIO_HORARIO', label: 'Cambio de Horario' },
]

const TIPOS_ACEPTADOS = '.pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg'
const TAMANO_MAXIMO_BYTES = 5 * 1024 * 1024 // 5MB, igual que el backend (HU-05)
const MAX_ADJUNTOS = 5

// ── Estado del formulario ────────────────────────────────────────
const form = reactive({
  titulo: '',
  categoria: '' as CategoriaAviso | '',
  contenido: '',
  prioridadAlerta: false,
  aulaReposicion: '',
  enlaceVirtual: '',
})

const semestresDisponibles = ref<Semestre[]>([])
const idsSemestreSeleccionados = ref<number[]>([]) // vacío = Global
const cargandoSemestres = ref(true)

const archivosSeleccionados = ref<File[]>([])
const inputArchivoRef = ref<HTMLInputElement | null>(null)

const enviando = ref(false)
const errorGeneral = ref<string | null>(null)
const errorArchivo = ref<string | null>(null)
const exitoMensaje = ref<string | null>(null)

const erroresCampo = reactive<Record<string, string>>({
  titulo: '',
  categoria: '',
  contenido: '',
  reposicion: '',
})

// ── Lógica condicional (regla de negocio del SSOT) ───────────────
const requiereReposicion = computed(
  () => !!form.categoria && CATEGORIAS_REQUIEREN_REPOSICION.includes(form.categoria),
)

const formularioValido = computed(() => {
  const baseValido =
    form.titulo.trim().length > 0 &&
    form.categoria !== '' &&
    form.contenido.trim().length > 0 &&
    !errorArchivo.value

  if (!requiereReposicion.value) return baseValido

  return baseValido && (form.aulaReposicion.trim().length > 0 || form.enlaceVirtual.trim().length > 0)
})

// ── Cargar catálogo de semestres ─────────────────────────────────
async function cargarSemestres(): Promise<void> {
  cargandoSemestres.value = true
  try {
    const res = await fetch('/api/semestres', {
      headers: authStore.authHeaders,
    })
    if (res.ok) {
      semestresDisponibles.value = await res.json()
    }
  } catch {
    // Si falla, el usuario simplemente no podrá segmentar -- se enviará como Global
  } finally {
    cargandoSemestres.value = false
  }
}

function toggleSemestre(idSemestre: number): void {
  const idx = idsSemestreSeleccionados.value.indexOf(idSemestre)
  if (idx >= 0) {
    idsSemestreSeleccionados.value.splice(idx, 1)
  } else {
    idsSemestreSeleccionados.value.push(idSemestre)
  }
}

function semestreEsGlobal(s: Semestre): boolean {
  return s.nombreSemestre === 'GLOBAL'
}

function seleccionarGlobal(): void {
  const global = semestresDisponibles.value.find(semestreEsGlobal)
  idsSemestreSeleccionados.value = global ? [global.idSemestre] : []
}

const esSeleccionGlobal = computed(() => {
  const global = semestresDisponibles.value.find(semestreEsGlobal)
  return !!global && idsSemestreSeleccionados.value.length === 1 && idsSemestreSeleccionados.value[0] === global.idSemestre
})

// ── Validación ────────────────────────────────────────────────────
function validarCampos(): boolean {
  erroresCampo.titulo = form.titulo.trim() ? '' : 'El título es obligatorio.'
  erroresCampo.categoria = form.categoria ? '' : 'Seleccione una categoría.'
  erroresCampo.contenido = form.contenido.trim() ? '' : 'El contenido no puede estar vacío.'
  erroresCampo.reposicion =
    requiereReposicion.value && !form.aulaReposicion.trim() && !form.enlaceVirtual.trim()
      ? 'Para Suspensión o Cambio de Horario, indique un aula de reposición o un enlace virtual.'
      : ''

  return !Object.values(erroresCampo).some((msg) => msg !== '')
}

// ── Manejo de adjuntos (HU-05: hasta 5 archivos, 5MB cada uno) ───
function handleArchivosChange(event: Event): void {
  const input = event.target as HTMLInputElement
  const nuevos = Array.from(input.files ?? [])
  errorArchivo.value = null

  if (archivosSeleccionados.value.length + nuevos.length > MAX_ADJUNTOS) {
    errorArchivo.value = `Máximo ${MAX_ADJUNTOS} archivos adjuntos por aviso.`
    input.value = ''
    return
  }

  for (const archivo of nuevos) {
    if (archivo.size > TAMANO_MAXIMO_BYTES) {
      errorArchivo.value = `"${archivo.name}" supera el límite de 5MB.`
      input.value = ''
      return
    }
  }

  archivosSeleccionados.value.push(...nuevos)
  input.value = ''
}

function quitarArchivo(index: number): void {
  archivosSeleccionados.value.splice(index, 1)
  errorArchivo.value = null
}

// ── Envío ──────────────────────────────────────────────────────
async function handleSubmit(): Promise<void> {
  errorGeneral.value = null
  exitoMensaje.value = null

  if (!validarCampos()) {
    errorGeneral.value = 'Por favor corrija los campos marcados antes de continuar.'
    return
  }

  enviando.value = true

  try {
    const formData = new FormData()
    formData.append('titulo', form.titulo.trim())
    formData.append('contenido', form.contenido.trim())
    formData.append('categoria', form.categoria)
    formData.append('prioridadAlerta', form.prioridadAlerta ? 'true' : 'false')

    if (form.aulaReposicion.trim()) formData.append('aulaReposicion', form.aulaReposicion.trim())
    if (form.enlaceVirtual.trim()) formData.append('enlaceVirtual', form.enlaceVirtual.trim())

    // Enviar cada ID de semestre como campo separado (más robusto que JSON string)
    // Si no hay selección o se eligió Global, no se envía nada → el backend usa GLOBAL
    if (idsSemestreSeleccionados.value.length > 0 && !esSeleccionGlobal.value) {
      for (const id of idsSemestreSeleccionados.value) {
        formData.append('idsSemestre[]', String(id))
      }
    }

    for (const archivo of archivosSeleccionados.value) {
      formData.append('adjuntos', archivo)
    }

    const response = await fetch('/api/avisos', {
      method: 'POST',
      headers: { ...authStore.authHeaders }, // sin Content-Type manual
      body: formData,
    })

    if (!response.ok) {
      if (response.status === 401) {
        authStore.logout()
        router.push({ name: 'login' })
        return
      }
      const errBody = await response.json().catch(() => ({}))
      const detalle = Array.isArray(errBody.message) ? errBody.message.join(' ') : errBody.message
      throw new Error(detalle ?? `Error ${response.status} al publicar el aviso.`)
    }

    exitoMensaje.value = 'El aviso fue publicado correctamente.'

    form.titulo = ''
    form.categoria = ''
    form.contenido = ''
    form.prioridadAlerta = false
    form.aulaReposicion = ''
    form.enlaceVirtual = ''
    idsSemestreSeleccionados.value = []
    archivosSeleccionados.value = []

    setTimeout(() => router.push({ name: 'feed' }), 1200)
  } catch (err) {
    errorGeneral.value = err instanceof Error ? err.message : 'Error de conexión con el servidor.'
  } finally {
    enviando.value = false
  }
}

onMounted(cargarSemestres)
</script>

<template>
  <div class="publicar-page">
    <AppHeader />

    <div class="publicar">
      <header class="publicar__header">
        <h1 class="publicar__title">Publicar nuevo aviso</h1>
        <p class="publicar__subtitle">
          Este aviso se transmitirá en tiempo real a los estudiantes suscritos al alcance seleccionado.
        </p>
      </header>

      <form class="form" novalidate @submit.prevent="handleSubmit">
        <p v-if="errorGeneral" class="alert alert--error" role="alert">{{ errorGeneral }}</p>
        <p v-if="exitoMensaje" class="alert alert--success" role="status">{{ exitoMensaje }}</p>

        <!-- Título -->
        <div class="form__field">
          <label for="titulo" class="form__label">Título <span aria-hidden="true">*</span></label>
          <input
            id="titulo"
            v-model="form.titulo"
            name="titulo"
            type="text"
            class="form__input"
            maxlength="150"
            placeholder="Ej: Suspensión de clases - Cátedra de Bases de Datos"
            :aria-invalid="!!erroresCampo.titulo"
            aria-describedby="titulo-error"
          />
          <p v-if="erroresCampo.titulo" id="titulo-error" class="form__error" role="alert">
            {{ erroresCampo.titulo }}
          </p>
        </div>

        <!-- Categoría -->
        <div class="form__field">
          <label for="categoria" class="form__label">Categoría <span aria-hidden="true">*</span></label>
          <select
            id="categoria"
            v-model="form.categoria"
            name="categoria"
            class="form__select"
            :aria-invalid="!!erroresCampo.categoria"
            aria-describedby="categoria-error"
          >
            <option value="" disabled>Seleccione una categoría…</option>
            <option v-for="cat in CATEGORIAS" :key="cat.value" :value="cat.value">{{ cat.label }}</option>
          </select>
          <p v-if="erroresCampo.categoria" id="categoria-error" class="form__error" role="alert">
            {{ erroresCampo.categoria }}
          </p>
        </div>

        <!-- Campos condicionales: aula / enlace -->
        <div v-if="requiereReposicion" class="form__row form__row--condicional">
          <div class="form__field">
            <label for="aulaReposicion" class="form__label">Aula de reposición</label>
            <input
              id="aulaReposicion"
              v-model="form.aulaReposicion"
              name="aulaReposicion"
              type="text"
              class="form__input"
              placeholder="Ej: Aula 204 - Módulo 3"
              maxlength="100"
            />
          </div>
          <div class="form__field">
            <label for="enlaceVirtual" class="form__label">Enlace virtual</label>
            <input
              id="enlaceVirtual"
              v-model="form.enlaceVirtual"
              name="enlaceVirtual"
              type="url"
              class="form__input"
              placeholder="https://meet.google.com/…"
              maxlength="255"
            />
          </div>
        </div>
        <p v-if="erroresCampo.reposicion" class="form__error" role="alert">{{ erroresCampo.reposicion }}</p>

        <!-- Contenido -->
        <div class="form__field">
          <label for="contenido" class="form__label">Contenido <span aria-hidden="true">*</span></label>
          <textarea
            id="contenido"
            v-model="form.contenido"
            name="contenido"
            class="form__textarea"
            rows="7"
            placeholder="Redacte aquí el contenido completo del aviso…"
            :aria-invalid="!!erroresCampo.contenido"
            aria-describedby="contenido-error"
          ></textarea>
          <p v-if="erroresCampo.contenido" id="contenido-error" class="form__error" role="alert">
            {{ erroresCampo.contenido }}
          </p>
        </div>

        <!-- Alcance: multi-select de semestre -->
        <div class="form__field">
          <label class="form__label" id="alcance-label">Alcance (semestres)</label>
          <div class="semestre-grid" role="group" aria-labelledby="alcance-label">
            <button
              type="button"
              class="semestre-chip"
              :class="{ 'semestre-chip--activo': esSeleccionGlobal }"
              @click="seleccionarGlobal"
            >
              Todos (Global)
            </button>
            <button
              v-for="s in semestresDisponibles.filter((s) => !semestreEsGlobal(s))"
              :key="s.idSemestre"
              type="button"
              class="semestre-chip"
              :class="{ 'semestre-chip--activo': idsSemestreSeleccionados.includes(s.idSemestre) && !esSeleccionGlobal }"
              @click="toggleSemestre(s.idSemestre)"
            >
              {{ s.nombreSemestre }}°
            </button>
          </div>
          <p class="form__hint">
            {{ cargandoSemestres ? 'Cargando semestres…' : 'Si no selecciona ninguno, el aviso se publicará como Global.' }}
          </p>
        </div>

        <!-- Alta prioridad -->
        <div class="form__field form__field--checkbox">
          <input id="prioridadAlerta" v-model="form.prioridadAlerta" name="prioridadAlerta" type="checkbox" class="form__checkbox" />
          <label for="prioridadAlerta" class="form__label form__label--checkbox">
            Marcar como <strong>alta prioridad</strong>
            <span v-if="authStore.isSecretaria" class="form__hint-inline">
              (se entregará de forma silenciosa, sin sonido)
            </span>
          </label>
        </div>

        <!-- Adjuntos -->
        <div class="form__field">
          <label for="adjuntos" class="form__label">Adjuntos (opcional, máx. {{ MAX_ADJUNTOS }})</label>
          <input
            id="adjuntos"
            ref="inputArchivoRef"
            name="adjuntos"
            type="file"
            class="form__file-input"
            :accept="TIPOS_ACEPTADOS"
            multiple
            aria-describedby="adjuntos-hint adjuntos-error"
            @change="handleArchivosChange"
          />
          <p id="adjuntos-hint" class="form__hint">Formatos permitidos: PDF, PNG, JPG. Máximo 5MB por archivo.</p>
          <p v-if="errorArchivo" id="adjuntos-error" class="form__error" role="alert">{{ errorArchivo }}</p>

          <ul v-if="archivosSeleccionados.length > 0" class="archivos-preview">
            <li v-for="(archivo, index) in archivosSeleccionados" :key="index" class="archivos-preview__item">
              <span>📎 {{ archivo.name }} ({{ (archivo.size / 1024).toFixed(1) }} KB)</span>
              <button type="button" class="btn-link" @click="quitarArchivo(index)">Quitar</button>
            </li>
          </ul>
        </div>

        <div class="form__actions">
          <button type="button" class="btn btn--ghost" :disabled="enviando" @click="router.push({ name: 'feed' })">
            Cancelar
          </button>
          <button type="submit" class="btn btn--primary" :disabled="enviando || !formularioValido">
            <span v-if="enviando" class="spinner-inline" aria-hidden="true"></span>
            {{ enviando ? 'Publicando…' : 'Publicar aviso' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.publicar-page { min-height: 100vh; background: #f0f4f8; font-family: 'Inter', system-ui, sans-serif; }
.publicar { max-width: 760px; margin: 0 auto; padding: 2rem 1.5rem 4rem; }
.publicar__header { margin-bottom: 2rem; }
.publicar__title { font-size: 1.5rem; font-weight: 700; color: #1a3a5c; margin: 0 0 0.4rem; }
.publicar__subtitle { color: #64748b; margin: 0; font-size: 0.9rem; }

.form { display: flex; flex-direction: column; gap: 1.5rem; background: #fff; padding: 2rem; border-radius: 12px; box-shadow: 0 1px 6px rgba(0, 0, 0, 0.08); }
.form__row { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; }
.form__row--condicional { background: #fff7ed; padding: 1rem; border-radius: 8px; border: 1px solid #fed7aa; }
.form__field { display: flex; flex-direction: column; gap: 0.4rem; }
.form__field--checkbox { flex-direction: row; align-items: center; gap: 0.6rem; }
.form__label { font-size: 0.9rem; font-weight: 600; color: #1e293b; }
.form__label--checkbox { font-weight: 400; cursor: pointer; }
.form__label span[aria-hidden] { color: #dc2626; }
.form__hint-inline { font-weight: 400; font-size: 0.78rem; color: #94a3b8; }

.form__input, .form__select, .form__textarea {
  padding: 0.65rem 0.85rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.95rem;
  font-family: inherit; background: #fff; color: #1e293b;
}
.form__input:focus, .form__select:focus, .form__textarea:focus {
  outline: none; border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}
.form__input[aria-invalid='true'], .form__select[aria-invalid='true'], .form__textarea[aria-invalid='true'] { border-color: #dc2626; }
.form__textarea { resize: vertical; min-height: 150px; }
.form__checkbox { width: 1.1rem; height: 1.1rem; accent-color: #2563eb; cursor: pointer; }
.form__file-input { font-size: 0.9rem; padding: 0.5rem 0; }
.form__hint { font-size: 0.8rem; color: #94a3b8; margin: 0; }
.form__error { font-size: 0.82rem; color: #dc2626; margin: 0; }

.semestre-grid { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.semestre-chip {
  padding: 0.4rem 0.85rem; border-radius: 999px; border: 1px solid #cbd5e1; background: #fff;
  font-size: 0.85rem; cursor: pointer; color: #374151; transition: all 0.15s;
}
.semestre-chip--activo { background: #2563eb; border-color: #2563eb; color: #fff; }

.archivos-preview { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.4rem; }
.archivos-preview__item {
  display: flex; align-items: center; justify-content: space-between; background: #f1f5f9;
  border-radius: 6px; padding: 0.5rem 0.85rem; font-size: 0.85rem; color: #374151;
}
.btn-link { background: none; border: none; color: #dc2626; font-size: 0.8rem; cursor: pointer; text-decoration: underline; padding: 0; }

.form__actions { display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem; border-top: 1px solid #f1f5f9; padding-top: 1.5rem; }
.btn { padding: 0.65rem 1.4rem; border-radius: 8px; font-size: 0.9rem; font-weight: 600; cursor: pointer; border: none; display: inline-flex; align-items: center; gap: 0.5rem; }
.btn--primary { background: #2563eb; color: #fff; }
.btn--primary:hover:not(:disabled) { background: #1d4ed8; }
.btn--primary:disabled { opacity: 0.6; cursor: not-allowed; }
.btn--ghost { background: transparent; color: #64748b; border: 1px solid #e2e8f0; }
.btn--ghost:hover:not(:disabled) { background: #f1f5f9; }

.alert { padding: 0.75rem 1rem; border-radius: 8px; font-size: 0.9rem; margin: 0; }
.alert--error { background: #fee2e2; color: #991b1b; }
.alert--success { background: #dcfce7; color: #166534; }

.spinner-inline {
  width: 14px; height: 14px; border: 2px solid rgba(255, 255, 255, 0.5); border-top-color: #fff;
  border-radius: 50%; display: inline-block; animation: spin 0.7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 640px) {
  .form__row { grid-template-columns: 1fr; }
  .publicar { padding: 1.5rem 1rem 3rem; }
  .form { padding: 1.5rem; }
}
</style>
