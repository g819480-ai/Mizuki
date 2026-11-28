
'use strict';

module.exports = {
    name: 'ping',
    aliases: ['speed'],
    description: 'Check whether the bot can reply.',
    usage: 'ping',

    async execute({ reply }) {
        const start = Date.now();

        const message =
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🏓 *PONG!*

━━━━━━━━━━━━━━━━━━━━

  🟢 *SYSTEM STATUS*
  ├─ Status: Online
  ├─ WhatsApp: Connected
  ├─ Response: Active
  └─ Speed: ${Date.now() - start} ms

━━━━━━━━━━━━━━━━━━━━

  💎 *SCANTY MD BOT*

       _Fast • Stable • Reliable_

╰━━━━━━━━━━━━━━━━━━━━╯`;

        await reply(message);
    }
};
