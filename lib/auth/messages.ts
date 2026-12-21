/**
 * Traduz erros do Supabase Auth para mensagens em português.
 *
 * Regra de segurança: nenhuma mensagem pode revelar se um e-mail está cadastrado.
 * Por isso "senha errada" e "usuário inexistente" têm o mesmo texto, e o cadastro e a
 * recuperação usam mensagens neutras (NEUTRAL_*), iguais para contas novas e existentes.
 */
export type AuthContext = 'login' | 'signup' | 'forgot' | 'reset'
type AuthErrorLike = { code?: string | null; status?: number | null } | null | undefined

export const NEUTRAL_SIGNUP_MESSAGE =
  'Se o e-mail puder ser cadastrado, enviaremos um link de confirmação. Verifique também a caixa de spam.'
export const NEUTRAL_RESET_MESSAGE =
  'Se este e-mail estiver cadastrado, enviaremos as instruções de recuperação. Verifique também a caixa de spam.'

const GENERIC = 'Não foi possível concluir agora. Tente novamente em instantes.'
const NETWORK = 'Não foi possível conectar. Verifique sua conexão e tente novamente.'
const RATE_LIMIT = 'Muitas tentativas. Aguarde um minuto e tente novamente.'
const EXPIRED_SESSION = 'Seu link expirou ou já foi usado. Solicite um novo link.'

const RATE_LIMIT_CODES = ['over_email_send_rate_limit', 'over_request_rate_limit', 'over_sms_send_rate_limit']
const EXPIRED_SESSION_CODES = ['session_not_found', 'session_expired', 'refresh_token_not_found', 'otp_expired']

/** Erros que não dizem nada sobre a conta (limite de envio, falha de rede): podem ser mostrados como estão. */
export function isTransientError(error: AuthErrorLike): boolean {
  if (!error) return false
  const code = error.code ?? ''
  return error.status === 429 || RATE_LIMIT_CODES.includes(code) || (!code && !error.status)
}

export function authErrorMessage(error: AuthErrorLike, context: AuthContext): string {
  if (!error) return GENERIC
  const code = error.code ?? ''
  if (error.status === 429 || RATE_LIMIT_CODES.includes(code)) return RATE_LIMIT
  if (!code && !error.status) return NETWORK
  if (code === 'email_address_invalid') return 'Informe um e-mail válido.'
  if (code === 'signup_disabled') return 'Novos cadastros estão indisponíveis no momento.'

  if (code === 'weak_password') return 'Escolha uma senha mais forte (mínimo de 8 caracteres).'
  if (code === 'same_password') return 'A nova senha precisa ser diferente da senha atual.'
  if (context === 'reset' && EXPIRED_SESSION_CODES.includes(code)) return EXPIRED_SESSION

  if (context === 'login') {
    // "Não confirmado" só aparece quando a senha está correta, então não vaza a existência da conta.
    if (code === 'email_not_confirmed') return 'Confirme seu e-mail pelo link que enviamos antes de entrar.'
    if (code === 'invalid_credentials' || code === 'user_not_found') return 'E-mail ou senha incorretos.'
  }
  return GENERIC
}
