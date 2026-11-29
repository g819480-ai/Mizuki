'use strict';

const { jidNormalizedUser } = require('@whiskeysockets/baileys');
const { getStatus } = require('../plugins/status-cache');
const { downloadMedia } = require('../plugins/media-downloader');

function unwrapMessage(message) {
    if (!message) return null;

    for (const type of [
        'ephemeralMessage',
        'viewOnceMessage',
        'viewOnceMessageV2',
        'viewOnceMessageV2Extension',
        'documentWithCaptionMessage'
    ]) {
        if (message[type]?.message) {
            return unwrapMessage(message[type].message);
        }
    }

    return message;
}

function getMedia(message) {
    const content = unwrapMessage(message);
    if (!content) return null;

    for (const type of ['image', 'video', 'audio', 'document', 'sticker']) {
        const node = content[`${type}Message`];
        if (node) return { type, node };
    }

    return null;
}

function getContextInfo(message) {
    const content = unwrapMessage(message);
    if (!content) return null;

    for (const value of Object.values(content)) {
        if (value?.contextInfo) return value.contextInfo;
    }

    return null;
}

function makeMediaContent(type, node, buffer) {
    switch (type) {
        case 'image':
            return {
                image: buffer,
                caption: node.caption || '📥 Saved by SCANTY MD BOT',
                mimetype: node.mimetype || 'image/jpeg'
            };
        case 'video':
            return {
                video: buffer,
                caption: node.caption || '📥 Saved by SCANTY MD BOT',
                mimetype: node.mimetype || 'video/mp4'
            };
        case 'audio':
            return {
                audio: buffer,
                mimetype: node.mimetype || 'audio/mpeg',
                ptt: Boolean(node.ptt)
            };
        case 'document':
            return {
                document: buffer,
                mimetype: node.mimetype || 'application/octet-stream',
                fileName: node.fileName || 'saved-file'
            };
        case 'sticker':
            return { sticker: buffer };
        default:
            throw new Error('Unsupported media type');
    }
}

module.exports = {
    name: 'save',
    aliases: ['savequoted'],
    description: 'Save quoted or Status media to the owner DM',

    async execute({ conn, message, reply }) {
        try {
            console.log('[SAVE] Command reached');

            const ownerJid = conn.user?.jid || conn.user?.id;
            if (!ownerJid) {
                return reply('❌ Could not identify the bot owner.');
            }

            const destination = jidNormalizedUser(ownerJid);
            const contextInfo = getContextInfo(message.message);

            if (!contextInfo) {
                return reply('❌ Reply directly to a photo, video, or other media with .save');
            }

            let media = null;
            let buffer = null;

            // Check cached WhatsApp Status first.
            if (contextInfo.stanzaId) {
                const participant = contextInfo.participant || contextInfo.remoteJid;
                const statusMessage = getStatus(contextInfo.stanzaId, participant);

                if (statusMessage) {
                    media = getMedia(statusMessage.message);

                    if (media) {
                        console.log('[SAVE] Found media in Status cache');
                        buffer = await downloadMedia(
                            conn,
                            statusMessage,
                            media.node,
                            media.type
                        );
                    }
                }
            }

            // Otherwise, use the normally quoted message.
            if (!media && contextInfo.quotedMessage) {
                media = getMedia(contextInfo.quotedMessage);
            }

            if (!media) {
                return reply('❌ Media not found. Reply directly to the original photo or video and try again.');
            }

            if (!buffer) {
                const quotedMessage = {
                    key: {
                        remoteJid: message.key?.remoteJid,
                        id: contextInfo.stanzaId,
                        participant: contextInfo.participant,
                        fromMe: false
                    },
                    message: contextInfo.quotedMessage
                };

                console.log('[SAVE] Downloading quoted media:', media.type);

                buffer = await downloadMedia(
                    conn,
                    quotedMessage,
                    media.node,
                    media.type
                );
            }

            await conn.sendMessage(
                destination,
                makeMediaContent(media.type, media.node, buffer)
            );

            console.log('[SAVE] Successfully sent to owner DM');
            return reply('✅ Media saved and sent to your private DM.');

        } catch (error) {
            console.error('[SAVE ERROR]', error?.stack || error);
            return reply('❌ Could not save this media. Check the Render logs for SAVE ERROR.');
        }
    }
};
