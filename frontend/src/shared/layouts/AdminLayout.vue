<script setup lang="ts">
import LanguageSwitcher from '@/shared/components/LanguageSwitcher.vue'
import { translate } from '@/shared/i18n'

defineProps<{
  userName?: string
  loggingOut?: boolean
}>()

const emit = defineEmits<{
  logout: []
}>()
</script>

<template>
  <div class="admin-layout">
    <header class="admin-header">
      <div class="admin-brand">
        <i class="pi pi-box" />
        <span>Base Site</span>
      </div>

      <div class="admin-actions">
        <LanguageSwitcher />
        <span v-if="userName" class="admin-user">{{ userName }}</span>
        <Button
          :label="translate('common.logout')"
          icon="pi pi-sign-out"
          severity="secondary"
          text
          size="small"
          :loading="loggingOut"
          @click="emit('logout')"
        />
      </div>
    </header>

    <main class="admin-content">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.admin-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: var(--p-surface-ground);
}

.admin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 1.5rem;
  background-color: var(--p-surface-card);
  border-bottom: 1px solid var(--p-content-border-color);
}

.admin-brand {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 600;
  font-size: 1.1rem;
}

.admin-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.admin-user {
  color: var(--p-text-muted-color);
  font-size: 0.9rem;
}

.admin-content {
  flex: 1;
  width: 100%;
  max-width: 960px;
  margin: 0 auto;
  padding: 2rem 1.5rem;
}
</style>
