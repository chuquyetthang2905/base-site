export type ValidationErrors = Record<string, string[]>

/** First error message per field. */
export type FieldErrorMap = Record<string, string>

export interface ApiResponse<T = null> {
  success: boolean
  message: string
  data: T
  errors?: ValidationErrors | null
  meta?: Record<string, unknown> | null
}

export interface ParsedApiError {
  status: number | null
  message: string
  fieldErrors: FieldErrorMap
}
