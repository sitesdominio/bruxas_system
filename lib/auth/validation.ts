/**
 * Validações de formulários de autenticação (login, cadastro, redefinição).
 *
 * Funções puras, sem dependências, com mensagens em português. A política real de
 * senha (tamanho mínimo, composição) é imposta pelo Supabase; aqui validamos o
 * básico para dar retorno imediato. O limite de 72 caracteres existe porque o
 * bcrypt usa apenas os 72 primeiros bytes da senha.
 */
export type FieldErrors<K extends string> = Partial<Record<K, string>>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const EMAIL_MAX = 254
export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 72
const NAME_MIN = 2
const NAME_MAX = 120

export function validateEmail(value: string): string | null {
  const email = value.trim()
  if (!email) return 'Informe seu e-mail.'
  if (email.length > EMAIL_MAX || !EMAIL_PATTERN.test(email)) return 'Informe um e-mail válido.'
  return null
}

export function validatePassword(value: string): string | null {
  if (!value) return 'Informe uma senha.'
  if (value.length < PASSWORD_MIN || value.length > PASSWORD_MAX) {
    return `A senha precisa ter de ${PASSWORD_MIN} a ${PASSWORD_MAX} caracteres.`
  }
  return null
}

function validateFullName(value: string): string | null {
  const name = value.trim()
  if (!name) return 'Informe seu nome completo.'
  if (name.length < NAME_MIN) return 'O nome precisa ter pelo menos 2 letras.'
  if (name.length > NAME_MAX) return 'O nome pode ter no máximo 120 caracteres.'
  return null
}

function validateConfirmation(password: string, confirmation: string): string | null {
  if (!confirmation) return 'Confirme a senha.'
  if (password !== confirmation) return 'As senhas não coincidem.'
  return null
}

function collect<K extends string>(entries: [K, string | null][]): FieldErrors<K> {
  const errors: FieldErrors<K> = {}
  for (const [field, message] of entries) if (message) errors[field] = message
  return errors
}

/** No login só exigimos que a senha exista: contas antigas podem ter regras diferentes. */
export function validateLogin(input: { email: string; password: string }) {
  return collect<'email' | 'password'>([
    ['email', validateEmail(input.email)],
    ['password', input.password ? null : 'Informe sua senha.'],
  ])
}

export function validateSignUp(input: {
  fullName: string
  email: string
  password: string
  confirmation: string
}) {
  return collect<'fullName' | 'email' | 'password' | 'confirmation'>([
    ['fullName', validateFullName(input.fullName)],
    ['email', validateEmail(input.email)],
    ['password', validatePassword(input.password)],
    ['confirmation', validateConfirmation(input.password, input.confirmation)],
  ])
}

export function validateReset(input: { password: string; confirmation: string }) {
  return collect<'password' | 'confirmation'>([
    ['password', validatePassword(input.password)],
    ['confirmation', validateConfirmation(input.password, input.confirmation)],
  ])
}

export function hasErrors(errors: Record<string, string | undefined>): boolean {
  return Object.keys(errors).length > 0
}
