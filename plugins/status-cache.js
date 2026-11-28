'use strict';

const statuses = new Map();

const MAX_STATUSES = 300;
const STATUS_TTL = 24 * 60 * 60 * 1000;

function saveStatus(message) {
    const key = message?.key;

    if (!key?.id || !message.message) return;

    const data = {
        message,
        savedAt: Date.now(),
        id: key.id,
        participant: key.participant,
        participantPn: key.participantPn,
        remoteJid: key.remoteJid
    };

    // Save using the Status message ID
    statuses.set(key.id, data);

    // Also save using participant + message ID
    if (key.participant) {
        statuses.set(
            `${key.participant}:${key.id}`,
            data
        );
    }

    if (key.participantPn) {
        statuses.set(
            `${key.participantPn}:${key.id}`,
            data
        );
    }

    while (statuses.size > MAX_STATUSES) {
        const oldestKey = statuses.keys().next().value;
        statuses.delete(oldestKey);
    }
}

function getStatus(id, participant = null) {
    if (!id) return null;

    const keys = [];

    if (participant) {
        keys.push(`${participant}:${id}`);
    }

    keys.push(id);

    for (const key of keys) {
        const item = statuses.get(key);

        if (!item) continue;

        if (Date.now() - item.savedAt > STATUS_TTL) {
            statuses.delete(key);
            continue;
        }

        return item.message;
    }

    return null;
}

module.exports = {
    saveStatus,
    getStatus
};
