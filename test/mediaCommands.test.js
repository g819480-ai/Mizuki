'use strict';

const assert = require('node:assert/strict');
const Module = require('node:module');
const { test } = require('node:test');
const { generateWAMessageContent } = require('@whiskeysockets/baileys');
const saveCommand = require('../commands/save');
const vvCommand = require('../commands/vv');
const { saveStatus } = require('../plugins/status-cache');

function loadCommandHandler() {
    const originalLoad = Module._load;
    Module._load = function (request, parent, isMain) {
        // The test cache does not include this pre-existing sticker-command dependency.
        if (request === 'wa-sticker-formatter') {
            return {
                Sticker: class Sticker {},
                StickerTypes: { FULL: 'full' }
            };
        }
        return originalLoad.call(this, request, parent, isMain);
    };

    try {
        return require('../command-handler');
    } finally {
        Module._load = originalLoad;
    }
}

const commandHandler = loadCommandHandler();
const chatId = '120363000000000000@g.us';
const senderJid = '15551234567@s.whatsapp.net';
const sourceBytes = Buffer.from([0x00, 0x01, 0x02, 0xf0, 0xff]);
const thumbnail = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
const quietLogger = { trace() {}, debug() {}, info() {}, warn() {}, error() {} };

function makeMediaNode(type, overrides = {}) {
    return {
        mimetype: type === 'image' ? 'image/png' : 'video/mp4',
        caption: `Original ${type} caption`,
        jpegThumbnail: thumbnail,
        width: 640,
        height: 480,
        ...(type === 'video' ? { gifPlayback: true, seconds: 4 } : {}),
        ...overrides
    };
}

function makeIncoming(command, type, options = {}) {
    const node = options.node || makeMediaNode(type);
    const quotedMessage = options.quotedMessage || {
        viewOnceMessageV2: {
            message: { [`${type}Message`]: node }
        }
    };
    const incoming = {
        key: {
            remoteJid: chatId,
            id: `command-${command}-${type}`,
            participant: senderJid,
            fromMe: false
        },
        message: {
            extendedTextMessage: {
                text: `.${command}`,
                contextInfo: {
                    stanzaId: `source-${command}-${type}`,
                    participant: senderJid,
                    quotedMessage
                }
            }
        }
    };
    const sends = [];
    const downloads = [];
    const conn = {
        user: { jid: '15550000000@s.whatsapp.net' },
        downloadMediaMessage: async source => {
            downloads.push(source);
            return Buffer.from(sourceBytes);
        },
        sendMessage: async (jid, content, options) => {
            sends.push({ jid, content, options });
            return { key: { id: `sent-${sends.length}` } };
        }
    };

    return { incoming, conn, sends, downloads, node };
}

function mediaSend(sends, type) {
    return sends.find(item => Buffer.isBuffer(item.content?.[type]));
}

async function assertBaileysEncoding(payload, type, viewOnce) {
    const encoded = await generateWAMessageContent(payload, {
        upload: async () => ({
            mediaUrl: 'https://example.invalid/mock-upload',
            directPath: '/mock/media'
        }),
        logger: quietLogger
    });

    assert.equal(Boolean(encoded.viewOnceMessage), viewOnce);
    const message = viewOnce ? encoded.viewOnceMessage.message : encoded;
    const media = message[`${type}Message`];
    assert.ok(media, `Baileys should encode ${type}Message`);
    assert.equal(media.caption, payload.caption);
    return media;
}

test('save and vv are registered once with the native prefix command loader', () => {
    assert.equal(commandHandler.commands.get('save'), saveCommand);
    assert.equal(commandHandler.commands.get('savequoted'), saveCommand);
    assert.equal(commandHandler.commands.get('vv'), vvCommand);
    assert.equal(commandHandler.commands.get('viewonce'), vvCommand);
    assert.equal(vvCommand.ownerOnly, undefined);
});

test('save routes a quoted view-once image through the prefix handler and resends it normally', async () => {
    const { incoming, conn, sends, downloads, node } = makeIncoming('save', 'image');
    const handled = await commandHandler.handleMessage(conn, incoming, {
        HANDLERS: '^[.!;]',
        WORKTYPE: 'public',
        SUDO: ''
    });

    assert.equal(handled, true);
    assert.equal(downloads.length, 1);
    const sent = mediaSend(sends, 'image');
    assert.ok(sent);
    assert.equal(sent.jid, chatId);
    assert.deepEqual(sent.content.image, sourceBytes);
    assert.equal(sent.content.caption, node.caption);
    assert.equal(sent.content.mimetype, node.mimetype);
    assert.equal(sent.content.viewOnce, undefined);
    await assertBaileysEncoding(sent.content, 'image', false);
});

test('vv routes a quoted image through the prefix handler and Baileys encodes it as view-once', async () => {
    const { incoming, conn, sends, downloads, node } = makeIncoming('vv', 'image');
    const handled = await commandHandler.handleMessage(conn, incoming, {
        HANDLERS: '^[.!;]',
        WORKTYPE: 'public',
        SUDO: ''
    });

    assert.equal(handled, true);
    assert.equal(downloads.length, 1);
    const sent = mediaSend(sends, 'image');
    assert.ok(sent);
    assert.equal(sent.jid, chatId);
    assert.deepEqual(sent.content.image, sourceBytes);
    assert.equal(sent.content.caption, node.caption);
    assert.equal(sent.content.mimetype, node.mimetype);
    assert.equal(sent.content.viewOnce, true);
    await assertBaileysEncoding(sent.content, 'image', true);
});

test('vv preserves video bytes, caption, MIME type, and GIF metadata in the view-once wrapper', async () => {
    const { incoming, conn, sends, node } = makeIncoming('vv', 'video');
    await commandHandler.handleMessage(conn, incoming, {
        HANDLERS: '^[.!;]',
        WORKTYPE: 'public',
        SUDO: ''
    });

    const sent = mediaSend(sends, 'video');
    assert.ok(sent);
    assert.equal(sent.jid, chatId);
    assert.deepEqual(sent.content.video, sourceBytes);
    assert.equal(sent.content.caption, node.caption);
    assert.equal(sent.content.mimetype, node.mimetype);
    assert.equal(sent.content.gifPlayback, true);
    assert.equal(sent.content.viewOnce, true);
    const encodedMedia = await assertBaileysEncoding(sent.content, 'video', true);
    assert.equal(encodedMedia.gifPlayback, true);
});

test('save preserves video media and sends it without the view-once flag', async () => {
    const { incoming, conn, sends, node } = makeIncoming('save', 'video');
    await commandHandler.handleMessage(conn, incoming, {
        HANDLERS: '^[.!;]',
        WORKTYPE: 'public',
        SUDO: ''
    });

    const sent = mediaSend(sends, 'video');
    assert.ok(sent);
    assert.equal(sent.jid, chatId);
    assert.deepEqual(sent.content.video, sourceBytes);
    assert.equal(sent.content.caption, node.caption);
    assert.equal(sent.content.mimetype, node.mimetype);
    assert.equal(sent.content.gifPlayback, true);
    assert.equal(sent.content.viewOnce, undefined);
    await assertBaileysEncoding(sent.content, 'video', false);
});

test('save keeps the existing Status-cache delivery path to the bot owner', async () => {
    const statusId = `status-${Date.now()}-${Math.random()}`;
    const statusMessage = {
        key: {
            id: statusId,
            remoteJid: 'status@broadcast',
            participant: senderJid
        },
        message: { imageMessage: makeMediaNode('image') }
    };
    saveStatus(statusMessage);
    const sends = [];
    const conn = {
        user: { jid: '15550000000@s.whatsapp.net' },
        downloadMediaMessage: async () => Buffer.from(sourceBytes),
        sendMessage: async (jid, content, options) => {
            sends.push({ jid, content, options });
        }
    };
    const message = {
        key: { remoteJid: chatId, id: 'save-status-command' },
        message: {
            extendedTextMessage: {
                text: '.save',
                contextInfo: {
                    stanzaId: statusId,
                    participant: senderJid,
                    quotedMessage: { imageMessage: statusMessage.message.imageMessage }
                }
            }
        }
    };

    await commandHandler.handleMessage(conn, message, {
        HANDLERS: '^[.!;]',
        WORKTYPE: 'public',
        SUDO: ''
    });

    const sent = mediaSend(sends, 'image');
    assert.ok(sent);
    assert.equal(sent.jid, '15550000000@s.whatsapp.net');
    assert.deepEqual(sent.content.image, sourceBytes);
});

test('vv responds clearly to missing and unsupported quoted media', async () => {
    const sends = [];
    const replies = [];
    const conn = { sendMessage: async (jid, content) => sends.push({ jid, content }) };

    await vvCommand.execute({
        conn,
        message: { key: { remoteJid: chatId } },
        quoted: null,
        reply: async text => replies.push(text)
    });
    await vvCommand.execute({
        conn,
        message: { key: { remoteJid: chatId } },
        quoted: { message: { audioMessage: {} } },
        reply: async text => replies.push(text)
    });

    assert.match(replies[0], /Reply to an image or video/);
    assert.match(replies[1], /Unsupported media/);
    assert.equal(sends.length, 0);
});

test('save and vv report quoted media download failures without attempting to send', async () => {
    const sends = [];
    const replies = [];
    const conn = { sendMessage: async (jid, content) => sends.push({ jid, content }) };
    const quoted = {
        message: { imageMessage: makeMediaNode('image') },
        download: async () => { throw new Error('media expired'); }
    };
    const message = {
        key: { remoteJid: chatId },
        message: { conversation: '.save' }
    };
    const originalError = console.error;
    console.error = () => {};

    try {
        await saveCommand.execute({ conn, message: { ...message, quoted }, reply: async text => replies.push(text) });
        await vvCommand.execute({ conn, message, quoted, reply: async text => replies.push(text) });
    } finally {
        console.error = originalError;
    }

    assert.equal(sends.length, 0);
    assert.equal(replies.length, 2);
    assert.match(replies[0], /could not download or resend/i);
    assert.match(replies[1], /could not download or send/i);
});
