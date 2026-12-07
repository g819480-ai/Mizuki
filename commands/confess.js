
'use strict';

const confessions = [
    "I act like I don't care, but I actually do. 🥲",
    "Sometimes I miss people I no longer talk to. 💔",
    "I overthink messages before sending them. 😭",
    "I smile even when I'm not okay. 🥺",
    "I wish I could turn back time and fix some mistakes. ⏳",
    "I get attached faster than I should. ❤️",
    "Sometimes silence hurts more than words. 😔",
    "I pretend to be strong, but I have my weak moments. 🫂",
    "I still remember conversations that others have forgotten. 💭",
    "I wish someone would ask if I'm really okay. 🥹",
    "I sometimes check my phone hoping for a message. 📱",
    "I forgive people, but I don't forget how they made me feel. 🖤",
    "I laugh a lot to hide what I'm going through. 😂",
    "I wish I could explain how I feel without saying a word. 🤍",
    "I sometimes feel lonely even when I'm surrounded by people. 🌙"
];

module.exports = {
    name: 'confess',
    aliases: ['confession'],
    description: 'Get a random confession',

    async execute({ reply }) {
        const confession =
            confessions[Math.floor(Math.random() * confessions.length)];

        return reply(
            `╭━━━〔 🥀 SCANTY CONFESSION 〕━━━╮\n` +
            `│\n` +
            `│  ${confession}\n` +
            `│\n` +
            `╰━━━━━━━━━━━━━━━━━━━━━━╯`
        );
    }
};
