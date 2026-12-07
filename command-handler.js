'use strict';

const fs = require('fs');
const path = require('path');
const { downloadMedia } = require('./plugins/media-downloader');

const COMMANDS = new Map();
const COMMAND_DIR = path.join(__dirname, 'commands');

/* =========================================================
 * COMMAND REGISTRATION
 * ========================================================= */

function register(command) {
    if (!command || !command.name || typeof command.execute !== 'function') {
        throw new TypeError('Each command needs a name and execute function.');
    }

    const aliases = [
        ...(Array.isArray(command.aliases)
            ? command.aliases
            : command.aliases ? [command.aliases] : []),
        ...(Array.isArray(command.alias)
            ? command.alias
            : command.alias ? [command.alias] : [])
    ];

    const names = [command.name, ...aliases]
        .map(name => String(name).toLowerCase().trim())
        .filter(Boolean);

    for (const name of names) {
        if (COMMANDS.has(name)) {
            throw new Error('Duplicate command name or alias: ' + name);
        }

        COMMANDS.set(name, command);
    }
}

function loadCommands() {
    if (!fs.existsSync(COMMAND_DIR)) {
        throw new Error('Missing commands directory: ' + COMMAND_DIR);
    }

    const files = fs.readdirSync(COMMAND_DIR)
        .filter(file => file.endsWith('.js'))
        .sort();

    for (const file of files) {
        const command = require(path.join(COMMAND_DIR, file));

        register(command);

        console.log(
            '[SCANTY COMMANDS] Loaded: ' + command.name
        );
    }

    console.log(
        '[SCANTY COMMANDS] Ready: ' + files.length + ' command modules.'
    );
}

/* =========================================================
 * MESSAGE UNWRAPPING
 * BWM-XMD STYLE
 * ========================================================= */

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

        if (!wrapper) {
            break;
        }

        content = content[wrapper].message;
    }

    return content || {};
}

/* =========================================================
 * TEXT EXTRACTION
 * ========================================================= */

function extractText(message) {
    const content = unwrapMessage(message?.message);

    if (!content || typeof content !== 'object') {
        return '';
    }

    return (
        content.conversation ||
        content.extendedTextMessage?.text ||
        content.imageMessage?.caption ||
        content.videoMessage?.caption ||
        content.documentMessage?.caption ||
        content.audioMessage?.caption ||
        content.buttonsResponseMessage?.selectedButtonId ||
        content.listResponseMessage?.singleSelectReply?.selectedRowId ||
        content.templateButtonReplyMessage?.selectedId ||
        ''
    );
}

/* =========================================================
 * PREFIX
 * ========================================================= */

function findPrefix(body, configuredPattern) {
    try {
        const expression = new RegExp(
            configuredPattern || '^[.!;]'
        );

        const match = String(body)
            .trim()
            .match(expression);

        return match ? match[0] : null;

    } catch (error) {
        console.error(
            '[SCANTY COMMANDS] Invalid HANDLERS pattern:',
            error.message
        );

        return null;
    }
}

/* =========================================================
 * JID HELPERS
 * ========================================================= */

function normalizeNumber(jid) {
    return String(jid || '')
        .split('@')[0]
        .split(':')[0]
        .replace(/\D/g, '');
}

function getSenderJid(message) {
    if (message.key?.fromMe) {
        return message.key.remoteJid;
    }

    return (
        message.key?.participant ||
        message.key?.remoteJid ||
        ''
    );
}

function isSudo(senderJid, config) {
    if (!config.SUDO) {
        return false;
    }

    const allowed = String(config.SUDO)
        .split(',')
        .map(normalizeNumber)
        .filter(Boolean);

    return allowed.includes(
        normalizeNumber(senderJid)
    );
}

/* =========================================================
 * MEDIA TYPE
 * ========================================================= */

function getMediaType(message) {
    const content = unwrapMessage(message);

    const mediaTypes = {
        imageMessage: 'image',
        videoMessage: 'video',
        audioMessage: 'audio',
        documentMessage: 'document',
        stickerMessage: 'sticker'
    };

    for (const [messageType, type] of Object.entries(mediaTypes)) {
        if (content[messageType]) {
            return {
                type,
                messageType,
                node: content[messageType]
            };
        }
    }

    return null;
}

/* =========================================================
 * QUOTED MESSAGE EXTRACTION
 * BWM-XMD STYLE
 * ========================================================= */

function getContextInfo(message) {
    const content = unwrapMessage(message);

    for (const value of Object.values(content)) {
        if (
            value &&
            typeof value === 'object' &&
            value.contextInfo?.quotedMessage
        ) {
            return value.contextInfo;
        }
    }

    return null;
}

/* =========================================================
 * SERIALIZE QUOTED MESSAGE
 * ========================================================= */

function serializeQuoted(message, conn) {
    const contextInfo = getContextInfo(message);

    if (!contextInfo?.quotedMessage) {
        return null;
    }

    const rawQuotedMessage = contextInfo.quotedMessage;
    const quotedMessage = unwrapMessage(rawQuotedMessage);

    const media = getMediaType(quotedMessage);

    let type = 'normal';

    if (
        rawQuotedMessage?.viewOnceMessage ||
        rawQuotedMessage?.viewOnceMessageV2 ||
        rawQuotedMessage?.viewOnceMessageV2Extension
    ) {
        type = 'view_once';
    }

    const stanzaId = contextInfo.stanzaId;

    const participant =
        contextInfo.participant ||
        contextInfo.remoteJid ||
        message.key?.participant ||
        message.key?.remoteJid ||
        null;

    const remoteJid =
        message.key?.remoteJid ||
        contextInfo.remoteJid ||
        participant ||
        null;

    const quoted = {
        type,
        stanzaId,
        participant,
        remoteJid,

        message: quotedMessage,

        mtype: media?.messageType || (
            Object.keys(quotedMessage)[0] || ''
        ),

        key: {
            remoteJid,
            id: stanzaId,
            participant,
            fromMe: false
        },

        text:
            quotedMessage.conversation ||
            quotedMessage.extendedTextMessage?.text ||
            quotedMessage.imageMessage?.caption ||
            quotedMessage.videoMessage?.caption ||
            quotedMessage.documentMessage?.caption ||
            quotedMessage.audioMessage?.caption ||
            '',

        download: async () => {
            if (!media) {
                throw new Error(
                    'Quoted message does not contain downloadable media'
                );
            }

            console.log(
                '[QUOTED] Downloading quoted media:',
                media.type
            );

            return downloadMedia(
                conn,
                {
                    key: {
                        remoteJid,
                        id: stanzaId,
                        participant,
                        fromMe: false
                    },
                    message: quotedMessage
                },
                media.node,
                media.type
            );
        }
    };

    return quoted;
}

/* =========================================================
 * COMMAND CONTEXT
 * ========================================================= */

function makeContext(conn, message, config, parsed) {
    const chatId = message.key.remoteJid;

    const senderJid = getSenderJid(message);

    const isGroup =
        String(chatId || '').endsWith('@g.us');

    const isOwner =
        Boolean(message.key.fromMe) ||
        isSudo(senderJid, config) ||
        (
            Boolean(conn.user?.jid) &&
            normalizeNumber(senderJid) ===
            normalizeNumber(conn.user.jid)
        );

    /*
     * IMPORTANT:
     * This is the BWM-style quoted-message bridge.
     */
    const quoted = serializeQuoted(
        message.message,
        conn
    );

    /*
     * Make it available directly on the original
     * message object as well.
     *
     * .save uses message.quoted
     * .vv receives quoted from the context
     */
    message.quoted = quoted;

    return {
        conn,
        message,
        quoted,

        config,

        chatId,
        senderJid,

        isGroup,
        isOwner,

        command: parsed.command,
        args: parsed.args,
        text: parsed.args.join(' '),
        prefix: parsed.prefix,

        commands: COMMANDS,

        reply: text => conn.sendMessage(
            chatId,
            {
                text: String(text)
            },
            {
                quoted: message
            }
        )
    };
}

/* =========================================================
 * PERMISSION CHECK
 * ========================================================= */

function isAllowed(command, context) {
    const mode = String(
        context.config.WORKTYPE || 'public'
    ).toLowerCase();

    if (command.ownerOnly && !context.isOwner) {
        return false;
    }

    if (
        mode === 'private' &&
        !context.isOwner
    ) {
        return false;
    }

    if (
        command.groupOnly &&
        !context.isGroup
    ) {
        return false;
    }

    if (
        command.privateOnly &&
        context.isGroup
    ) {
        return false;
    }

    return true;
}

/* =========================================================
 * LOAD COMMANDS
 * ========================================================= */

loadCommands();

/* =========================================================
 * MESSAGE HANDLER
 * ========================================================= */

async function handleMessage(conn, message, config) {
    if (
        !message?.key?.remoteJid ||
        !message.message
    ) {
        return false;
    }

    /*
     * Never process WhatsApp status messages
     * as commands.
     */
    if (
        message.key.remoteJid === 'status@broadcast'
    ) {
        return false;
    }

    const body = extractText(message);

    if (!body.trim()) {
        return false;
    }

    const prefix = findPrefix(
        body,
        config.HANDLERS
    );

    if (!prefix) {
        return false;
    }

    const input = body
        .trim()
        .slice(prefix.length)
        .trim();

    if (!input) {
        return false;
    }

    const parts = input.split(/\s+/);

    const name = parts
        .shift()
        .toLowerCase();

    const command = COMMANDS.get(name);

    const context = makeContext(
        conn,
        message,
        config,
        {
            command: name,
            args: parts,
            prefix
        }
    );

    /*
     * Allow original Mizuki commands
     * to handle unregistered commands.
     */
    if (!command) {
        return false;
    }

    try {
        console.log(
            '[SCANTY COMMANDS] Received:',
            command.name,
            context.isGroup ? '(group)' : '(private)'
        );

        if (!isAllowed(command, context)) {
            if (
                String(
                    config.WORKTYPE || 'public'
                ).toLowerCase() !== 'private'
            ) {
                await context.reply(
                    '⚠️ You do not have permission to use this command.'
                );
            }

            console.log(
                '[SCANTY COMMANDS] Permission denied:',
                command.name
            );

            return true;
        }

        console.log(
            '[SCANTY COMMANDS] Starting:',
            command.name
        );

        if (context.quoted) {
            console.log(
                '[SCANTY QUOTED] Found quoted message:',
                context.quoted.mtype,
                'type:',
                context.quoted.type
            );
        }

        await command.execute(context);

        console.log(
            '[SCANTY COMMANDS] Completed:',
            command.name
        );

    } catch (error) {
        console.error(
            '[SCANTY COMMANDS] Command failed:',
            command.name,
            error?.name || 'Error'
        );

        try {
            await context.reply(
                '❌ The command failed. Please try again later.'
            );
        } catch (replyError) {
            console.error(
                '[SCANTY COMMANDS] Reply failed:',
                replyError?.name || 'Error'
            );
        }
    }

    return true;
}

/* =========================================================
 * EXPORTS
 * ========================================================= */

module.exports = {
    handleMessage,
    register,
    commands: COMMANDS
};
