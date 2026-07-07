<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const correoInstitucional = ref('')
const password = ref('')
const cargando = ref(false)
const error = ref<string | null>(null)

async function handleSubmit(): Promise<void> {
  error.value = null
  cargando.value = true

  try {
    await authStore.login(correoInstitucional.value.trim(), password.value)
    router.push({ name: 'feed' })
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Error de conexión con el servidor.'
  } finally {
    cargando.value = false
  }
}
</script>

<template>
  <div class="login">
    <form class="login__card" novalidate @submit.prevent="handleSubmit">
      <h1 class="login__title">SEGANI-TR</h1>
      <p class="login__subtitle">Avisos institucionales en tiempo real — UATF</p>

      <p v-if="error" class="alert alert--error" role="alert">{{ error }}</p>

      <div class="login__field">
        <label for="correoInstitucional" class="login__label">Correo institucional</label>
        <input
          id="correoInstitucional"
          v-model="correoInstitucional"
          name="correoInstitucional"
          type="email"
          class="login__input"
          autocomplete="username"
          placeholder="usuario@uatf.edu.bo"
          required
        />
      </div>

      <div class="login__field">
        <label for="password" class="login__label">Contraseña</label>
        <input
          id="password"
          v-model="password"
          name="password"
          type="password"
          class="login__input"
          autocomplete="current-password"
          required
        />
      </div>

      <button type="submit" class="btn btn--primary" :disabled="cargando">
        {{ cargando ? 'Ingresando…' : 'Ingresar' }}
      </button>
    </form>
  </div>
</template>

<style scoped>
.login {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #1a3a5c;
  font-family: 'Inter', system-ui, sans-serif;
  padding: 1rem;
}
.login__card {
  background: #fff;
  border-radius: 12px;
  padding: 2.5rem;
  width: 100%;
  max-width: 380px;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
}
.login__title { font-size: 1.5rem; font-weight: 800; color: #1a3a5c; margin: 0; text-align: center; }
.login__subtitle { font-size: 0.85rem; color: #64748b; margin: -0.75rem 0 0.5rem; text-align: center; }
.login__field { display: flex; flex-direction: column; gap: 0.35rem; }
.login__label { font-size: 0.85rem; font-weight: 600; color: #1e293b; }
.login__input { padding: 0.65rem 0.85rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.95rem; }
.login__input:focus { outline: none; border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15); }
.btn--primary { background: #2563eb; color: #fff; border: none; padding: 0.7rem 1rem; border-radius: 8px; font-weight: 600; cursor: pointer; }
.btn--primary:hover:not(:disabled) { background: #1d4ed8; }
.btn--primary:disabled { opacity: 0.6; cursor: not-allowed; }
.alert { padding: 0.6rem 0.85rem; border-radius: 6px; font-size: 0.85rem; margin: 0; }
.alert--error { background: #fee2e2; color: #991b1b; }
</style>
