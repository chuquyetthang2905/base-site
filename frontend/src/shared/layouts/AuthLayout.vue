<script setup lang="ts">
defineProps<{
  title: string
  subtitle?: string
}>()
</script>

<template>
  <div class="auth-layout">
    <Card class="auth-card">
      <template #title>
        <h1 class="auth-title">{{ title }}</h1>
      </template>
      <template v-if="subtitle" #subtitle>
        <p class="auth-subtitle">{{ subtitle }}</p>
      </template>
      <template #content>
        <slot />
      </template>
    </Card>
  </div>
</template>

<style scoped>
.auth-layout {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  background-color: var(--p-surface-ground);
}

.auth-card {
  width: 100%;
  max-width: 420px;
}

.auth-title {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 600;
}

.auth-subtitle {
  margin: 0.25rem 0 0;
  color: var(--p-text-muted-color);
}
</style>
