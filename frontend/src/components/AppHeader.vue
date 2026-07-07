<script setup lang="ts">
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const menuAbierto = ref(false)

function navegar(name: string) {
  router.push({ name })
  menuAbierto.value = false
}

function handleLogout() {
  authStore.logout()
  router.push({ name: 'login' })
  menuAbierto.value = false
}

function estaActivo(name: string): boolean {
  return route.name === name
}
</script>

<template>
  <header class="header">
    <div class="header__inner">
      <!-- Marca -->
      <div class="header__brand">
        <div class="header__logo" aria-hidden="true">UATF</div>
        <div>
          <p class="header__title">SEGANI-TR</p>
          <p class="header__subtitle">{{ authStore.userRol }}</p>
        </div>
      </div>

      <!-- Nav desktop -->
      <nav class="header__nav header__nav--desktop" aria-label="Navegación principal">
        <button
          class="nav-link"
          :class="{ 'nav-link--activo': estaActivo('feed') }"
          type="button"
          @click="navegar('feed')"
        >Avisos</button>

        <button
          class="nav-link"
          :class="{ 'nav-link--activo': estaActivo('calendario') }"
          type="button"
          @click="navegar('calendario')"
        >Calendario</button>

        <button
          v-if="authStore.esEmisor"
          class="nav-link"
          :class="{ 'nav-link--activo': estaActivo('publicar-aviso') }"
          type="button"
          @click="navegar('publicar-aviso')"
        >Publicar</button>

        <button
          v-if="authStore.isDirector"
          class="nav-link"
          :class="{ 'nav-link--activo': estaActivo('auditoria') }"
          type="button"
          @click="navegar('auditoria')"
        >Auditoría</button>

        <button
          v-if="authStore.isDirector"
          class="nav-link"
          :class="{ 'nav-link--activo': estaActivo('importacion') }"
          type="button"
          @click="navegar('importacion')"
        >Importar Excel</button>

        <button
          class="nav-link"
          :class="{ 'nav-link--activo': estaActivo('perfil') }"
          type="button"
          @click="navegar('perfil')"
        >Mi perfil</button>
      </nav>

      <!-- Acciones desktop -->
      <div class="header__actions header__actions--desktop">
        <span class="header__username">{{ authStore.userName }}</span>
        <button class="btn-logout" type="button" @click="handleLogout">Salir</button>
      </div>

      <!-- Botón hamburguesa mobile -->
      <button
        class="header__hamburger"
        type="button"
        :aria-expanded="menuAbierto"
        aria-controls="mobile-menu"
        aria-label="Abrir menú"
        @click="menuAbierto = !menuAbierto"
      >
        <span class="hamburger-icon" :class="{ 'hamburger-icon--abierto': menuAbierto }">
          <span></span><span></span><span></span>
        </span>
      </button>
    </div>

    <!-- Menú mobile desplegable -->
    <Transition name="menu">
      <nav
        v-if="menuAbierto"
        id="mobile-menu"
        class="header__nav--mobile"
        aria-label="Menú de navegación"
      >
        <div class="mobile-user">
          <span class="mobile-user__name">{{ authStore.userName }}</span>
          <span class="mobile-user__rol">{{ authStore.userRol }}</span>
        </div>

        <button class="mobile-link" :class="{ 'mobile-link--activo': estaActivo('feed') }" type="button" @click="navegar('feed')">
          📋 Avisos
        </button>
        <button class="mobile-link" :class="{ 'mobile-link--activo': estaActivo('calendario') }" type="button" @click="navegar('calendario')">
          📅 Calendario
        </button>
        <button v-if="authStore.esEmisor" class="mobile-link" :class="{ 'mobile-link--activo': estaActivo('publicar-aviso') }" type="button" @click="navegar('publicar-aviso')">
          ✏️ Publicar aviso
        </button>
        <button v-if="authStore.isDirector" class="mobile-link" :class="{ 'mobile-link--activo': estaActivo('auditoria') }" type="button" @click="navegar('auditoria')">
          🔍 Auditoría
        </button>
        <button v-if="authStore.isDirector" class="mobile-link" :class="{ 'mobile-link--activo': estaActivo('importacion') }" type="button" @click="navegar('importacion')">
          📊 Importar Excel
        </button>
        <button class="mobile-link" :class="{ 'mobile-link--activo': estaActivo('perfil') }" type="button" @click="navegar('perfil')">
          👤 Mi perfil
        </button>
        <button class="mobile-link mobile-link--logout" type="button" @click="handleLogout">
          🚪 Cerrar sesión
        </button>
      </nav>
    </Transition>
  </header>
</template>

<style scoped>
.header {
  background: #1a3a5c;
  color: #fff;
  font-family: 'Inter', system-ui, sans-serif;
  position: sticky;
  top: 0;
  z-index: 50;
  box-shadow: 0 2px 8px rgba(0,0,0,0.2);
}

.header__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 1rem;
  gap: 0.75rem;
}

/* Marca */
.header__brand {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-shrink: 0;
}
.header__logo {
  width: 38px;
  height: 38px;
  background: #2563eb;
  border-radius: 7px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.6rem;
  font-weight: 800;
  letter-spacing: 0.03em;
  flex-shrink: 0;
}
.header__title { font-size: 1rem; font-weight: 700; margin: 0; }
.header__subtitle { font-size: 0.68rem; opacity: 0.7; margin: 0; }

/* Nav desktop */
.header__nav--desktop {
  display: none;
  align-items: center;
  gap: 0.25rem;
}
@media (min-width: 768px) {
  .header__nav--desktop { display: flex; }
}

.nav-link {
  background: transparent;
  border: none;
  color: #cbd5e1;
  font-size: 0.83rem;
  font-weight: 500;
  cursor: pointer;
  padding: 0.4rem 0.7rem;
  border-radius: 6px;
  transition: background 0.15s, color 0.15s;
  white-space: nowrap;
}
.nav-link:hover { background: rgba(255,255,255,0.1); color: #fff; }
.nav-link--activo { background: rgba(255,255,255,0.15); color: #fff; }

/* Acciones desktop */
.header__actions--desktop {
  display: none;
  align-items: center;
  gap: 0.6rem;
  flex-shrink: 0;
}
@media (min-width: 768px) {
  .header__actions--desktop { display: flex; }
}
.header__username { font-size: 0.8rem; opacity: 0.85; white-space: nowrap; }
.btn-logout {
  background: transparent;
  border: 1px solid rgba(255,255,255,0.4);
  color: #fff;
  padding: 0.35rem 0.8rem;
  border-radius: 6px;
  font-size: 0.78rem;
  cursor: pointer;
  white-space: nowrap;
}
.btn-logout:hover { background: rgba(255,255,255,0.1); }

/* Hamburguesa */
.header__hamburger {
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 0.4rem;
  border-radius: 6px;
}
.header__hamburger:hover { background: rgba(255,255,255,0.1); }
@media (min-width: 768px) {
  .header__hamburger { display: none; }
}

.hamburger-icon {
  display: flex;
  flex-direction: column;
  gap: 5px;
  width: 22px;
}
.hamburger-icon span {
  display: block;
  height: 2px;
  background: #fff;
  border-radius: 2px;
  transition: all 0.25s ease;
  transform-origin: center;
}
.hamburger-icon--abierto span:nth-child(1) { transform: translateY(7px) rotate(45deg); }
.hamburger-icon--abierto span:nth-child(2) { opacity: 0; }
.hamburger-icon--abierto span:nth-child(3) { transform: translateY(-7px) rotate(-45deg); }

/* Nav mobile */
.header__nav--mobile {
  background: #152f4d;
  padding: 0.5rem 0 1rem;
  border-top: 1px solid rgba(255,255,255,0.1);
}

.mobile-user {
  display: flex;
  flex-direction: column;
  padding: 0.75rem 1.25rem 0.5rem;
  border-bottom: 1px solid rgba(255,255,255,0.1);
  margin-bottom: 0.4rem;
}
.mobile-user__name { font-size: 0.9rem; font-weight: 600; color: #fff; }
.mobile-user__rol { font-size: 0.72rem; color: #94a3b8; }

.mobile-link {
  display: block;
  width: 100%;
  text-align: left;
  background: transparent;
  border: none;
  color: #cbd5e1;
  font-size: 0.9rem;
  padding: 0.75rem 1.25rem;
  cursor: pointer;
  transition: background 0.12s, color 0.12s;
}
.mobile-link:hover { background: rgba(255,255,255,0.07); color: #fff; }
.mobile-link--activo { color: #fff; background: rgba(255,255,255,0.1); }
.mobile-link--logout { color: #fca5a5; margin-top: 0.4rem; border-top: 1px solid rgba(255,255,255,0.08); }

/* Transición menú */
.menu-enter-active, .menu-leave-active { transition: max-height 0.25s ease, opacity 0.2s ease; max-height: 500px; overflow: hidden; }
.menu-enter-from, .menu-leave-to { max-height: 0; opacity: 0; }
</style>
