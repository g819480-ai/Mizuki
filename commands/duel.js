
'use strict';

module.exports = {
    name: 'duel',
    aliases: ['battle', 'fight'],
    description: 'Challenge another user to a fun duel',

    async execute({ message, reply }) {
        const mentions =
            message?.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];

        if (!mentions.length) {
            return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        ⚔️ *DUEL ARENA*

━━━━━━━━━━━━━━━━━━━━

  Challenge someone to a duel!

  Example:
  .duel @user

━━━━━━━━━━━━━━━━━━━━

  🏆 May the strongest win!

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
            );
        }

        const opponent = mentions[0];
        const challenger = message.key.participant || message.key.remoteJid;

        if (opponent === challenger) {
            return await reply('😂 You cannot challenge yourself!');
        }

        const power1 = Math.floor(Math.random() * 100) + 1;
        const power2 = Math.floor(Math.random() * 100) + 1;

        const winner = power1 === power2
            ? '🤝 It is a DRAW!'
            : power1 > power2
                ? `🏆 Winner: @${challenger.split('@')[0]}`
                : `🏆 Winner: @${opponent.split('@')[0]}`;

        return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        ⚔️ *DUEL RESULTS*

━━━━━━━━━━━━━━━━━━━━

  🥷 *CHALLENGER*
  @${challenger.split('@')[0]}

  ⚡ Power: ${power1}/100

  🥷 *OPPONENT*
  @${opponent.split('@')[0]}

  ⚡ Power: ${power2}/100

━━━━━━━━━━━━━━━━━━━━

  ${winner}

  🎮 Battle completed!

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`,
            { mentions: [challenger, opponent] }
        );
    }
};
