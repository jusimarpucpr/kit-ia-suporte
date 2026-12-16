import { randomUUID } from 'node:crypto'
import { jidNormalizedUser } from '@whiskeysockets/baileys'

const semAtendente = 'O atendimento humano só está disponível no chat do painel do laboratório.'

export function criarBot(chave, requisitar = fetch) {
  const usuario = 'wa-' + randomUUID()
  const vistos = new Set()
  let conversa = ''
  let fila = Promise.resolve()

  async function consultar(pergunta) {
    if (!pergunta) return 'Exemplo de teste — !jusimar como emito uma certidão negativa?'
    if (pergunta.length > 1500) return 'Use até 1500 caracteres na pergunta.'
    if (/^reiniciar$/i.test(pergunta)) {
      conversa = ''
      return 'Conversa reiniciada.'
    }
    if (/^atendente$/i.test(pergunta)) return semAtendente
    const resposta = await requisitar('http://dify/v1/chat-messages', {
      method: 'POST',
      redirect: 'error',
      headers: { Authorization: 'Bearer ' + chave, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(60000),
      body: JSON.stringify({
        inputs: {}, query: pergunta, response_mode: 'blocking',
        conversation_id: conversa, user: usuario
      })
    })
    if (!resposta.ok) throw new Error('Dify indisponível')
    const dados = await resposta.json()
    if (!dados.answer?.trim()) throw new Error('Resposta vazia')
    conversa = dados.conversation_id || ''
    if (dados.answer.includes('[ATENDENTE]')) return semAtendente
    return dados.answer.trim()
      .replace(/^Olá! Sou a Lia(?=, assistente virtual)/, 'Olá! Sou JusimarBot')
      .replace('Digite ATENDENTE a qualquer momento para falar com uma pessoa.', semAtendente)
  }

  return function receber({ type, messages }, conta, enviar) {
    if (type !== 'notify' || !conta?.id) return
    const meusIds = [conta.id, conta.lid].filter(Boolean).map(jidNormalizedUser)
    for (const { key, message } of messages) {
      const destino = key?.remoteJid
      // fromMe sozinho também inclui mensagens que o titular envia a outras pessoas.
      if (!key?.fromMe || !key.id || !destino || !meusIds.includes(jidNormalizedUser(destino))) continue
      const texto = message?.conversation || message?.extendedTextMessage?.text
      const comando = texto?.trim().match(/^!jusimar(?:\s+([\s\S]*))?$/i)
      if (!comando || vistos.has(key.id)) continue
      vistos.add(key.id)
      if (vistos.size > 500) vistos.delete(vistos.values().next().value)
      fila = fila.then(async () => {
        const resposta = await consultar(comando[1]?.trim()).catch(() =>
          'Não consegui consultar a IA. Use “Testar agora” no painel do kit.')
        await enviar(destino, { text: '*JusimarBot · laboratório*\n' + resposta, linkPreview: null })
      }).catch(() => console.error('Falha ao enviar a resposta. Confira a conexão.'))
    }
    return fila
  }
}
