# Testar o JusimarBot no WhatsApp pessoal

Este teste usa o Baileys, uma biblioteca **não oficial** do WhatsApp Web. O WhatsApp pode restringir ou bloquear a conta. O pareamento dá ao programa acesso de aparelho conectado à conta pessoal. Use apenas um Codespace privado e de confiança. Não compartilhe o QR nem a tela durante o pareamento.

## Iniciar

1. Abra o Codespace em que o JusimarBot já funciona. Espere o kit mostrar **PRONTO** e clique em **Testar agora** no painel.
2. Na raiz do projeto, com esta pasta disponível, execute `bash whatsapp/ligar.sh`. A primeira execução baixa o Node e as dependências no Docker. Nenhuma porta nova é aberta.
3. A imagem **WhatsApp.png** deve abrir em uma aba do Codespaces. Se isso não acontecer, abra o Explorador à esquerda e siga o caminho mostrado no terminal, dentro de `whatsapp/qr-…/`. Se o terminal cobrir a imagem, use **Ctrl+J** para ocultar o painel sem parar o teste. No celular, abra **Aparelhos conectados** pelo menu ⋮ no Android ou pelas configurações no iPhone. Toque em **Conectar um aparelho** e escaneie o QR da imagem. Se o código vencer, aguarde a renovação e reabra a imagem se necessário.
4. Quando aparecer **WhatsApp conectado**, abra a conversa com **você mesmo** no celular. Envie `!jusimar oi` e depois `!jusimar como emito uma certidão negativa?`. Use apenas dados fictícios. Aguarde a resposta identificada como **JusimarBot · laboratório**.
5. Para começar outra conversa, envie `!jusimar reiniciar`. Para encerrar o teste, pressione **Ctrl+C** no terminal e confira **Aparelhos conectados**. Se o aparelho ainda estiver na lista, desconecte-o pelo celular.

O teste só funciona enquanto o contêiner e o Codespace estiverem ligados. Se fechar o terminal sem encerrar, execute `docker stop jusimarbot-whatsapp` e confira os aparelhos no celular. A próxima execução exige um novo QR.

## Privacidade e limites

- O bot só processa novos comandos de texto na conversa do titular consigo mesmo. Ignora contatos, grupos, status, anexos e histórico. O filtro de comandos não limita as permissões concedidas pelo WhatsApp ao aparelho vinculado.
- A pergunta após `!jusimar` segue para o Dify do kit e pode ser processada pelo provedor de IA configurado. O conector usa um identificador aleatório por execução e não inclui o telefone ou mensagens citadas. O Dify e o WhatsApp podem manter o histórico mesmo após reiniciar a conversa.
- O QR é uma imagem temporária fora do controle de versão. O programa a apaga ao conectar ou encerrar normalmente. A sessão fica em memória temporária no Docker. O arquivo existente `config/dify.json` é montado somente para leitura. Não envie esse arquivo ao GitHub.
- O teste consulta o Dify diretamente. Para solicitar um atendente no Chatwoot, use o chat do painel.
- Para validar a lógica sem uma conta, use Node 24 na pasta `whatsapp` e execute `npm ci --ignore-scripts && npm test`.
