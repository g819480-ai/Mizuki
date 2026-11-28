
'use strict';

const auras = [
    { color: 'Purple 💜', meaning: 'Mysterious, creative and powerful.' },
    { color: 'Blue 💙', meaning: 'Calm, intelligent and peaceful.' },
    { color: 'Red ❤️', meaning: 'Bold, fearless and passionate.' },
    { color: 'Gold 💛', meaning: 'Confident, ambitious and legendary.' },
    { color: 'Green 💚', meaning: 'Balanced, loyal and positive.' },
    { color: 'Black 🖤', meaning: 'Independent, mysterious and unstoppable.' },
    { color: 'Pink 🩷', meaning: 'Kind, charming and full of love.' },
    { color: 'White 🤍', meaning: 'Pure-hearted, peaceful and focused.' }
];

module.exports = {
    name: 'aura',
    aliases: ['energy'],
    description: 'Generate a random aura reading',

    async execute({ message, reply }) {
        const mentions =
            message?.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];

        const target = mentions[0]
            ? `@${mentions[0].split('@')[0]}`
            : 'Yourself';

        const aura = auras[Math.floor(Math.random() * auras.length)];
        const energy = Math.floor(Math.random() * 101);

        return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🔮 *AURA SCANNER*

━━━━━━━━━━━━━━━━━━━━

  👤 *Target:* ${target}

  🎨 *Aura colour:*
  ${aura.color}

  ⚡ *Energy level:*
  ${energy}%

  ✨ *Aura meaning:*
  ${aura.meaning}

━━━━━━━━━━━━━━━━━━━━

  🔮 Your energy is unique!

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
        );
    }
};
