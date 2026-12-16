#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ ! -s config/dify.json ]] || ! docker network inspect kit-rede >/dev/null 2>&1; then
  echo "Aguarde o kit mostrar PRONTO e teste o Dify no painel antes de continuar."
  exit 1
fi
docker build -t jusimarbot-whatsapp:teste whatsapp
# A sessão fica somente na memória do contêiner. O QR não vai para o log do Docker.
pasta=$(mktemp -d "$PWD/whatsapp/qr-XXXXXXXX")
limpar() {
  rm -f -- "$pasta/WhatsApp.png" "$pasta/WhatsApp.png.tmp"
  rmdir -- "$pasta" 2>/dev/null || true
}
trap limpar EXIT
# Abre uma única aba. O visualizador de imagens acompanha as renovações do QR.
(
  while [[ -d "$pasta" && ! -s "$pasta/WhatsApp.png" ]]; do sleep 0.5; done
  if [[ -s "$pasta/WhatsApp.png" ]]; then
    echo "Abra whatsapp/${pasta##*/}/WhatsApp.png no Explorador se a imagem não aparecer."
    echo "No celular, acesse Aparelhos conectados → Conectar um aparelho. Não compartilhe o QR."
    if command -v code >/dev/null; then
      code --reuse-window "$pasta/WhatsApp.png" >/dev/null 2>&1 || true
    fi
  fi
) &
docker run --rm -it --init --name jusimarbot-whatsapp --network kit-rede \
  --log-driver=none --read-only --tmpfs /tmp:rw,nosuid,nodev,noexec,mode=1777 \
  --user "$(id -u):$(id -g)" --cap-drop=ALL --security-opt=no-new-privileges \
  --mount "type=bind,src=$pasta,dst=/qr" \
  --mount "type=bind,src=$PWD/config/dify.json,dst=/config/dify.json,readonly" \
  jusimarbot-whatsapp:teste
