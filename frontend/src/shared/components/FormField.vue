<script setup lang="ts">
defineProps<{
  inputId: string
  label: string
  error?: string
}>()
</script>

<template>
  <div class="field">
    <label :for="inputId">{{ label }}</label>
    <slot />
    <Message v-if="error" severity="error" size="small" variant="simple">
      {{ error }}
    </Message>
  </div>
</template>

<style scoped>
.field {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.field label {
  font-size: 0.9rem;
  font-weight: 500;
}
</style>
