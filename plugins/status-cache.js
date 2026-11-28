
'use strict';

const statuses = new Map();

const MAX_STATUSES = 300;
const STATUS_TTL = 24 * 60 * 60 * 1000;

function saveStatus(message) {
    const key = message?.key;

    if (!key?.id || !message.message) return;

    const cacheKey = key.id;

    statuses.set(cacheKey, {
        message,
        savedAt: Date.now()
    });

    while (statuses.size > MAX_STATUSES) {
        const oldestKey = statuses.keys().next().value;
        statuses.delete(oldestKey);
    }
}

function getStatus(id) {
    if (!id) return null;

    const item = statuses.get(id);

    if (!item) return null;

    if (Date.now() - item.savedAt > STATUS_TTL) {
        statuses.delete(id);
        return null;
    }

    return item.message;
}

module.exports = {
    saveStatus,
    getStatus
};
