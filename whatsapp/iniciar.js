import { readFile } from 'node:fs/promises'
import { makeWASocket, useMultiFileAuthState, defaultReconnectPolicy } from '@whiskeysockets/baileys'
import pino from 'pino'
import QRCode from 'qrcode'
import { criarBot } from './bot.js'

async function iniciar() {
  const { dify_key } = JSON.parse(await readFile('/config/dify.json', 'utf8'))
  if (!dify_key) throw new Error()
  const info = await fetch('http://dify/v1/parameters?user=wa-teste', {
    headers: { Authorization: 'Bearer ' + dify_key },
    redirect: 'error', signal: AbortSignal.timeout(10000)
  })
  if (!info.ok) throw new Error()
  const receber = criarBot(dify_key)
  const { state, saveCreds } = await useMultiFileAuthState('/tmp/sessao')
  const socket = makeWASocket({
    auth: state, autoConnect: false, logger: pino({ level: 'silent' }),
    syncFullHistory: false, shouldSyncHistoryMessage: () => false,
    markOnlineOnConnect: false, emitOwnEvents: false,
    reconnect(contexto) {
      const espera = contexto.attempt > 4 ? false : defaultReconnectPolicy(contexto)
      if (espera === false) {
        console.error('Conexão encerrada. Confira Aparelhos conectados no celular antes de repetir o teste.')
        process.exit(1)
      }
      return espera
    }
  })

  let encerrando = false
  async function parar() {
    if (encerrando) return
    encerrando = true
    console.log('Encerrando o teste. Confira se o aparelho foi desconectado no WhatsApp.')
    setTimeout(() => process.exit(1), 5000).unref()
    try { await socket.logout() } finally { process.exit(0) }
  }
  process.once('SIGINT', parar)
  process.once('SIGTERM', parar)
  socket.ev.on('creds.update', () => saveCreds().catch(parar))
  socket.ev.on('messages.upsert', evento => {
    if (!encerrando) receber(evento, socket.user, (jid, texto) => socket.sendMessage(jid, texto))
  })
  socket.ev.on('connection.update', async ({ qr, connection }) => {
    if (qr) {
      const codigo = await QRCode.toString(qr, { type: 'terminal', small: true })
      console.clear()
      console.log('WhatsApp → Aparelhos conectados → Conectar um aparelho. Não compartilhe o QR.')
      console.log(codigo)
    }
    if (connection === 'open') {
      console.clear()
      console.log('WhatsApp conectado. Envie !jusimar oi na conversa com você mesmo. Ctrl+C encerra.')
    }
  })
  console.log('Dify disponível. Conectando ao WhatsApp…')
  await socket.connect()
}

iniciar().catch(() => {
  console.error('Não consegui iniciar. Confira se o kit está ligado e teste a IA no painel.')
  process.exit(1)
})
