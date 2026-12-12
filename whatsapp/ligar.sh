#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ ! -s config/dify.json ]] || ! docker network inspect kit-rede >/dev/null 2>&1; then
  echo "Aguarde o kit mostrar PRONTO e teste o Dify no painel antes de continuar."
  exit 1
fi
docker build -t jusimarbot-whatsapp:teste whatsapp
# A sessão fica somente na memória do contêiner. O QR não vai para o log do Docker.
exec docker run --rm -it --init --name jusimarbot-whatsapp --network kit-rede \
  --log-driver=none --read-only --tmpfs /tmp:rw,nosuid,nodev,noexec,mode=1777 \
  --user "$(id -u):$(id -g)" --cap-drop=ALL --security-opt=no-new-privileges \
  --mount "type=bind,src=$PWD/config/dify.json,dst=/config/dify.json,readonly" \
  jusimarbot-whatsapp:teste
