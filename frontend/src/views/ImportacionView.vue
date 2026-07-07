<script setup lang="ts">
import { ref } from 'vue'
import { useAuthStore } from '../stores/auth'
import AppHeader from '../components/AppHeader.vue'

const authStore = useAuthStore()

interface ResultadoImportacion {
  creados: number
  omitidos: number
  errores: string[]
}

// ── Semestres ────────────────────────────────────────────────────
const archivoSemestres      = ref<File | null>(null)
const cargandoSemestres     = ref(false)
const resultadoSemestres    = ref<ResultadoImportacion | null>(null)
const errorSemestres        = ref<string | null>(null)
const inputSemestresRef     = ref<HTMLInputElement | null>(null)

// ── Usuarios ─────────────────────────────────────────────────────
const archivoUsuarios       = ref<File | null>(null)
const cargandoUsuarios      = ref(false)
const resultadoUsuarios     = ref<ResultadoImportacion | null>(null)
const errorUsuarios         = ref<string | null>(null)
const inputUsuariosRef      = ref<HTMLInputElement | null>(null)

const TIPOS_EXCEL = '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

// ── Handlers de archivo ──────────────────────────────────────────
function onArchivoSemestres(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0] ?? null
  archivoSemestres.value = f
  resultadoSemestres.value = null
  errorSemestres.value = null
}

function onArchivoUsuarios(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0] ?? null
  archivoUsuarios.value = f
  resultadoUsuarios.value = null
  errorUsuarios.value = null
}

// ── Importar semestres ───────────────────────────────────────────
async function importarSemestres() {
  if (!archivoSemestres.value) return
  cargandoSemestres.value = true
  errorSemestres.value = null
  resultadoSemestres.value = null

  const formData = new FormData()
  formData.append('archivo', archivoSemestres.value)

  try {
    const res = await fetch('/api/importacion/semestres', {
      method: 'POST',
      headers: { ...authStore.authHeaders },
      body: formData,
    })
    const data = await res.json()
    if (!res.ok) {
      throw new Error(data.message ?? `Error ${res.status}`)
    }
    resultadoSemestres.value = data
    archivoSemestres.value = null
    if (inputSemestresRef.value) inputSemestresRef.value.value = ''
  } catch (err) {
    errorSemestres.value = err instanceof Error ? err.message : 'Error al importar.'
  } finally {
    cargandoSemestres.value = false
  }
}

// ── Importar usuarios ────────────────────────────────────────────
async function importarUsuarios() {
  if (!archivoUsuarios.value) return
  cargandoUsuarios.value = true
  errorUsuarios.value = null
  resultadoUsuarios.value = null

  const formData = new FormData()
  formData.append('archivo', archivoUsuarios.value)

  try {
    const res = await fetch('/api/importacion/usuarios', {
      method: 'POST',
      headers: { ...authStore.authHeaders },
      body: formData,
    })
    const data = await res.json()
    if (!res.ok) {
      throw new Error(data.message ?? `Error ${res.status}`)
    }
    resultadoUsuarios.value = data
    archivoUsuarios.value = null
    if (inputUsuariosRef.value) inputUsuariosRef.value.value = ''
  } catch (err) {
    errorUsuarios.value = err instanceof Error ? err.message : 'Error al importar.'
  } finally {
    cargandoUsuarios.value = false
  }
}

// ── Descargar plantillas ─────────────────────────────────────────
function descargarPlantilla(tipo: 'semestres' | 'usuarios') {
  const link = document.createElement('a')
  link.href = `/api/importacion/plantilla/${tipo}`
  // El navegador agrega el token automáticamente por el proxy de Vite,
  // pero para descargas directas necesitamos el header. Usamos fetch + blob.
  fetch(`/api/importacion/plantilla/${tipo}`, {
    headers: authStore.authHeaders,
  })
    .then(res => res.blob())
    .then(blob => {
      const url = URL.createObjectURL(blob)
      link.href = url
      link.download = `plantilla_${tipo}.xlsx`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    })
    .catch(() => alert('Error al descargar la plantilla.'))
}
</script>

<template>
  <div class="importacion-page">
    <AppHeader />

    <main class="importacion-main">
      <header class="importacion-header">
        <h1 class="importacion-title">Importación desde Excel</h1>
        <p class="importacion-subtitle">
          Carga masiva de semestres y usuarios desde archivos Excel. Descarga la plantilla,
          complétala y súbela aquí.
        </p>
      </header>

      <div class="cards-grid">

        <!-- ── Panel: Semestres ─────────────────────────────────── -->
        <section class="panel">
          <div class="panel__header">
            <h2 class="panel__titulo">📅 Semestres</h2>
            <button class="btn-plantilla" type="button" @click="descargarPlantilla('semestres')">
              ⬇ Descargar plantilla
            </button>
          </div>

          <p class="panel__desc">
            Carga los semestres disponibles en el sistema (1°, 2°, ..., 9°, GLOBAL).
            Los semestres ya existentes se omiten automáticamente.
          </p>

          <div class="panel__formato">
            <p class="panel__formato-titulo">Formato de la columna:</p>
            <table class="tabla-formato">
              <thead><tr><th>Semestre</th></tr></thead>
              <tbody>
                <tr><td>1</td></tr>
                <tr><td>2</td></tr>
                <tr><td>GLOBAL</td></tr>
              </tbody>
            </table>
          </div>

          <div class="form__field">
            <label for="archivo-semestres" class="form__label">Seleccionar archivo Excel</label>
            <input
              id="archivo-semestres"
              ref="inputSemestresRef"
              name="archivo-semestres"
              type="file"
              class="form__file"
              :accept="TIPOS_EXCEL"
              aria-describedby="semestres-hint"
              @change="onArchivoSemestres"
            />
            <p id="semestres-hint" class="form__hint">Solo archivos .xlsx · Máximo 5MB</p>
          </div>

          <div v-if="archivoSemestres" class="archivo-preview">
            📎 {{ archivoSemestres.name }}
          </div>

          <p v-if="errorSemestres" class="alert alert--error" role="alert">{{ errorSemestres }}</p>

          <div v-if="resultadoSemestres" class="resultado" :class="resultadoSemestres.creados > 0 ? 'resultado--ok' : 'resultado--neutro'">
            <p>✅ <strong>{{ resultadoSemestres.creados }}</strong> semestres creados</p>
            <p v-if="resultadoSemestres.omitidos > 0">⏭ {{ resultadoSemestres.omitidos }} omitidos (ya existían)</p>
            <ul v-if="resultadoSemestres.errores.length > 0" class="resultado__errores">
              <li v-for="(err, i) in resultadoSemestres.errores" :key="i">⚠ {{ err }}</li>
            </ul>
          </div>

          <button
            class="btn btn--primary"
            type="button"
            :disabled="!archivoSemestres || cargandoSemestres"
            @click="importarSemestres"
          >
            <span v-if="cargandoSemestres" class="spinner-inline"></span>
            {{ cargandoSemestres ? 'Importando…' : 'Importar semestres' }}
          </button>
        </section>

        <!-- ── Panel: Usuarios ──────────────────────────────────── -->
        <section class="panel">
          <div class="panel__header">
            <h2 class="panel__titulo">👥 Usuarios</h2>
            <button class="btn-plantilla" type="button" @click="descargarPlantilla('usuarios')">
              ⬇ Descargar plantilla
            </button>
          </div>

          <p class="panel__desc">
            Carga masiva de estudiantes, docentes u otros usuarios. Los correos duplicados
            se omiten. La contraseña se hashea automáticamente.
          </p>

          <div class="panel__formato">
            <p class="panel__formato-titulo">Formato de las columnas:</p>
            <table class="tabla-formato">
              <thead>
                <tr>
                  <th>NombreCompleto</th>
                  <th>CorreoInstitucional</th>
                  <th>Contrasenia</th>
                  <th>Rol</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Juan Pérez</td>
                  <td>juan@uatf.edu.bo</td>
                  <td>Pass123</td>
                  <td>Estudiante</td>
                </tr>
              </tbody>
            </table>
            <p class="panel__roles">
              Roles válidos: <code>Director</code> · <code>Secretaria</code> · <code>Estudiante</code> · <code>Docente</code>
            </p>
          </div>

          <div class="form__field">
            <label for="archivo-usuarios" class="form__label">Seleccionar archivo Excel</label>
            <input
              id="archivo-usuarios"
              ref="inputUsuariosRef"
              name="archivo-usuarios"
              type="file"
              class="form__file"
              :accept="TIPOS_EXCEL"
              aria-describedby="usuarios-hint"
              @change="onArchivoUsuarios"
            />
            <p id="usuarios-hint" class="form__hint">Solo archivos .xlsx · Máximo 5MB</p>
          </div>

          <div v-if="archivoUsuarios" class="archivo-preview">
            📎 {{ archivoUsuarios.name }}
          </div>

          <p v-if="errorUsuarios" class="alert alert--error" role="alert">{{ errorUsuarios }}</p>

          <div v-if="resultadoUsuarios" class="resultado" :class="resultadoUsuarios.creados > 0 ? 'resultado--ok' : 'resultado--neutro'">
            <p>✅ <strong>{{ resultadoUsuarios.creados }}</strong> usuarios creados</p>
            <p v-if="resultadoUsuarios.omitidos > 0">⏭ {{ resultadoUsuarios.omitidos }} omitidos (correo ya registrado)</p>
            <ul v-if="resultadoUsuarios.errores.length > 0" class="resultado__errores">
              <li v-for="(err, i) in resultadoUsuarios.errores" :key="i">⚠ {{ err }}</li>
            </ul>
          </div>

          <button
            class="btn btn--primary"
            type="button"
            :disabled="!archivoUsuarios || cargandoUsuarios"
            @click="importarUsuarios"
          >
            <span v-if="cargandoUsuarios" class="spinner-inline"></span>
            {{ cargandoUsuarios ? 'Importando…' : 'Importar usuarios' }}
          </button>
        </section>

      </div>
    </main>
  </div>
</template>

<style scoped>
.importacion-page { min-height: 100vh; background: #f0f4f8; font-family: 'Inter', system-ui, sans-serif; }
.importacion-main { max-width: 1000px; margin: 0 auto; padding: 2rem 1.5rem 4rem; }
.importacion-header { margin-bottom: 2rem; }
.importacion-title { font-size: 1.5rem; font-weight: 700; color: #1a3a5c; margin: 0 0 .4rem; }
.importacion-subtitle { color: #64748b; font-size: .9rem; margin: 0; }

.cards-grid { display: grid; grid-template-columns: 1fr; gap: 1.5rem; }
@media (min-width: 768px) { .cards-grid { grid-template-columns: 1fr 1fr; } }

.panel {
  background: #fff;
  border-radius: 12px;
  padding: 1.75rem;
  box-shadow: 0 1px 6px rgba(0,0,0,.08);
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}

.panel__header { display: flex; align-items: center; justify-content: space-between; gap: .5rem; flex-wrap: wrap; }
.panel__titulo { font-size: 1.05rem; font-weight: 700; color: #1a3a5c; margin: 0; }
.panel__desc { font-size: .85rem; color: #64748b; margin: 0; line-height: 1.6; }

.btn-plantilla {
  background: none;
  border: 1px solid #2563eb;
  color: #2563eb;
  border-radius: 6px;
  padding: .35rem .75rem;
  font-size: .78rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background .15s;
}
.btn-plantilla:hover { background: #eff6ff; }

.panel__formato { background: #f8fafc; border-radius: 8px; padding: .85rem 1rem; }
.panel__formato-titulo { font-size: .78rem; font-weight: 600; color: #374151; margin: 0 0 .5rem; }
.panel__roles { font-size: .75rem; color: #64748b; margin: .5rem 0 0; }
.panel__roles code { background: #e2e8f0; padding: .1rem .35rem; border-radius: 4px; font-size: .72rem; }

.tabla-formato { width: 100%; border-collapse: collapse; font-size: .78rem; }
.tabla-formato th { background: #e2e8f0; padding: .3rem .5rem; text-align: left; font-weight: 600; color: #374151; }
.tabla-formato td { padding: .3rem .5rem; color: #475569; border-top: 1px solid #f1f5f9; }

.form__field { display: flex; flex-direction: column; gap: .35rem; }
.form__label { font-size: .85rem; font-weight: 600; color: #1e293b; }
.form__file { font-size: .85rem; }
.form__hint { font-size: .75rem; color: #94a3b8; margin: 0; }

.archivo-preview { font-size: .82rem; color: #374151; background: #f1f5f9; border-radius: 6px; padding: .4rem .75rem; }

.resultado { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: .85rem 1rem; font-size: .84rem; color: #15803d; }
.resultado--neutro { background: #f8fafc; border-color: #e2e8f0; color: #374151; }
.resultado p { margin: .2rem 0; }
.resultado__errores { margin: .5rem 0 0; padding-left: 1.2rem; color: #b45309; font-size: .78rem; }
.resultado__errores li { margin: .2rem 0; }

.alert { padding: .65rem .9rem; border-radius: 8px; font-size: .85rem; margin: 0; }
.alert--error { background: #fee2e2; color: #991b1b; }

.btn { padding: .65rem 1.3rem; border-radius: 8px; font-size: .9rem; font-weight: 600; cursor: pointer; border: none; display: inline-flex; align-items: center; gap: .5rem; margin-top: auto; }
.btn--primary { background: #2563eb; color: #fff; }
.btn--primary:hover:not(:disabled) { background: #1d4ed8; }
.btn--primary:disabled { opacity: .6; cursor: not-allowed; }

.spinner-inline { width: 14px; height: 14px; border: 2px solid rgba(255,255,255,.4); border-top-color: #fff; border-radius: 50%; display: inline-block; animation: spin .7s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
</style>
