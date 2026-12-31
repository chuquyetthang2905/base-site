<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { useAuthStore } from '@/features/auth'
import { useAppToast } from '@/shared/composables/useAppToast'
import { translate } from '@/shared/i18n'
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
    toast.success(
      translate('dashboard.profileRefreshed'),
      translate('dashboard.profileRefreshedDetail'),
    )
  } catch (error) {
    toast.error(translate('dashboard.profileFailed'), parseApiError(error).message)
  } finally {
    refreshingProfile.value = false
  }
}

async function handleLogout(): Promise<void> {
  loggingOut.value = true

  try {
    await authStore.logout()
    toast.info(translate('auth.logout.succeeded'))
  } catch (error) {
    // The local session is already cleared; the server one may still exist.
    toast.warn(translate('auth.logout.incomplete'), parseApiError(error).message)
  } finally {
    loggingOut.value = false
    await router.replace({ name: ROUTE_NAMES.AUTH_LOGIN })
  }
}
</script>

<template>
  <AdminLayout :user-name="authStore.user?.name" :logging-out="loggingOut" @logout="handleLogout">
    <Card>
      <template #title>{{ translate('dashboard.title') }}</template>
      <template #subtitle>{{ translate('dashboard.subtitle') }}</template>
      <template #content>
        <dl v-if="authStore.user" class="profile-grid">
          <dt>{{ translate('auth.fields.name') }}</dt>
          <dd>{{ authStore.user.name }}</dd>

          <dt>{{ translate('auth.fields.email') }}</dt>
          <dd>{{ authStore.user.email }}</dd>

          <dt>{{ translate('dashboard.status') }}</dt>
          <dd>
            <Tag
              :value="
                translate(authStore.user.is_active ? 'dashboard.active' : 'dashboard.deactivated')
              "
              :severity="authStore.user.is_active ? 'success' : 'danger'"
            />
          </dd>
        </dl>

        <div class="profile-actions">
          <Button
            :label="translate('dashboard.checkProfile')"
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
