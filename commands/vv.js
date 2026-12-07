'use strict';

const { downloadMedia } = require('../plugins/media-downloader');

function unwrapMessage(message) {
    let content = message;

    while (content && typeof content === 'object') {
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

function getMedia(quoted) {
    const content = unwrapMessage(quoted?.message);

    if (content.imageMessage) {
        return {
            type: 'image',
            node: content.imageMessage,
            content
        };
    }

    if (content.videoMessage) {
        return {
            type: 'video',
            node: content.videoMessage,
            content
        };
    }

    return null;
}

async function downloadQuotedMedia(conn, quoted, media) {
    const buffer = typeof quoted.download === 'function'
        ? await quoted.download()
        : await downloadMedia(
            conn,
            {
                key: quoted.key,
                message: media.content
            },
            media.node,
            media.type
        );

    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        throw new Error('Quoted media download returned an empty buffer');
    }

    return buffer;
}

function makeViewOncePayload(media, buffer) {
    const { type, node } = media;
    const payload = {
        [type]: buffer,
        mimetype: node.mimetype || (type === 'image' ? 'image/jpeg' : 'video/mp4'),
        viewOnce: true
    };

    if (typeof node.caption === 'string') {
        payload.caption = node.caption;
    }

    if (node.jpegThumbnail) {
        payload.jpegThumbnail = node.jpegThumbnail;
    }

    if (Number.isFinite(node.width)) {
        payload.width = node.width;
    }

    if (Number.isFinite(node.height)) {
        payload.height = node.height;
    }

    if (type === 'video') {
        payload.gifPlayback = Boolean(node.gifPlayback);
    }

    return payload;
}

module.exports = {
    name: 'vv',
    aliases: ['viewonce', 'view'],
    description: 'Resend a quoted image or video as a WhatsApp view-once message',

    async execute({ conn, message, quoted, reply }) {
        try {
            if (!quoted) {
                return reply('Reply to an image or video with .vv.');
            }

            const media = getMedia(quoted);
            if (!media) {
                return reply('Unsupported media. Reply to an image or video with .vv.');
            }

            const chatId = message.key?.remoteJid;
            if (!chatId) {
                return reply('Could not identify this chat.');
            }

            const buffer = await downloadQuotedMedia(conn, quoted, media);
            await conn.sendMessage(
                chatId,
                makeViewOncePayload(media, buffer),
                { quoted: message }
            );

            return reply(`✅ ${media.type === 'image' ? 'Image' : 'Video'} sent as view-once media.`);
        } catch (error) {
            console.error('[VV ERROR]', error?.stack || error);
            return reply('❌ Could not download or send this media. It may no longer be available; please try again.');
        }
    }
};
