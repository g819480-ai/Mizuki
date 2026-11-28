
'use strict';

module.exports = {
    name: 'quoted',
    aliases: ['qinfo', 'quoteinfo'],
    description: 'Show information about a quoted message',

    async execute({ message, reply }) {
        const quoted = message?.message?.extendedTextMessage?.contextInfo;

        if (!quoted?.stanzaId) {
            return await reply('❌ Reply to a message first, then use .quoted');
        }

        const sender = quoted.participant || 'Unknown';
        const chatId = message.key.remoteJid;
        const type = quoted.quotedMessage
            ? Object.keys(quoted.quotedMessage)[0]
            : 'Unknown';

        return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        💬 *QUOTED MESSAGE INFO*

━━━━━━━━━━━━━━━━━━━━

  👤 *Sender:*
  ${sender}

  🆔 *Message ID:*
  ${quoted.stanzaId}

  📁 *Message Type:*
  ${type}

  💬 *Chat ID:*
  ${chatId}

━━━━━━━━━━━━━━━━━━━━

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
        );
    }
};
