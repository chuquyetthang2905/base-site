# Readability standards: Before / After

## One step per line
```php
// Before
return $this->created(new UserResource($action->execute($request->toDto())), 'Registration successful');

// After
$dto = $request->toDto();
$user = $action->execute($dto);

return ApiResponse::created(new UserResource($user), __('api.auth.registered'));
```

## No side effects inside expressions
```php
// Before
$user = $this->users->findByGoogleId($id) ?? $this->linkExisting($email) ?? $this->create($profile);

// After
$linkedUser = $this->users->findByGoogleId($profile->googleId);

if ($linkedUser !== null) {
    return $linkedUser;
}
```

## Name compound conditions
```ts
// Before
if (status !== 401 || !request || request._retry || request.skipAuthRefresh || !hooks) { … }

// After
if (authHooks === null || !shouldAttemptTokenRefresh(error, request)) {
  throw error
}
```

## Name numbers
```ts
// Before
toast.add({ severity: 'error', summary, detail, life: 4000 })

// After
toast.error(summary, detail) // ERROR_TOAST_LIFE_MS is defined once in useAppToast
```

## Comment the why
```php
// Before
// Refresh the model
$user->refresh();

// After
// Loads the columns filled by database defaults.
$user->refresh();
```
