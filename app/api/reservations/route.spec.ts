// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { POST } from './route'

const state = vi.hoisted(() => ({ user: null as null | { id: string }, insertError: null as null | object }))

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: state.user } }) },
    from: () => ({
      insert: () => ({
        select: () => ({
          single: async () => ({
            data: state.insertError ? null : { id: 'r1', scheduled_at: '2026-12-24T17:00:00Z', status: 'pending' },
            error: state.insertError,
          }),
        }),
      }),
    }),
  }),
}))

const body = { serviceId: 's1', customerName: 'Ana', customerPhone: '11999999999', scheduledAt: '2026-12-24T14:00:00-03:00' }
const post = (payload: unknown) =>
  POST(new Request('http://localhost/api/reservations', { method: 'POST', body: JSON.stringify(payload) }))

beforeEach(() => {
  state.user = null
  state.insertError = null
})

describe('POST /api/reservations (regressão)', () => {
  it('sem login responde 401', async () => {
    expect((await post(body)).status).toBe(401)
  })

  it('dados incompletos respondem 400', async () => {
    expect((await post({ serviceId: 's1' })).status).toBe(400)
  })

  it('usuário logado cria a reserva (201)', async () => {
    state.user = { id: 'u1' }
    const res = await post(body)
    expect(res.status).toBe(201)
    expect((await res.json()).reservation.status).toBe('pending')
  })

  it('erro do banco responde 500 sem vazar detalhes', async () => {
    state.user = { id: 'u1' }
    state.insertError = { message: 'detalhe interno' }
    const res = await post(body)
    expect(res.status).toBe(500)
    expect(JSON.stringify(await res.json())).not.toContain('detalhe interno')
  })
})
