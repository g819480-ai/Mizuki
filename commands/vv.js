
'use strict';

const {
    downloadMediaMessage,
    downloadContentFromMessage,
    jidNormalizedUser
} = require('@whiskeysockets/baileys');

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

function getQuotedMessage(message) {
    const content = message?.message || {};

    for (const value of Object.values(content)) {
        const context = value?.contextInfo;

        if (context?.quotedMessage) {
            return {
                key: {
                    remoteJid: message.key.remoteJid,
                    id: context.stanzaId,
                    participant: context.participant,
                    fromMe: false
                },
                message: context.quotedMessage
            };
        }
    }

    return null;
}

function getMedia(message) {
    const content = unwrapMessage(message?.message);

    for (const type of ['image', 'video', 'audio', 'document']) {
        const node = content[`${type}Message`];

        if (node) {
            return { type, node, content };
        }
    }

    return null;
}

async function downloadMedia(quoted, media) {
    try {
        const buffer = await downloadMediaMessage(
            quoted,
            'buffer',
            {},
            {
                logger: console
            }
        );

        if (Buffer.isBuffer(buffer) && buffer.length) {
            return buffer;
        }
    } catch (error) {
        console.log('[VV] Primary download failed:', error.message);
    }

    const stream = await downloadContentFromMessage(
        media.node,
        media.type
    );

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

    async execute({ conn, message, args, reply }) {
        try {
            const quoted = getQuotedMessage(message);

            if (!quoted) {
                return reply(
                    '👁️ Reply directly to a view-once picture or video with .vv'
                );
            }

            const media = getMedia(quoted);

            if (!media) {
                return reply(
                    '⚠️ The replied message does not contain supported media.'
                );
            }

            const ownerJid = conn.user?.jid || conn.user?.id;

            if (!ownerJid) {
                return reply('❌ Could not identify the bot account.');
            }

            const destination = jidNormalizedUser(ownerJid);
            const emoji = getEmoji(args);

            console.log('[VV] Downloading quoted media:', media.type);

            const buffer = await downloadMedia(quoted, media);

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

            await conn.sendMessage(destination, {
                text: `${emoji} View-once media saved.`
            });

            await conn.sendMessage(destination, payload);

            console.log('[VV] Successfully sent media to owner DM');

            return reply('✅ View-once media saved to your private DM.');

        } catch (error) {
            console.error('[VV ERROR]', error?.stack || error);

            return reply(
                '❌ Could not retrieve this media. Check the Render logs for VV ERROR.'
            );
        }
    }
};
