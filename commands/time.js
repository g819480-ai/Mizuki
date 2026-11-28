
'use strict';

module.exports = {
    name: 'time',
    aliases: ['date', 'clock'],
    description: 'Show current date and time',

    async execute({ reply }) {
        const now = new Date();

        const date = now.toLocaleDateString('en-GB', {
            weekday: 'long',
            day: '2-digit',
            month: 'long',
            year: 'numeric',
            timeZone: 'Africa/Accra'
        });

        const time = now.toLocaleTimeString('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true,
            timeZone: 'Africa/Accra'
        });

        await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🕒 *DATE & TIME*

━━━━━━━━━━━━━━━━━━━━

  📅 Date: ${date}
  ⏰ Time: ${time}
  🌍 Zone: Ghana (GMT)

━━━━━━━━━━━━━━━━━━━━

  💎 *SCANTY MD BOT*

       _Always on time_

╰━━━━━━━━━━━━━━━━━━━━╯`
        );
    }
};
