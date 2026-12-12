import { renameSync, rmSync, writeFileSync } from 'node:fs'
import QRCode from 'qrcode'

// O QR pode mudar durante a renderização. Só publique a versão ainda válida.
export function criarVisor(pasta) {
  const arquivo = pasta + '/WhatsApp.png'
  const temporario = arquivo + '.tmp'
  let versao = 0
  return {
    async mostrar(qr) {
      const atual = ++versao
      const png = await QRCode.toBuffer(qr, { scale: 4, margin: 4 })
      if (atual !== versao) return
      writeFileSync(temporario, png, { mode: 0o600 })
      renameSync(temporario, arquivo)
    },
    apagar() {
      versao++
      rmSync(arquivo, { force: true })
      rmSync(temporario, { force: true })
    }
  }
}
