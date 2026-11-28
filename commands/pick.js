
'use strict';

module.exports = {
    name: 'pick',
    aliases: ['choose', 'decide'],
    description: 'Randomly choose between multiple options',

    async execute({ args, reply }) {
        const options = (args || [])
            .join(' ')
            .split('|')
            .map(item => item.trim())
            .filter(Boolean);

        if (options.length < 2) {
            return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🎯 *RANDOM PICKER*

━━━━━━━━━━━━━━━━━━━━

  Give me at least two options.

  Example:
  .pick Pizza | Burger | Rice

━━━━━━━━━━━━━━━━━━━━

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
            );
        }

        const winner = options[
            Math.floor(Math.random() * options.length)
        ];

        return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🎲 *THE DECISION IS MADE*

━━━━━━━━━━━━━━━━━━━━

  📋 *Options:*

${options.map((option, index) =>
    `  ${index + 1}. ${option}`
).join('\n')}

━━━━━━━━━━━━━━━━━━━━

  👑 *SCANTY'S CHOICE:*

  ✨ ${winner}

━━━━━━━━━━━━━━━━━━━━

  🎯 Decision made. No arguments!

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
        );
    }
};
