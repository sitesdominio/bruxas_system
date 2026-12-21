// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { GET } from './route'

const auth = vi.hoisted(() => ({ exchangeCodeForSession: vi.fn(), verifyOtp: vi.fn() }))
const cookieSetter = vi.hoisted(() => ({ setAll: null as null | ((c: unknown[], h: Record<string, string>) => void) }))

vi.mock('@/lib/supabase/env', () => ({ getSupabaseEnv: () => ({ url: 'https://x.supabase.co', key: 'chave-publica' }) }))
vi.mock('@supabase/ssr', () => ({
  createServerClient: (_u: string, _k: string, options: { cookies: { setAll: typeof cookieSetter.setAll } }) => {
    cookieSetter.setAll = options.cookies.setAll
    return { auth }
  },
}))

const call = (query: string) => GET(new NextRequest(`http://localhost:3000/auth/callback${query}`))
const location = (res: Response) => new URL(res.headers.get('location') ?? '', 'http://localhost:3000')

function sessionOk() {
  return async () => {
    cookieSetter.setAll?.([{ name: 'sb-token', value: 'abc', options: { path: '/' } }], { 'cache-control': 'no-store' })
    return { error: null }
  }
}

beforeEach(() => vi.clearAllMocks())

describe('GET /auth/callback', () => {
  it('troca o code pela sessão, grava cookies e vai para o destino seguro', async () => {
    auth.exchangeCodeForSession.mockImplementation(sessionOk())
    const res = await call('?code=abc&next=/redefinir-senha')
    expect(location(res).pathname).toBe('/redefinir-senha')
    expect(res.cookies.get('sb-token')?.value).toBe('abc')
    expect(res.headers.get('cache-control')).toBe('no-store')
  })

  it('sem `next`, confirmação de e-mail leva à home com aviso de confirmado', async () => {
    auth.exchangeCodeForSession.mockImplementation(sessionOk())
    const loc = location(await call('?code=abc'))
    expect(loc.pathname).toBe('/')
    expect(loc.searchParams.get('auth')).toBe('confirmado')
  })

  it('bloqueia redirecionamento aberto em `next`', async () => {
    auth.exchangeCodeForSession.mockImplementation(sessionOk())
    for (const next of ['//evil.com', 'https://evil.com', '/\\evil.com']) {
      const res = await call(`?code=abc&next=${encodeURIComponent(next)}`)
      expect(location(res).host).toBe('localhost:3000')
    }
  })

  it('token_hash com type=recovery vai para a nova senha', async () => {
    auth.verifyOtp.mockImplementation(sessionOk())
    const res = await call('?token_hash=h&type=recovery')
    expect(auth.verifyOtp).toHaveBeenCalledWith({ type: 'recovery', token_hash: 'h' })
    expect(location(res).pathname).toBe('/redefinir-senha')
  })

  it('link expirado (error_code=otp_expired) e erro do Supabase viram avisos distintos', async () => {
    expect(location(await call('?error=access_denied&error_code=otp_expired')).searchParams.get('auth_error')).toBe('link_expirado')
    auth.exchangeCodeForSession.mockResolvedValue({ error: { code: 'otp_expired' } })
    expect(location(await call('?code=velho')).searchParams.get('auth_error')).toBe('link_expirado')
    auth.exchangeCodeForSession.mockResolvedValue({ error: { code: 'flow_state_not_found' } })
    expect(location(await call('?code=usado')).searchParams.get('auth_error')).toBe('link_invalido')
  })

  it('sem parâmetros válidos não chama o Supabase e avisa link inválido', async () => {
    const res = await call('')
    expect(location(res).searchParams.get('auth_error')).toBe('link_invalido')
    expect(auth.exchangeCodeForSession).not.toHaveBeenCalled()
    expect(auth.verifyOtp).not.toHaveBeenCalled()
  })

  it('type desconhecido com token_hash é recusado', async () => {
    const res = await call('?token_hash=h&type=admin')
    expect(location(res).searchParams.get('auth_error')).toBe('link_invalido')
    expect(auth.verifyOtp).not.toHaveBeenCalled()
  })
})
