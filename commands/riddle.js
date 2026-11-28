
'use strict';

const riddles = [
    {
        question: 'What has keys but cannot open locks?',
        answer: 'A piano'
    },
    {
        question: 'What gets wetter the more it dries?',
        answer: 'A towel'
    },
    {
        question: 'What has a face and two hands but no arms or legs?',
        answer: 'A clock'
    },
    {
        question: 'What has a neck but no head?',
        answer: 'A bottle'
    },
    {
        question: 'What can travel around the world while staying in one corner?',
        answer: 'A stamp'
    },
    {
        question: 'What has many teeth but cannot bite?',
        answer: 'A comb'
    },
    {
        question: 'What goes up but never comes down?',
        answer: 'Your age'
    },
    {
        question: 'What has one eye but cannot see?',
        answer: 'A needle'
    }
];

module.exports = {
    name: 'riddle',
    aliases: ['brainquiz'],
    description: 'Challenge yourself with a random riddle',

    async execute({ args, reply }) {
        const command = (args || []).join(' ').trim().toLowerCase();

        if (command === 'answer') {
            return await reply(
                '💡 The answer is hidden for this round. Try another riddle with `.riddle`!'
            );
        }

        const riddle = riddles[
            Math.floor(Math.random() * riddles.length)
        ];

        return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🧠 *BRAIN CHALLENGE*

━━━━━━━━━━━━━━━━━━━━

  ❓ *RIDDLE:*

  ${riddle.question}

  🤔 Can you solve it?

━━━━━━━━━━━━━━━━━━━━

  💡 Need another challenge?
  Type .riddle

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
        );
    }
};
