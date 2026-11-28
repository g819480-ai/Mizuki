
'use strict';

const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { execFile } = require('child_process');
const { promisify } = require('util');
const fs = require('fs/promises');
const os = require('os');
const path = require('path');

const run = promisify(execFile);

module.exports = {
    name: 'tomp3',
    aliases: ['mp3'],
    description: 'Convert quoted audio or video to MP3',

    async execute({ conn, message, reply }) {
        let inputFile;
        let outputFile;

        try {
            const quoted =
                message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

            if (!quoted) {
                return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🎵 *MP3 CONVERTER*

━━━━━━━━━━━━━━━━━━━━

  Reply to an audio or video with:

  .tomp3

  Convert media into MP3 audio.

━━━━━━━━━━━━━━━━━━━━

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
                );
            }

            const type = Object.keys(quoted).find(key =>
                ['audioMessage', 'videoMessage'].includes(key)
            );

            if (!type) {
                return await reply('⚠️ Please quote an audio or video file.');
            }

            const mediaType = type === 'audioMessage' ? 'audio' : 'video';
            const media = quoted[type];

            if (media.fileLength && Number(media.fileLength) > 30 * 1024 * 1024) {
                return await reply('⚠️ File is too large. Maximum supported size is 30 MB.');
            }

            const stream = await downloadContentFromMessage(media, mediaType);
            const chunks = [];

            for await (const chunk of stream) {
                chunks.push(chunk);
            }

            const buffer = Buffer.concat(chunks);

            if (!buffer.length) {
                throw new Error('Empty media');
            }

            const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

            inputFile = path.join(os.tmpdir(), `scanty-${id}.input`);
            outputFile = path.join(os.tmpdir(), `scanty-${id}.mp3`);

            await fs.writeFile(inputFile, buffer);

            await run('ffmpeg', [
                '-y',
                '-i', inputFile,
                '-vn',
                '-codec:a', 'libmp3lame',
                '-b:a', '128k',
                outputFile
            ], { timeout: 120000 });

            const mp3 = await fs.readFile(outputFile);

            await conn.sendMessage(
                message.key.remoteJid,
                {
                    audio: mp3,
                    mimetype: 'audio/mpeg',
                    fileName: 'SCANTY-MD-BOT.mp3'
                },
                { quoted: message }
            );

        } catch (error) {
            console.error('[TOMP3 COMMAND]', error);
            await reply('❌ Conversion failed. Make sure FFmpeg is installed and try again.');
        } finally {
            if (inputFile) await fs.unlink(inputFile).catch(() => {});
            if (outputFile) await fs.unlink(outputFile).catch(() => {});
        }
    }
};
