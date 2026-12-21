import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import RedefinirSenhaPage from './page'

const auth = vi.hoisted(() => ({ getUser: vi.fn(), updateUser: vi.fn(), signOut: vi.fn() }))
const router = vi.hoisted(() => ({ replace: vi.fn() }))
vi.mock('@/lib/supabase/client', () => ({ createClient: () => ({ auth }) }))
vi.mock('next/navigation', () => ({ useRouter: () => router }))

beforeEach(() => {
  vi.clearAllMocks()
  auth.signOut.mockResolvedValue({ error: null })
})

async function fillAndSubmit(password: string, confirmation: string) {
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText(/^nova senha/i), password)
  await user.type(screen.getByLabelText(/^confirmar senha/i), confirmation)
  await user.click(screen.getByRole('button', { name: /atualizar senha/i }))
}

describe('/redefinir-senha', () => {
  it('sem sessão de recuperação (link inválido, expirado ou usado) pede um novo link', async () => {
    auth.getUser.mockResolvedValue({ data: { user: null } })
    render(<RedefinirSenhaPage />)
    expect(await screen.findByRole('heading', { name: /link inválido/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /solicitar novo link/i })).toHaveAttribute('href', '/?auth_error=link_expirado')
    expect(screen.queryByLabelText(/nova senha/i)).not.toBeInTheDocument()
  })

  it('erro ao consultar a sessão também cai em "link inválido"', async () => {
    auth.getUser.mockRejectedValue(new Error('rede'))
    render(<RedefinirSenhaPage />)
    expect(await screen.findByRole('heading', { name: /link inválido/i })).toBeInTheDocument()
  })

  it('valida tamanho e confirmação antes de chamar o Supabase', async () => {
    auth.getUser.mockResolvedValue({ data: { user: { id: 'u1' } } })
    render(<RedefinirSenhaPage />)
    await fillAndSubmit('curta', 'curta')
    expect(await screen.findByText(/de 8 a 72 caracteres/i)).toBeInTheDocument()
    expect(auth.updateUser).not.toHaveBeenCalled()
  })

  it('senhas diferentes não são enviadas', async () => {
    auth.getUser.mockResolvedValue({ data: { user: { id: 'u1' } } })
    render(<RedefinirSenhaPage />)
    await fillAndSubmit('senhaforte1', 'senhaforte2')
    expect(await screen.findByText('As senhas não coincidem.')).toBeInTheDocument()
    expect(auth.updateUser).not.toHaveBeenCalled()
  })

  it('atualiza a senha, encerra as outras sessões e confirma o sucesso', async () => {
    auth.getUser.mockResolvedValue({ data: { user: { id: 'u1' } } })
    auth.updateUser.mockResolvedValue({ error: null })
    render(<RedefinirSenhaPage />)
    await fillAndSubmit('senhaforte1', 'senhaforte1')
    expect(await screen.findByRole('heading', { name: /senha atualizada/i })).toBeInTheDocument()
    expect(auth.updateUser).toHaveBeenCalledWith({ password: 'senhaforte1' })
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'others' })
    expect(screen.getByRole('link', { name: /ir para o site/i })).toHaveAttribute('href', '/')
  })

  it('mostra mensagem própria quando a nova senha é igual à atual', async () => {
    auth.getUser.mockResolvedValue({ data: { user: { id: 'u1' } } })
    auth.updateUser.mockResolvedValue({ error: { code: 'same_password', status: 422 } })
    render(<RedefinirSenhaPage />)
    await fillAndSubmit('senhaforte1', 'senhaforte1')
    expect(await screen.findByRole('alert')).toHaveTextContent(/diferente da senha atual/i)
  })

  it('sessão expirada durante o envio leva ao estado de link inválido', async () => {
    auth.getUser.mockResolvedValue({ data: { user: { id: 'u1' } } })
    auth.updateUser.mockResolvedValue({ error: { code: 'session_not_found', status: 403 } })
    render(<RedefinirSenhaPage />)
    await fillAndSubmit('senhaforte1', 'senhaforte1')
    await waitFor(() => expect(screen.getByRole('heading', { name: /link inválido/i })).toBeInTheDocument())
  })
})
