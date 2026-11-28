
'use strict';

module.exports = {
    name: 'ship',
    aliases: ['lovecheck', 'match'],
    description: 'Check compatibility between two users',

    async execute({ message, reply }) {
        const mentions =
            message?.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];

        if (mentions.length < 2) {
            return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        💘 *LOVE COMPATIBILITY*

━━━━━━━━━━━━━━━━━━━━

  Tag two people to check their match!

  Example:
  .ship @user1 @user2

━━━━━━━━━━━━━━━━━━━━

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
            );
        }

        const first = mentions[0];
        const second = mentions[1];

        const score = Math.floor(Math.random() * 101);
        const hearts = '❤️'.repeat(Math.round(score / 20)) || '♡';

        let verdict;

        if (score >= 80) verdict = 'Perfect match! 💍';
        else if (score >= 60) verdict = 'There is chemistry! 💕';
        else if (score >= 40) verdict = 'Something might happen! 😉';
        else if (score >= 20) verdict = 'Just friends for now! 😂';
        else verdict = 'This ship might sink! 🚢';

        return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        💘 *SHIP COMPATIBILITY*

━━━━━━━━━━━━━━━━━━━━

  👤 *Person 1:*
  @${first.split('@')[0]}

  👤 *Person 2:*
  @${second.split('@')[0]}

  💗 *Compatibility:* ${score}%

  ${hearts}

  🔮 *Verdict:*
  ${verdict}

━━━━━━━━━━━━━━━━━━━━

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`,
            { mentions: [first, second] }
        );
    }
};
