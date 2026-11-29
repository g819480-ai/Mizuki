
'use strict';

const {
    downloadContentFromMessage,
    downloadMediaMessage,
    jidNormalizedUser
} = require('@whiskeysockets/baileys');

const { getStatus } = require('../plugins/status-cache');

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

    for (const type of [
        'image',
        'video',
        'audio',
        'document',
        'sticker'
    ]) {
        const node = content[`${type}Message`];

        if (node) {
            return { type, node };
        }
    }

    return null;
}

function getContextInfo(message) {
    const content = unwrapMessage(message);
    if (!content) return null;

    for (const value of Object.values(content)) {
        if (value?.contextInfo) {
            return value.contextInfo;
        }
    }

    return null;
}

async function downloadMedia(node, type) {
    const stream = await downloadContentFromMessage(node, type);
    const chunks = [];

    for await (const chunk of stream) {
        chunks.push(chunk);
    }

    const buffer = Buffer.concat(chunks);

    if (!buffer.length) {
        throw new Error('Downloaded media is empty');
    }

    return buffer;
}

async function downloadStatusMedia(statusMessage, node, type, conn) {
    try {
        if (typeof downloadMediaMessage === 'function') {
            const buffer = await downloadMediaMessage(
                statusMessage,
                'buffer',
                {},
                {
                    logger: console,
                    reuploadRequest: conn.updateMediaMessage
                        ? conn.updateMediaMessage.bind(conn)
                        : undefined
                }
            );

            if (Buffer.isBuffer(buffer) && buffer.length) {
                return buffer;
            }
        }
    } catch (error) {
        console.log('[SAVE] Status re-download attempt failed:', error.message);
    }

    return downloadMedia(node, type);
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
                return reply(
                    '❌ Reply directly to a photo, video, or other media with .save'
                );
            }

            let media = null;
            let buffer = null;

            // First, check the Status cache.
            if (contextInfo.stanzaId) {
                const participant =
                    contextInfo.participant ||
                    contextInfo.remoteJid;

                const statusMessage = getStatus(
                    contextInfo.stanzaId,
                    participant
                );

                if (statusMessage) {
                    media = getMedia(statusMessage.message);

                    if (media) {
                        console.log('[SAVE] Found media in Status cache');

                        buffer = await downloadStatusMedia(
                            statusMessage,
                            media.node,
                            media.type,
                            conn
                        );
                    }
                }
            }

            // Otherwise, use the normally quoted message.
            if (!media && contextInfo.quotedMessage) {
                media = getMedia(contextInfo.quotedMessage);
            }

            if (!media) {
                return reply(
                    '❌ Media not found. Reply directly to the original photo or video and try again.'
                );
            }

            if (!buffer) {
                console.log('[SAVE] Downloading quoted media:', media.type);
                buffer = await downloadMedia(media.node, media.type);
            }

            const outgoing = makeMediaContent(
                media.type,
                media.node,
                buffer
            );

            await conn.sendMessage(destination, outgoing);

            console.log('[SAVE] Successfully sent to owner DM');

            return reply('✅ Media saved and sent to your private DM.');

        } catch (error) {
            console.error('[SAVE ERROR]', error?.stack || error);

            return reply(
                '❌ Could not save this media. Check the Render logs for SAVE ERROR.'
            );
        }
    }
};
