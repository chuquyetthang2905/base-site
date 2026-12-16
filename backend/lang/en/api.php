<?php

declare(strict_types=1);

return [
    'success' => 'Success',
    'ping' => 'API is running',
    'errors' => [
        'validation' => 'Validation failed',
        'unauthenticated' => 'Unauthenticated',
        'not_found' => 'The requested resource was not found',
        'method_not_allowed' => 'Method not allowed',
        'too_many_requests' => 'Too Many Attempts.',
        'generic' => 'An error occurred',
        'server' => 'Internal server error',
    ],
    'auth' => [
        'registered' => 'Registration successful',
        'logged_in' => 'Login successful',
        'token_refreshed' => 'Token refreshed successfully',
        'logged_out' => 'Logged out successfully',
        'user_retrieved' => 'User retrieved successfully',
        'invalid_credentials' => 'Invalid credentials',
        'account_deactivated' => 'Your account has been deactivated',
        'missing_refresh_token' => 'No refresh token provided',
        'invalid_refresh_token' => 'Invalid refresh token',
        'expired_refresh_token' => 'Refresh token expired',
        'invalid_google_token' => 'Invalid Google token',
        'incomplete_google_profile' => 'Could not retrieve user info from Google',
        'google_account_conflict' => 'This email is already linked to another Google account',
    ],
    'validation' => [
        'credential_required' => 'Missing credential',
        'name_required' => 'Name is required.',
        'name_min' => 'Name must be at least :min characters.',
        'name_max' => 'Name cannot exceed :max characters.',
        'email_required' => 'Email is required.',
        'email_invalid' => 'Please provide a valid email address.',
        'email_taken' => 'This email address is already registered.',
        'password_required' => 'Password is required.',
        'password_confirmed' => 'Password confirmation does not match.',
        'password_confirmation_required' => 'Please confirm your password.',
    ],
];
