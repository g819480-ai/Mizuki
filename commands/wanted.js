
'use strict';

module.exports = {
    name: 'wanted',
    aliases: ['mostwanted'],
    description: 'Create a wanted poster for a user',

    async execute({ message, reply }) {
        const mentions =
            message?.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];

        const quoted =
            message?.message?.extendedTextMessage?.contextInfo?.participant;

        const target = mentions[0] || quoted;

        if (!target) {
            return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🚨 *WANTED POSTER*

━━━━━━━━━━━━━━━━━━━━

  Tag someone or reply to
  their message.

  Example:
  .wanted @user

━━━━━━━━━━━━━━━━━━━━

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
            );
        }

        const crimes = [
            'Stealing everybody’s attention 😂',
            'Being too dramatic 🎭',
            'Disturbing the peace of the group 🤣',
            'Stealing food without permission 🍕',
            'Being dangerously funny 💀',
            'Breaking hearts without warning 💔'
        ];

        const reward = [
            '$100,000',
            '$500,000',
            '$1,000,000',
            '100 gold bars'
        ];

        const crime = crimes[Math.floor(Math.random() * crimes.length)];
        const prize = reward[Math.floor(Math.random() * reward.length)];

        return await reply(
`╭━━━━━━━━━━━━━━━━━━━━╮
       🚨 *WANTED* 🚨
╰━━━━━━━━━━━━━━━━━━━━╯

  👤 *SUSPECT:*
  @${target.split('@')[0]}

  ⚖️ *CHARGE:*
  ${crime}

  💰 *REWARD:*
  ${prize}

  📍 *STATUS:* Still at large!

━━━━━━━━━━━━━━━━━━━━

  ⚠️ Extremely dangerous to
  group peace!

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`,
            { mentions: [target] }
        );
    }
};
