'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CalendarDays, ChevronRight, LogOut, Package, Settings, UserRound, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { roleLabel } from '@/lib/auth/roles'
import type { AuthUser } from './use-auth-user'

type Props = { user: AuthUser; onClose: () => void; onSignedOut: () => void }

export function ProfileModal({ user, onClose, onSignedOut }: Props) {
  const [leaving, setLeaving] = useState(false)
  const [error, setError] = useState('')

  async function signOut() {
    setError('')
    setLeaving(true)
    try {
      const { error: signOutError } = await createClient().auth.signOut()
      if (signOutError) throw signOutError
      onSignedOut()
    } catch {
      setError('Não foi possível sair agora. Tente novamente.')
    } finally {
      setLeaving(false)
    }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div
        className="auth-modal profile-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="perfil-titulo"
        onClick={(event) => event.stopPropagation()}
      >
        <button className="close-panel" aria-label="Fechar" onClick={onClose}><X /></button>
        <div className="profile-avatar" aria-hidden="true">{user.name.charAt(0).toUpperCase()}</div>
        <p className="section-kicker">Meu perfil · {roleLabel(user.role)}</p>
        <h2 id="perfil-titulo">Olá, {user.name}.</h2>
        <p>{user.email}</p>
        <div className="profile-links">
          <button type="button"><Package /> Minhas compras <ChevronRight /></button>
          <button type="button"><CalendarDays /> Meus agendamentos <ChevronRight /></button>
          <button type="button"><UserRound /> Dados pessoais <ChevronRight /></button>
          {user.role !== 'customer' && (
            <Link href="/gestao" className="profile-link-item" onClick={onClose}>
              <Settings /> Ir para a gestão <ChevronRight />
            </Link>
          )}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button full" type="button" onClick={signOut} disabled={leaving}>
          {leaving ? 'Saindo…' : 'Sair'} <LogOut />
        </button>
      </div>
    </div>
  )
}
