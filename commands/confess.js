
'use strict';

const confessions = [
    'Sometimes I open WhatsApp just to see if someone is online. 👀',
    'I have typed a message, deleted it, and pretended nothing happened. 😭',
    'I sometimes laugh at my own jokes. 😂',
    'I have checked someone’s status more than once. 💀',
    'I act like I don't care, but I actually do. 🥲',
    'I have forgotten why I opened my phone. 📱',
    'I sometimes imagine conversations before they happen. 🤣',
    'I have ignored a message while being online. 😅',
    'I secretly enjoy attention. 🙈',
    'I have stalked a profile picture without saying hello. 👀',
    'I have stayed awake longer than planned just chatting. 🌙',
    'I sometimes pretend to be busy to avoid conversations. 😂'
];

module.exports = {
    name: 'confess',
    aliases: ['confession'],
    description: 'Generate a random confession',

    async execute({ reply }) {
        const confession =
            confessions[Math.floor(Math.random() * confessions.length)];

        return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🤫 *CONFESSION ROOM*

━━━━━━━━━━━━━━━━━━━━

  💬 *Today's confession:*

  "${confession}"

━━━━━━━━━━━━━━━━━━━━

  👀 Can you relate?

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
        );
    }
};
