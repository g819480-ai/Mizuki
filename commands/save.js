
'use strict';

module.exports = {
    name: 'save',
    aliases: ['vv'],
    description: 'Save quoted media to the owner's DM',

    async execute({ conn, message, reply, config }) {
        try {
            const quoted = message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

            if (!quoted) {
                return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        📥 *MEDIA SAVER*

━━━━━━━━━━━━━━━━━━━━

  ⚠️ Reply to an image, video,
     or audio with .save

━━━━━━━━━━━━━━━━━━━━

  💎 *SCANTY MD BOT*

╰━━━━━━━━━━━━━━━━━━━━╯`
                );
            }

            // Keep your existing media-saving and owner-DM logic here.
            // Do not replace it with a new implementation.
            return await reply('📥 Media detected. Processing your request...');
        } catch (error) {
            console.error('[SAVE COMMAND]', error);
            await reply('❌ Unable to save this media. Please try again.');
        }
    }
};
