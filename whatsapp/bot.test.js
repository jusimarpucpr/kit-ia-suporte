import { test } from 'node:test'
import assert from 'node:assert/strict'
import { criarBot } from './bot.js'

const conta = { id: '123:4@s.whatsapp.net', lid: '987:4@lid' }
function evento(texto, id = 'a', remoteJid = '123@s.whatsapp.net', fromMe = true) {
  return { type: 'notify', messages: [{ key: { id, remoteJid, fromMe }, message: { conversation: texto } }] }
}

function montar(resposta = { answer: 'Oi', conversation_id: 'conversa' }) {
  const chamadas = [], envios = []
  const receber = criarBot('teste', async (url, opcoes) => {
    chamadas.push({ url, opcoes, corpo: JSON.parse(opcoes.body) })
    if (!resposta) return new Response('detalhes internos', { status: 503 })
    return Response.json(resposta)
  })
  return { chamadas, envios, simular: ev => receber(ev, conta, (jid, msg) => envios.push({ jid, ...msg })) }
}

test('ignora terceiros, grupos, status, histórico, mídia e texto sem comando exato', async () => {
  const { simular, chamadas, envios } = montar()
  for (const jid of ['42@s.whatsapp.net', '123@g.us', 'status@broadcast', '42@lid']) {
    await simular(evento('!jusimar oi', 'a', jid))
    await simular(evento('!jusimar oi', 'b', jid, false))
  }
  await simular(evento('!jusimar oi', 'c', '123@s.whatsapp.net', false))
  await simular({ ...evento('!jusimar oi'), type: 'append' })
  const foto = evento('')
  foto.messages[0].message = { imageMessage: { caption: '!jusimar oi' } }
  await simular(foto)
  for (const texto of ['oi', '!jusimarbot oi', 'texto !jusimar', '*JusimarBot*\n!jusimar oi']) {
    await simular(evento(texto))
  }
  assert.deepEqual([chamadas, envios], [[], []])
})

test('consulta Dify sem telefone, citação ou prefixo e responde apenas uma vez', async () => {
  const { simular, chamadas, envios } = montar()
  const ev = evento('', 'id', '987@lid')
  ev.messages[0].message = { extendedTextMessage: { text: '!Jusimar oi', contextInfo: { quotedMessage: { conversation: 'segredo' } } } }
  await Promise.all([simular(ev), simular(ev)])
  assert.equal(chamadas.length, 1)
  const { url, opcoes, corpo } = chamadas[0]
  assert.equal(url, 'http://dify/v1/chat-messages')
  assert.equal(opcoes.headers.Authorization, 'Bearer teste')
  assert.match(corpo.user, /^wa-[a-f0-9-]{36}$/)
  assert.deepEqual(corpo, { inputs: {}, query: 'oi', response_mode: 'blocking', user: corpo.user, conversation_id: '' })
  assert.equal(envios.length, 1)
  assert.equal(envios[0].jid, '987@lid')
  assert.match(envios[0].text, /Oi$/)
})

test('mantém a ordem das perguntas e permite reiniciar', async () => {
  const { simular, chamadas } = montar()
  await Promise.all(['oi', 'outra', 'reiniciar', 'oi'].map((texto, i) => simular(evento('!jusimar ' + texto, String(i)))))
  assert.deepEqual(chamadas.map(c => c.corpo.conversation_id), ['', 'conversa', ''])
})

test('ajuda e pedido de atendente não usam cota da IA', async () => {
  const { simular, chamadas, envios } = montar()
  await simular(evento('!jusimar'))
  await simular(evento('!jusimar ATENDENTE', 'b'))
  assert.equal(chamadas.length, 0)
  assert.match(envios[0].text, /Exemplo/)
  assert.match(envios[1].text, /painel/)
})

test('não promete transferência pelo WhatsApp nem mostra erros internos', async () => {
  for (const resposta of [null, { answer: '' }, { answer: 'Vou transferir [ATENDENTE]' }]) {
    const { simular, envios } = montar(resposta)
    await simular(evento('!jusimar oi'))
    assert.match(envios[0].text, /painel/)
    assert.doesNotMatch(envios[0].text, /internos|transferir|ATENDENTE/)
  }
})
