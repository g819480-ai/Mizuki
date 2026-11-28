
'use strict';

module.exports = {
    name: 'alive',
    aliases: ['online'],
    description: 'Check whether the bot is online',

    async execute({ reply }) {
        const message =
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🤖 *I'M ALIVE!*

━━━━━━━━━━━━━━━━━━━━

  🟢 *SYSTEM INFORMATION*
  ├─ Bot: SCANTY MD BOT
  ├─ Status: Online
  ├─ WhatsApp: Connected
  ├─ Database: MongoDB
  └─ Services: Running

━━━━━━━━━━━━━━━━━━━━

  💎 *THANK YOU FOR USING SCANTY*

       _Smart • Reliable • Always Ready_

╰━━━━━━━━━━━━━━━━━━━━╯`;

        await reply(message);
    }
};
