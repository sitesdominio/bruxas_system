/** Nome mostrado na interface: nome do cadastro, senão a parte local do e-mail. */
export function displayName(user: {
  email?: string | null
  user_metadata?: Record<string, unknown> | null
}): string {
  const fullName = user.user_metadata?.full_name
  if (typeof fullName === 'string' && fullName.trim()) return fullName.trim()
  const local = user.email?.split('@')[0]
  return local || 'Conta'
}
