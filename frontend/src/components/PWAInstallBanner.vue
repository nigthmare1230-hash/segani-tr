<script setup lang="ts">
import { usePWA } from '../composables/usePWA'

const { puedeInstalar, hayActualizacion, instalar, recargarParaActualizar } = usePWA()

const emit = defineEmits<{ cerrar: [] }>()
</script>

<template>
  <!-- Banner de instalación: aparece cuando el navegador lanza beforeinstallprompt -->
  <Transition name="banner">
    <div v-if="puedeInstalar" class="pwa-banner" role="status" aria-live="polite">
      <div class="pwa-banner__icono" aria-hidden="true">📱</div>
      <div class="pwa-banner__texto">
        <p class="pwa-banner__titulo">Instalar SEGANI-TR</p>
        <p class="pwa-banner__desc">Agrega la app a tu pantalla de inicio para acceso rápido y uso sin conexión.</p>
      </div>
      <div class="pwa-banner__acciones">
        <button class="pwa-banner__btn pwa-banner__btn--instalar" type="button" @click="instalar">
          Instalar
        </button>
        <button class="pwa-banner__btn pwa-banner__btn--cerrar" type="button" aria-label="Cerrar" @click="emit('cerrar')">
          ✕
        </button>
      </div>
    </div>
  </Transition>

  <!-- Banner de actualización disponible -->
  <Transition name="banner">
    <div v-if="hayActualizacion" class="pwa-banner pwa-banner--update" role="status" aria-live="polite">
      <div class="pwa-banner__icono" aria-hidden="true">🔄</div>
      <div class="pwa-banner__texto">
        <p class="pwa-banner__titulo">Actualización disponible</p>
        <p class="pwa-banner__desc">Hay una nueva versión de la app lista para instalar.</p>
      </div>
      <div class="pwa-banner__acciones">
        <button class="pwa-banner__btn pwa-banner__btn--instalar" type="button" @click="recargarParaActualizar">
          Actualizar
        </button>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.pwa-banner {
  position: fixed;
  bottom: 1rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 200;
  display: flex;
  align-items: center;
  gap: .85rem;
  background: #1a3a5c;
  color: #fff;
  padding: 1rem 1.25rem;
  border-radius: 14px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  max-width: 420px;
  width: calc(100vw - 2rem);
  font-family: 'Inter', system-ui, sans-serif;
}

.pwa-banner--update {
  background: #0f4c2a;
}

.pwa-banner__icono {
  font-size: 1.6rem;
  flex-shrink: 0;
}

.pwa-banner__texto {
  flex: 1;
  min-width: 0;
}

.pwa-banner__titulo {
  font-size: .9rem;
  font-weight: 700;
  margin: 0 0 .2rem;
}

.pwa-banner__desc {
  font-size: .75rem;
  opacity: .85;
  margin: 0;
  line-height: 1.4;
}

.pwa-banner__acciones {
  display: flex;
  align-items: center;
  gap: .4rem;
  flex-shrink: 0;
}

.pwa-banner__btn {
  border: none;
  border-radius: 8px;
  padding: .45rem .85rem;
  font-size: .82rem;
  font-weight: 600;
  cursor: pointer;
  transition: opacity .15s;
}

.pwa-banner__btn--instalar {
  background: #2563eb;
  color: #fff;
}
.pwa-banner__btn--instalar:hover { opacity: .9; }

.pwa-banner__btn--cerrar {
  background: rgba(255, 255, 255, .15);
  color: #fff;
  padding: .45rem .6rem;
}
.pwa-banner__btn--cerrar:hover { background: rgba(255, 255, 255, .25); }

/* Transición slide-up desde abajo */
.banner-enter-active,
.banner-leave-active {
  transition: all .3s cubic-bezier(.34, 1.56, .64, 1);
}
.banner-enter-from,
.banner-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(80px);
}
</style>
