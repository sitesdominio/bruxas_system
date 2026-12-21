'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ChevronRight, X } from 'lucide-react'
import { PasswordInput, TextField } from './fields'
import { forgotAction, loginAction, signUpAction, type ActionResult } from './auth-actions'

export type AuthMode = 'login' | 'signup' | 'forgot'

type Props = {
  initialMode?: AuthMode
  initialNotice?: string
  initialError?: string
  onClose: () => void
  onAuthenticated: () => void
}

const TITLES: Record<AuthMode, string> = {
  login: 'Bem-vinda de volta.',
  signup: 'Crie seu círculo.',
  forgot: 'Recupere seu acesso.',
}
const INTROS: Record<AuthMode, string> = {
  login: 'Entre na sua conta para acompanhar pedidos e agendar seus rituais.',
  signup: 'Cadastre-se para acompanhar reservas, pedidos e novidades.',
  forgot: 'Informe seu e-mail e enviaremos um link seguro de recuperação, caso ele esteja cadastrado.',
}
const SUBMIT: Record<AuthMode, [string, string]> = {
  login: ['Entrar', 'Entrando…'],
  signup: ['Criar conta', 'Criando conta…'],
  forgot: ['Enviar recuperação', 'Enviando…'],
}
const COOLDOWN_SECONDS = 60

export function AuthModal({ initialMode = 'login', initialNotice = '', initialError = '', onClose, onAuthenticated }: Props) {
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({})
  const [error, setError] = useState(initialError)
  const [notice, setNotice] = useState(initialNotice)
  const [loading, setLoading] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const firstField = useRef<HTMLInputElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  // Foco inicial, Esc para fechar e devolução do foco ao botão que abriu o modal.
  // Reason: `onClose` vem por ref para o efeito rodar só uma vez (senão o foco pularia a cada render).
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    firstField.current?.focus()
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && closeRef.current()
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      opener?.focus?.()
    }
  }, [])

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  function switchMode(next: AuthMode) {
    setMode(next)
    setError('')
    setNotice('')
    setFieldErrors({})
    setPassword('')
    setConfirmation('')
  }

  function apply(result: ActionResult) {
    if (result.authenticated) return onAuthenticated()
    setFieldErrors(result.fieldErrors ?? {})
    setError(result.error ?? '')
    setNotice(result.notice ?? '')
    if (result.startCooldown) setCooldown(COOLDOWN_SECONDS)
    if (result.nextMode) {
      setMode(result.nextMode)
      setPassword('')
      setConfirmation('')
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading || cooldown > 0) return
    setError('')
    setNotice('')
    setLoading(true)
    try {
      if (mode === 'login') apply(await loginAction({ email, password }))
      else if (mode === 'signup') apply(await signUpAction({ fullName, email, password, confirmation }))
      else apply(await forgotAction({ email }))
    } finally {
      setLoading(false)
    }
  }

  const [label, busyLabel] = SUBMIT[mode]
  const blocked = loading || (mode === 'forgot' && cooldown > 0)

  return (
    <div className="overlay" onClick={onClose}>
      <div className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-titulo" onClick={(event) => event.stopPropagation()}>
        <button className="close-panel" type="button" aria-label="Fechar" onClick={onClose}><X /></button>
        <p className="section-kicker">Acesso reservado</p>
        <h2 id="auth-titulo">{TITLES[mode]}</h2>
        <p>{INTROS[mode]}</p>
        <form onSubmit={submit} noValidate>
          {mode === 'signup' && (
            <TextField id="auth-nome" label="Nome completo" value={fullName} onChange={setFullName} error={fieldErrors.fullName} autoComplete="name" placeholder="Seu nome" inputRef={firstField} />
          )}
          <TextField id="auth-email" label="E-mail" type="email" value={email} onChange={setEmail} error={fieldErrors.email} autoComplete="email" placeholder="seu@email.com" inputRef={mode === 'signup' ? undefined : firstField} />
          {mode !== 'forgot' && (
            <PasswordInput id="auth-senha" label="Senha" value={password} onChange={setPassword} error={fieldErrors.password} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="••••••••" />
          )}
          {mode === 'signup' && (
            <PasswordInput id="auth-confirmacao" label="Confirmar senha" value={confirmation} onChange={setConfirmation} error={fieldErrors.confirmation} autoComplete="new-password" placeholder="••••••••" />
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          {notice && <p className="auth-success" role="status">{notice}</p>}
          <button className="primary-button full" type="submit" disabled={blocked}>
            {loading ? busyLabel : mode === 'forgot' && cooldown > 0 ? `Reenviar em ${cooldown}s` : label} <ChevronRight />
          </button>
        </form>
        {mode !== 'login' && <button className="text-button centered" type="button" onClick={() => switchMode('login')}>Voltar para entrar</button>}
        {mode === 'login' && (
          <>
            <button className="text-button centered" type="button" onClick={() => switchMode('signup')}>Criar uma conta</button>
            <button className="text-button centered" type="button" onClick={() => switchMode('forgot')}>Esqueci minha senha</button>
          </>
        )}
      </div>
    </div>
  )
}
