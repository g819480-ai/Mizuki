
'use strict';

module.exports = {
    name: 'menu',
    aliases: ['help', 'commands'],
    description: 'Show available bot commands',

    async execute({ reply, prefix }) {
        const menu =
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🤖 *WELCOME TO SCANTY*

   Your smart WhatsApp assistant

━━━━━━━━━━━━━━━━━━━━

┌─「 ⚡ BOT STATUS 」
│
├─ ✧ ${prefix}alive
│   └ Check if the bot is online
│
├─ ✧ ${prefix}ping
│   └ Check bot response speed
│
└─ ✧ ${prefix}status
    └ View connection information

┌─「 🎨 MEDIA TOOLS 」
│
├─ ✧ ${prefix}save
│   └ Save quoted media to your DM
│
└─ ✧ ${prefix}vv
    └ Save view-once media to your DM

┌─「 📚 GENERAL 」
│
└─ ✧ ${prefix}menu
    └ Display all available commands

━━━━━━━━━━━━━━━━━━━━

  💎 *POWERED BY SCANTY MD BOT*

       _Simple • Smart • Reliable_

╰━━━━━━━━━━━━━━━━━━━━╯`;

        await reply(menu);
    }
};
