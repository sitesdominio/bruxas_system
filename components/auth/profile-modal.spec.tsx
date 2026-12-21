import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ProfileModal } from './profile-modal'
import type { AuthUser } from './use-auth-user'

const auth = vi.hoisted(() => ({ signOut: vi.fn() }))
vi.mock('@/lib/supabase/client', () => ({ createClient: () => ({ auth }) }))

const customer: AuthUser = { id: 'u1', name: 'Ana Souza', email: 'ana@exemplo.com', role: 'customer' }

beforeEach(() => vi.clearAllMocks())

describe('ProfileModal', () => {
  it('mostra o nome e o e-mail reais da conta (nunca um nome fixo)', () => {
    render(<ProfileModal user={customer} onClose={vi.fn()} onSignedOut={vi.fn()} />)
    expect(screen.getByRole('heading', { name: 'Olá, Ana Souza.' })).toBeInTheDocument()
    expect(screen.getByText('ana@exemplo.com')).toBeInTheDocument()
    expect(screen.queryByText(/marina/i)).not.toBeInTheDocument()
  })

  it('só oferece o link da gestão para equipe e administração', () => {
    const { rerender } = render(<ProfileModal user={customer} onClose={vi.fn()} onSignedOut={vi.fn()} />)
    expect(screen.queryByRole('link', { name: /gestão/i })).not.toBeInTheDocument()
    rerender(<ProfileModal user={{ ...customer, role: 'staff' }} onClose={vi.fn()} onSignedOut={vi.fn()} />)
    expect(screen.getByRole('link', { name: /gestão/i })).toHaveAttribute('href', '/gestao')
    rerender(<ProfileModal user={{ ...customer, role: 'admin' }} onClose={vi.fn()} onSignedOut={vi.fn()} />)
    expect(screen.getByText(/Administração/)).toBeInTheDocument()
  })

  it('"Sair" encerra a sessão no Supabase e avisa a tela', async () => {
    auth.signOut.mockResolvedValue({ error: null })
    const onSignedOut = vi.fn()
    render(<ProfileModal user={customer} onClose={vi.fn()} onSignedOut={onSignedOut} />)
    await userEvent.setup().click(screen.getByRole('button', { name: /sair/i }))
    await waitFor(() => expect(onSignedOut).toHaveBeenCalled())
    expect(auth.signOut).toHaveBeenCalledTimes(1)
  })

  it('se o logout falhar, mantém o modal e mostra o erro', async () => {
    auth.signOut.mockResolvedValue({ error: { message: 'falhou' } })
    const onSignedOut = vi.fn()
    render(<ProfileModal user={customer} onClose={vi.fn()} onSignedOut={onSignedOut} />)
    await userEvent.setup().click(screen.getByRole('button', { name: /sair/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/não foi possível sair/i)
    expect(onSignedOut).not.toHaveBeenCalled()
  })
})
