
'use strict';

const https = require('https');

module.exports = {
    name: 'translate',
    aliases: ['tr'],
    description: 'Translate text into another language',

    async execute({ args, reply }) {
        const input = args?.join(' ').trim();

        if (!input || !input.includes('|')) {
            return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🌍 *TRANSLATOR*

━━━━━━━━━━━━━━━━━━━━

  Usage:
  .translate en|fr|Hello world

  Examples:
  .translate en|zh|Good morning
  .translate en|es|How are you?

━━━━━━━━━━━━━━━━━━━━

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
            );
        }

        const [source, target, ...parts] = input.split('|');
        const text = parts.join('|').trim();

        if (!source.trim() || !target.trim() || !text) {
            return await reply('⚠️ Use: .translate source|target|your text');
        }

        try {
            const url = new URL('https://translate.googleapis.com/translate_a/single');
            url.search = new URLSearchParams({
                client: 'gtx',
                sl: source.trim(),
                tl: target.trim(),
                dt: 't',
                q: text
            }).toString();

            const translated = await new Promise((resolve, reject) => {
                https.get(url, { timeout: 15000 }, response => {
                    let body = '';

                    response.on('data', chunk => body += chunk);
                    response.on('end', () => {
                        try {
                            const data = JSON.parse(body);
                            resolve(data[0].map(item => item[0]).join(''));
                        } catch (error) {
                            reject(error);
                        }
                    });
                }).on('error', reject);
            });

            await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🌍 *TRANSLATION*

━━━━━━━━━━━━━━━━━━━━

  📝 Original:
  ${text}

  🔄 Translation:
  ${translated}

  🌐 ${source.trim()} → ${target.trim()}

━━━━━━━━━━━━━━━━━━━━

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
            );

        } catch (error) {
            console.error('[TRANSLATE COMMAND]', error);
            await reply('❌ Translation failed. Please try again.');
        }
    }
};
