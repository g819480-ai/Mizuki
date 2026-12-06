'use strict';

const assert = require('node:assert/strict');
const { beforeEach, test } = require('node:test');
const { useMongoDBAuthState } = require('../Mizuki/mongoAuth');

let BufferJSON;

function clone(value) {
    return value === undefined ? undefined : structuredClone(value);
}

function matches(document, filter) {
    return Object.entries(filter || {}).every(([key, expected]) => {
        if (expected && typeof expected === 'object' && '$in' in expected) {
            return expected.$in.includes(document[key]);
        }
        return document[key] === expected;
    });
}

class FakeCollection {
    constructor(databaseName, collectionName, documents, calls) {
        this.databaseName = databaseName;
        this.collectionName = collectionName;
        this.documents = documents;
        this.calls = calls;
    }

    async createIndex() {
        return 'mock-index';
    }

    async findOne(filter) {
        this.calls.push({
            operation: 'findOne',
            databaseName: this.databaseName,
            collectionName: this.collectionName,
            filter: clone(filter)
        });
        if (FakeMongoClient.failOnFindOneDatabase === this.databaseName) {
            throw new Error('mock MongoDB query failure');
        }
        const found = this.documents.find(document => matches(document, filter));
        return clone(found || null);
    }

    find(filter = {}) {
        this.calls.push({
            operation: 'find',
            databaseName: this.databaseName,
            collectionName: this.collectionName,
            filter: clone(filter)
        });
        return {
            toArray: async () => this.documents
                .filter(document => matches(document, filter))
                .map(clone)
        };
    }

    async countDocuments(filter = {}) {
        this.calls.push({
            operation: 'countDocuments',
            databaseName: this.databaseName,
            collectionName: this.collectionName,
            filter: clone(filter)
        });
        return this.documents.filter(document => matches(document, filter)).length;
    }

    async updateOne(filter, update, options = {}) {
        this.calls.push({
            operation: 'updateOne',
            databaseName: this.databaseName,
            collectionName: this.collectionName,
            filter: clone(filter),
            update: clone(update)
        });
        let document = this.documents.find(item => matches(item, filter));
        const inserted = !document;
        if (!document && options.upsert) {
            document = { ...clone(filter), ...clone(update.$setOnInsert || {}) };
            this.documents.push(document);
        }
        if (document) Object.assign(document, clone(update.$set || {}));
        return { matchedCount: inserted ? 0 : 1, upsertedCount: inserted && options.upsert ? 1 : 0 };
    }

    async deleteOne(filter) {
        const index = this.documents.findIndex(document => matches(document, filter));
        if (index >= 0) this.documents.splice(index, 1);
        return { deletedCount: index >= 0 ? 1 : 0 };
    }

    async bulkWrite(operations) {
        for (const operation of operations) {
            if (operation.updateOne) {
                const item = operation.updateOne;
                await this.updateOne(item.filter, item.update, { upsert: item.upsert });
            } else if (operation.deleteOne) {
                await this.deleteOne(operation.deleteOne.filter);
            }
        }
        return { ok: 1 };
    }
}

class FakeMongoClient {
    static databases = new Map();
    static calls = [];
    static instances = [];
    static failOnFindOneDatabase = null;

    constructor(uri, options) {
        this.uri = uri;
        this.options = options;
        FakeMongoClient.instances.push(this);
    }

    static reset() {
        FakeMongoClient.databases = new Map();
        FakeMongoClient.calls = [];
        FakeMongoClient.instances = [];
        FakeMongoClient.failOnFindOneDatabase = null;
    }

    static collection(databaseName, collectionName) {
        if (!FakeMongoClient.databases.has(databaseName)) {
            FakeMongoClient.databases.set(databaseName, new Map());
        }
        const collections = FakeMongoClient.databases.get(databaseName);
        if (!collections.has(collectionName)) collections.set(collectionName, []);
        return collections.get(collectionName);
    }

    db(databaseName) {
        return {
            collection: collectionName => new FakeCollection(
                databaseName,
                collectionName,
                FakeMongoClient.collection(databaseName, collectionName),
                FakeMongoClient.calls
            )
        };
    }

    async connect() {
        return this;
    }

    async close() {}
}

const canonicalEnv = {
    MONGO_URI: 'mongodb://mock.invalid/mock',
    MONGO_DB_NAME: 'SCANTY_MD',
    MONGO_SESSION_ID: 'scanty-md-bot-v2'
};

function encode(value) {
    return JSON.stringify(value, BufferJSON.replacer);
}

function seedSession(databaseName, sessionId, creds, keys) {
    FakeMongoClient.collection(databaseName, 'whatsapp_auth').push({
        _id: sessionId,
        creds: encode(creds),
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-02T00:00:00.000Z')
    });
    const keyCollection = FakeMongoClient.collection(databaseName, 'whatsapp_auth_keys');
    for (const key of keys) {
        keyCollection.push({
            sessionId,
            type: key.type,
            keyId: key.keyId,
            value: encode(key.value),
            createdAt: new Date('2026-01-01T00:00:00.000Z'),
            updatedAt: new Date('2026-01-02T00:00:00.000Z')
        });
    }
}

const validCreds = () => ({
    registered: true,
    me: { id: '15551234567:2@s.whatsapp.net' },
    testBinary: Buffer.from([1, 2, 3, 254])
});

const validKeys = () => [{
    type: 'session',
    keyId: 'pairer-session-key',
    value: { key: Buffer.from([5, 8, 13]), source: 'pairer-format' }
}];

async function openAuth(env = { MONGO_URI: canonicalEnv.MONGO_URI }) {
    return useMongoDBAuthState({ env, MongoClient: FakeMongoClient });
}

beforeEach(async () => {
    FakeMongoClient.reset();
    ({ BufferJSON } = await import('@whiskeysockets/baileys'));
});

test('restores SCANTY_MD/scanty-md-bot-v2 documents written in the pairer BufferJSON format', async () => {
    seedSession('SCANTY_MD', 'scanty-md-bot-v2', validCreds(), validKeys());

    const auth = await openAuth();
    assert.deepEqual(auth.restoreSource, {
        databaseName: 'SCANTY_MD',
        sessionId: 'scanty-md-bot-v2',
        legacyFallback: false,
        restored: true
    });
    assert.equal(auth.state.creds.registered, true);
    assert.equal(auth.state.creds.me.id, '15551234567:2@s.whatsapp.net');
    assert.deepEqual(Buffer.from(auth.state.creds.testBinary), Buffer.from([1, 2, 3, 254]));

    const restoredKeys = await auth.state.keys.get('session', ['pairer-session-key']);
    assert.deepEqual(Buffer.from(restoredKeys['pairer-session-key'].key), Buffer.from([5, 8, 13]));
    assert.equal(restoredKeys['pairer-session-key'].source, 'pairer-format');
    assert.equal(FakeMongoClient.instances[0].uri, canonicalEnv.MONGO_URI);
    await auth.close();
});

test('restores the previous database and session when canonical credentials are absent', async () => {
    seedSession('scanty_md_bot', 'scanty-md-bot', validCreds(), validKeys());

    const auth = await openAuth();
    assert.equal(auth.restoreSource.databaseName, 'scanty_md_bot');
    assert.equal(auth.restoreSource.sessionId, 'scanty-md-bot');
    assert.equal(auth.restoreSource.legacyFallback, true);
    assert.equal(auth.state.creds.registered, true);
    await auth.close();
});

test('does not abandon registered canonical credentials when the key collection is empty', async () => {
    FakeMongoClient.collection('SCANTY_MD', 'whatsapp_auth').push({
        _id: 'scanty-md-bot-v2',
        creds: encode(validCreds())
    });
    seedSession('scanty_md_bot', 'scanty-md-bot', validCreds(), validKeys());

    const auth = await openAuth();
    assert.equal(auth.restoreSource.databaseName, 'SCANTY_MD');
    assert.equal(auth.restoreSource.sessionId, 'scanty-md-bot-v2');
    assert.equal(auth.restoreSource.legacyFallback, false);
    assert.equal(FakeMongoClient.calls.some(call =>
        call.operation === 'findOne' && call.databaseName === 'scanty_md_bot'
    ), false);
    await auth.close();
});

test('checks the canonical session before legacy and creates fresh state only after both are missing', async () => {
    const auth = await openAuth();
    const credentialLookups = FakeMongoClient.calls.filter(call =>
        call.operation === 'findOne' && call.collectionName === 'whatsapp_auth'
    );

    assert.deepEqual(credentialLookups.map(call => [
        call.databaseName,
        call.filter._id
    ]), [
        ['SCANTY_MD', 'scanty-md-bot-v2'],
        ['scanty_md_bot', 'scanty-md-bot']
    ]);
    assert.equal(auth.restoreSource.restored, false);
    assert.equal(auth.restoreSource.databaseName, 'SCANTY_MD');
    assert.equal(auth.restoreSource.sessionId, 'scanty-md-bot-v2');
    assert.equal(FakeMongoClient.collection('SCANTY_MD', 'whatsapp_auth').length, 1);
    assert.equal(FakeMongoClient.collection('scanty_md_bot', 'whatsapp_auth').length, 0);
    await auth.close();
});

test('legacy fallback keeps canonical records untouched and writes back only to the selected legacy session', async () => {
    const canonicalAuth = {
        _id: 'scanty-md-bot-v2',
        creds: encode({ registered: false, marker: 'preserve' }),
        updatedAt: new Date('2025-12-01T00:00:00.000Z')
    };
    FakeMongoClient.collection('SCANTY_MD', 'whatsapp_auth').push(clone(canonicalAuth));
    seedSession('scanty_md_bot', 'scanty-md-bot', validCreds(), validKeys());
    const canonicalBefore = clone(FakeMongoClient.collection('SCANTY_MD', 'whatsapp_auth'));

    const auth = await openAuth();
    auth.state.creds.marker = 'updated-from-legacy';
    await auth.saveCreds();
    await auth.state.keys.set({ session: { 'new-legacy-key': { key: Buffer.from([9, 9]) } } });
    await auth.close();

    assert.deepEqual(FakeMongoClient.collection('SCANTY_MD', 'whatsapp_auth'), canonicalBefore);
    const legacyAuth = FakeMongoClient.collection('scanty_md_bot', 'whatsapp_auth')[0];
    const decodedLegacyCreds = JSON.parse(legacyAuth.creds, BufferJSON.reviver);
    assert.equal(decodedLegacyCreds.marker, 'updated-from-legacy');
    assert.equal(FakeMongoClient.collection('scanty_md_bot', 'whatsapp_auth_keys')
        .some(document => document.keyId === 'new-legacy-key'), true);
});

test('explicit custom environment overrides remain authoritative and skip implicit legacy fallback', async () => {
    const customEnv = {
        MONGO_URI: 'mongodb://custom.invalid/custom',
        MONGO_DB_NAME: 'CUSTOM_AUTH_DB',
        MONGO_SESSION_ID: 'custom-session'
    };
    seedSession('CUSTOM_AUTH_DB', 'custom-session', validCreds(), validKeys());
    seedSession('scanty_md_bot', 'scanty-md-bot', validCreds(), validKeys());

    const auth = await openAuth(customEnv);
    assert.equal(auth.restoreSource.databaseName, 'CUSTOM_AUTH_DB');
    assert.equal(auth.restoreSource.sessionId, 'custom-session');
    assert.equal(auth.restoreSource.legacyFallback, false);
    assert.equal(FakeMongoClient.calls.some(call =>
        call.operation === 'findOne' && call.databaseName === 'scanty_md_bot'
    ), false);
    await auth.close();
});

test('uses MONGO_URI and does not substitute MONGODB_URI', async () => {
    await assert.rejects(
        openAuth({ MONGODB_URI: 'mongodb://wrong-name.invalid/db' }),
        /MONGO_URI is missing/
    );
    assert.equal(FakeMongoClient.instances.length, 0);
});

test('does not create fresh credentials when legacy lookup fails with a MongoDB error', async () => {
    FakeMongoClient.failOnFindOneDatabase = 'scanty_md_bot';

    await assert.rejects(openAuth(), /mock MongoDB query failure/);
    assert.deepEqual(FakeMongoClient.calls
        .filter(call => call.operation === 'findOne')
        .map(call => call.databaseName), ['SCANTY_MD', 'scanty_md_bot']);
    assert.equal(FakeMongoClient.calls.some(call =>
        call.operation === 'updateOne' && call.collectionName === 'whatsapp_auth'
    ), false);
    assert.equal(FakeMongoClient.collection('SCANTY_MD', 'whatsapp_auth').length, 0);
});
