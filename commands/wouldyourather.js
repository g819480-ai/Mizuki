
'use strict';

const questions = [
    ['Be rich but unknown 💰', 'Be famous but broke 🌟'],
    ['Read minds 🧠', 'See the future 🔮'],
    ['Never use WhatsApp again 📵', 'Never use TikTok again 😭'],
    ['Travel anywhere for free ✈️', 'Eat anything for free 🍕'],
    ['Have unlimited money 💎', 'Have unlimited time ⏳'],
    ['Be invisible for one day 👻', 'Fly for one day 🦅'],
    ['Always tell the truth 🤐', 'Always know when someone lies 👀'],
    ['Live without music 🎵', 'Live without movies 🎬'],
    ['Have super strength 💪', 'Have super speed ⚡'],
    ['Lose your phone for a week 📱', 'Lose the internet for a week 🌐']
];

module.exports = {
    name: 'wouldyourather',
    aliases: ['wyr', 'choice'],
    description: 'Generate a would-you-rather challenge',

    async execute({ reply }) {
        const question = questions[
            Math.floor(Math.random() * questions.length)
        ];

        return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🤔 *WOULD YOU RATHER?*

━━━━━━━━━━━━━━━━━━━━

  🅰️ *OPTION A*

  ${question[0]}

  ━━━━━━━━━━━━━━━━━━━━

  🅱️ *OPTION B*

  ${question[1]}

━━━━━━━━━━━━━━━━━━━━

  💬 Which one are you choosing?

  Reply A or B!

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
        );
    }
};
