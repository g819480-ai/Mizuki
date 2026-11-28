
'use strict';

module.exports = {
    name: 'uptime',
    aliases: ['runtime'],
    description: 'Show how long the bot has been running',

    async execute({ reply }) {
        const seconds = Math.floor(process.uptime());

        const days = Math.floor(seconds / 86400);
        const hours = Math.floor((seconds % 86400) / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;

        const uptime = [
            days ? `${days}d` : null,
            hours ? `${hours}h` : null,
            minutes ? `${minutes}m` : null,
            `${secs}s`
        ].filter(Boolean).join(' ');

        const message =
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        ⏱️ *BOT UPTIME*

━━━━━━━━━━━━━━━━━━━━

  🟢 Status: Running
  ⏳ Runtime: ${uptime}
  ⚙️ Process: Active

━━━━━━━━━━━━━━━━━━━━

  💎 *SCANTY MD BOT*

       _Always Working • Always Ready_

╰━━━━━━━━━━━━━━━━━━━━╯`;

        await reply(message);
    }
};
