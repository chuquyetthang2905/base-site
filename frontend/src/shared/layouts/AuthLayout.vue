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
        <p v-if="$slots.footer" class="auth-footer">
          <slot name="footer" />
        </p>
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

.auth-footer {
  margin: 1.25rem 0 0;
  text-align: center;
  font-size: 0.9rem;
  color: var(--p-text-muted-color);
}

.auth-footer :slotted(a) {
  color: var(--p-primary-color);
  font-weight: 500;
  text-decoration: none;
}

.auth-footer :slotted(a:hover) {
  text-decoration: underline;
}
</style>
