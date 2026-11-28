
'use strict';

const roasts = [
    'Your Wi-Fi signal has more connections than you do. 😂',
    'Even Google needs help finding your common sense. 💀',
    'You are the reason instructions come with pictures. 😭',
    'Your brain is still buffering. Please wait... 📶',
    'If laziness were an Olympic sport, you would miss the competition. 🏆',
    'You bring everyone together... to discuss your problems. 😂',
    'Your phone has more intelligence than its owner. 📱',
    'You are not slow. You are just running on battery saver. 🔋',
    'Your shadow leaves you on read. 💀',
    'You have something money cannot buy: unlimited confusion. 😭'
];

module.exports = {
    name: 'roast',
    aliases: ['burn'],
    description: 'Generate a funny roast',

    async execute({ message, reply }) {
        const mentions =
            message?.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];

        const target = mentions[0]
            ? `@${mentions[0].split('@')[0]}`
            : 'You';

        const roast = roasts[Math.floor(Math.random() * roasts.length)];

        return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🔥 *ROAST GENERATOR*

━━━━━━━━━━━━━━━━━━━━

  🎯 *Target:* ${target}

  💬 *Roast:*
  ${roast}

━━━━━━━━━━━━━━━━━━━━

  😂 Don't take it personally!

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
        );
    }
};
