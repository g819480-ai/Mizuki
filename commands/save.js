
'use strict';

const { jidNormalizedUser } = require('@whiskeysockets/baileys');
const { getStatus } = require('../plugins/status-cache');
const { downloadMedia } = require('../plugins/media-downloader');

function unwrapMessage(message) {
    let content = message;

    while (content) {
        const wrapper = [
            'ephemeralMessage',
            'viewOnceMessage',
            'viewOnceMessageV2',
            'viewOnceMessageV2Extension',
            'documentWithCaptionMessage'
        ].find(type => content[type]?.message);

        if (!wrapper) break;
        content = content[wrapper].message;
    }

    return content || {};
}

function getMedia(message) {
    const content = unwrapMessage(message);

    const types = {
        imageMessage: 'image',
        videoMessage: 'video',
        audioMessage: 'audio',
        documentMessage: 'document',
        stickerMessage: 'sticker'
    };

    for (const [messageType, type] of Object.entries(types)) {
        if (content[messageType]) {
            return {
                type,
                node: content[messageType],
                messageType
            };
        }
    }

    return null;
}

function getContextInfo(message) {
    const content = unwrapMessage(message);

    for (const value of Object.values(content)) {
        if (value?.contextInfo?.quotedMessage) {
            return value.contextInfo;
        }
    }

    return null;
}

function makeMediaContent(type, node, buffer) {
    switch (type) {
        case 'image':
            return {
                image: buffer,
                caption: node.caption || '📥 Saved by SCANTY MD BOT',
                mimetype: node.mimetype || 'image/jpeg',
                ...(node.jpegThumbnail ? { jpegThumbnail: node.jpegThumbnail } : {}),
                ...(Number.isFinite(node.width) ? { width: node.width } : {}),
                ...(Number.isFinite(node.height) ? { height: node.height } : {})
            };

        case 'video':
            return {
                video: buffer,
                caption: node.caption || '📥 Saved by SCANTY MD BOT',
                mimetype: node.mimetype || 'video/mp4',
                ...(node.jpegThumbnail ? { jpegThumbnail: node.jpegThumbnail } : {}),
                ...(Number.isFinite(node.width) ? { width: node.width } : {}),
                ...(Number.isFinite(node.height) ? { height: node.height } : {}),
                gifPlayback: Boolean(node.gifPlayback)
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
            return {
                sticker: buffer
            };

        default:
            throw new Error('Unsupported media type: ' + type);
    }
}

module.exports = {
    name: 'save',
    aliases: ['savequoted'],
    description: 'Save quoted or WhatsApp Status media to owner DM',

    async execute({ conn, message, reply }) {
        try {
            console.log('[SAVE] BWM-style media handler started');

            let destination = message.key?.remoteJid;
            let savedStatusToOwner = false;
            const quoted = message.quoted;
            const contextInfo = getContextInfo(message.message);

            if (!destination) {
                return reply('❌ Could not identify this chat.');
            }

            if (!quoted && !contextInfo) {
                return reply(
                    '❌ Reply directly to a photo, video, audio, document or sticker with .save'
                );
            }

            let media = null;
            let buffer = null;

            /*
             * First: check the received WhatsApp Status cache.
             */
            if (contextInfo?.stanzaId) {
                const participant =
                    contextInfo.participant ||
                    contextInfo.remoteJid ||
                    null;

                const statusMessage = getStatus(
                    contextInfo.stanzaId,
                    participant
                );

                if (statusMessage) {
                    media = getMedia(statusMessage.message);

                    if (media) {
                        const ownerJid = conn.user?.jid || conn.user?.id;
                        if (ownerJid) {
                            destination = jidNormalizedUser(ownerJid);
                            savedStatusToOwner = true;
                        }

                        console.log('[SAVE] Found original media in Status cache');

                        buffer = await downloadMedia(
                            conn,
                            statusMessage,
                            media.node,
                            media.type
                        );
                    }
                }
            }

            /*
             * Second: use BWM-style serialized quoted media.
             */
            if (!media && quoted) {
                const quotedContent = quoted.message || {};
                const quotedMedia = getMedia(quotedContent);

                if (quotedMedia) {
                    media = quotedMedia;

                    console.log(
                        '[SAVE] Downloading with BWM-style quoted.download():',
                        media.type
                    );

                    if (typeof quoted.download === 'function') {
                        buffer = await quoted.download();
                    }
                }
            }

            /*
             * Third: use the original quoted message as fallback.
             */
            if (!media && contextInfo?.quotedMessage) {
                media = getMedia(contextInfo.quotedMessage);
            }

            if (!media) {
                return reply(
                    '❌ Media not found. Reply directly to the original photo or video and try again.'
                );
            }

            if (!buffer) {
                if (!contextInfo?.quotedMessage) {
                    throw new Error('Quoted media content is unavailable');
                }

                console.log('[SAVE] Using direct media downloader:', media.type);

                buffer = await downloadMedia(
                    conn,
                    {
                        key: {
                            remoteJid: message.key.remoteJid,
                            id: contextInfo.stanzaId,
                            participant: contextInfo.participant,
                            fromMe: false
                        },
                        message: contextInfo.quotedMessage
                    },
                    media.node,
                    media.type
                );
            }

            if (!Buffer.isBuffer(buffer) || !buffer.length) {
                throw new Error('Media download returned an empty buffer');
            }

            await conn.sendMessage(
                destination,
                makeMediaContent(media.type, media.node, buffer)
            );

            console.log(
                '[SAVE] Successfully saved:',
                media.type,
                buffer.length,
                'bytes'
            );

            return reply(savedStatusToOwner
                ? '✅ Status media saved to the bot owner’s private chat.'
                : '✅ Media restored as a normal message in this chat.');

        } catch (error) {
            console.error('[SAVE ERROR]', error?.stack || error);

            return reply(
                '❌ Could not download or resend this media. It may no longer be available; please try again.'
            );
        }
    }
};
