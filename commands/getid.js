
'use strict';

module.exports = {
    name: 'getid',
    aliases: ['jid', 'chatid'],
    description: 'Get the current chat ID',

    async execute({ message, reply }) {
        const chatId = message?.key?.remoteJid;

        if (!chatId) {
            return await reply('❌ Could not retrieve this chat ID.');
        }

        const isGroup = chatId.endsWith('@g.us');
        const type = isGroup ? 'GROUP CHAT' : 'PRIVATE CHAT';

        return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🆔 *CHAT ID*

━━━━━━━━━━━━━━━━━━━━

  📌 *Type:* ${type}

  🔑 *JID:*
  ${chatId}

━━━━━━━━━━━━━━━━━━━━

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
        );
    }
};
