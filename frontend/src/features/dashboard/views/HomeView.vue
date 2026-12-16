<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { useAuthStore } from '@/features/auth'
import { useAppToast } from '@/shared/composables/useAppToast'
import AdminLayout from '@/shared/layouts/AdminLayout.vue'
import { ROUTE_NAMES } from '@/shared/router/routeNames'
import { parseApiError } from '@/shared/utils/apiError'

const router = useRouter()
const toast = useAppToast()
const authStore = useAuthStore()

const refreshingProfile = ref(false)
const loggingOut = ref(false)

async function handleRefreshProfile(): Promise<void> {
  refreshingProfile.value = true

  try {
    await authStore.fetchMe()
    toast.success('Đã cập nhật', 'Tải lại thông tin tài khoản từ /api/v1/auth/me thành công.')
  } catch (error) {
    toast.error('Không thể tải thông tin', parseApiError(error).message)
  } finally {
    refreshingProfile.value = false
  }
}

async function handleLogout(): Promise<void> {
  loggingOut.value = true

  try {
    await authStore.logout()
    toast.info('Đã đăng xuất')
  } catch (error) {
    // The local session is already cleared; the server one may still exist.
    toast.warn('Đăng xuất chưa hoàn tất', parseApiError(error).message)
  } finally {
    loggingOut.value = false
    await router.replace({ name: ROUTE_NAMES.AUTH_LOGIN })
  }
}
</script>

<template>
  <AdminLayout :user-name="authStore.user?.name" :logging-out="loggingOut" @logout="handleLogout">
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
