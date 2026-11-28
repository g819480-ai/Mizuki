
'use strict';

const cases = [
    {
        story: 'A man was found dead on Sunday. His wife said she was reading, the chef was cooking, the gardener was planting and the maid was collecting mail.',
        clue: 'Mail is not normally delivered on Sunday.',
        answer: 'The maid'
    },
    {
        story: 'A boy fell from a 20-storey building but survived without a scratch.',
        clue: 'Think about where he fell from.',
        answer: 'He fell from the first floor'
    },
    {
        story: 'A room has no doors or windows. Inside is a table and a mirror. How does someone escape?',
        clue: 'Think outside the box.',
        answer: 'Stop imagining the room'
    }
];

module.exports = {
    name: 'detective',
    aliases: ['mystery', 'casefile'],
    description: 'Solve a random mystery case',

    async execute({ args, reply }) {
        const command = (args || []).join(' ').trim().toLowerCase();

        if (command === 'answer') {
            return await reply(
                '🕵️ Check the clue first! Use `.detective` to receive a new case.'
            );
        }

        const mystery = cases[
            Math.floor(Math.random() * cases.length)
        ];

        return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🕵️ *DETECTIVE ACADEMY*

━━━━━━━━━━━━━━━━━━━━

  📁 *CASE FILE:* #${Math.floor(Math.random() * 9000) + 1000}

  🔍 *MYSTERY:*

  ${mystery.story}

  🧩 *CLUE:*

  ${mystery.clue}

  ❓ Who is responsible?

━━━━━━━━━━━━━━━━━━━━

  💡 Think carefully before
  making your guess!

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
        );
    }
};
