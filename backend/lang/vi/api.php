<?php

declare(strict_types=1);

return [
    'success' => 'Thành công',
    'ping' => 'API đang hoạt động',
    'errors' => [
        'validation' => 'Dữ liệu không hợp lệ',
        'unauthenticated' => 'Bạn chưa đăng nhập',
        'not_found' => 'Không tìm thấy tài nguyên được yêu cầu',
        'method_not_allowed' => 'Phương thức không được hỗ trợ',
        'too_many_requests' => 'Bạn thao tác quá nhiều lần, vui lòng thử lại sau.',
        'generic' => 'Đã có lỗi xảy ra',
        'server' => 'Lỗi máy chủ',
    ],
    'auth' => [
        'registered' => 'Đăng ký thành công',
        'logged_in' => 'Đăng nhập thành công',
        'token_refreshed' => 'Làm mới phiên thành công',
        'logged_out' => 'Đăng xuất thành công',
        'user_retrieved' => 'Lấy thông tin người dùng thành công',
        'invalid_credentials' => 'Email hoặc mật khẩu không đúng',
        'account_deactivated' => 'Tài khoản của bạn đã bị khóa',
        'missing_refresh_token' => 'Không có refresh token',
        'invalid_refresh_token' => 'Refresh token không hợp lệ',
        'expired_refresh_token' => 'Refresh token đã hết hạn',
        'invalid_google_token' => 'Google token không hợp lệ',
        'incomplete_google_profile' => 'Không lấy được thông tin người dùng từ Google',
        'google_account_conflict' => 'Email này đã liên kết với một tài khoản Google khác',
    ],
    'validation' => [
        'credential_required' => 'Thiếu thông tin xác thực Google',
        'name_required' => 'Vui lòng nhập họ tên.',
        'name_min' => 'Họ tên phải có ít nhất :min ký tự.',
        'name_max' => 'Họ tên không được vượt quá :max ký tự.',
        'email_required' => 'Vui lòng nhập email.',
        'email_invalid' => 'Email không đúng định dạng.',
        'email_taken' => 'Email này đã được đăng ký.',
        'password_required' => 'Vui lòng nhập mật khẩu.',
        'password_confirmed' => 'Mật khẩu xác nhận không khớp.',
        'password_confirmation_required' => 'Vui lòng xác nhận mật khẩu.',
    ],
];
