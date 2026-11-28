
'use strict';

const {
    downloadMediaMessage
} = require('@whiskeysockets/baileys');

module.exports = {
    name: 'save',
    alias: ['savequoted'],
    description: "Save quoted media to the owner's DM",

    async execute({ conn, message, reply }) {
        try {
            const quoted =
                message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

            if (!quoted) {
                return reply('❌ Reply to a media message with .save');
            }

            const ownerJid = conn.user?.jid;

            if (!ownerJid) {
                return reply('❌ Could not identify the bot owner.');
            }

            const originalMessage = {
                key: {
                    remoteJid:
                        message.key.remoteJid,
                    id:
                        message.message.extendedTextMessage.contextInfo.stanzaId,
                    participant:
                        message.message.extendedTextMessage.contextInfo.participant
                },
                message: quoted
            };

            const buffer = await downloadMediaMessage(
                originalMessage,
                'buffer',
                {}
            );

            let content = {};
            let caption = '📥 Saved media from SCANTY MD BOT';

            if (quoted.imageMessage) {
                content = { image: buffer };
                caption = quoted.imageMessage.caption || caption;
            } else if (quoted.videoMessage) {
                content = { video: buffer };
                caption = quoted.videoMessage.caption || caption;
            } else if (quoted.audioMessage) {
                content = {
                    audio: buffer,
                    mimetype: quoted.audioMessage.mimetype,
                    ptt: quoted.audioMessage.ptt || false
                };
            } else if (quoted.documentMessage) {
                content = {
                    document: buffer,
                    mimetype: quoted.documentMessage.mimetype,
                    fileName: quoted.documentMessage.fileName || 'saved-file'
                };
            } else if (quoted.stickerMessage) {
                content = {
                    sticker: buffer
                };
            } else {
                return reply('❌ This media type is not supported.');
            }

            if (content.image || content.video) {
                content.caption = caption;
            }

            await conn.sendMessage(ownerJid, content);

            return reply('✅ Media sent to the bot owner privately.');
        } catch (error) {
            console.error('[SAVE COMMAND ERROR]', error);
            return reply('❌ Could not save this media. Try again.');
        }
    }
};
