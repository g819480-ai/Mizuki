
'use strict';

const QRCode = require('qrcode');

module.exports = {
    name: 'qr',
    aliases: ['qrcode'],
    description: 'Generate a QR code from text or a link',

    async execute({ conn, message, args, reply }) {
        try {
            const text = args?.join(' ').trim();

            if (!text) {
                return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        📱 *QR GENERATOR*

━━━━━━━━━━━━━━━━━━━━

  Usage:
  .qr Your text or link

  Example:
  .qr https://github.com

━━━━━━━━━━━━━━━━━━━━

  💎 *SCANTY MD BOT*

╰━━━━━━━━━━━━━━━━━━━━╯`
                );
            }

            if (text.length > 2000) {
                return await reply('⚠️ Text is too long. Please use fewer than 2,000 characters.');
            }

            const buffer = await QRCode.toBuffer(text, {
                type: 'png',
                width: 600,
                margin: 2,
                errorCorrectionLevel: 'M'
            });

            await conn.sendMessage(
                message.key.remoteJid,
                {
                    image: buffer,
                    caption:
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        ✅ *QR CODE GENERATED*

━━━━━━━━━━━━━━━━━━━━

  Scan the QR code above.

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
                },
                { quoted: message }
            );

        } catch (error) {
            console.error('[QR COMMAND]', error);
            await reply('❌ QR generation failed. Please try again.');
        }
    }
};
