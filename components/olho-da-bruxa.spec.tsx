import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { OlhoDaBruxa } from './olho-da-bruxa'

const state = vi.hoisted(() => ({
  user: null as null | { id: string; email: string; user_metadata: Record<string, unknown> },
  roles: [] as { role: string }[],
}))
const auth = vi.hoisted(() => ({
  getUser: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  onAuthStateChange: vi.fn(),
}))
const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }))

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth,
    from: () => ({
      select: () => ({
        order: async () => ({ data: [], error: null }),
        eq: async () => ({ data: state.roles, error: null }),
      }),
    }),
  }),
}))
vi.mock('next/navigation', () => ({ useRouter: () => router }))
vi.mock('./starry-sky', () => ({ StarrySky: () => null }))

const accountButton = () => screen.getAllByRole('button', { name: /minha conta/i })[0]

beforeEach(() => {
  vi.clearAllMocks()
  window.history.replaceState(null, '', '/')
  state.user = null
  state.roles = []
  auth.getUser.mockImplementation(async () => ({ data: { user: state.user } }))
  auth.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } })
  auth.signOut.mockResolvedValue({ error: null })
  window.matchMedia = window.matchMedia ?? ((() => ({ matches: true, addEventListener() {}, removeEventListener() {} })) as never)
})

describe('página inicial: conta e sessão', () => {
  it('visitante anônimo vê o login ao abrir "Minha conta"', async () => {
    render(<OlhoDaBruxa />)
    await userEvent.setup().click(accountButton())
    expect(await screen.findByRole('dialog', { name: /bem-vinda de volta/i })).toBeInTheDocument()
  })

  it('usuário logado vê o perfil com o nome real e consegue sair', async () => {
    state.user = { id: 'u1', email: 'ana@exemplo.com', user_metadata: { full_name: 'Ana Souza' } }
    render(<OlhoDaBruxa />)
    const user = userEvent.setup()
    await waitFor(() => expect(auth.getUser).toHaveBeenCalled())
    await user.click(accountButton())
    expect(await screen.findByRole('heading', { name: 'Olá, Ana Souza.' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^sair/i }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(auth.signOut).toHaveBeenCalled()
    expect(router.refresh).toHaveBeenCalled()
    expect(screen.getByText('Você saiu da sua conta.')).toBeInTheDocument()
  })

  it('redirecionado de /gestao: abre o login com aviso, limpa a URL e volta ao destino após entrar', async () => {
    window.history.replaceState(null, '', '/?auth_error=login_necessario&next=/gestao')
    auth.signInWithPassword.mockResolvedValue({ error: null })
    render(<OlhoDaBruxa />)
    const user = userEvent.setup()
    expect(await screen.findByRole('status')).toHaveTextContent(/entre na sua conta/i)
    expect(window.location.search).toBe('')
    const dialog = within(screen.getByRole('dialog'))
    await user.type(dialog.getByLabelText(/e-mail/i), 'func@exemplo.com')
    await user.type(dialog.getByLabelText(/^senha/i), 'senhaforte1')
    await user.click(dialog.getByRole('button', { name: /^entrar/i }))
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/gestao'))
  })

  it('link de recuperação expirado abre "esqueci minha senha" com o erro', async () => {
    window.history.replaceState(null, '', '/?auth_error=link_expirado')
    render(<OlhoDaBruxa />)
    expect(await screen.findByRole('alert')).toHaveTextContent(/expirou ou já foi usado/i)
    expect(screen.getByRole('heading', { name: /recupere seu acesso/i })).toBeInTheDocument()
  })

  it('cliente sem acesso à gestão vê o aviso e nenhum modal', async () => {
    window.history.replaceState(null, '', '/?auth_error=sem_permissao')
    render(<OlhoDaBruxa />)
    expect(await screen.findByText(/não tem acesso/i)).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
