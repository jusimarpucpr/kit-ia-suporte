import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, statSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { criarVisor } from './qr.js'

test('QR compacto, privado e renovado sem deixar cópias', async t => {
  const pasta = mkdtempSync(tmpdir() + '/jusimar-')
  t.after(() => rmSync(pasta, { recursive: true, force: true }))
  const arquivo = pasta + '/WhatsApp.png'
  const visor = criarVisor(pasta)
  await visor.mostrar('a'.repeat(260))
  const png = readFileSync(arquivo)
  assert.equal(png.toString('ascii', 1, 4), 'PNG')
  assert.equal(png.readUInt32BE(16), png.readUInt32BE(20))
  assert.ok(png.readUInt32BE(16) <= 360)
  assert.equal(statSync(arquivo).mode & 0o777, 0o600)
  await visor.mostrar('b'.repeat(260))
  assert.notDeepEqual(readFileSync(arquivo), png)
  assert.deepEqual(readdirSync(pasta), ['WhatsApp.png'])
  const pendente = visor.mostrar('c'.repeat(260))
  visor.apagar()
  await pendente
  assert.deepEqual(readdirSync(pasta), [])
})
