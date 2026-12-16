<?php

declare(strict_types=1);

// Framework rules used by the FormRequests that have no custom message.
return [
    'required' => 'Trường :attribute là bắt buộc.',
    'string' => 'Trường :attribute phải là chuỗi ký tự.',
    'email' => 'Trường :attribute phải là email hợp lệ.',
    'max' => ['string' => 'Trường :attribute không được vượt quá :max ký tự.'],
    'min' => ['string' => 'Trường :attribute phải có ít nhất :min ký tự.'],
    'password' => [
        'letters' => 'Trường :attribute phải chứa ít nhất một chữ cái.',
        'numbers' => 'Trường :attribute phải chứa ít nhất một chữ số.',
    ],
    'attributes' => [
        'name' => 'họ tên',
        'password' => 'mật khẩu',
    ],
];
