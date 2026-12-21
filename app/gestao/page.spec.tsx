// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'
import GestaoPage from './page'

const state = vi.hoisted(() => ({
  user: null as null | { id: string; email: string; user_metadata: Record<string, unknown> },
  roles: null as null | { role: string }[],
  rolesError: null as null | { message: string },
  getUserFails: false,
}))

vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`)
  },
}))
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: {
      getUser: async () => (state.getUserFails ? { data: { user: null }, error: { code: 'session_expired' } } : { data: { user: state.user } }),
    },
    from: () => ({ select: () => ({ eq: async () => ({ data: state.roles, error: state.rolesError }) }) }),
  }),
}))

const LOGIN = 'REDIRECT:/?auth_error=login_necessario&next=/gestao'
const FORBIDDEN = 'REDIRECT:/?auth_error=sem_permissao'

beforeEach(() => {
  state.user = null
  state.roles = null
  state.rolesError = null
  state.getUserFails = false
})

describe('guarda de /gestao (servidor)', () => {
  it('visitante anônimo é mandado para o login, com retorno para /gestao', async () => {
    await expect(GestaoPage()).rejects.toThrow(LOGIN)
  })

  it('sessão expirada ou inválida é tratada como anônimo', async () => {
    state.user = { id: 'u1', email: 'a@b.com', user_metadata: {} }
    state.getUserFails = true
    await expect(GestaoPage()).rejects.toThrow(LOGIN)
  })

  it('cliente autenticado sem papel é barrado', async () => {
    state.user = { id: 'u1', email: 'cliente@exemplo.com', user_metadata: {} }
    state.roles = []
    await expect(GestaoPage()).rejects.toThrow(FORBIDDEN)
  })

  it('falha ao consultar os papéis nega o acesso (fail closed)', async () => {
    state.user = { id: 'u1', email: 'equipe@exemplo.com', user_metadata: {} }
    state.roles = [{ role: 'staff' }]
    state.rolesError = { message: 'timeout' }
    await expect(GestaoPage()).rejects.toThrow(FORBIDDEN)
  })

  it('papel desconhecido não concede acesso', async () => {
    state.user = { id: 'u1', email: 'x@exemplo.com', user_metadata: {} }
    state.roles = [{ role: 'superuser' }]
    await expect(GestaoPage()).rejects.toThrow(FORBIDDEN)
  })

  it.each([
    ['staff', 'Equipe'],
    ['admin', 'Administração'],
  ])('papel %s acessa o painel com nome e papel reais', async (role) => {
    state.user = { id: 'u1', email: 'func@exemplo.com', user_metadata: { full_name: 'Bia Lima' } }
    state.roles = [{ role }]
    const element = await GestaoPage()
    expect(element.props).toMatchObject({ name: 'Bia Lima', role })
  })
})
