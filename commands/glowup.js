
'use strict';

const ratings = [
    'Absolutely stunning! ✨',
    'Main character energy! 👑',
    'Walking masterpiece! 💎',
    'Too much drip! 🔥',
    'Certified superstar! 🌟',
    'A whole different level! 🚀',
    'Looking legendary! 😎'
];

module.exports = {
    name: 'glowup',
    aliases: ['beautycheck', 'dripcheck'],
    description: 'Generate a fun glow-up score',

    async execute({ message, reply }) {
        const mentions =
            message?.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];

        const target = mentions[0]
            ? `@${mentions[0].split('@')[0]}`
            : 'Yourself';

        const score = Math.floor(Math.random() * 101);
        const rating = ratings[Math.floor(Math.random() * ratings.length)];

        return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        ✨ *GLOW-UP ANALYZER*

━━━━━━━━━━━━━━━━━━━━

  👤 *Target:* ${target}

  💎 *Glow-up score:* ${score}/100

  🌟 *Rating:*
  ${rating}

  🔥 *Status:* ${score >= 70 ? 'UNSTOPPABLE' : score >= 40 ? 'GLOWING UP' : 'LOADING...'}

━━━━━━━━━━━━━━━━━━━━

  😂 Just for fun — not a real rating!

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
        );
    }
};
