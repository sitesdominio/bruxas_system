import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthModal } from './auth-modal'
import { NEUTRAL_RESET_MESSAGE, NEUTRAL_SIGNUP_MESSAGE } from '@/lib/auth/messages'

const auth = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  resetPasswordForEmail: vi.fn(),
}))
vi.mock('@/lib/supabase/client', () => ({ createClient: () => ({ auth }) }))

function setup(props: Partial<React.ComponentProps<typeof AuthModal>> = {}) {
  const onClose = vi.fn()
  const onAuthenticated = vi.fn()
  render(<AuthModal onClose={onClose} onAuthenticated={onAuthenticated} {...props} />)
  return { onClose, onAuthenticated, user: userEvent.setup() }
}

const email = () => screen.getByLabelText(/e-mail/i)
const password = () => screen.getByLabelText(/^senha/i)

beforeEach(() => vi.clearAllMocks())

describe('login', () => {
  it('bloqueia o envio com campos vazios e não chama o Supabase', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: /^entrar/i }))
    expect(await screen.findByText('Informe seu e-mail.')).toBeInTheDocument()
    expect(screen.getByText('Informe sua senha.')).toBeInTheDocument()
    expect(auth.signInWithPassword).not.toHaveBeenCalled()
  })

  it('autentica com sucesso, com e-mail sem espaços, e avisa a tela', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null })
    const { user, onAuthenticated } = setup()
    await user.type(email(), '  ana@exemplo.com ')
    await user.type(password(), 'senhaforte1')
    await user.click(screen.getByRole('button', { name: /^entrar/i }))
    await waitFor(() => expect(onAuthenticated).toHaveBeenCalledTimes(1))
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'ana@exemplo.com', password: 'senhaforte1' })
  })

  it('envia ao apertar Enter no campo de senha', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null })
    const { user, onAuthenticated } = setup()
    await user.type(email(), 'ana@exemplo.com')
    await user.type(password(), 'senhaforte1{Enter}')
    await waitFor(() => expect(onAuthenticated).toHaveBeenCalled())
  })

  it('mostra a mesma mensagem genérica para credenciais inválidas e usuário inexistente', async () => {
    const { user } = setup()
    for (const code of ['invalid_credentials', 'user_not_found']) {
      auth.signInWithPassword.mockResolvedValueOnce({ error: { code, status: 400 } })
      await user.clear(email())
      await user.type(email(), 'ana@exemplo.com')
      await user.type(password(), 'senhaerrada')
      await user.click(screen.getByRole('button', { name: /^entrar/i }))
      expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.')
      await user.clear(password())
    }
  })

  it('desabilita o botão e mostra "Entrando…" durante a requisição', async () => {
    let resolve: (value: unknown) => void = () => undefined
    auth.signInWithPassword.mockReturnValue(new Promise((r) => { resolve = r }))
    const { user } = setup()
    await user.type(email(), 'ana@exemplo.com')
    await user.type(password(), 'senhaforte1')
    await user.click(screen.getByRole('button', { name: /^entrar/i }))
    expect(await screen.findByRole('button', { name: /entrando/i })).toBeDisabled()
    resolve({ error: null })
  })

  it('alterna entre mostrar e ocultar a senha', async () => {
    const { user } = setup()
    expect(password()).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Mostrar senha' }))
    expect(password()).toHaveAttribute('type', 'text')
    await user.click(screen.getByRole('button', { name: 'Ocultar senha' }))
    expect(password()).toHaveAttribute('type', 'password')
  })

  it('mostra aviso de falha de conexão sem derrubar a tela', async () => {
    auth.signInWithPassword.mockRejectedValue(new Error('rede'))
    const { user } = setup()
    await user.type(email(), 'ana@exemplo.com')
    await user.type(password(), 'senhaforte1')
    await user.click(screen.getByRole('button', { name: /^entrar/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/tente novamente/i)
  })

  it('fecha com Esc', async () => {
    const { user, onClose } = setup()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })
})

describe('cadastro', () => {
  async function openSignup() {
    const ctx = setup()
    await ctx.user.click(screen.getByRole('button', { name: /criar uma conta/i }))
    return ctx
  }
  async function fill(user: ReturnType<typeof userEvent.setup>, confirmation = 'senhaforte1') {
    await user.type(screen.getByLabelText(/nome completo/i), 'Ana Souza')
    await user.type(email(), 'ana@exemplo.com')
    await user.type(password(), 'senhaforte1')
    await user.type(screen.getByLabelText(/confirmar senha/i), confirmation)
    await user.click(screen.getByRole('button', { name: /^criar conta/i }))
  }

  it('exige que a confirmação seja igual à senha', async () => {
    const { user } = await openSignup()
    await fill(user, 'outra-senha')
    expect(await screen.findByText('As senhas não coincidem.')).toBeInTheDocument()
    expect(auth.signUp).not.toHaveBeenCalled()
  })

  it('conta nova e e-mail já cadastrado recebem a MESMA mensagem (sem enumeração)', async () => {
    const respostas = [
      { data: { user: { identities: [{}] }, session: null }, error: null },
      { data: { user: { identities: [] }, session: null }, error: null },
      { data: { user: null, session: null }, error: { code: 'user_already_exists', status: 422 } },
    ]
    for (const resposta of respostas) {
      auth.signUp.mockResolvedValueOnce(resposta)
      const { user } = await openSignup()
      await fill(user)
      const status = await screen.findByRole('status')
      expect(status).toHaveTextContent(NEUTRAL_SIGNUP_MESSAGE)
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.getByRole('heading', { name: /bem-vinda de volta/i })).toBeInTheDocument()
      document.body.innerHTML = ''
    }
  })

  it('envia o nome completo e a URL de retorno do callback', async () => {
    auth.signUp.mockResolvedValue({ data: { user: { identities: [{}] }, session: null }, error: null })
    const { user } = await openSignup()
    await fill(user)
    await waitFor(() => expect(auth.signUp).toHaveBeenCalled())
    const args = auth.signUp.mock.calls[0][0]
    expect(args.options.data).toEqual({ full_name: 'Ana Souza' })
    expect(args.options.emailRedirectTo).toMatch(/\/auth\/callback$/)
  })

  it('já autentica quando o projeto não exige confirmação de e-mail', async () => {
    auth.signUp.mockResolvedValue({ data: { user: {}, session: { access_token: 'x' } }, error: null })
    const { user, onAuthenticated } = await openSignup()
    await fill(user)
    await waitFor(() => expect(onAuthenticated).toHaveBeenCalled())
  })

  it('senha fraca segundo o servidor vira mensagem em português', async () => {
    auth.signUp.mockResolvedValue({ data: { user: null, session: null }, error: { code: 'weak_password', status: 422 } })
    const { user } = await openSignup()
    await fill(user)
    expect(await screen.findByRole('alert')).toHaveTextContent(/senha mais forte/i)
  })
})

describe('recuperação de senha', () => {
  async function openForgot() {
    const ctx = setup()
    await ctx.user.click(screen.getByRole('button', { name: /esqueci minha senha/i }))
    await ctx.user.type(email(), 'ana@exemplo.com')
    await ctx.user.click(screen.getByRole('button', { name: /enviar recuperação/i }))
    return ctx
  }

  it('mostra mensagem neutra e bloqueia reenvio por 60 s', async () => {
    auth.resetPasswordForEmail.mockResolvedValue({ error: null })
    await openForgot()
    expect(await screen.findByRole('status')).toHaveTextContent(NEUTRAL_RESET_MESSAGE)
    expect(screen.getByRole('button', { name: /reenviar em 60s/i })).toBeDisabled()
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith('ana@exemplo.com', {
      redirectTo: expect.stringMatching(/\/auth\/callback\?next=\/redefinir-senha$/),
    })
  })

  it('a mensagem é a mesma mesmo que o e-mail não exista', async () => {
    auth.resetPasswordForEmail.mockResolvedValue({ error: { code: 'user_not_found', status: 400 } })
    await openForgot()
    expect(await screen.findByRole('status')).toHaveTextContent(NEUTRAL_RESET_MESSAGE)
  })

  it('avisa quando o limite de envios foi atingido', async () => {
    auth.resetPasswordForEmail.mockResolvedValue({ error: { code: 'over_email_send_rate_limit', status: 429 } })
    await openForgot()
    expect(await screen.findByRole('alert')).toHaveTextContent(/aguarde/i)
  })

  it('exibe o erro de link inválido vindo do callback', () => {
    setup({ initialMode: 'forgot', initialError: 'Este link é inválido, expirou ou já foi usado. Solicite um novo.' })
    expect(screen.getByRole('alert')).toHaveTextContent(/inválido, expirou/i)
    expect(screen.getByRole('heading', { name: /recupere seu acesso/i })).toBeInTheDocument()
  })
})
