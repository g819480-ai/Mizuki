
'use strict';

module.exports = {
    name: 'status',
    aliases: ['botstatus'],
    description: 'Show bot connection status',

    async execute({ conn, reply }) {
        const connected = Boolean(conn.user);
        const botName = conn.user?.name || 'SCANTY MD BOT';

        const message =
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        📡 *BOT STATUS*

━━━━━━━━━━━━━━━━━━━━

  ${connected ? '🟢' : '🔴'} *CONNECTION INFORMATION*
  ├─ Bot: ${botName}
  ├─ WhatsApp: ${connected ? 'Connected' : 'Disconnected'}
  ├─ Status: ${connected ? 'Online' : 'Offline'}
  └─ Service: ${connected ? 'Running' : 'Unavailable'}

━━━━━━━━━━━━━━━━━━━━

  💎 *SCANTY MD BOT*

       _Simple • Smart • Reliable_

╰━━━━━━━━━━━━━━━━━━━━╯`;

        await reply(message);
    }
};
