
'use strict';

const {
    jidNormalizedUser
} = require('@whiskeysockets/baileys');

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
        documentMessage: 'document'
    };

    for (const [messageType, type] of Object.entries(types)) {
        if (content[messageType]) {
            return {
                type,
                node: content[messageType]
            };
        }
    }

    return null;
}

function getEmoji(args) {
    return args.find(arg =>
        /\p{Extended_Pictographic}/u.test(arg)
    ) || '👁️';
}

module.exports = {
    name: 'vv',
    aliases: ['viewonce', 'view'],
    description: 'Save quoted view-once media to owner DM',
    ownerOnly: true,

    async execute({ conn, message, quoted, args, reply }) {
        try {
            console.log('[VV] BWM-style handler started');

            if (!quoted) {
                return reply(
                    '👁️ Reply directly to a view-once picture or video with .vv'
                );
            }

            if (quoted.type !== 'view_once') {
                return reply(
                    '⚠️ The replied message is not recognized as view-once media.'
                );
            }

            const media = getMedia(quoted.message);

            if (!media) {
                return reply(
                    '⚠️ Unsupported media. Reply to a view-once picture or video.'
                );
            }

            const ownerJid = conn.user?.jid || conn.user?.id;

            if (!ownerJid) {
                return reply('❌ Could not identify the bot account.');
            }

            const destination = jidNormalizedUser(ownerJid);
            const emoji = getEmoji(args || []);

            let buffer;

            console.log('[VV] Downloading quoted media:', media.type);

            if (typeof quoted.download === 'function') {
                buffer = await quoted.download();
            } else {
                buffer = await downloadMedia(
                    conn,
                    {
                        key: quoted.key,
                        message: quoted.message
                    },
                    media.node,
                    media.type
                );
            }

            if (!Buffer.isBuffer(buffer) || !buffer.length) {
                throw new Error('View-once download returned an empty buffer');
            }

            const original = media.node;

            const mimetype = original.mimetype ||
                (media.type === 'image' ? 'image/jpeg' :
                 media.type === 'video' ? 'video/mp4' :
                 media.type === 'audio' ? 'audio/mpeg' :
                 'application/octet-stream');

            let payload;

            if (media.type === 'image') {
                payload = {
                    image: buffer,
                    mimetype,
                    caption: emoji
                };
            } else if (media.type === 'video') {
                payload = {
                    video: buffer,
                    mimetype,
                    caption: emoji
                };
            } else if (media.type === 'audio') {
                payload = {
                    audio: buffer,
                    mimetype,
                    ptt: Boolean(original.ptt)
                };
            } else {
                payload = {
                    document: buffer,
                    mimetype,
                    fileName: original.fileName || 'SCANTY-VV'
                };
            }

            await conn.sendMessage(destination, payload);

            console.log(
                '[VV] Successfully sent:',
                media.type,
                buffer.length,
                'bytes'
            );

            return reply('✅ View-once media saved to your private DM.');

        } catch (error) {
            console.error('[VV ERROR]', error?.stack || error);

            return reply(
                '❌ Could not retrieve this media. Check Render logs for VV ERROR.'
            );
        }
    }
};
