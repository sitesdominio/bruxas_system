import { safeNextPath } from './safe-redirect.ts'

/**
 * Interpreta os parâmetros que o callback e a guarda de /gestao colocam na URL da página inicial.
 * Só valores conhecidos são aceitos; nada da URL é exibido diretamente ao usuário.
 */
export type AuthParams = {
  mode?: 'login' | 'forgot'
  error?: string
  notice?: string
  toast?: string
  next?: string
}

const LINK_ERROR = 'Este link é inválido, expirou ou já foi usado. Solicite um novo.'

export function readAuthParams(search: string): AuthParams | null {
  const params = new URLSearchParams(search)
  const authError = params.get('auth_error')
  const auth = params.get('auth')

  if (authError === 'link_invalido' || authError === 'link_expirado') {
    return { mode: 'forgot', error: LINK_ERROR }
  }
  if (authError === 'login_necessario') {
    const next = safeNextPath(params.get('next'), '')
    return {
      mode: 'login',
      notice: 'Entre na sua conta para continuar.',
      ...(next && next !== '/' ? { next } : {}),
    }
  }
  if (authError === 'sem_permissao') return { toast: 'Sua conta não tem acesso a essa área.' }
  if (auth === 'confirmado') return { toast: 'E-mail confirmado! Sua conta está pronta.' }
  return null
}
