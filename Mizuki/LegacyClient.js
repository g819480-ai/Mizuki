/*
 * ==========================================================
 * SCANTY MD BOT
 * LegacyClient
 *
 * BWM-XMD connection pattern adapted for SCANTY:
 * - fetchLatestBaileysVersion()
 * - version passed to makeWASocket()
 * - MongoDB persistent authentication
 * - message retry/getMessage store
 *
 * IMPORTANT:
 * - Do NOT use useMultiFileAuthState()
 * - Do NOT delete MongoDB auth data
 * - Do NOT store WhatsApp credentials on disk
 * ==========================================================
 */

'use strict';

const EventEmitter = require('events');
const fs = require('fs');
const pino = require('pino');

const {
    default: makeWASocket,
    downloadMediaMessage,
    Browsers,
    DisconnectReason,
    makeCacheableSignalKeyStore,
    fetchLatestBaileysVersion
} = require('@whiskeysockets/baileys');

const {
    useMongoDBAuthState
} = require('./mongoAuth');

/*
 * ==========================================================
 * COMPATIBILITY CONSTANTS
 * ==========================================================
 */

const MessageType = {
    text: 'text',
    image: 'image',
    video: 'video'
};

const Mimetype = {
    png: 'image/png',
    gif: 'image/gif'
};

const Presence = {
    available: 'available',
    unavailable: 'unavailable',
    composing: 'composing',
    recording: 'recording'
};

/*
 * ==========================================================
 * RETRY COUNTER
 * ==========================================================
 */

const msgRetryCounterCache = new Map();

const retryCache = {
    get(key) {
        return msgRetryCounterCache.get(key);
    },

    set(key, value) {
        msgRetryCounterCache.set(key, value);

        if (msgRetryCounterCache.size > 5000) {
            const oldestKey =
                msgRetryCounterCache.keys().next().value;

            if (oldestKey !== undefined) {
                msgRetryCounterCache.delete(oldestKey);
            }
        }

        return true;
    },

    del(key) {
        msgRetryCounterCache.delete(key);
        return true;
    },

    flushAll() {
        msgRetryCounterCache.clear();
        return true;
    }
};

/*
 * ==========================================================
 * MESSAGE RETRY STORE — LID / PN ALIASES
 * ==========================================================
 */

const messageRetryStore = new Map();

function normalizeRetryJid(jid) {
    if (!jid || typeof jid !== 'string') {
        return null;
    }

    return jid.trim().toLowerCase();
}

function makeMessageStoreKey(key) {
    if (!key || !key.id) {
        return null;
    }

    const id = String(key.id);

    const remoteJid = normalizeRetryJid(key.remoteJid);
    if (remoteJid) {
        return `${remoteJid}:${id}`;
    }

    const participant = normalizeRetryJid(key.participant);
    if (participant) {
        return `${participant}:${id}`;
    }

    const participantPn = normalizeRetryJid(key.participantPn);
    if (participantPn) {
        return `${participantPn}:${id}`;
    }

    return null;
}

function storeRetryAlias(jid, id, message) {
    const normalizedJid = normalizeRetryJid(jid);

    if (!normalizedJid || !id || !message) {
        return;
    }

    messageRetryStore.set(
        `${normalizedJid}:${id}`,
        message
    );
}

function storeMessageForRetry(message) {
    if (
        !message?.key?.id ||
        !message?.message ||
        typeof message.message !== 'object'
    ) {
        return;
    }

    const key = message.key;
    const id = String(key.id);
    const payload = message.message;

    const primaryKey = makeMessageStoreKey(key);

    if (primaryKey) {
        messageRetryStore.set(primaryKey, payload);
    }

    // Keep every available WhatsApp JID representation.
    storeRetryAlias(key.remoteJid, id, payload);
    storeRetryAlias(key.participant, id, payload);
    storeRetryAlias(key.participantPn, id, payload);

    while (messageRetryStore.size > 10000) {
        const oldestKey =
            messageRetryStore.keys().next().value;

        if (oldestKey === undefined) {
            break;
        }

        messageRetryStore.delete(oldestKey);
    }
}

async function getMessageForRetry(key) {
    if (!key || !key.id) {
        return undefined;
    }

    const id = String(key.id);

    const possibleJids = [
        key.remoteJid,
        key.participant,
        key.participantPn
    ]
        .map(normalizeRetryJid)
        .filter(Boolean);

    const uniqueJids = [...new Set(possibleJids)];

    // First try exact JID aliases.
    for (const jid of uniqueJids) {
        const storeKey = `${jid}:${id}`;
        const message = messageRetryStore.get(storeKey);

        if (message) {
            console.log(`[SCANTY RETRY] Message found: ${storeKey}`);
            return message;
        }
    }

    // Last-resort lookup by message ID for LID/PN mismatches.
    for (const [storeKey, message] of messageRetryStore) {
        if (storeKey.endsWith(`:${id}`)) {
            console.log(
                `[SCANTY RETRY] Message found by ID alias: ${storeKey}`
            );
            return message;
        }
    }

    console.warn(
        '[SCANTY RETRY] Message not found:',
        JSON.stringify({
            id: key.id,
            remoteJid: key.remoteJid,
            participant: key.participant,
            participantPn: key.participantPn,
            fromMe: key.fromMe
        })
    );

    return undefined;
}

/*
 * ==========================================================
 * MESSAGE VALIDATION
 * ==========================================================
 */

function hasUsableMessagePayload(message) {
    return !!(
        message &&
        message.message &&
        typeof message.message === 'object' &&
        Object.keys(message.message).length > 0
    );
}

/*
 * ==========================================================
 * JID HELPERS
 * ==========================================================
 */

function isLidJid(jid) {
    return (
        typeof jid === 'string' &&
        jid.endsWith('@lid')
    );
}

function isUserJid(jid) {
    return (
        typeof jid === 'string' &&
        jid.endsWith('@s.whatsapp.net')
    );
}

function getRemoteJid(message) {
    return (
        message?.key?.remoteJid ||
        message?.key?.participant ||
        message?.key?.participantPn ||
        null
    );
}

function getMessageParticipant(message) {
    return (
        message?.key?.participantPn ||
        message?.key?.participant ||
        message?.key?.remoteJid ||
        null
    );
}

/*
 * ==========================================================
 * LEGACY CLIENT
 * ==========================================================
 */

class LegacyClient extends EventEmitter {

    constructor() {
        super();

        this.socket = null;
        this.user = null;

        this.version = [
            2,
            3000,
            0
        ];

        this.logger = {
            level: 'warn'
        };

        this.chats = new Map();
        this.lastMessages = new Map();

        this.authStorage = null;

        this.reconnectTimer = null;
        this.reconnectAttempts = 0;
        this.connectingPromise = null;

        this.shouldReconnect = true;
        this.connectionOpen = false;
        this.lastCloseHandled = false;
    }

    /*
     * ======================================================
     * LEGACY COMPATIBILITY
     * ======================================================
     */

    loadAuthInfo() {
        return true;
    }

    base64EncodedAuthInfo() {
        return null;
    }

    /*
     * ======================================================
     * CONNECT
     * ======================================================
     */

    async connect() {

        this.shouldReconnect = true;

        if (this.connectingPromise) {
            return this.connectingPromise;
        }

        if (
            this.socket &&
            (
                this.socket.ws?.isOpen === true ||
                this.socket.ws?.readyState === 1
            )
        ) {
            return this.socket;
        }

        this.connectingPromise =
            (async () => {

                /*
                 * ==================================================
                 * LOAD MONGODB AUTH
                 * ==================================================
                 */

                if (!this.authStorage) {
                    this.authStorage =
                        await useMongoDBAuthState();
                }

                this.emit('connecting');

                this.connectionOpen = false;
                this.lastCloseHandled = false;

                /*
                 * ==================================================
                 * FETCH CURRENT BAILEYS VERSION
                 * ==================================================
                 */

                let baileysVersion;

                try {

                    const latest =
                        await fetchLatestBaileysVersion();

                    if (
                        latest &&
                        Array.isArray(latest.version)
                    ) {

                        baileysVersion =
                            latest.version;

                        this.version =
                            latest.version;



                                            console.log(
                            `[SCANTY] Using latest Baileys version: ${latest.version.join('.')}`
                        );

                        console.log(
                            `[SCANTY] WhatsApp version is latest: ${Boolean(latest.isLatest)}`
                        );
                    }

                } catch (error) {

                    console.warn(
                        '[SCANTY] Could not fetch latest Baileys version:',
                        error?.message ||
                        error
                    );
                }

                /*
                 * ==================================================
                 * AUTH STATE
                 * ==================================================
                 */

                const authState = {
                    creds:
                        this.authStorage.state.creds,

                    keys:
                        makeCacheableSignalKeyStore(
                            this.authStorage.state.keys,
                            pino({
                                level:
                                    this.logger.level ||
                                    'warn'
                            })
                        )
                };

                /*
                 * ==================================================
                 * SOCKET OPTIONS
                 * ==================================================
                 */

                const socketOptions = {

                    auth:
                        authState,

                    browser:
                        Browsers.ubuntu(
                            'SCANTY MD BOT'
                        ),

                    printQRInTerminal:
                        false,

                    markOnlineOnConnect:
                        false,

                    syncFullHistory:
                        false,

                    msgRetryCounterCache:
                        retryCache,

                    maxMsgRetryCount:
                        5,

                    retryRequestDelayMs:
                        500,

                    enableAutoSessionRecreation:
                        true,

                    enableRecentMessageCache:
                        true,

                    getMessage:
                        async (key) => {
                            return getMessageForRetry(
                                key
                            );
                        },

                    logger:
                        pino({
                            level:
                                this.logger.level ||
                                'warn'
                        })
                };

                /*
                 * ==================================================
                 * BAILEYS VERSION
                 * ==================================================
                 */

                if (
                    Array.isArray(
                        baileysVersion
                    ) &&
                    baileysVersion.length >= 3
                ) {

                    socketOptions.version =
                        baileysVersion;
                }

                /*
                 * ==================================================
                 * CREATE SOCKET
                 * ==================================================
                 */

                const socket =
                    makeWASocket(
                        socketOptions
                    );

                this.socket =
                    socket;

                /*
                 * ==================================================
                 * CREDENTIAL UPDATES
                 * ==================================================
                 */

                socket.ev.on(
                    'creds.update',
                    async () => {

                        try {

                            await this
                                .authStorage
                                .saveCreds();

                        } catch (error) {

                            console.error(
                                'SCANTY MD BOT MongoDB auth save failed:',
                                error?.message ||
                                error
                            );
                        }
                    }
                );

                /*
                 * ==================================================
                 * CONNECTION UPDATE
                 * ==================================================
                 */

                socket.ev.on(
                    'connection.update',
                    update => {

                        if (
                            this.socket !==
                            socket
                        ) {
                            return;
                        }

                        const {
                            connection,
                            lastDisconnect,
                            qr
                        } = update;

                        if (qr) {

                            console.log(
                                'SCANTY MD BOT: New WhatsApp QR received'
                            );

                            this.emit(
                                'qr',
                                qr
                            );
                        }

                        if (
                            connection ===
                            'connecting'
                        ) {

                            this.connectionOpen =
                                false;

                            this.emit(
                                'connecting'
                            );
                        }

                        if (
                            connection ===
                            'open'
                        ) {

                            this.connectionOpen =
                                true;

                            this.reconnectAttempts =
                                0;

                            this.lastCloseHandled =
                                false;

                            if (
                                this.reconnectTimer
                            ) {

                                clearTimeout(
                                    this.reconnectTimer
                                );

                                this.reconnectTimer =
                                    null;
                            }

                            const currentUser =
                                socket.user ||
                                {};

                            this.user = {
                                ...currentUser,

                                jid:
                                    currentUser.id ||
                                    currentUser.jid ||
                                    '',

                                phone: {
                                    wa_version:
                                        '0.0.0'
                                }
                            };

                            console.log(
                                '================================================'
                            );

                            console.log(
                                'SCANTY MD BOT connected to WhatsApp'
                            );

                            console.log(
                                `WhatsApp JID: ${this.user.jid || 'unknown'}`
                            );

                            console.log(
                                `Baileys version: ${this.version.join('.')}`
                            );

                            console.log(
                                'MongoDB authentication: active'
                            );

                            console.log(
                                '================================================'
                            );

                            this.emit(
                                'qr',
                                null
                            );

                            this.emit(
                                'open'
                            );
                        }

                        if (
                            connection ===
                            'close'
                        ) {

                            this.connectionOpen =
                                false;

                            const error =
                                lastDisconnect
                                    ?.error;

                            const statusCode =
                                error
                                    ?.output
                                    ?.statusCode;

                            console.error(
                                'SCANTY MD BOT WhatsApp connection closed:',
                                error?.message ||
                                'Connection closed'
                            );

                            console.error(
                                `Disconnect status: ${statusCode || 'unknown'}`
                            );

                            this.emit(
                                'qr',
                                null
                            );

                            this.emit(
                                'close',
                                error
                            );

                            if (
                                this.lastCloseHandled
                            ) {
                                return;
                            }

                            this.lastCloseHandled =
                                true;

                            /*
                             * NEVER DELETE MONGODB AUTH.
                             */

                            if (
                                statusCode ===
                                DisconnectReason.loggedOut
                            ) {

                                console.error(
                                    'SCANTY MD BOT: WhatsApp logged out.'
                                );

                                console.error(
                                    'A fresh WhatsApp linking process is required.'
                                );

                                return;
                            }

                            this.scheduleReconnect();
                        }
                    }
                );

                /*
                 * ==================================================
                 * ANTI DELETE
                 * ==================================================
                 */

                socket.ev.on(
                    'messages.update',
                    updates => {

                        if (
                            !Array.isArray(
                                updates
                            )
                        ) {
                            return;
                        }

                        for (
                            const item
                            of updates
                        ) {

                            const update =
                                item?.update;

                            if (
                                update?.messageStubType === 1 ||
                                update?.messageStubType === 'REVOKE'
                            ) {

                                this.emit(
                                    'message-revoke',
                                    {
                                        key:
                                            item.key,
                                        update
                                    }
                                );

                                console.log(
                                    '[SCANTY ANTI-DELETE] Deletion event received:',
                                    item.key?.id ||
                                    'Unknown message'
                                );
                            }
                        }
                    }
                );

                /*
                 * ==================================================
                 * INCOMING MESSAGES
                 * ==================================================
                 */
                */

                socket.ev.on(
                    'messages.upsert',
                    event => {

                        if (
                            !event ||
                            !Array.isArray(
                                event.messages
                            ) ||
                            event.messages.length === 0
                        ) {
                            return;
                        }

                        const validMessages = [];

                        for (const message of event.messages) {

                            if (!message || !message.key) {
                                continue;
                            }

                            const jid = getRemoteJid(message);

                            if (!jid) {
                                continue;
                            }

                            // Store usable messages for retry/decryption.
                            if (hasUsableMessagePayload(message)) {
                                storeMessageForRetry(message);
                            }

                            // Latest message cache.
                            this.lastMessages.set(jid, message);

                            // Status messages are emitted for status handling.
                            if (jid === 'status@broadcast') {
                                this.emit('status', message);
                            }

                            // Chat cache.
                            if (!this.chats.has(jid)) {
                                this.chats.set(
                                    jid,
                                    {
                                        jid,
                                        pin: undefined
                                    }
                                );
                            }

                            // Ignore protocol/system messages without content.
                            if (!hasUsableMessagePayload(message)) {
                                continue;
                            }

                            validMessages.push(message);
                        }

                        if (validMessages.length === 0) {
                            return;
                        }

                        // Convert messages.upsert to LegacyClient format.
                        for (const validMessage of validMessages) {

                            const messageType =
                                Object.keys(
                                    validMessage.message || {}
                                )[0] || 'unknown';

                            console.log(
                                '[SCANTY INCOMING]',
                                'fromMe:',
                                Boolean(validMessage.key?.fromMe),
                                'chat:',
                                validMessage.key?.remoteJid || 'unknown',
                                'type:',
                                messageType
                            );

                            this.emit(
                                'chat-update',
                                {
                                    hasNewMessage: true,
                                    count: 1,
                                    messages: {
                                        all: () => [validMessage]
                                    }
                                }
                            );
                        }
                    }
                );

                return socket;

            })();

        try {

            return await this.connectingPromise;

        } finally {

            this.connectingPromise = null;
        }
    }

    /*
     * ==========================================================
     * RECONNECT
     * ==========================================================
     */

    scheduleReconnect() {

        if (
            !this.shouldReconnect ||
            this.reconnectTimer
        ) {
            return;
        }

        this.reconnectAttempts++;

        const delay =
            Math.min(
                2000 *
                Math.pow(
                    1.5,
                    this.reconnectAttempts - 1
                ),
                15000
            );

        console.log(
            `SCANTY MD BOT reconnecting in ${Math.ceil(delay / 1000)} seconds. Attempt ${this.reconnectAttempts}`
        );

        this.reconnectTimer =
            setTimeout(
                async () => {

                    this.reconnectTimer = null;
                    this.lastCloseHandled = false;

                    if (!this.shouldReconnect) {
                        return;
                    }

                    try {

                        await this.connect();

                    } catch (error) {

                        console.error(
                            'SCANTY MD BOT reconnect failed:',
                            error?.message || error
                        );

                        this.scheduleReconnect();
                    }

                },
                delay
            );
    }

    /*
     * ==========================================================
     * PAIRING CODE
     * ==========================================================
     */

    async requestPairingCode(phoneNumber) {

        if (
            this.authStorage
                ?.state
                ?.creds
                ?.registered
        ) {

            throw new Error(
                'WhatsApp is already registered'
            );
        }

        const number =
            String(phoneNumber || '').replace(/\D/g, '');

        if (!/^\d{8,15}$/.test(number)) {

            throw new Error(
                'Enter a valid phone number with country code'
            );
        }

        if (!this.socket) {
            await this.connect();
        }

        const socket = this.socket;

        if (!socket) {

            throw new Error(
                'WhatsApp is starting. Please wait and try again.'
            );
        }

        if (
            typeof socket.waitForSocketOpen !== 'function'
        ) {

            throw new Error(
                'WhatsApp connection readiness function is unavailable. Check the Baileys installation.'
            );
        }

        try {

            await Promise.race([

                socket.waitForSocketOpen(),

                new Promise((_, reject) => {

                    setTimeout(
                        () => {

                            reject(
                                new Error(
                                    'WhatsApp connection timed out. Wait for a fresh QR code and try again.'
                                )
                            );

                        },
                        20000
                    );
                })
            ]);

            if (socket !== this.socket) {

                throw new Error(
                    'WhatsApp is reconnecting. Please wait and try again.'
                );
            }

            if (
                this.authStorage
                    ?.state
                    ?.creds
                    ?.registered
            ) {

                throw new Error(
                    'WhatsApp is already registered'
                );
            }

            const code =
                await socket.requestPairingCode(number);

            if (!code) {

                throw new Error(
                    'WhatsApp did not generate a pairing code.'
                );
            }

            console.log(
                'SCANTY MD BOT pairing code generated successfully'
            );

            return code;

        } catch (error) {

            console.error(
                'SCANTY MD BOT pairing code generation error:',
                error?.message || error
            );

            throw error;
        }
    }

    /*
     * ==========================================================
     * SEND MESSAGE
     * ==========================================================
     */

    async sendMessage(
        jid,
        content,
        typeOrOptions,
        oldOptions
    ) {

        if (


                        !this.socket
        ) {

            throw new Error(
                'WhatsApp is not connected'
            );
        }

        let payload;
        let options = {};

        // STRING
        if (typeof content === 'string') {

            if (typeOrOptions === MessageType.image) {

                payload = {
                    image: {
                        url: content
                    },
                    ...(oldOptions || {})
                };

            } else if (typeOrOptions === MessageType.video) {

                payload = {
                    video: {
                        url: content
                    },
                    ...(oldOptions || {})
                };

            } else {

                payload = {
                    text: content
                };

                options = typeOrOptions || {};
            }

        }

        // BUFFER
        else if (Buffer.isBuffer(content)) {

            const mediaOptions = oldOptions || {};

            if (typeOrOptions === MessageType.image) {

                payload = {
                    image: content,
                    mimetype: mediaOptions.mimetype || 'image/jpeg',
                    caption: mediaOptions.caption
                };

            } else if (typeOrOptions === MessageType.video) {

                payload = {
                    video: content,
                    mimetype: mediaOptions.mimetype || 'video/mp4',
                    caption: mediaOptions.caption,
                    gifPlayback: mediaOptions.mimetype === Mimetype.gif
                };

            } else {

                payload = {
                    document: content
                };
            }

        }

        // OBJECT
        else {

            payload = content || {};
            options = typeOrOptions || {};
        }

        return this.socket.sendMessage(
            jid,
            payload,
            options
        );
    }

    /*
     * ==========================================================
     * STATUS
     * ==========================================================
     */

    async setStatus(status) {

        if (!this.socket) {
            return false;
        }

        return this.socket.updateProfileStatus(
            String(status)
        );
    }

    /*
     * ==========================================================
     * PRESENCE
     * ==========================================================
     */

    async updatePresence(jid, presence) {

        if (!this.socket) {
            return false;
        }

        return this.socket.sendPresenceUpdate(
            presence,
            jid
        );
    }

    async sendPresenceUpdate(presence, jid) {

        return this.updatePresence(
            jid,
            presence
        );
    }

    /*
     * ==========================================================
     * READ MESSAGES
     * ==========================================================
     */

    async readMessages(keys) {

        if (!this.socket) {
            return false;
        }

        return this.socket.readMessages(keys);
    }

    /*
     * ==========================================================
     * CHAT READ
     * ==========================================================
     */

    async chatRead(jid) {

        if (!this.socket) {
            return false;
        }

        const lastMessage =
            this.lastMessages.get(jid);

        if (!lastMessage?.key) {
            return false;
        }

        return this.socket.readMessages([
            lastMessage.key
        ]);
    }

    /*
     * ==========================================================
     * DOWNLOAD MEDIA TO FILE
     * ==========================================================
     */

    async downloadAndSaveMediaMessage(
        message,
        filename
    ) {

        if (!this.socket) {

            throw new Error(
                'WhatsApp is not connected'
            );
        }

        const buffer =
            await downloadMediaMessage(
                message,
                'buffer',
                {},
                {
                    logger: this.logger,

                    reuploadRequest:
                        this.socket.updateMediaMessage
                }
            );

        const output =
            filename ||
            message?.key?.id ||
            `scanty-${Date.now()}`;

        const target =
            output.includes('.')
                ? output
                : `${output}.bin`;

        fs.writeFileSync(
            target,
            buffer
        );

        return target;
    }

    /*
     * ==========================================================
     * DOWNLOAD MEDIA TO BUFFER
     * ==========================================================
     */

    async downloadMediaMessage(message) {

        if (!this.socket) {

            throw new Error(
                'WhatsApp is not connected'
            );
        }

        return downloadMediaMessage(
            message,
            'buffer',
            {},
            {
                logger: this.logger,

                reuploadRequest:
                    this.socket.updateMediaMessage
            }
        );
    }

    /*
     * ==========================================================
     * CLOSE
     * ==========================================================
     */

    async close() {

        this.shouldReconnect = false;
        this.connectionOpen = false;

        if (this.reconnectTimer) {

            clearTimeout(
                this.reconnectTimer
            );

            this.reconnectTimer = null;
        }

        try {

            this.socket?.end(undefined);

        } catch (_) {}

        this.socket = null;

        try {

            await this.authStorage?.close();

        } catch (error) {

            console.error(
                'SCANTY MD BOT MongoDB close failed:',
                error?.message || error
            );
        }

        this.authStorage = null;
    }
}

/*
 * ==========================================================
 * EXPORT
 * ==========================================================
 */

module.exports = {
    LegacyClient,
    MessageType,
    Mimetype,
    Presence
};
