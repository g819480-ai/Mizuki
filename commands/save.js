
'use strict';

const {
    downloadContentFromMessage,
    jidNormalizedUser
} = require('@whiskeysockets/baileys');

const { getStatus } = require('../plugins/status-cache');

function unwrapMessage(message) {
    if (!message) return null;

    for (const type of [
        'ephemeralMessage',
        'viewOnceMessage',
        'viewOnceMessageV2',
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
        if (node) return { type, node };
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
    description: "Save quoted or Status media to the owner's DM",

    async execute({ conn, message, reply }) {
        try {
            console.log('[SAVE] Command reached');

            const ownerJid = conn.user?.jid || conn.user?.id;

            if (!ownerJid) {
                return reply('❌ Could not identify the bot owner.');
            }

            const destination = jidNormalizedUser(ownerJid);

            const content = unwrapMessage(message.message);

            const contextInfo =
                content?.extendedTextMessage?.contextInfo ||
                content?.imageMessage?.contextInfo ||
                content?.videoMessage?.contextInfo;

            if (!contextInfo) {
                return reply(
                    '❌ Reply directly to a photo, video, or other media with .save'
                );
            }

            let media = null;
            let sourceMessage = null;

            // Try cached Status media first.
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
                    sourceMessage = media?.node || null;
                }
            }

            // Otherwise use normally quoted media.
            if (!media && contextInfo.quotedMessage) {
                media = getMedia(contextInfo.quotedMessage);
                sourceMessage = media?.node || null;
            }

            if (!media || !sourceMessage) {
                return reply(
                    '❌ Media not found. Reply directly to the original photo or video and try again.'
                );
            }

            console.log('[SAVE] Downloading:', media.type);

            const buffer = await downloadMedia(
                media.node,
                media.type
            );

            const outgoing = makeMediaContent(
                media.type,
                media.node,
                buffer
            );

            await conn.sendMessage(destination, outgoing);

            console.log('[SAVE] Successfully sent to owner DM');

            return reply('✅ Media saved and sent to your private DM.');

        } catch (error) {
            console.error(
                '[SAVE ERROR]',
                error?.stack || error
            );

            return reply(
                '❌ Could not save this media. Check the Render logs for the SAVE ERROR.'
            );
        }
    }
};
