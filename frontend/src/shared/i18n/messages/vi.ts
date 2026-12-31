/**
 * Reference catalogue: its shape defines the valid message keys.
 * vue-i18n treats "{", "}", "@" and "|" as syntax, so keep them out of plain text.
 */
export const vi = {
  common: {
    language: 'Ngôn ngữ',
    logout: 'Đăng xuất',
    or: 'hoặc',
  },
  errors: {
    unexpected: 'Có lỗi xảy ra, vui lòng thử lại.',
    network: 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng.',
  },
  auth: {
    fields: {
      name: 'Họ tên',
      email: 'Email',
      password: 'Mật khẩu',
      passwordConfirmation: 'Xác nhận mật khẩu',
    },
    placeholders: {
      name: 'Nguyễn Văn A',
      password: 'Nhập mật khẩu',
      newPassword: 'Tối thiểu {min} ký tự gồm chữ và số',
      passwordConfirmation: 'Nhập lại mật khẩu',
    },
    validation: {
      nameRequired: 'Vui lòng nhập họ tên.',
      nameTooShort: 'Họ tên phải có ít nhất {min} ký tự.',
      nameTooLong: 'Họ tên không được vượt quá {max} ký tự.',
      emailRequired: 'Vui lòng nhập email.',
      emailInvalid: 'Email không đúng định dạng.',
      passwordRequired: 'Vui lòng nhập mật khẩu.',
      passwordWeak: 'Mật khẩu tối thiểu {min} ký tự, bao gồm cả chữ và số.',
      confirmationRequired: 'Vui lòng xác nhận mật khẩu.',
      confirmationMismatch: 'Mật khẩu xác nhận không khớp.',
    },
    login: {
      title: 'Đăng nhập',
      subtitle: 'Chào mừng bạn quay lại Base Site',
      submit: 'Đăng nhập',
      succeeded: 'Đăng nhập thành công',
      failed: 'Đăng nhập thất bại',
      welcome: 'Chào mừng {name}',
      noAccount: 'Chưa có tài khoản?',
      registerLink: 'Đăng ký ngay',
    },
    register: {
      title: 'Đăng ký',
      subtitle: 'Tạo tài khoản mới để sử dụng hệ thống',
      submit: 'Đăng ký',
      succeeded: 'Đăng ký thành công',
      succeededDetail: 'Tài khoản đã được tạo. Vui lòng đăng nhập.',
      failed: 'Đăng ký thất bại',
      hasAccount: 'Đã có tài khoản?',
      loginLink: 'Đăng nhập',
    },
    google: {
      title: 'Đăng nhập Google',
      succeeded: 'Đăng nhập Google thành công',
      failed: 'Đăng nhập Google thất bại',
      scriptFailed: 'Không thể tải Google Identity Services.',
      initFailed: 'Không thể khởi tạo đăng nhập Google.',
    },
    logout: {
      succeeded: 'Đã đăng xuất',
      incomplete: 'Đăng xuất chưa hoàn tất',
    },
  },
  dashboard: {
    title: 'Thông tin tài khoản',
    subtitle: 'Phiên đăng nhập đang hoạt động (JWT + HttpOnly Refresh Cookie)',
    status: 'Trạng thái',
    active: 'Đang hoạt động',
    deactivated: 'Bị khóa',
    checkProfile: 'Kiểm tra GET /auth/me',
    profileRefreshed: 'Đã cập nhật',
    profileRefreshedDetail: 'Tải lại thông tin tài khoản từ /api/v1/auth/me thành công.',
    profileFailed: 'Không thể tải thông tin',
  },
}
