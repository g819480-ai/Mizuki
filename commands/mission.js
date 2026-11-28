
'use strict';

const missions = [
    'Send a genuine compliment to someone in this chat. 💖',
    'Share the funniest picture in your gallery. 😂',
    'Make someone smile today. 😊',
    'Send a voice note singing your favourite song. 🎤',
    'Tell the group one interesting fact about yourself. 🧠',
    'Change your profile picture for one hour. 📸',
    'Share your most-used emoji. 🤣',
    'Give someone a creative nickname. ✨',
    'Tell a joke without laughing. 😭',
    'Send a motivational message to the group. 💪',
    'Share one goal you want to achieve this week. 🎯',
    'Describe your mood using only three emojis. 😎'
];

module.exports = {
    name: 'mission',
    aliases: ['challenge'],
    description: 'Generate a random mission',

    async execute({ reply }) {
        const mission = missions[
            Math.floor(Math.random() * missions.length)
        ];

        return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🎯 *DAILY MISSION*

━━━━━━━━━━━━━━━━━━━━

  📝 *Your mission:*

  ${mission}

  ⚡ *Difficulty:* ${['Easy', 'Medium', 'Hard'][Math.floor(Math.random() * 3)]}

  🏆 Complete your mission and
  prove yourself!

━━━━━━━━━━━━━━━━━━━━

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
        );
    }
};
