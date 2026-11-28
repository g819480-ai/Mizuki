
'use strict';

module.exports = {
    name: 'calc',
    aliases: ['calculate', 'math'],
    description: 'Perform basic mathematical calculations',

    async execute({ args, reply }) {
        const expression = args?.join(' ').trim();

        if (!expression) {
            return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🧮 *CALCULATOR*

━━━━━━━━━━━━━━━━━━━━

  Usage: .calc 25 * 4

  Examples:
  .calc 100 + 50
  .calc 200 / 5
  .calc (10 + 5) * 3

━━━━━━━━━━━━━━━━━━━━

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
            );
        }

        if (!/^[0-9+\-*/().%\s]+$/.test(expression)) {
            return await reply('⚠️ Only basic mathematical expressions are supported.');
        }

        try {
            const result = Function(`"use strict"; return (${expression})`)();

            if (!Number.isFinite(result)) {
                return await reply('❌ Invalid mathematical result.');
            }

            await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🧮 *CALCULATION RESULT*

━━━━━━━━━━━━━━━━━━━━

  📝 Expression: ${expression}
  ✅ Answer: ${result}

━━━━━━━━━━━━━━━━━━━━

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
            );
        } catch {
            await reply('❌ Invalid calculation. Check your expression.');
        }
    }
};
