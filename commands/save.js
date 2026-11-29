'use strict';

const { getStatus } = require('../plugins/status-cache');

function unwrapMessage(message) {
    if (!message) return null;

    if (message.ephemeralMessage?.message) {
        return unwrapMessage(message.ephemeralMessage.message);
    }

    if (message.viewOnceMessage?.message) {
        return unwrapMessage(message.viewOnceMessage.message);
    }

    if (message.viewOnceMessageV2?.message) {
        return unwrapMessage(message.viewOnceMessageV2.message);
    }

    if (message.documentWithCaptionMessage?.message) {
        return unwrapMessage(message.documentWithCaptionMessage.message);
    }

    return message;
}

function getMediaType(message) {
    const msg = unwrapMessage(message);

    if (!msg) return null;

    if (msg.imageMessage) return 'image';
    if (msg.videoMessage) return 'video';
    if (msg.audioMessage) return 'audio';
    if (msg.documentMessage) return 'document';
    if (msg.stickerMessage) return 'sticker';

    return null;
}

module.exports = {
    name: 'save',
    alias: ['savequoted'],
    description: "Save quoted or Status media to the owner's DM",

    async execute({ conn, message, reply }) {
        try {
            console.log('🔥 SAVE COMMAND REACHED');
            const contextInfo =
                message.message?.extendedTextMessage?.contextInfo;
            console.log(
    '[SAVE DEBUG]',
    JSON.stringify({
        key: message.key,
        message: message.message,
        contextInfo
    }, null, 2)
);

            const ownerJid = conn.user?.jid;

            if (!ownerJid) {
                return reply('❌ Could not identify the bot owner.');
            }

            /*
             * STATUS SAVE
             */
            const stanzaId = contextInfo?.stanzaId;
            const participant =
                contextInfo?.participant ||
                contextInfo?.remoteJid;

            if (stanzaId) {
                const statusMessage = getStatus(
                    stanzaId,
                    participant
                );

                if (statusMessage) {
                    const status = unwrapMessage(
                        statusMessage.message
                    );

                    const mediaType = getMediaType(status);

                    if (!mediaType) {
                        return reply(
                            '❌ The replied Status does not contain supported media.'
                        );
                    }

                    const buffer =
                        await conn.downloadMediaMessage(
                            statusMessage
                        );

                    let content = {};

                    if (mediaType === 'image') {
                        content = {
                            image: buffer,
                            caption:
                                status.imageMessage?.caption ||
                                '📥 Saved media from WhatsApp Status'
                        };
                    }

                    else if (mediaType === 'video') {
                        content = {
                            video: buffer,
                            caption:
                                status.videoMessage?.caption ||
                                '📥 Saved media from WhatsApp Status'
                        };
                    }

                    else if (mediaType === 'audio') {
                        content = {
                            audio: buffer,
                            mimetype:
                                status.audioMessage?.mimetype,
                            ptt:
                                status.audioMessage?.ptt ||
                                false
                        };
                    }

                    else if (mediaType === 'document') {
                        content = {
                            document: buffer,
                            mimetype:
                                status.documentMessage?.mimetype,
                            fileName:
                                status.documentMessage?.fileName ||
                                'saved-file'
                        };
                    }

                    else if (mediaType === 'sticker') {
                        content = {
                            sticker: buffer
                        };
                    }

                    await conn.sendMessage(
                        ownerJid,
                        content
                    );

                    return reply(
                        '✅ Status media sent to the bot owner privately.'
                    );
                }

                console.log(
                    `[SAVE] Status not found: id=${stanzaId} participant=${participant || 'none'}`
                );
            }

            /*
             * NORMAL QUOTED MEDIA SAVE
             */
            const quoted =
                contextInfo?.quotedMessage;

            if (!quoted) {
                return reply(
                    '❌ Reply directly to a Status picture/video or reply to a media message with .save'
                );
            }

            const originalMessage = {
                key: {
                    remoteJid:
                        message.key.remoteJid,
                    id:
                        contextInfo.stanzaId,
                    participant:
                        contextInfo.participant
                },
                message: quoted
            };

            const buffer =
                await conn.downloadMediaMessage(
                    originalMessage
                );

            const mediaType =
                getMediaType(quoted);

            let content = {};

            if (mediaType === 'image') {
                content = {
                    image: buffer,
                    caption:
                        quoted.imageMessage?.caption ||
                        '📥 Saved media from SCANTY MD BOT'
                };
            }

            else if (mediaType === 'video') {
                content = {
                    video: buffer,
                    caption:
                        quoted.videoMessage?.caption ||
                        '📥 Saved media from SCANTY MD BOT'
                };
            }

            else if (mediaType === 'audio') {
                content = {
                    audio: buffer,
                    mimetype:
                        quoted.audioMessage?.mimetype,
                    ptt:
                        quoted.audioMessage?.ptt ||
                        false
                };
            }

            else if (mediaType === 'document') {
                content = {
                    document: buffer,
                    mimetype:
                        quoted.documentMessage?.mimetype,
                    fileName:
                        quoted.documentMessage?.fileName ||
                        'saved-file'
                };
            }

            else if (mediaType === 'sticker') {
                content = {
                    sticker: buffer
                };
            }

            else {
                return reply(
                    '❌ This media type is not supported.'
                );
            }

            await conn.sendMessage(
                ownerJid,
                content
            );

            return reply(
                '✅ Media sent to the bot owner privately.'
            );

        } catch (error) {
            console.error(
                '[SAVE COMMAND ERROR]',
                error?.message || error
            );

            return reply(
                '❌ Could not save this media. Make sure you replied directly to the Status and try again.'
            );
        }
    }
};
