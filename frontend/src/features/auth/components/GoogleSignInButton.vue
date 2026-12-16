<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { useGoogleAuth, type GoogleButtonText } from '../composables/useGoogleAuth'

const props = withDefaults(
  defineProps<{
    text?: GoogleButtonText
    disabled?: boolean
  }>(),
  {
    text: 'continue_with',
    disabled: false,
  },
)

const emit = defineEmits<{
  credential: [credential: string]
  error: [message: string]
}>()

const containerRef = ref<HTMLElement | null>(null)
const { isConfigured, renderGoogleButton } = useGoogleAuth()

onMounted(async () => {
  if (!isConfigured || !containerRef.value) return

  try {
    await renderGoogleButton(
      containerRef.value,
      (credential) => emit('credential', credential),
      props.text,
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Không thể khởi tạo đăng nhập Google.'
    emit('error', message)
  }
})
</script>

<template>
  <div
    v-if="isConfigured"
    class="google-auth-wrapper"
    :class="{ 'is-disabled': disabled }"
    :inert="disabled"
  >
    <Divider align="center">
      <span class="divider-text">hoặc</span>
    </Divider>
    <div ref="containerRef" class="google-button-slot" />
  </div>
</template>

<style scoped>
.google-auth-wrapper {
  margin-top: 1rem;
}

.google-auth-wrapper.is-disabled {
  pointer-events: none;
  opacity: 0.6;
}

.divider-text {
  font-size: 0.85rem;
  color: var(--p-text-muted-color);
}

.google-button-slot {
  display: flex;
  justify-content: center;
  min-height: 44px;
}
</style>
