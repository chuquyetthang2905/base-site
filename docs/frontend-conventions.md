# Frontend conventions

Reference implementation: `src/features/auth`.

```
src/features/<name>/
  index.ts          public exports (the only entry point for other layers)
  routes.ts         RouteRecordRaw[] using ROUTE_NAMES
  types.ts
  services/<name>Api.ts
  stores/<name>Store.ts
  composables/  components/  views/  utils/
  */__tests__/
```

Service
```ts
const TASK_ENDPOINTS = { LIST: '/tasks' } as const

export const taskApi = {
  async list(): Promise<Task[]> {
    const response = await httpClient.get<ApiResponse<Task[]>>(TASK_ENDPOINTS.LIST)

    return unwrapApiResponse(response)
  },
}
```

View action
```ts
async function handleSubmit(payload: TaskPayload): Promise<void> {
  loading.value = true

  try {
    await taskStore.create(payload)
    toast.success(translate('task.saved'))
  } catch (error) {
    toast.error(translate('task.saveFailed'), parseApiError(error).message)
  } finally {
    loading.value = false
  }
}
```

New text: add the key to `shared/i18n/messages/vi.ts` and `en.ts`, then `translate('task.saved')`.

New route: add its name to `shared/router/routeNames.ts`, set `meta.requiresAuth` or `meta.guestOnly`,
register the feature's routes in `app/router/index.ts`.
