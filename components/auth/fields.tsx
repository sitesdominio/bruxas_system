'use client'

import { useState, type Ref } from 'react'
import { Eye, EyeOff } from 'lucide-react'

type BaseProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  autoComplete?: string
  placeholder?: string
  inputRef?: Ref<HTMLInputElement>
}

function describedBy(id: string, error?: string) {
  return error ? `${id}-erro` : undefined
}

export function TextField({ id, label, value, onChange, error, autoComplete, placeholder, inputRef, type = 'text' }: BaseProps & { type?: 'text' | 'email' }) {
  return (
    <label htmlFor={id}>
      {label}
      <input
        id={id}
        ref={inputRef}
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={type === 'email' ? 'email' : undefined}
        autoCapitalize={type === 'email' ? 'none' : undefined}
        spellCheck={false}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error)}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && <small className="field-error" id={`${id}-erro`}>{error}</small>}
    </label>
  )
}

/** Campo de senha com botão para mostrar/ocultar. O botão é `type="button"` e não envia o formulário. */
export function PasswordInput({ id, label, value, onChange, error, autoComplete, placeholder, inputRef }: BaseProps) {
  const [visible, setVisible] = useState(false)
  return (
    <label htmlFor={id}>
      {label}
      <span className="password-field">
        <input
          id={id}
          ref={inputRef}
          type={visible ? 'text' : 'password'}
          value={value}
          placeholder={placeholder}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error)}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          type="button"
          className="password-toggle"
          aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
      </span>
      {error && <small className="field-error" id={`${id}-erro`}>{error}</small>}
    </label>
  )
}
