
'use strict';

const truths = [
    'Who was your first crush? ❤️',
    'What is your biggest secret? 🤫',
    'Have you ever lied to your best friend?',
    'Who do you miss right now? 🥺',
    'What is the most embarrassing thing you have done?',
    'Have you ever stalked someone online? 👀',
    'What is one thing you wish people knew about you?',
    'Who was the last person you searched on WhatsApp? 😂'
];

const dares = [
    'Send your funniest selfie. 🤳',
    'Sing a song in a voice note. 🎤',
    'Send three random emojis to the group. 😂',
    'Give someone in this group a funny nickname.',
    'Type your next message with your eyes closed. 😭',
    'Send a voice note saying "I am a legend!" 👑',
    'Tell everyone your favourite joke.',
    'Write a compliment for someone in this group. 💖'
];

module.exports = {
    name: 'truthordare',
    aliases: ['tod', 'truth', 'dare'],
    description: 'Play truth or dare',

    async execute({ args, reply }) {
        const choice = (args || []).join(' ').trim().toLowerCase();

        if (!['truth', 'dare'].includes(choice)) {
            return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🎭 *TRUTH OR DARE*

━━━━━━━━━━━━━━━━━━━━

  Choose your challenge:

  • .truthordare truth
  • .truthordare dare

━━━━━━━━━━━━━━━━━━━━

  😈 Be ready for anything!

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
            );
        }

        const list = choice === 'truth' ? truths : dares;
        const challenge = list[
            Math.floor(Math.random() * list.length)
        ];

        return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        ${choice === 'truth' ? '🤫' : '😈'} *${choice.toUpperCase()} CHALLENGE*

━━━━━━━━━━━━━━━━━━━━

  ${challenge}

━━━━━━━━━━━━━━━━━━━━

  🎮 Challenge issued!

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
        );
    }
};
