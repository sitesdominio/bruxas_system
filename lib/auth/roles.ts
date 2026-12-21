/**
 * Papéis da conta. A fonte da verdade é a tabela `public.user_roles` (RLS + is_staff()/is_admin()).
 * Nunca use `profiles.role` (legado) nem `user_metadata` (editável pelo próprio usuário).
 * Hierarquia: customer (sem linha em user_roles) < staff < admin.
 */
export type AccountRole = 'customer' | 'staff' | 'admin'
type RoleRow = { role: string }

export function accountRole(rows: RoleRow[] | null | undefined): AccountRole {
  const values = (rows ?? []).map((row) => row.role)
  if (values.includes('admin')) return 'admin'
  if (values.includes('staff')) return 'staff'
  return 'customer'
}

export function roleLabel(role: AccountRole): string {
  if (role === 'admin') return 'Administração'
  if (role === 'staff') return 'Equipe'
  return 'Cliente'
}

/** Decide o acesso ao painel de gestão. Qualquer dúvida (sem papel, sem dados) nega. */
export function gestaoAccess(input: {
  userId: string | null
  roles: RoleRow[] | null | undefined
}): 'login' | 'forbidden' | 'allowed' {
  if (!input.userId) return 'login'
  return accountRole(input.roles) === 'customer' ? 'forbidden' : 'allowed'
}
