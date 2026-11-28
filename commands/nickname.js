
'use strict';

const nicknames = [
    'Shadow King 👑',
    'Silent Legend 🥷',
    'Mr Unlimited 🚀',
    'The Phantom 👻',
    'Golden Boss 💎',
    'Night Walker 🌙',
    'Chaos Master 🔥',
    'Royal Trouble 😈',
    'The Untouchable ⚡',
    'Mystery Star 🌟',
    'Drip Commander 🕶️',
    'Legendary Soul 🐉',
    'The Game Changer 🎮',
    'Diamond Heart 💠',
    'Captain Vibes 🎭'
];

module.exports = {
    name: 'nickname',
    aliases: ['nick', 'genname'],
    description: 'Generate a unique nickname',

    async execute({ message, reply }) {
        const mentions =
            message?.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];

        const target = mentions[0]
            ? `@${mentions[0].split('@')[0]}`
            : 'You';

        const nickname =
            nicknames[Math.floor(Math.random() * nicknames.length)];

        return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        👑 *NICKNAME GENERATOR*

━━━━━━━━━━━━━━━━━━━━

  👤 *Target:* ${target}

  ✨ *Your new nickname:*

  「 ${nickname} 」

━━━━━━━━━━━━━━━━━━━━

  💎 Wear your new identity
  with pride!

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
        );
    }
};
