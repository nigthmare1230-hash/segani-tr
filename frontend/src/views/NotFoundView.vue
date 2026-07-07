<script setup lang="ts">
import { useRouter } from 'vue-router'
const router = useRouter()
</script>

<template>
  <div class="not-found">
    <h1>404</h1>
    <p>La página que busca no existe.</p>
    <button type="button" class="btn" @click="router.push({ name: 'login' })">Volver al inicio</button>
  </div>
</template>

<style scoped>
.not-found {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  font-family: 'Inter', system-ui, sans-serif;
  color: #1e293b;
}
.not-found h1 { font-size: 3rem; margin: 0; color: #1a3a5c; }
.btn { background: #2563eb; color: #fff; border: none; padding: 0.6rem 1.2rem; border-radius: 8px; cursor: pointer; font-weight: 600; }
</style>
