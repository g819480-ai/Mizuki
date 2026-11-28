
'use strict';

module.exports = {
    name: 'fakechat',
    aliases: ['chatstory'],
    description: 'Generate a fictional chat conversation',

    async execute({ args, reply }) {
        const input = (args || []).join(' ').split('|');

        const name1 = (input[0] || 'Scanty').trim();
        const name2 = (input[1] || 'Friend').trim();

        if (!input[0] || !input[1]) {
            return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        💬 *FAKE CHAT GENERATOR*

━━━━━━━━━━━━━━━━━━━━

  Create a fictional chat story.

  Usage:
  .fakechat Name1 | Name2

  Example:
  .fakechat Scanty | Alex

━━━━━━━━━━━━━━━━━━━━

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
            );
        }

        const conversations = [
            [
                ['Hey, are you awake?', 'Yeah, what happened?'],
                ['I need to tell you something.', 'I'm listening 👀'],
                ['I ate your food yesterday 😂', 'BLOCKED! 💀']
            ],
            [
                ['Are you busy?', 'Not really. Why?'],
                ['Can you lend me some money?', 'Network problem. Bye 😂'],
                ['But you are online!', 'Online doesn't mean available 💀']
            ],
            [
                ['Do you miss me?', 'Who is this? 😂'],
                ['Wow, seriously?', 'New phone. Who dis? 💀'],
                ['You will regret this!', 'Okay, boss 😭']
            ]
        ];

        const selected = conversations[
            Math.floor(Math.random() * conversations.length)
        ];

        const chat = selected.map((pair, index) =>
            `${index % 2 === 0 ? name1 : name2}: ${pair[0]}\n` +
            `${index % 2 === 0 ? name2 : name1}: ${pair[1]}`
        ).join('\n\n');

        return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        📱 *FICTIONAL CHAT STORY*

━━━━━━━━━━━━━━━━━━━━

${chat}

━━━━━━━━━━━━━━━━━━━━

  ⚠️ This conversation is fictional.

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
        );
    }
};
