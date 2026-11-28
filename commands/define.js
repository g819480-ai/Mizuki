
'use strict';

const https = require('https');

module.exports = {
    name: 'define',
    aliases: ['meaning', 'dictionary'],
    description: 'Find the meaning of a word',

    async execute({ args, reply }) {
        const word = args?.join(' ').trim();

        if (!word) {
            return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        📖 *DICTIONARY*

━━━━━━━━━━━━━━━━━━━━

  Usage: .define beautiful

  Find the meaning of any English word.

━━━━━━━━━━━━━━━━━━━━

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
            );
        }

        try {
            const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`;

            const data = await new Promise((resolve, reject) => {
                https.get(url, { timeout: 10000 }, response => {
                    let body = '';

                    response.on('data', chunk => body += chunk);
                    response.on('end', () => {
                        try {
                            resolve(JSON.parse(body));
                        } catch (error) {
                            reject(error);
                        }
                    });
                }).on('error', reject);
            });

            if (!Array.isArray(data) || !data.length) {
                return await reply(`❌ No definition found for "${word}".`);
            }

            const entry = data[0];
            const meanings = (entry.meanings || []).slice(0, 3);

            let output =
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        📖 *WORD DEFINITION*

━━━━━━━━━━━━━━━━━━━━

  🔤 Word: ${entry.word}
`;

            for (const meaning of meanings) {
                const definition = meaning.definitions?.[0]?.definition;

                if (definition) {
                    output +=
`
  📚 *${meaning.partOfSpeech}*
  ${definition}
`;
                }
            }

            output +=
`
━━━━━━━━━━━━━━━━━━━━

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`;

            await reply(output);

        } catch (error) {
            console.error('[DEFINE COMMAND]', error);
            await reply('❌ Dictionary service unavailable. Please try again.');
        }
    }
};
