
'use strict';

const conversations = [
    [
        ['Hey 👀', 'Hey, what is up?'],
        ['I need to tell you something.', "I'm listening 👀"],
        ['I think you are amazing ❤️', 'Aww, that is sweet 🥹']
    ],
    [
        ['Are you awake? 🌙', 'Yes, what happened?'],
        ['I was thinking about you.', 'Really? 😂❤️'],
        ['Just wanted to say hi.', 'You made me smile 😊']
    ],
    [
        ['Can I ask you something?', 'Sure, go ahead.'],
        ['Do you miss me?', 'Maybe a little 😏'],
        ['Only a little?', 'Okay, a lot 😂❤️']
    ],
    [
        ['I have a secret 🤫', 'Tell me!'],
        ['You are my favourite person.', 'Stop making me blush 🥹'],
        ['Too late 😂❤️', 'You are impossible!']
    ]
];

module.exports = {
    name: 'fakechat',
    aliases: ['chatfake'],
    description: 'Generate a random fake chat',

    async execute({ reply }) {
        const chat = conversations[
            Math.floor(Math.random() * conversations.length)
        ];

        let output = '╭━━━〔 💬 SCANTY FAKE CHAT 〕━━━╮\n│\n';

        for (const [sender, response] of chat) {
            output += `│ 👤 You: ${sender}\n`;
            output += `│ 🤖 Them: ${response}\n│\n`;
        }

        output += '╰━━━━━━━━━━━━━━━━━━━━━━╯';

        return reply(output);
    }
};
