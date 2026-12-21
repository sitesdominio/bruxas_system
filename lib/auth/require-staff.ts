import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { accountRole, gestaoAccess, type AccountRole } from '@/lib/auth/roles'
import { displayName } from '@/lib/auth/display-name'

export type StaffContext = { userId: string; name: string; role: Exclude<AccountRole, 'customer'> }

/**
 * Guarda de rotas da gestão (somente servidor): exige sessão válida E papel em `user_roles`.
 *
 * - `getUser()` consulta o Auth do Supabase (autoritativo); `getSession()` nunca é usado para autorizar.
 * - Falha ao consultar os papéis nega o acesso (fail closed).
 * - `redirect()` lança uma exceção interna do Next.js: não envolver esta função em try/catch.
 */
export async function requireStaff(): Promise<StaffContext> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: roles, error } = user
    ? await supabase.from('user_roles').select('role').eq('user_id', user.id)
    : { data: null, error: null }

  const access = error ? 'forbidden' : gestaoAccess({ userId: user?.id ?? null, roles })
  if (!user || access === 'login') redirect('/?auth_error=login_necessario&next=/gestao')
  if (access === 'forbidden') redirect('/?auth_error=sem_permissao')

  return { userId: user.id, name: displayName(user), role: accountRole(roles) as StaffContext['role'] }
}
