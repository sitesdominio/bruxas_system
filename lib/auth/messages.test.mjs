import test from 'node:test'
import assert from 'node:assert/strict'
import { authErrorMessage, isTransientError, NEUTRAL_SIGNUP_MESSAGE, NEUTRAL_RESET_MESSAGE } from './messages.ts'

test('login: credenciais inválidas e usuário inexistente têm a MESMA mensagem', () => {
  const a = authErrorMessage({ code: 'invalid_credentials', status: 400 }, 'login')
  const b = authErrorMessage({ code: 'user_not_found', status: 400 }, 'login')
  assert.equal(a, b)
  assert.match(a, /e-mail ou senha/i)
})

test('login: e-mail não confirmado orienta a confirmar', () => {
  assert.match(authErrorMessage({ code: 'email_not_confirmed' }, 'login'), /confirm/i)
})

test('limite de envio de e-mails (código ou status 429) pede para aguardar', () => {
  for (const ctx of ['signup', 'forgot', 'login']) {
    assert.match(authErrorMessage({ code: 'over_email_send_rate_limit' }, ctx), /aguard|minut|tentativas/i)
    assert.match(authErrorMessage({ status: 429 }, ctx), /aguard|minut|tentativas/i)
  }
})

test('senha fraca e senha repetida têm mensagens próprias', () => {
  assert.match(authErrorMessage({ code: 'weak_password' }, 'signup'), /senha/i)
  assert.match(authErrorMessage({ code: 'same_password' }, 'reset'), /diferente|anterior|atual/i)
})

test('sessão ausente ou expirada na redefinição pede um novo link', () => {
  for (const code of ['session_not_found', 'session_expired', 'refresh_token_not_found']) {
    assert.match(authErrorMessage({ code }, 'reset'), /novo link|expir/i)
  }
})

test('erro sem código (rede) e códigos desconhecidos caem em mensagem genérica em português', () => {
  assert.match(authErrorMessage({}, 'login'), /tente novamente|conexão/i)
  assert.match(authErrorMessage({ code: 'algo_novo' }, 'signup'), /tente novamente/i)
  assert.match(authErrorMessage(null, 'forgot'), /tente novamente/i)
})

test('mensagens neutras de cadastro e recuperação não afirmam que a conta existe', () => {
  assert.match(NEUTRAL_SIGNUP_MESSAGE, /^Se /)
  assert.match(NEUTRAL_RESET_MESSAGE, /^Se /)
})

test('e-mail rejeitado pelo servidor vira pedido de e-mail válido', () => {
  assert.match(authErrorMessage({ code: 'email_address_invalid', status: 400 }, 'signup'), /e-mail válido/i)
})

test('isTransientError só marca limite de envio e falha de rede', () => {
  assert.equal(isTransientError({ status: 429 }), true)
  assert.equal(isTransientError({ code: 'over_email_send_rate_limit' }), true)
  assert.equal(isTransientError({}), true)
  assert.equal(isTransientError({ code: 'user_not_found', status: 400 }), false)
  assert.equal(isTransientError(null), false)
})
