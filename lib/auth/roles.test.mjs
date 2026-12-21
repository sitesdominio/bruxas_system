import test from 'node:test'
import assert from 'node:assert/strict'
import { accountRole, roleLabel, gestaoAccess } from './roles.ts'

test('accountRole respeita a hierarquia cliente < equipe < administração', () => {
  assert.equal(accountRole(null), 'customer')
  assert.equal(accountRole(undefined), 'customer')
  assert.equal(accountRole([]), 'customer')
  assert.equal(accountRole([{ role: 'staff' }]), 'staff')
  assert.equal(accountRole([{ role: 'admin' }]), 'admin')
  assert.equal(accountRole([{ role: 'staff' }, { role: 'admin' }]), 'admin')
  assert.equal(accountRole([{ role: 'admin' }, { role: 'staff' }]), 'admin')
})

test('accountRole ignora papéis desconhecidos (nunca eleva privilégio)', () => {
  assert.equal(accountRole([{ role: 'superuser' }]), 'customer')
  assert.equal(accountRole([{ role: 'ADMIN' }]), 'customer')
  assert.equal(accountRole([{ role: '' }]), 'customer')
})

test('roleLabel devolve rótulos em português', () => {
  assert.equal(roleLabel('admin'), 'Administração')
  assert.equal(roleLabel('staff'), 'Equipe')
  assert.equal(roleLabel('customer'), 'Cliente')
})

test('gestaoAccess: anônimo vai para o login, cliente é barrado, equipe e admin entram', () => {
  assert.equal(gestaoAccess({ userId: null, roles: null }), 'login')
  assert.equal(gestaoAccess({ userId: null, roles: [{ role: 'admin' }] }), 'login')
  assert.equal(gestaoAccess({ userId: 'u1', roles: [] }), 'forbidden')
  assert.equal(gestaoAccess({ userId: 'u1', roles: null }), 'forbidden')
  assert.equal(gestaoAccess({ userId: 'u1', roles: [{ role: 'x' }] }), 'forbidden')
  assert.equal(gestaoAccess({ userId: 'u1', roles: [{ role: 'staff' }] }), 'allowed')
  assert.equal(gestaoAccess({ userId: 'u1', roles: [{ role: 'admin' }] }), 'allowed')
})
