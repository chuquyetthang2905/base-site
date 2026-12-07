<script setup lang="ts">
import { useToast } from 'primevue/usetoast'
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { useAuthStore } from '@/features/auth'
import AdminLayout from '@/shared/layouts/AdminLayout.vue'
import { parseApiError } from '@/shared/utils/apiError'

const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()

const refreshingProfile = ref(false)
const loggingOut = ref(false)

async function handleRefreshProfile(): Promise<void> {
  refreshingProfile.value = true
  try {
    await authStore.fetchMe()
    toast.add({
      severity: 'success',
      summary: 'Đã cập nhật',
      detail: 'Tải lại thông tin tài khoản từ /api/v1/auth/me thành công.',
      life: 2500,
    })
  } catch (error) {
    const parsed = parseApiError(error)
    toast.add({
      severity: 'error',
      summary: 'Không thể tải thông tin',
      detail: parsed.message,
      life: 4000,
    })
  } finally {
    refreshingProfile.value = false
  }
}

async function handleLogout(): Promise<void> {
  loggingOut.value = true
  try {
    await authStore.logout()
    toast.add({
      severity: 'info',
      summary: 'Đã đăng xuất',
      life: 2500,
    })
    await router.replace({ name: 'auth.login' })
  } finally {
    loggingOut.value = false
  }
}
</script>

<template>
  <AdminLayout
    :user-name="authStore.user?.name"
    :logging-out="loggingOut"
    @logout="handleLogout"
  >
    <Card>
      <template #title>Thông tin tài khoản</template>
      <template #subtitle>Phiên đăng nhập đang hoạt động (JWT + HttpOnly Refresh Cookie)</template>
      <template #content>
        <dl v-if="authStore.user" class="profile-grid">
          <dt>Họ tên</dt>
          <dd>{{ authStore.user.name }}</dd>

          <dt>Email</dt>
          <dd>{{ authStore.user.email }}</dd>

          <dt>Trạng thái</dt>
          <dd>
            <Tag
              :value="authStore.user.is_active ? 'Đang hoạt động' : 'Bị khóa'"
              :severity="authStore.user.is_active ? 'success' : 'danger'"
            />
          </dd>
        </dl>

        <div class="profile-actions">
          <Button
            label="Kiểm tra GET /auth/me"
            icon="pi pi-refresh"
            severity="secondary"
            outlined
            :loading="refreshingProfile"
            @click="handleRefreshProfile"
          />
        </div>
      </template>
    </Card>
  </AdminLayout>
</template>

<style scoped>
.profile-grid {
  display: grid;
  grid-template-columns: 140px 1fr;
  gap: 0.75rem 1rem;
  margin: 0 0 1.5rem;
}

.profile-grid dt {
  color: var(--p-text-muted-color);
  font-weight: 500;
}

.profile-grid dd {
  margin: 0;
}

.profile-actions {
  display: flex;
  gap: 0.75rem;
}
</style>
