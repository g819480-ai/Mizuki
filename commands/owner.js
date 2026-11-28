
'use strict';

module.exports = {
    name: 'owner',
    aliases: ['creator'],
    description: 'Display bot owner information',

    async execute({ reply }) {
        const message =
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        👑 *BOT OWNER*

━━━━━━━━━━━━━━━━━━━━

  🤖 Bot: SCANTY MD BOT
  👤 Owner: SCANTY
  💬 Contact: Contact the bot administrator

━━━━━━━━━━━━━━━━━━━━

  💎 *POWERED BY SCANTY*

       _Smart • Simple • Reliable_

╰━━━━━━━━━━━━━━━━━━━━╯`;

        await reply(message);
    }
};
