'use strict';

const assert = require('node:assert/strict');
const Module = require('node:module');
const { test } = require('node:test');
const menuCommand = require('../commands/menu');

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
    if (request === 'wa-sticker-formatter') {
        return {
            Sticker: class Sticker {},
            StickerTypes: { FULL: 'full' }
        };
    }
    return originalLoad.call(this, request, parent, isMain);
};

let commandHandler;
try {
    commandHandler = require('../command-handler');
} finally {
    Module._load = originalLoad;
}

const config = {
    HANDLERS: '^[.!;]',
    WORKTYPE: 'public',
    SUDO: ''
};

function incoming(text, remoteJid, participant) {
    return {
        key: { remoteJid, participant, fromMe: false },
        message: { conversation: text }
    };
}

test('legacy singular aliases and plural aliases are registered and executable', async () => {
    assert.equal(commandHandler.commands.get('confess'), commandHandler.commands.get('confession'));
    assert.equal(commandHandler.commands.get('fakechat'), commandHandler.commands.get('chatfake'));

    const replies = [];
    const conn = {
        sendMessage: async (jid, content) => replies.push({ jid, content })
    };

    assert.equal(await commandHandler.handleMessage(
        conn,
        incoming('.confession', '15550000001@s.whatsapp.net'),
        config
    ), true);
    assert.equal(await commandHandler.handleMessage(
        conn,
        incoming('.chatfake', '15550000002@s.whatsapp.net'),
        config
    ), true);
    assert.equal(replies.length, 2);
    assert.ok(replies.every(item => typeof item.content.text === 'string' && item.content.text.length > 0));
});

test('menu includes the requested professional upgrade announcement and existing media commands', async () => {
    let output = '';
    await menuCommand.execute({
        prefix: '.',
        reply: async text => { output = text; }
    });

    const announcement = `╭━━━〔 ✨ SCANTY MD BOT – SYSTEM UPGRADE ✨ 〕━━━╮

🚀 WELCOME TO THE NEW SCANTY MD BOT!

A new chapter begins! SCANTY MD BOT has received a major upgrade, delivering a more refined, powerful and reliable WhatsApp bot experience.

🔥 WHAT’S NEW?

◆ Improved performance and stability
◆ Enhanced command functionality
◆ Refined user experience
◆ Updated features and optimizations
◆ Better overall system reliability

━━━━━━━━━━━━━━━━━━━━

💎 SCANTY MD BOT
MORE POWER. MORE FEATURES. BETTER EXPERIENCE.

Thank you for choosing SCANTY MD BOT and being part of our growing community.

👨‍💻 Developed & Maintained by the SCANTY MD BOT Team

╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯

`;

    assert.ok(output.startsWith(announcement));
    assert.ok(output.includes('.save'));
    assert.ok(output.includes('.vv'));
});

test('a rejected command is contained and a following command still executes', async () => {
    const failureName = 'reliability-failure-probe';
    commandHandler.register({
        name: failureName,
        execute: async () => { throw new Error('private detail must not be returned'); }
    });

    const replies = [];
    const conn = {
        sendMessage: async (jid, content) => replies.push({ jid, content })
    };
    const originalError = console.error;
    console.error = () => {};
    try {
        assert.equal(await commandHandler.handleMessage(
            conn,
            incoming(`.${failureName}`, '15550000003@s.whatsapp.net'),
            config
        ), true);
        assert.equal(await commandHandler.handleMessage(
            conn,
            incoming('.confession', '15550000003@s.whatsapp.net'),
            config
        ), true);
    } finally {
        console.error = originalError;
    }

    assert.equal(replies.length, 2);
    assert.match(replies[0].content.text, /command failed/i);
    assert.doesNotMatch(replies[0].content.text, /private detail/);
    assert.ok(replies[1].content.text.length > 0);
});

test('concurrent commands preserve each user and chat context', async () => {
    const name = 'reliability-concurrency-probe';
    const seen = [];
    commandHandler.register({
        name,
        execute: async context => {
            await new Promise(resolve => setTimeout(resolve, context.text === 'first' ? 15 : 1));
            seen.push({ chatId: context.chatId, senderJid: context.senderJid, text: context.text });
        }
    });

    const conn = { user: { jid: '15550000000@s.whatsapp.net' }, sendMessage: async () => {} };
    await Promise.all([
        commandHandler.handleMessage(
            conn,
            incoming(`.${name} first`, '15550000011@s.whatsapp.net'),
            config
        ),
        commandHandler.handleMessage(
            conn,
            incoming(`.${name} second`, '120363000000000000@g.us', '15550000022@s.whatsapp.net'),
            config
        )
    ]);

    assert.deepEqual(seen.sort((a, b) => a.text.localeCompare(b.text)), [
        { chatId: '15550000011@s.whatsapp.net', senderJid: '15550000011@s.whatsapp.net', text: 'first' },
        { chatId: '120363000000000000@g.us', senderJid: '15550000022@s.whatsapp.net', text: 'second' }
    ]);
});
