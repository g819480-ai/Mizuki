'use strict';

const {
    downloadMediaMessage,
    downloadContentFromMessage
} = require('@whiskeysockets/baileys');

async function downloadMedia(conn, message, node, type) {
    const errors = [];

    if (message && typeof downloadMediaMessage === 'function') {
        try {
            let buffer;

            if (typeof conn?.downloadMediaMessage === 'function') {
                buffer = await conn.downloadMediaMessage(message);
            } else {
                const socket = conn?.socket;

                buffer = await downloadMediaMessage(
                    message,
                    'buffer',
                    {},
                    {
                        logger: conn?.logger || console,
                        reuploadRequest:
                            typeof socket?.updateMediaMessage === 'function'
                                ? socket.updateMediaMessage.bind(socket)
                                : undefined
                    }
                );
            }

            if (Buffer.isBuffer(buffer) && buffer.length) {
                return buffer;
            }

            throw new Error('Full-message download returned an empty buffer');
        } catch (error) {
            errors.push(error);
            console.warn('[MEDIA DOWNLOADER] Primary download failed:', error.message);
        }
    }

    if (node) {
        try {
            const stream = await downloadContentFromMessage(node, type);
            const chunks = [];

            for await (const chunk of stream) {
                chunks.push(chunk);
            }

            const buffer = Buffer.concat(chunks);
            if (buffer.length) return buffer;

            throw new Error('Media stream returned an empty buffer');
        } catch (error) {
            errors.push(error);
            console.warn('[MEDIA DOWNLOADER] Fallback failed:', error.message);
        }
    }

    throw new Error(
        errors.map(error => error.message).join(' | ') ||
        'No media download method available'
    );
}

module.exports = { downloadMedia };
