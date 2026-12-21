'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { accountRole, type AccountRole } from '@/lib/auth/roles'
import { displayName } from '@/lib/auth/display-name'

export type AuthUser = { id: string; name: string; email: string; role: AccountRole }

/**
 * Usuário autenticado no navegador. Reage a login, logout e renovação de sessão.
 * O papel vem de `user_roles` (RLS: cada pessoa só lê o próprio). É só para exibir a interface;
 * a autorização de verdade acontece no servidor e no banco.
 */
export function useAuthUser(): { user: AuthUser | null; loading: boolean } {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    let supabase: ReturnType<typeof createClient>
    try {
      supabase = createClient()
    } catch {
      // Sem variáveis do Supabase (ex.: preview): o site segue funcionando sem conta.
      setLoading(false)
      return
    }

    async function load() {
      try {
        const { data } = await supabase.auth.getUser()
        if (!active) return
        if (!data.user) {
          setUser(null)
          return
        }
        const { data: roles } = await supabase.from('user_roles').select('role').eq('user_id', data.user.id)
        if (!active) return
        setUser({
          id: data.user.id,
          name: displayName(data.user),
          email: data.user.email ?? '',
          role: accountRole(roles),
        })
      } catch {
        if (active) setUser(null)
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()
    // Reason: não chamar o Supabase de dentro do callback (pode travar); agenda para o próximo ciclo.
    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      setTimeout(() => void load(), 0)
    })
    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  return { user, loading }
}
