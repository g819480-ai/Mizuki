'use strict';

const fs = require('fs');
const path = require('path');

const { downloadMedia } = require('./plugins/media-downloader');

const COMMANDS = new Map();
const COMMAND_DIR = path.join(__dirname, 'commands');

/**
 * Register commands
 */
function register(command) {
    if (!command || !command.name || typeof command.execute !== 'function') {
        throw new TypeError('Each command needs a name and execute function.');
    }

    const names = [command.name, ...(command.aliases || [])]
        .map(name => String(name).toLowerCase().trim())
        .filter(Boolean);

    for (const name of names) {
        if (COMMANDS.has(name)) {
            throw new Error('Duplicate command name or alias: ' + name);
        }

        COMMANDS.set(name, command);
    }
}

/**
 * Load command files
 */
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
        console.log('[SCANTY COMMANDS] Loaded: ' + command.name);
    }

    console.log('[SCANTY COMMANDS] Ready: ' + files.length + ' command modules.');
}

/**
 * Unwrap WhatsApp message wrappers
 * Adapted from BWM-XMD Serializer.js
 */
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

/**
 * Check whether quoted media is view-once
 */
function isViewOnce(message) {
    if (!message || typeof message !== 'object') {
        return false;
    }

    if (
        message.viewOnceMessage ||
        message.viewOnceMessageV2 ||
        message.viewOnceMessageV2Extension
    ) {
        return true;
    }

    if (message.ephemeralMessage?.message) {
        return isViewOnce(message.ephemeralMessage.message);
    }

    return false;
}

/**
 * Extract message text
 */
function extractText(message) {
    const content = unwrapMessage(message?.message);

    if (!content || typeof content !== 'object') {
        return '';
    }

    return content.conversation
        || content.extendedTextMessage?.text
        || content.imageMessage?.caption
        || content.videoMessage?.caption
        || content.documentMessage?.caption
        || content.buttonsResponseMessage?.selectedButtonId
        || content.listResponseMessage?.singleSelectReply?.selectedRowId
        || content.templateButtonReplyMessage?.selectedId
        || '';
}

/**
 * BWM-style quoted-message serializer
 */
function serializeQuoted(message, conn) {
    const content = unwrapMessage(message?.message);

    for (const value of Object.values(content)) {
        const context = value?.contextInfo;
        const quotedContent = context?.quotedMessage;

        if (!quotedContent) continue;

        const viewOnce = isViewOnce(quotedContent);
        const quotedMessage = unwrapMessage(quotedContent);

        const mtype = Object.keys(quotedMessage).find(type =>
            type.endsWith('Message') || type === 'conversation'
        );

        if (!mtype) return null;

        const mediaTypes = {
            imageMessage: 'image',
            videoMessage: 'video',
            audioMessage: 'audio',
            documentMessage: 'document',
            stickerMessage: 'sticker'
        };

        const mediaType = mediaTypes[mtype] || null;

        const participant = context.participant || null;
        const stanzaId = context.stanzaId || null;

        const quoted = {
            type: viewOnce ? 'view_once' : 'normal',
            stanzaId,
            participant,
            message: quotedMessage,
            mtype,
            key: {
                id: stanzaId,
                remoteJid: message.key.remoteJid,
                participant,
                fromMe: false
            }
        };

        quoted.text =
            quotedMessage[mtype]?.text ||
            quotedMessage[mtype]?.description ||
            quotedMessage[mtype]?.caption ||
            quotedMessage[mtype] ||
            '';

        /**
         * Download quoted media
         * Uses SCANTY's shared downloader.
         */
        quoted.download = async () => {
            if (!mediaType) {
                throw new Error('Quoted message does not contain downloadable media.');
            }

            const node = quotedMessage[mtype];

            if (!node || typeof node !== 'object') {
                throw new Error('Quoted media content is missing.');
            }

            const buffer = await downloadMedia(
                conn,
                {
                    key: quoted.key,
                    message: quotedMessage
                },
                node,
                mediaType
            );

            return buffer;
        };

        return quoted;
    }

    return null;
}

/**
 * Find command prefix
 */
function findPrefix(body, configuredPattern) {
    try {
        const expression = new RegExp(configuredPattern || '^[.!;]');
        const match = String(body).trim().match(expression);

        return match ? match[0] : null;
    } catch (error) {
        console.error(
            '[SCANTY COMMANDS] Invalid HANDLERS pattern:',
            error.message
        );

        return null;
    }
}

/**
 * Normalize phone number
 */
function normalizeNumber(jid) {
    return String(jid || '')
        .split('@')[0]
        .split(':')[0]
        .replace(/\D/g, '');
}

/**
 * Get message sender
 */
function getSenderJid(message) {
    if (message.key?.fromMe) {
        return message.key.remoteJid;
    }

    return message.key?.participant
        || message.key?.remoteJid
        || '';
}

/**
 * Check sudo permission
 */
function isSudo(senderJid, config) {
    if (!config.SUDO) {
        return false;
    }

    const allowed = String(config.SUDO)
        .split(',')
        .map(normalizeNumber)
        .filter(Boolean);

    return allowed.includes(normalizeNumber(senderJid));
}

/**
 * Build command context
 */
function makeContext(conn, message, config, parsed) {
    const chatId = message.key.remoteJid;
    const senderJid = getSenderJid(message);
    const isGroup = chatId.endsWith('@g.us');

    const isOwner = Boolean(message.key.fromMe)
        || isSudo(senderJid, config)
        || (
            Boolean(conn.user?.jid)
            && normalizeNumber(senderJid) === normalizeNumber(conn.user.jid)
        );

    /**
     * BWM-style quoted message
     */
    const quoted = serializeQuoted(message, conn);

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
            { text: String(text) },
            { quoted: message }
        )
    };
}

/**
 * Check command permissions
 */
function isAllowed(command, context) {
    const mode = String(
        context.config.WORKTYPE || 'public'
    ).toLowerCase();

    if (command.ownerOnly && !context.isOwner) {
        return false;
    }

    if (mode === 'private' && !context.isOwner) {
        return false;
    }

    if (command.groupOnly && !context.isGroup) {
        return false;
    }

    if (command.privateOnly && context.isGroup) {
        return false;
    }

    return true;
}

/**
 * Load all commands
 */
loadCommands();

/**
 * Main message handler
 */
async function handleMessage(conn, message, config) {
    if (!message?.key?.remoteJid || !message.message) {
        return false;
    }

    if (message.key.remoteJid === 'status@broadcast') {
        return false;
    }

    const body = extractText(message);

    if (!body.trim()) {
        return false;
    }

    const prefix = findPrefix(body, config.HANDLERS);

    if (!prefix) {
        return false;
    }

    const input = body.trim().slice(prefix.length).trim();

    if (!input) {
        return false;
    }

    const parts = input.split(/\s+/);
    const name = parts.shift().toLowerCase();
    const command = COMMANDS.get(name);

    const context = makeContext(conn, message, config, {
        command: name,
        args: parts,
        prefix
    });

    /**
     * Allow original Mizuki commands
     * to handle unregistered commands.
     */
    if (!command) {
        console.log(
            '[SCANTY COMMANDS] Passing to Mizuki:',
            prefix + name
        );

        return false;
    }

    if (!isAllowed(command, context)) {
        if (
            String(config.WORKTYPE || 'public').toLowerCase()
            !== 'private'
        ) {
            await context.reply(
                '⚠️ You do not have permission to use this command.'
            );
        }

        console.log(
            '[SCANTY COMMANDS] Permission denied:',
            name,
            'from',
            context.senderJid
        );

        return true;
    }

    try {
        console.log(
            '[SCANTY COMMANDS] Running',
            prefix + name,
            'from',
            context.senderJid,
            'in',
            context.chatId
        );

        await command.execute(context);

    } catch (error) {
        console.error(
            '[SCANTY COMMANDS] Command failed:',
            name,
            error?.stack || error
        );

        try {
            await context.reply(
                '❌ The command failed. Please try again later.'
            );
        } catch (replyError) {
            console.error(
                '[SCANTY COMMANDS] Reply failed:',
                replyError?.message || replyError
            );
        }
    }

    return true;
}

module.exports = {
    handleMessage,
    register,
    commands: COMMANDS
};
