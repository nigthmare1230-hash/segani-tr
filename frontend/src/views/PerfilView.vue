<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import AppHeader from '../components/AppHeader.vue'
import { usePWA } from '../composables/usePWA'
import type { Semestre } from '../types/domain.types'

const authStore = useAuthStore()
const router = useRouter()
const { puedeInstalar, yaInstalada, instalar } = usePWA()

// ── Semestre activo ──────────────────────────────────────────────
const semestresDisponibles = ref<Semestre[]>([])
const semestreSeleccionado = ref<number | null>(authStore.idSemestreActivo)
const guardandoSemestre    = ref(false)
const exitoSemestre        = ref<string | null>(null)

async function cargarSemestres(): Promise<void> {
  try {
    const res = await fetch('/api/semestres', { headers: authStore.authHeaders })
    if (res.ok) {
      const todos: Semestre[] = await res.json()
      // Excluir GLOBAL del selector — el filtro GLOBAL ya se aplica automáticamente
      semestresDisponibles.value = todos.filter(s => s.nombreSemestre !== 'GLOBAL')
    }
  } catch { /* silencioso */ }
}

async function guardarSemestre(): Promise<void> {
  guardandoSemestre.value = true
  exitoSemestre.value = null
  try {
    const res = await fetch('/api/usuarios/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...authStore.authHeaders },
      body: JSON.stringify({ idSemestreActivo: semestreSeleccionado.value }),
    })
    if (res.ok) {
      authStore.actualizarSemestreLocal(semestreSeleccionado.value)
      exitoSemestre.value = semestreSeleccionado.value
        ? `Tu feed ahora muestra los avisos del ${semestresDisponibles.value.find(s => s.idSemestre === semestreSeleccionado.value)?.nombreSemestre}° semestre + Globales.`
        : 'Filtro de semestre quitado. Ahora ves todos los avisos.'
    }
  } catch { /* silencioso */ } finally {
    guardandoSemestre.value = false
  }
}

onMounted(cargarSemestres)

// ── Formulario de datos personales ───────────────────────────────
const nombreCompleto = ref(authStore.userName ?? '')
const guardandoPerfil = ref(false)
const errorPerfil = ref<string | null>(null)
const exitoPerfil = ref<string | null>(null)

async function guardarPerfil(): Promise<void> {
  errorPerfil.value = null
  exitoPerfil.value = null

  if (!nombreCompleto.value.trim()) {
    errorPerfil.value = 'El nombre no puede estar vacío.'
    return
  }

  guardandoPerfil.value = true
  try {
    const res = await fetch('/api/usuarios/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...authStore.authHeaders },
      body: JSON.stringify({ nombreCompleto: nombreCompleto.value.trim() }),
    })

    if (!res.ok) {
      if (res.status === 401) {
        authStore.logout()
        router.push({ name: 'login' })
        return
      }
      const err = await res.json().catch(() => ({}))
      throw new Error(err.message ?? `Error ${res.status} al actualizar el perfil.`)
    }

    const data = await res.json()
    authStore.actualizarNombreLocal(data.nombreCompleto)
    exitoPerfil.value = 'Datos actualizados correctamente.'
  } catch (err) {
    errorPerfil.value = err instanceof Error ? err.message : 'Error de conexión con el servidor.'
  } finally {
    guardandoPerfil.value = false
  }
}

// ── Formulario de cambio de contraseña ───────────────────────────
const passwordForm = reactive({
  contraseniaActual: '',
  contraseniaNueva: '',
  confirmarContrasenia: '',
})
const guardandoPassword = ref(false)
const errorPassword = ref<string | null>(null)
const exitoPassword = ref<string | null>(null)

async function cambiarContrasenia(): Promise<void> {
  errorPassword.value = null
  exitoPassword.value = null

  if (passwordForm.contraseniaNueva.length < 6) {
    errorPassword.value = 'La nueva contraseña debe tener al menos 6 caracteres.'
    return
  }
  if (passwordForm.contraseniaNueva !== passwordForm.confirmarContrasenia) {
    errorPassword.value = 'Las contraseñas no coinciden.'
    return
  }

  guardandoPassword.value = true
  try {
    const res = await fetch('/api/usuarios/me/password', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...authStore.authHeaders },
      body: JSON.stringify({
        contraseniaActual: passwordForm.contraseniaActual,
        contraseniaNueva: passwordForm.contraseniaNueva,
      }),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.message ?? `Error ${res.status} al cambiar la contraseña.`)
    }

    exitoPassword.value = 'Contraseña actualizada correctamente.'
    passwordForm.contraseniaActual = ''
    passwordForm.contraseniaNueva = ''
    passwordForm.confirmarContrasenia = ''
  } catch (err) {
    errorPassword.value = err instanceof Error ? err.message : 'Error de conexión con el servidor.'
  } finally {
    guardandoPassword.value = false
  }
}
</script>

<template>
  <div class="perfil-page">
    <AppHeader />

    <main class="perfil">
      <header class="perfil__header">
        <h1 class="perfil__title">Mi perfil</h1>
        <p class="perfil__subtitle">{{ authStore.userEmail }} — {{ authStore.userRol }}</p>
      </header>

      <!-- ── Semestre activo (solo Estudiante y Docente) ──────── -->
      <section v-if="!authStore.esEmisor" class="form">
        <h2 class="form__seccion-titulo">🎓 Mi semestre</h2>
        <p class="form__hint" style="font-size:.88rem; color:#475569;">
          Configura tu semestre actual para que el feed muestre automáticamente
          solo los avisos dirigidos a ti más los avisos Globales.
        </p>

        <div class="semestre-selector">
          <button
            class="semestre-chip"
            :class="{ 'semestre-chip--activo': semestreSeleccionado === null }"
            type="button"
            @click="semestreSeleccionado = null"
          >
            Todos los avisos
          </button>
          <button
            v-for="s in semestresDisponibles"
            :key="s.idSemestre"
            class="semestre-chip"
            :class="{ 'semestre-chip--activo': semestreSeleccionado === s.idSemestre }"
            type="button"
            @click="semestreSeleccionado = s.idSemestre"
          >
            {{ s.nombreSemestre }}°
          </button>
        </div>

        <p v-if="exitoSemestre" class="alert alert--success" role="status">{{ exitoSemestre }}</p>

        <div class="form__actions">
          <button
            class="btn btn--primary"
            type="button"
            :disabled="guardandoSemestre"
            @click="guardarSemestre"
          >
            {{ guardandoSemestre ? 'Guardando…' : 'Guardar preferencia' }}
          </button>
        </div>
      </section>

      <!-- ── Instalación de la app (PWA) ───────────────────────── -->
      <section class="form pwa-card">
        <h2 class="form__seccion-titulo">📱 App móvil</h2>

        <div v-if="yaInstalada" class="pwa-estado pwa-estado--instalada">
          <span class="pwa-estado__icono">✅</span>
          <div>
            <p class="pwa-estado__titulo">App instalada</p>
            <p class="pwa-estado__desc">SEGANI-TR está instalada en tu dispositivo y disponible desde tu pantalla de inicio.</p>
          </div>
        </div>

        <div v-else-if="puedeInstalar" class="pwa-estado pwa-estado--disponible">
          <span class="pwa-estado__icono">📲</span>
          <div class="pwa-estado__info">
            <p class="pwa-estado__titulo">Instala la app en tu celular</p>
            <p class="pwa-estado__desc">
              Agrega SEGANI-TR a tu pantalla de inicio para acceso rápido, uso sin conexión
              y una experiencia de app nativa.
            </p>
          </div>
          <button class="btn btn--primary btn--pwa" type="button" @click="instalar">
            📱 Instalar app
          </button>
        </div>

        <div v-else class="pwa-estado pwa-estado--info">
          <span class="pwa-estado__icono">ℹ️</span>
          <div>
            <p class="pwa-estado__titulo">Cómo instalar la app</p>
            <p class="pwa-estado__desc">
              <strong>Android (Chrome):</strong> toca el menú ⋮ → "Agregar a pantalla de inicio".<br>
              <strong>iPhone (Safari):</strong> toca el botón compartir □↑ → "Añadir a pantalla de inicio".
            </p>
          </div>
        </div>
      </section>

      <!-- ── Datos personales ─────────────────────────────────── -->
      <form class="form" novalidate @submit.prevent="guardarPerfil">
        <h2 class="form__seccion-titulo">Datos personales</h2>

        <p v-if="errorPerfil" class="alert alert--error" role="alert">{{ errorPerfil }}</p>
        <p v-if="exitoPerfil" class="alert alert--success" role="status">{{ exitoPerfil }}</p>

        <div class="form__field">
          <label for="nombreCompleto" class="form__label">Nombre completo</label>
          <input
            id="nombreCompleto"
            v-model="nombreCompleto"
            name="nombreCompleto"
            type="text"
            class="form__input"
            maxlength="150"
          />
        </div>

        <div class="form__field">
          <label for="correo" class="form__label">Correo institucional</label>
          <input id="correo" type="email" class="form__input" :value="authStore.userEmail" disabled />
          <p class="form__hint">El correo institucional no puede modificarse desde aquí.</p>
        </div>

        <div class="form__actions">
          <button type="submit" class="btn btn--primary" :disabled="guardandoPerfil">
            {{ guardandoPerfil ? 'Guardando…' : 'Guardar cambios' }}
          </button>
        </div>
      </form>

      <!-- ── Cambio de contraseña ─────────────────────────────── -->
      <form class="form" novalidate @submit.prevent="cambiarContrasenia">
        <h2 class="form__seccion-titulo">Cambiar contraseña</h2>

        <p v-if="errorPassword" class="alert alert--error" role="alert">{{ errorPassword }}</p>
        <p v-if="exitoPassword" class="alert alert--success" role="status">{{ exitoPassword }}</p>

        <div class="form__field">
          <label for="contraseniaActual" class="form__label">Contraseña actual</label>
          <input
            id="contraseniaActual"
            v-model="passwordForm.contraseniaActual"
            name="contraseniaActual"
            type="password"
            class="form__input"
            autocomplete="current-password"
          />
        </div>

        <div class="form__row">
          <div class="form__field">
            <label for="contraseniaNueva" class="form__label">Nueva contraseña</label>
            <input
              id="contraseniaNueva"
              v-model="passwordForm.contraseniaNueva"
              name="contraseniaNueva"
              type="password"
              class="form__input"
              autocomplete="new-password"
              minlength="6"
            />
          </div>
          <div class="form__field">
            <label for="confirmarContrasenia" class="form__label">Confirmar nueva contraseña</label>
            <input
              id="confirmarContrasenia"
              v-model="passwordForm.confirmarContrasenia"
              name="confirmarContrasenia"
              type="password"
              class="form__input"
              autocomplete="new-password"
              minlength="6"
            />
          </div>
        </div>

        <div class="form__actions">
          <button type="submit" class="btn btn--primary" :disabled="guardandoPassword">
            {{ guardandoPassword ? 'Actualizando…' : 'Cambiar contraseña' }}
          </button>
        </div>
      </form>
    </main>
  </div>
</template>

<style scoped>
.perfil-page { min-height: 100vh; background: #f0f4f8; font-family: 'Inter', system-ui, sans-serif; }
.perfil { max-width: 600px; margin: 0 auto; padding: 2rem 1.5rem 4rem; display: flex; flex-direction: column; gap: 1.5rem; }
.perfil__header { margin-bottom: 0.5rem; }
.perfil__title { font-size: 1.5rem; font-weight: 700; color: #1a3a5c; margin: 0 0 0.3rem; }
.perfil__subtitle { color: #64748b; margin: 0; font-size: 0.9rem; }

.form { display: flex; flex-direction: column; gap: 1.25rem; background: #fff; padding: 1.75rem; border-radius: 12px; box-shadow: 0 1px 6px rgba(0, 0, 0, 0.08); }
.form__seccion-titulo { font-size: 1.05rem; font-weight: 700; color: #1e293b; margin: 0; }
.form__row { display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; }
.form__field { display: flex; flex-direction: column; gap: 0.4rem; }
.form__label { font-size: 0.88rem; font-weight: 600; color: #1e293b; }
.form__input { padding: 0.6rem 0.8rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.92rem; }
.form__input:focus { outline: none; border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15); }
.form__input:disabled { background: #f1f5f9; color: #94a3b8; cursor: not-allowed; }
.form__hint { font-size: 0.78rem; color: #94a3b8; margin: 0; }
.form__actions { display: flex; justify-content: flex-end; margin-top: 0.25rem; }

.btn { padding: 0.6rem 1.3rem; border-radius: 8px; font-size: 0.88rem; font-weight: 600; cursor: pointer; border: none; }
.btn--primary { background: #2563eb; color: #fff; }
.btn--primary:hover:not(:disabled) { background: #1d4ed8; }
.btn--primary:disabled { opacity: 0.6; cursor: not-allowed; }

.alert { padding: 0.65rem 0.9rem; border-radius: 8px; font-size: 0.85rem; margin: 0; }
.alert--error { background: #fee2e2; color: #991b1b; }
.alert--success { background: #dcfce7; color: #166534; }

@media (max-width: 600px) {
  .form__row { grid-template-columns: 1fr; }
}

/* ── Selector de semestre ───────────────────────────────────────── */
.semestre-selector {
  display: flex;
  flex-wrap: wrap;
  gap: .5rem;
}

.semestre-chip {
  padding: .4rem .85rem;
  border-radius: 999px;
  border: 1px solid #cbd5e1;
  background: #fff;
  font-size: .85rem;
  cursor: pointer;
  color: #374151;
  transition: all .15s;
}
.semestre-chip--activo {
  background: #2563eb;
  border-color: #2563eb;
  color: #fff;
  font-weight: 600;
}
.semestre-chip:hover:not(.semestre-chip--activo) {
  background: #f1f5f9;
}

/* ── Sección PWA ────────────────────────────────────────────────── */
.pwa-card { gap: 1rem; }

.pwa-estado {
  display: flex;
  align-items: flex-start;
  gap: .85rem;
  padding: .85rem 1rem;
  border-radius: 10px;
  flex-wrap: wrap;
}

.pwa-estado--instalada  { background: #f0fdf4; border: 1px solid #bbf7d0; }
.pwa-estado--disponible { background: #eff6ff; border: 1px solid #bfdbfe; flex-direction: column; align-items: stretch; }
.pwa-estado--info       { background: #f8fafc; border: 1px solid #e2e8f0; }

.pwa-estado__icono { font-size: 1.5rem; flex-shrink: 0; }

.pwa-estado__info { display: flex; align-items: flex-start; gap: .85rem; }

.pwa-estado__titulo {
  font-size: .9rem;
  font-weight: 700;
  color: #1e293b;
  margin: 0 0 .25rem;
}

.pwa-estado__desc {
  font-size: .82rem;
  color: #475569;
  margin: 0;
  line-height: 1.6;
}

.btn--pwa {
  margin-top: .5rem;
  align-self: flex-start;
  display: flex;
  align-items: center;
  gap: .4rem;
}
</style>
