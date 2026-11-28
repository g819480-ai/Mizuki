
'use strict';

module.exports = {
    name: 'howgay',
    aliases: ['gaymeter'],
    description: 'Generate a random playful percentage',

    async execute({ message, reply }) {
        const mentions =
            message?.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];

        const target = mentions[0]
            ? `@${mentions[0].split('@')[0]}`
            : 'You';

        const score = Math.floor(Math.random() * 101);

        const ratings = [
            'Absolutely fabulous! 🌈',
            'Maximum rainbow energy! ✨',
            'Legendary vibes! 💎',
            'Pure entertainment! 😂'
        ];

        const rating = ratings[
            Math.floor(Math.random() * ratings.length)
        ];

        return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🌈 *FUN METER*

━━━━━━━━━━━━━━━━━━━━

  👤 *Target:* ${target}

  📊 *Random score:* ${score}%

  ✨ *Result:*
  ${rating}

━━━━━━━━━━━━━━━━━━━━

  😂 Just a random game,
  not a real identity test.

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
        );
    }
};
