import test from 'node:test'
import assert from 'node:assert/strict'
import { readAuthParams } from './url-params.ts'
import { displayName } from './display-name.ts'

test('sem parâmetros de autenticação não faz nada', () => {
  assert.equal(readAuthParams(''), null)
  assert.equal(readAuthParams('?aba=1&busca=banho'), null)
})

test('link inválido ou expirado abre a recuperação com erro claro', () => {
  for (const valor of ['link_invalido', 'link_expirado']) {
    const r = readAuthParams(`?auth_error=${valor}`)
    assert.equal(r?.mode, 'forgot')
    assert.match(r?.error ?? '', /link/i)
  }
})

test('e-mail confirmado vira um aviso (a sessão já foi criada pelo callback)', () => {
  const r = readAuthParams('?auth=confirmado')
  assert.match(r?.toast ?? '', /confirmad/i)
  assert.equal(r?.mode, undefined)
})

test('login necessário preserva o destino, mas só se for um caminho seguro', () => {
  assert.equal(readAuthParams('?auth_error=login_necessario&next=/gestao')?.next, '/gestao')
  assert.equal(readAuthParams('?auth_error=login_necessario&next=//evil.com')?.next, undefined)
  assert.equal(readAuthParams('?auth_error=login_necessario&next=https://evil.com')?.next, undefined)
  assert.equal(readAuthParams('?auth_error=login_necessario')?.mode, 'login')
})

test('sem permissão mostra aviso e não abre o login', () => {
  const r = readAuthParams('?auth_error=sem_permissao')
  assert.match(r?.toast ?? '', /acesso/i)
  assert.equal(r?.mode, undefined)
})

test('valores desconhecidos são ignorados', () => {
  assert.equal(readAuthParams('?auth_error=<script>'), null)
  assert.equal(readAuthParams('?auth=qualquer'), null)
})

test('displayName usa o nome do cadastro, depois a parte local do e-mail', () => {
  assert.equal(displayName({ email: 'ana@exemplo.com', user_metadata: { full_name: '  Ana Souza ' } }), 'Ana Souza')
  assert.equal(displayName({ email: 'ana.souza@exemplo.com', user_metadata: {} }), 'ana.souza')
  assert.equal(displayName({ email: undefined, user_metadata: undefined }), 'Conta')
  assert.equal(displayName({ email: 'x@y.com', user_metadata: { full_name: 42 } }), 'x')
})
