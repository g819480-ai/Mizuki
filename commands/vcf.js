
'use strict';

module.exports = {
    name: 'vcf',
    aliases: ['contact'],
    description: 'Create a downloadable contact card',

    async execute({ conn, message, args, reply }) {
        const input = args.join(' ').split('|');
        const name = (input[0] || '').trim();
        const phone = (input[1] || '').replace(/[^\d+]/g, '');

        if (!name || !phone || !/^\+?\d{7,15}$/.test(phone)) {
            return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        📇 *CONTACT CARD MAKER*

━━━━━━━━━━━━━━━━━━━━

  Usage:
  .vcf Name | PhoneNumber

  Example:
  .vcf Scanty | +233XXXXXXXXX

━━━━━━━━━━━━━━━━━━━━

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
            );
        }

        const escapeVCF = value =>
            value.replace(/\\/g, '\\\\')
                .replace(/,/g, '\\,')
                .replace(/;/g, '\\;')
                .replace(/\n/g, '\\n');

        const vcf =
`BEGIN:VCARD
VERSION:3.0
FN:${escapeVCF(name)}
TEL;TYPE=CELL:${phone}
END:VCARD`;

        try {
            await conn.sendMessage(
                message.key.remoteJid,
                {
                    document: Buffer.from(vcf, 'utf8'),
                    mimetype: 'text/vcard',
                    fileName: `${name.replace(/[^a-z0-9_-]/gi, '_')}.vcf`,
                    caption: '📇 *CONTACT CARD CREATED BY SCANTY MD BOT*'
                },
                { quoted: message }
            );
        } catch (error) {
            console.error('[VCF COMMAND]', error);
            await reply('❌ Could not create the contact card.');
        }
    }
};
