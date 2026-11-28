
'use strict';

const quotes = [
    {
        text: 'Your future is created by what you do today, not tomorrow.',
        author: 'Robert Kiyosaki'
    },
    {
        text: 'Great things never come from comfort zones.',
        author: 'Unknown'
    },
    {
        text: 'Dream big. Start small. Act now.',
        author: 'Robin Sharma'
    },
    {
        text: 'Do something today that your future self will thank you for.',
        author: 'Sean Patrick Flanery'
    },
    {
        text: 'Success is the sum of small efforts repeated day in and day out.',
        author: 'Robert Collier'
    },
    {
        text: 'Believe you can and you are halfway there.',
        author: 'Theodore Roosevelt'
    },
    {
        text: 'Your only limit is your mind.',
        author: 'Unknown'
    },
    {
        text: 'Stay focused. Stay humble. Keep winning.',
        author: 'SCANTY MD BOT'
    },
    {
        text: 'The secret of getting ahead is getting started.',
        author: 'Mark Twain'
    },
    {
        text: 'Difficult roads often lead to beautiful destinations.',
        author: 'Unknown'
    }
];

module.exports = {
    name: 'quote',
    aliases: ['motivate', 'inspire'],
    description: 'Send a random motivational quote',

    async execute({ reply }) {
        const quote = quotes[
            Math.floor(Math.random() * quotes.length)
        ];

        return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        ✨ *DAILY INSPIRATION*

━━━━━━━━━━━━━━━━━━━━

  ❝ ${quote.text} ❞

  ✍️ *— ${quote.author}*

━━━━━━━━━━━━━━━━━━━━

  🚀 Keep pushing. Your time
  will come.

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
        );
    }
};
