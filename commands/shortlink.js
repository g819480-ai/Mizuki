
'use strict';

const https = require('https');

module.exports = {
    name: 'shortlink',
    aliases: ['shorten', 'tinyurl'],
    description: 'Shorten long URLs',

    async execute({ args, reply }) {
        const input = args?.join(' ').trim();

        if (!input) {
            return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🔗 *LINK SHORTENER*

━━━━━━━━━━━━━━━━━━━━

  Usage:
  .shortlink https://example.com

━━━━━━━━━━━━━━━━━━━━

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
            );
        }

        try {
            const url = new URL(input);

            if (!['http:', 'https:'].includes(url.protocol)) {
                return await reply('⚠️ Only HTTP and HTTPS links are supported.');
            }

            const api = new URL('https://tinyurl.com/api-create.php');
            api.searchParams.set('url', url.href);

            const result = await new Promise((resolve, reject) => {
                https.get(api, { timeout: 15000 }, response => {
                    let body = '';

                    response.on('data', chunk => body += chunk);
                    response.on('end', () => {
                        if (response.statusCode !== 200) {
                            return reject(new Error('Shortener request failed'));
                        }

                        resolve(body.trim());
                    });
                }).on('error', reject);
            });

            const shortened = new URL(result);

            if (shortened.hostname !== 'tinyurl.com') {
                throw new Error('Invalid short link response');
            }

            await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🔗 *LINK SHORTENED*

━━━━━━━━━━━━━━━━━━━━

  📎 Original:
  ${url.href}

  ✅ Short link:
  ${shortened.href}

━━━━━━━━━━━━━━━━━━━━

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
            );

        } catch (error) {
            console.error('[SHORTLINK COMMAND]', error);
            await reply('❌ Could not shorten this link. Check the URL and try again.');
        }
    }
};
