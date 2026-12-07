
'use strict';

module.exports = {
    name: 'menu',
    aliases: ['help', 'commands'],
    description: 'Show available bot commands',

    async execute({ reply, prefix }) {
        const menu =
`╭━━━〔 ✨ SCANTY MD BOT – SYSTEM UPGRADE ✨ 〕━━━╮

🚀 WELCOME TO THE NEW SCANTY MD BOT!

A new chapter begins! SCANTY MD BOT has received a major upgrade, delivering a more refined, powerful and reliable WhatsApp bot experience.

🔥 WHAT’S NEW?

◆ Improved performance and stability
◆ Enhanced command functionality
◆ Refined user experience
◆ Updated features and optimizations
◆ Better overall system reliability

━━━━━━━━━━━━━━━━━━━━

💎 SCANTY MD BOT
MORE POWER. MORE FEATURES. BETTER EXPERIENCE.

Thank you for choosing SCANTY MD BOT and being part of our growing community.

👨‍💻 Developed & Maintained by the SCANTY MD BOT Team

╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯

╭━━〔 AVAILABLE COMMANDS 〕━━╮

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
│   └ Resend quoted media as a normal message

└─ ✧ ${prefix}vv
    └ Resend quoted media as a view-once message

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
