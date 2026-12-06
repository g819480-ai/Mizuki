
'use strict';

const { MongoClient } = require('mongodb');

async function useMongoDBAuthState() {
    const {
        initAuthCreds,
        BufferJSON,
        proto
    } = await import('@whiskeysockets/baileys');

    const uri = process.env.MONGO_URI;

    if (!uri) {
        throw new Error('MONGO_URI is missing from environment variables');
    }

    const sessionId = process.env.MONGO_SESSION_ID;

    if (
        typeof sessionId !== 'string' ||
        !/^SCANTY-MD~[A-Za-z0-9_-]{40,}$/.test(sessionId)
    ) {
        throw new Error('A valid SCANTY MD Session ID is required.');
    }

    const dbName = process.env.MONGO_DB_NAME || 'scanty_md_bot';

    const client = new MongoClient(uri, {
        maxPoolSize: 10,
        minPoolSize: 1,
        retryWrites: true,
        retryReads: true
    });

    await client.connect();

    try {
        const db = client.db(dbName);
        const authCollection = db.collection('whatsapp_auth');
        const keysCollection = db.collection('whatsapp_auth_keys');

        await keysCollection.createIndex(
            { sessionId: 1, type: 1, keyId: 1 },
            { unique: true }
        );

        await keysCollection.createIndex({
            sessionId: 1,
            type: 1
        });

        const serialize = value =>
            JSON.stringify(value, BufferJSON.replacer);

        const deserialize = value =>
            JSON.parse(value, BufferJSON.reviver);

        const savedAuth = await authCollection.findOne({
            _id: sessionId
        });

        if (!savedAuth?.creds) {
            throw new Error(
                'No WhatsApp credentials found for this Session ID. Please pair your account first.'
            );
        }

        const creds = deserialize(savedAuth.creds);

        let writeQueue = Promise.resolve();

        const queueWrite = operation => {
            const currentWrite = writeQueue.then(operation);

            writeQueue = currentWrite.catch(error => {
                console.error(
                    '[SCANTY MONGO AUTH WRITE]',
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

            set: async data => queueWrite(async () => {
                const operations = [];

                for (const [type, values] of Object.entries(data || {})) {
                    for (const [keyId, value] of Object.entries(values || {})) {
                        if (value) {
                            operations.push({
                                updateOne: {
                                    filter: {
                                        sessionId,
                                        type,
                                        keyId
                                    },
                                    update: {
                                        $set: {
                                            value: serialize(value),
                                            updatedAt: new Date()
                                        },
                                        $setOnInsert: {
                                            sessionId,
                                            type,
                                            keyId,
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
                                        type,
                                        keyId
                                    }
                                }
                            });
                        }
                    }
                }

                if (operations.length) {
                    await keysCollection.bulkWrite(
                        operations,
                        { ordered: true }
                    );
                }
            })
        };

        const saveCreds = async () => queueWrite(async () => {
            await authCollection.updateOne(
                { _id: sessionId },
                {
                    $set: {
                        creds: serialize(creds),
                        updatedAt: new Date()
                    }
                }
            );
        });

        console.log('[SCANTY MD] User session loaded successfully');

        return {
            state: {
                creds,
                keys
            },
            saveCreds,
            close: async () => {
                await writeQueue;
                await client.close();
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
