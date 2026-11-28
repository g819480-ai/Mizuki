
'use strict';

module.exports = {
    name: 'react',
    aliases: ['reaction'],
    description: 'React to a quoted WhatsApp message',

    async execute({ conn, message, args, reply }) {
        try {
            const context =
                message.message?.extendedTextMessage?.contextInfo;

            if (!context?.stanzaId) {
                return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        ❤️ *MESSAGE REACTOR*

━━━━━━━━━━━━━━━━━━━━

  Reply to any message with:

  .react ❤️

  Examples:
  .react 🔥
  .react 😂
  .react 🥰
  .react 💯

━━━━━━━━━━━━━━━━━━━━

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
                );
            }

            const emoji = args?.join(' ').trim() || '❤️';

            if (emoji.length > 16) {
                return await reply('⚠️ Please use a single emoji reaction.');
            }

            const quotedKey = {
                remoteJid: message.key.remoteJid,
                id: context.stanzaId
            };

            if (context.participant) {
                quotedKey.participant = context.participant;
            }

            await conn.sendMessage(
                message.key.remoteJid,
                {
                    react: {
                        text: emoji,
                        key: quotedKey
                    }
                }
            );

        } catch (error) {
            console.error('[REACT COMMAND]', error);
            await reply('❌ Could not react to that message.');
        }
    }
};
