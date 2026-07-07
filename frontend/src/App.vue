<script setup lang="ts">
import { ref } from 'vue'
import PWAInstallBanner from './components/PWAInstallBanner.vue'

const bannerVisible = ref(true)
</script>

<template>
  <router-view />
  <!-- Banner de instalación PWA — visible en toda la app -->
  <PWAInstallBanner v-if="bannerVisible" @cerrar="bannerVisible = false" />
</template>
