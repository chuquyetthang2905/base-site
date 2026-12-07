export interface User {
  id: number
  name: string
  email: string
  is_active: boolean
  email_verified_at: string | null
  created_at: string
}

export interface AuthSession {
  access_token: string
  token_type: 'Bearer'
  user: User
}

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
  password_confirmation: string
}

export interface GoogleLoginPayload {
  credential: string
}
