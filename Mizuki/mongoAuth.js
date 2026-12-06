
'use strict';

const { MongoClient } = require('mongodb');

const DEFAULT_DB_NAME = 'SCANTY_MD';
const DEFAULT_SESSION_ID = 'scanty-md-bot-v2';
const LEGACY_DB_NAME = 'scanty_md_bot';
const LEGACY_SESSION_ID = 'scanty-md-bot';

/*
 * SCANTY MD BOT
 * MongoDB authentication storage for Baileys v7.
 * Existing MongoDB collections and session IDs are preserved.
 */

async function useMongoDBAuthState(options = {}) {
    const {
        initAuthCreds,
        BufferJSON,
        proto
    } = await import('@whiskeysockets/baileys');

    const env = options.env || process.env;
    const MongoClientClass = options.MongoClient || MongoClient;
    const uri = env.MONGO_URI;

    if (!uri) {
        throw new Error('MONGO_URI is missing from environment variables');
    }

    const configuredDbName = env.MONGO_DB_NAME || DEFAULT_DB_NAME;
    const configuredSessionId = env.MONGO_SESSION_ID || DEFAULT_SESSION_ID;
    const candidates = [{
        dbName: configuredDbName,
        sessionId: configuredSessionId,
        isLegacy: false
    }];

    // Only fall back for the canonical defaults. Explicit custom overrides stay authoritative.
    if (
        configuredDbName === DEFAULT_DB_NAME &&
        configuredSessionId === DEFAULT_SESSION_ID &&
        (LEGACY_DB_NAME !== configuredDbName || LEGACY_SESSION_ID !== configuredSessionId)
    ) {
        candidates.push({
            dbName: LEGACY_DB_NAME,
            sessionId: LEGACY_SESSION_ID,
            isLegacy: true
        });
    }

    const client = new MongoClientClass(uri, {
        maxPoolSize: 10,
        minPoolSize: 1,
        retryWrites: true,
        retryReads: true
    });

    await client.connect();

    try {
        const serialize = value =>
            JSON.stringify(value, BufferJSON.replacer);

        const deserialize = value => typeof value === 'string'
            ? JSON.parse(value, BufferJSON.reviver)
            : value;

        let selected = null;

        for (const candidate of candidates) {
            const candidateDb = client.db(candidate.dbName);
            const candidateAuth = candidateDb.collection('whatsapp_auth');
            const candidateKeys = candidateDb.collection('whatsapp_auth_keys');
            const savedAuth = await candidateAuth.findOne({
                _id: candidate.sessionId
            });

            let candidateCreds = null;
            if (savedAuth?.creds != null) {
                try {
                    candidateCreds = deserialize(savedAuth.creds);
                } catch (_) {
                    // Treat an unreadable credential document as unavailable; keep it untouched.
                }
            }

            if (
                !candidateCreds ||
                typeof candidateCreds !== 'object' ||
                candidateCreds.registered !== true
            ) {
                continue;
            }

            selected = {
                ...candidate,
                db: candidateDb,
                authCollection: candidateAuth,
                keysCollection: candidateKeys,
                creds: candidateCreds
            };
            break;
        }

        const activeStore = selected || {
            ...candidates[0],
            db: client.db(candidates[0].dbName)
        };
        const dbName = activeStore.dbName;
        const sessionId = activeStore.sessionId;
        const db = activeStore.db;
        const authCollection = activeStore.authCollection || db.collection('whatsapp_auth');
        const keysCollection = activeStore.keysCollection || db.collection('whatsapp_auth_keys');
        const creds = selected?.creds || initAuthCreds();

        await keysCollection.createIndex(
            { sessionId: 1, type: 1, keyId: 1 },
            { unique: true }
        );

        await keysCollection.createIndex({
            sessionId: 1,
            type: 1
        });

        let writeQueue = Promise.resolve();

        const queueWrite = operation => {
            const currentWrite = writeQueue.then(operation);

            writeQueue = currentWrite.catch(error => {
                console.error(
                    'MongoDB auth write failed:',
                    error?.message || error
                );
            });

            return currentWrite;
        };

        const keys = {
            get: async (type, ids) => {
                if (!Array.isArray(ids) || ids.length === 0) {
                    return {};
                }

                const documents = await keysCollection.find({
                    sessionId,
                    type,
                    keyId: { $in: ids }
                }).toArray();

                const stored = new Map(
                    documents.map(doc => [doc.keyId, doc.value])
                );
                if (['session', 'lid-mapping', 'device-list', 'tctoken'].includes(type)) {
    console.log(
        `[MONGO AUTH READ] ${type}: requested=${ids.length}, found=${stored.size}, missing=${ids.length - stored.size}`
    );
}

                const result = {};

                for (const id of ids) {
                    let value = stored.has(id)
                        ? deserialize(stored.get(id))
                        : undefined;

                    if (type === 'app-state-sync-key' && value) {
                        value = proto.Message.AppStateSyncKeyData.create(value);
                    }

                    result[id] = value;
                }

                return result;
            },

            set: async data => {
                return queueWrite(async () => {
                    const operations = [];
                   console.log(
    '[MONGO AUTH WRITE]',
    Object.entries(data || {})
        .map(([category, values]) =>
            `${category}:${Object.keys(values || {}).length}`
        )
        .join(', ')
);
                    for (const category of Object.keys(data || {})) {
                        const categoryData = data[category];

                        if (!categoryData || typeof categoryData !== 'object') {
                            continue;
                        }

                        for (const id of Object.keys(categoryData)) {
                            const value = categoryData[id];

                            if (value) {
                                operations.push({
                                    updateOne: {
                                        filter: {
                                            sessionId,
                                            type: category,
                                            keyId: id
                                        },
                                        update: {
                                            $set: {
                                                value: serialize(value),
                                                updatedAt: new Date()
                                            },
                                            $setOnInsert: {
                                                sessionId,
                                                type: category,
                                                keyId: id,
                                                createdAt: new Date()
                                            }
                                        },
                                        upsert: true
                                    }
                                });
                            } else {
                                operations.push({
                                    deleteOne: {
                                        filter: {
                                            sessionId,
                                            type: category,
                                            keyId: id
                                        }
                                    }
                                });
                            }
                        }
                    }

                    if (operations.length === 0) return;

                    await keysCollection.bulkWrite(operations, {
                        ordered: true
                    });

                    console.log(
                        `MongoDB auth keys saved: ${operations.length}`
                    );
                });
            }
        };

        const saveCreds = async () => {
            return queueWrite(async () => {
                await authCollection.updateOne(
                    { _id: sessionId },
                    {
                        $set: {
                            creds: serialize(creds),
                            updatedAt: new Date()
                        },
                        $setOnInsert: {
                            createdAt: new Date()
                        }
                    },
                    { upsert: true }
                );

                console.log('MongoDB WhatsApp credentials saved');
            });
        };

        if (!selected) {
            await authCollection.updateOne(
                { _id: sessionId },
                {
                    $set: {
                        creds: serialize(creds),
                        updatedAt: new Date()
                    },
                    $setOnInsert: {
                        createdAt: new Date()
                    }
                },
                { upsert: true }
            );

            console.log('MongoDB initial WhatsApp credentials created');
        }

        console.log('MongoDB WhatsApp authentication storage ready');
        console.log('MongoDB database:', dbName);
        console.log('MongoDB session:', sessionId);
        console.log('MongoDB existing credentials:', selected ? 'YES' : 'NO');
        if (selected?.isLegacy) {
            console.log('MongoDB legacy authentication session restored without copying or replacing records');
        }

        return {
            state: {
                creds,
                keys
            },

            saveCreds,

            restoreSource: {
                databaseName: dbName,
                sessionId,
                legacyFallback: Boolean(selected?.isLegacy),
                restored: Boolean(selected)
            },

            close: async () => {
                await writeQueue;
                await client.close();
                console.log('MongoDB WhatsApp authentication storage closed');
            }
        };
    } catch (error) {
        await client.close();
        throw error;
    }
}

module.exports = {
    useMongoDBAuthState
};
