
'use strict';

module.exports = {
    name: 'groupinfo',
    aliases: ['ginfo'],
    description: 'Show WhatsApp group information',

    async execute({ conn, message, reply }) {
        try {
            const jid = message.key.remoteJid;

            if (!jid.endsWith('@g.us')) {
                return await reply('⚠️ This command can only be used inside a WhatsApp group.');
            }

            const metadata = await conn.groupMetadata(jid);

            const participants = metadata.participants || [];
            const admins = participants.filter(member =>
                member.admin === 'admin' || member.admin === 'superadmin'
            );

            const created = metadata.creation
                ? new Date(metadata.creation * 1000).toLocaleDateString()
                : 'Unavailable';

            const messageText =
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        👥 *GROUP INFORMATION*

━━━━━━━━━━━━━━━━━━━━

  📌 *GROUP DETAILS*
  ├─ Name: ${metadata.subject || 'Unknown'}
  ├─ Members: ${participants.length}
  ├─ Admins: ${admins.length}
  ├─ Created: ${created}
  └─ Group ID: ${jid}

━━━━━━━━━━━━━━━━━━━━

  💎 *SCANTY MD BOT*

       _Smart • Simple • Reliable_

╰━━━━━━━━━━━━━━━━━━━━╯`;

            await reply(messageText);

        } catch (error) {
            console.error('[GROUPINFO COMMAND]', error);
            await reply('❌ Could not retrieve group information.');
        }
    }
};
