# Atualiza o remetente das mensagens no chat do kit, preservando a conta e o token.
account = Account.find_by!(name: 'Central de Atendimento STJ (laboratório)')
inbox = account.inboxes.find_by!(name: 'Chat on-line')
bot = AgentBotInbox.find_by!(inbox_id: inbox.id).agent_bot

bot.update!(name: 'JusimarBot') if bot.account_id == account.id && bot.name == 'Lia'
puts "Nome exibido no chat: #{bot.name}"
