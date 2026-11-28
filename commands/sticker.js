
'use strict';

const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { Sticker, StickerTypes } = require('wa-sticker-formatter');
const fs = require('fs');
const os = require('os');
const path = require('path');

module.exports = {
    name: 'sticker',
    aliases: ['s', 'st'],
    description: 'Convert an image or video into a sticker',

    async execute({ conn, message, reply }) {
        let tempFile;

        try {
            const quoted = message.message?.extendedTextMessage?.contextInfo?.quotedMessage;
            const source = quoted || message.message;
            const type = Object.keys(source || {}).find(key =>
                ['imageMessage', 'videoMessage'].includes(key)
            );

            if (!type) {
                return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🎨 *STICKER MAKER*

━━━━━━━━━━━━━━━━━━━━

  Reply to an image or short video
  with .sticker to create a sticker.

━━━━━━━━━━━━━━━━━━━━

  💎 *SCANTY MD BOT*

╰━━━━━━━━━━━━━━━━━━━━╯`
                );
            }

            const media = source[type];
            if (type === 'videoMessage' && (media.seconds || 0) > 10) {
                return await reply('⚠️ Video is too long. Please use a video of 10 seconds or less.');
            }

            const stream = await downloadContentFromMessage(
                media,
                type === 'imageMessage' ? 'image' : 'video'
            );

            const chunks = [];
            for await (const chunk of stream) chunks.push(chunk);

            const buffer = Buffer.concat(chunks);
            if (!buffer.length) throw new Error('Empty media');

            tempFile = path.join(os.tmpdir(), `scanty-${Date.now()}.webp`);

            const sticker = new Sticker(buffer, {
                pack: 'SCANTY MD BOT',
                author: 'SCANTY',
                type: StickerTypes.FULL,
                quality: 70
            });

            const stickerBuffer = await sticker.toBuffer();

            await conn.sendMessage(
                message.key.remoteJid,
                { sticker: stickerBuffer },
                { quoted: message }
            );

        } catch (error) {
            console.error('[STICKER COMMAND]', error);
            await reply('❌ Could not create the sticker. Please try another image or video.');
        } finally {
            if (tempFile && fs.existsSync(tempFile)) {
                fs.unlinkSync(tempFile);
            }
        }
    }
};
