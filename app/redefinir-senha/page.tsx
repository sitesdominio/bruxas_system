'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { authErrorMessage } from '@/lib/auth/messages'
import { hasErrors, validateReset } from '@/lib/auth/validation'
import { PasswordInput } from '@/components/auth/fields'

type Phase = 'checking' | 'invalid' | 'form' | 'done'

const REDIRECT_DELAY_MS = 2500
const SESSION_ERROR_CODES = ['session_not_found', 'session_expired', 'refresh_token_not_found']

export default function RedefinirSenhaPage() {
  const router = useRouter()
  const [phase, setPhase] = useState<Phase>('checking')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // O link de recuperação cria uma sessão (pelo /auth/callback). Sem ela não há como trocar a senha.
  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const { data } = await createClient().auth.getUser()
        if (active) setPhase(data.user ? 'form' : 'invalid')
      } catch {
        if (active) setPhase('invalid')
      }
    })()
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (phase !== 'done') return
    const timer = setTimeout(() => router.replace('/'), REDIRECT_DELAY_MS)
    return () => clearTimeout(timer)
  }, [phase, router])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setError('')
    const errors = validateReset({ password, confirmation })
    setFieldErrors(errors)
    if (hasErrors(errors)) return

    setSaving(true)
    try {
      const supabase = createClient()
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) {
        setError(authErrorMessage(updateError, 'reset'))
        if (SESSION_ERROR_CODES.includes(updateError.code ?? '')) setPhase('invalid')
        return
      }
      // Encerra as outras sessões (quem tinha a senha antiga); a atual continua autenticada.
      await supabase.auth.signOut({ scope: 'others' }).catch(() => undefined)
      setPhase('done')
    } catch {
      setError(authErrorMessage(null, 'reset'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-page-card">
        <p className="section-kicker">Olho da Bruxa</p>
        {phase === 'checking' && <p role="status">Verificando seu link…</p>}

        {phase === 'invalid' && (
          <>
            <h1>Link inválido</h1>
            <p>Este link expirou, já foi usado ou não é válido. Solicite um novo para redefinir sua senha.</p>
            <div className="auth-actions">
              <Link className="primary-button full" href="/?auth_error=link_expirado">Solicitar novo link</Link>
            </div>
          </>
        )}

        {phase === 'form' && (
          <>
            <h1>Nova senha</h1>
            <p>Escolha uma senha segura para continuar sua jornada.</p>
            <form onSubmit={handleSubmit} noValidate>
              <PasswordInput id="nova-senha" label="Nova senha" value={password} onChange={setPassword} error={fieldErrors.password} autoComplete="new-password" />
              <PasswordInput id="confirmar-senha" label="Confirmar senha" value={confirmation} onChange={setConfirmation} error={fieldErrors.confirmation} autoComplete="new-password" />
              {error && <p className="form-error" role="alert">{error}</p>}
              <button className="primary-button full" type="submit" disabled={saving}>
                {saving ? 'Salvando…' : 'Atualizar senha'}
              </button>
            </form>
          </>
        )}

        {phase === 'done' && (
          <>
            <h1>Senha atualizada</h1>
            <p className="auth-success" role="status">Tudo certo! Sua nova senha já está valendo e você está conectado(a).</p>
            <div className="auth-actions">
              <Link className="primary-button full" href="/">Ir para o site</Link>
            </div>
          </>
        )}
      </div>
    </main>
  )
}
