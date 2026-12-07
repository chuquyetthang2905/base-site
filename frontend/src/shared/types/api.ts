export type ValidationErrors = Record<string, string[]>

export interface ApiResponse<T = null> {
  success: boolean
  message: string
  data: T
  errors?: ValidationErrors | null
}

export interface ParsedApiError {
  status: number | null
  message: string
  fieldErrors: Record<string, string>
}
