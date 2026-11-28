
'use strict';

const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { execFile } = require('child_process');
const { promisify } = require('util');
const fs = require('fs/promises');
const os = require('os');
const path = require('path');

const run = promisify(execFile);

module.exports = {
    name: 'meme',
    aliases: ['makememe'],
    description: 'Create a meme from a quoted image',

    async execute({ conn, message, args, reply }) {
        let inputFile;
        let outputFile;

        try {
            const quoted =
                message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

            const image = quoted?.imageMessage;

            if (!image) {
                return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        😂 *MEME GENERATOR*

━━━━━━━━━━━━━━━━━━━━

  Reply to an image with:

  .meme TOP TEXT | BOTTOM TEXT

  Example:
  .meme WHEN I AM HUNGRY | BUT THERE IS NO FOOD

━━━━━━━━━━━━━━━━━━━━

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
                );
            }

            const text = args.join(' ').split('|');
            const top = (text[0] || 'WHEN LIFE HITS').trim();
            const bottom = (text[1] || 'SCANTY MD BOT').trim();

            const stream = await downloadContentFromMessage(image, 'image');
            const chunks = [];

            for await (const chunk of stream) {
                chunks.push(chunk);
            }

            const buffer = Buffer.concat(chunks);

            if (!buffer.length) {
                throw new Error('Empty image');
            }

            const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
            inputFile = path.join(os.tmpdir(), `scanty-${id}.jpg`);
            outputFile = path.join(os.tmpdir(), `scanty-${id}-meme.jpg`);

            await fs.writeFile(inputFile, buffer);

            const escapeText = value =>
                value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

            await run('convert', [
                inputFile,
                '-resize', '800x800>',
                '-gravity', 'north',
                '-fill', 'white',
                '-stroke', 'black',
                '-strokewidth', '3',
                '-font', 'DejaVu-Sans-Bold',
                '-pointsize', '38',
                '-annotate', '+0+20', escapeText(top.toUpperCase()),
                '-gravity', 'south',
                '-annotate', '+0+20', escapeText(bottom.toUpperCase()),
                outputFile
            ]);

            const meme = await fs.readFile(outputFile);

            await conn.sendMessage(
                message.key.remoteJid,
                {
                    image: meme,
                    caption: '😂 *MEME CREATED BY SCANTY MD BOT*'
                },
                { quoted: message }
            );

        } catch (error) {
            console.error('[MEME COMMAND]', error);
            await reply('❌ Meme creation failed. Please try another image.');
        } finally {
            if (inputFile) await fs.unlink(inputFile).catch(() => {});
            if (outputFile) await fs.unlink(outputFile).catch(() => {});
        }
    }
};
