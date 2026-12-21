import { createClient } from '@/lib/supabase/client'
import {
  authErrorMessage,
  isTransientError,
  NEUTRAL_RESET_MESSAGE,
  NEUTRAL_SIGNUP_MESSAGE,
} from '@/lib/auth/messages'
import { hasErrors, validateEmail, validateLogin, validateSignUp } from '@/lib/auth/validation'

/**
 * Ações de autenticação do navegador. Cada uma valida os dados, chama o Supabase Auth e devolve um
 * resultado simples para a tela. Nenhuma resposta distingue "conta existe" de "conta não existe".
 */
export type ActionResult = {
  authenticated?: boolean
  error?: string
  notice?: string
  fieldErrors?: Record<string, string | undefined>
  nextMode?: 'login'
  startCooldown?: boolean
}

function callbackUrl(path = '/auth/callback'): string {
  // O valor de desenvolvimento só existe no ambiente Development (ver supabase/README.md).
  return process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ?? `${window.location.origin}${path}`
}

export async function loginAction(input: { email: string; password: string }): Promise<ActionResult> {
  const fieldErrors = validateLogin(input)
  if (hasErrors(fieldErrors)) return { fieldErrors }
  try {
    const { error } = await createClient().auth.signInWithPassword({
      email: input.email.trim(),
      password: input.password,
    })
    if (error) return { error: authErrorMessage(error, 'login') }
    return { authenticated: true }
  } catch {
    return { error: authErrorMessage(null, 'login') }
  }
}

export async function signUpAction(input: {
  fullName: string
  email: string
  password: string
  confirmation: string
}): Promise<ActionResult> {
  const fieldErrors = validateSignUp(input)
  if (hasErrors(fieldErrors)) return { fieldErrors }
  try {
    const { data, error } = await createClient().auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: { emailRedirectTo: callbackUrl(), data: { full_name: input.fullName.trim() } },
    })
    // Confirmação de e-mail desligada no projeto: a conta já nasce autenticada.
    if (!error && data.session) return { authenticated: true }
    if (error && error.code !== 'user_already_exists') {
      return { error: authErrorMessage(error, 'signup') }
    }
    // Conta nova, e-mail já cadastrado ou "já existe": mesma resposta, sem enumerar usuários.
    return { notice: NEUTRAL_SIGNUP_MESSAGE, nextMode: 'login' }
  } catch {
    return { error: authErrorMessage(null, 'signup') }
  }
}

export async function forgotAction(input: { email: string }): Promise<ActionResult> {
  const emailError = validateEmail(input.email)
  if (emailError) return { fieldErrors: { email: emailError } }
  try {
    const { error } = await createClient().auth.resetPasswordForEmail(input.email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/redefinir-senha`,
    })
    if (error && isTransientError(error)) return { error: authErrorMessage(error, 'forgot') }
    return { notice: NEUTRAL_RESET_MESSAGE, startCooldown: true }
  } catch {
    return { error: authErrorMessage(null, 'forgot') }
  }
}
