// Executar com: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  validateEmail,
  validatePassword,
  validateLogin,
  validateSignUp,
  validateReset,
} from './validation.ts'

test('validateEmail aceita e-mails comuns e ignora espaços nas pontas', () => {
  assert.equal(validateEmail('ana@exemplo.com'), null)
  assert.equal(validateEmail('  ana@exemplo.com  '), null)
  assert.equal(validateEmail('a.b+c@sub.exemplo.com.br'), null)
})

test('validateEmail rejeita vazio, sem @, sem domínio, com espaço e muito longo', () => {
  for (const ruim of ['', '   ', 'ana', 'ana@', '@exemplo.com', 'ana@exemplo', 'a na@exemplo.com', 'ana@@exemplo.com']) {
    assert.ok(validateEmail(ruim), `deveria rejeitar: ${JSON.stringify(ruim)}`)
  }
  assert.ok(validateEmail(`${'a'.repeat(250)}@exemplo.com`))
})

test('validatePassword exige de 8 a 72 caracteres', () => {
  assert.ok(validatePassword(''))
  assert.ok(validatePassword('1234567'))
  assert.equal(validatePassword('12345678'), null)
  assert.equal(validatePassword('a'.repeat(72)), null)
  assert.ok(validatePassword('a'.repeat(73)))
})

test('validateLogin devolve erro por campo', () => {
  assert.deepEqual(validateLogin({ email: 'ana@exemplo.com', password: 'qualquer' }), {})
  const erros = validateLogin({ email: '', password: '' })
  assert.ok(erros.email)
  assert.ok(erros.password)
})

test('validateLogin não aplica a regra de tamanho (contas antigas podem ter senha curta)', () => {
  assert.deepEqual(validateLogin({ email: 'ana@exemplo.com', password: 'curta' }), {})
})

test('validateSignUp valida nome, e-mail, senha e confirmação', () => {
  const ok = { fullName: 'Ana Souza', email: 'ana@exemplo.com', password: 'senhaforte1', confirmation: 'senhaforte1' }
  assert.deepEqual(validateSignUp(ok), {})
  assert.ok(validateSignUp({ ...ok, fullName: ' ' }).fullName)
  assert.ok(validateSignUp({ ...ok, fullName: 'A' }).fullName)
  assert.ok(validateSignUp({ ...ok, fullName: 'x'.repeat(121) }).fullName)
  assert.ok(validateSignUp({ ...ok, email: 'ruim' }).email)
  assert.ok(validateSignUp({ ...ok, password: 'curta' }).password)
  assert.ok(validateSignUp({ ...ok, confirmation: 'outra-senha' }).confirmation)
})

test('validateReset exige senha válida e confirmação igual', () => {
  assert.deepEqual(validateReset({ password: 'senhaforte1', confirmation: 'senhaforte1' }), {})
  assert.ok(validateReset({ password: 'curta', confirmation: 'curta' }).password)
  assert.ok(validateReset({ password: 'senhaforte1', confirmation: 'senhaforte2' }).confirmation)
})
