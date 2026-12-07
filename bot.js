/* Copyright (C) 2020 Yusuf Usta. - Copyright (C) 2021 Mr.joka.

Licensed under the  GPL-3.0 License;
you may not use this file except in compliance with the License.

👸 Mizuki 1.0 beta version  
*/

const fs = require("fs");
const os = require("os");
const path = require("path");
const events = require("./events");
const chalk = require('chalk');
const config = require('./config');
const { handleMessage } = require('./command-handler');
const axios = require('axios');
const { startQrServer } = require('./qr');
const { LegacyClient, MessageType, Mimetype, Presence } = require('./Mizuki/LegacyClient');
const { Message, Image, Video } = require('./Mizuki/');
const { DataTypes } = require('sequelize');
const { GreetingsDB, getMessage } = require("./plugins/sql/greetings");
const got = require('got');
const simpleGit = require('simple-git');
const git = simpleGit();
const crypto = require('crypto');
const nw = '```Blacklist Defected!```'
const Language = require('./language');
const Lang = Language.getString('updater');
const { saveStatus } = require('./plugins/status-cache');
// Sql
const mizukiDB = config.DATABASE.define('mizukiwatasappbot', {
    info: {
      type: DataTypes.STRING,
      allowNull: false
    },
    value: {
        type: DataTypes.TEXT,
        allowNull: false
    }
});
fs.readdirSync('./plugins/sql/').forEach(plugin => {
    if(path.extname(plugin).toLowerCase() == '.js') {
        require('./plugins/sql/' + plugin);
    }
});
const plugindb = require('./plugins/sql/plugin');
var OWN = { ff: '94715343050' , co: '94701629707,0'  }

String.prototype.format = function () {
    var i = 0, args = arguments;
    return this.replace(/{}/g, function () {
      return typeof args[i] != 'undefined' ? args[i++] : '';
    });
};

// ==================== Date Scanner ====================
if (!Date.now) {
    Date.now = function() { return new Date().getTime(); }
}
// ==================== End Date Scanner ====================

Array.prototype.remove = function() {
    var what, a = arguments, L = a.length, ax;
    while (L && this.length) {
        what = a[--L];
        while ((ax = this.indexOf(what)) !== -1) {
            this.splice(ax, 1);
        }
    }
    return this;
};

async function mizuki () {
    const conn = new LegacyClient();
startQrServer(conn);

let connectionWelcomeSent = false;

conn.on('open', async () => {
    if (connectionWelcomeSent) return;

    try {
        const myJid = conn.user?.jid;

        if (!myJid) {
            throw new Error('Connected WhatsApp number was not found');
        }

        await conn.sendMessage(
            myJid,
            `🎉 *SCANTY MD BOT CONNECTED SUCCESSFULLY!*

✅ WhatsApp authentication successful.
🤖 Your bot is now online.
💾 Session storage: MongoDB Atlas.

Thank you for using SCANTY MD BOT! ❤️`
        );

        connectionWelcomeSent = true;
        console.log('Connection welcome message sent successfully.');

    } catch (error) {
        console.error(
            'Connection welcome message failed:',
            error?.name || 'Error'
        );
    }
});

    
// ================= AUTO VIEW STATUS (REACTIONS DISABLED) ====================

const processedStatuses = new Set();

conn.on('status', async (statusMessage) => {
    const key = statusMessage?.key;

    if (!key?.id || key.fromMe) return;

    // Cache received Status messages for the .save command
    try {
        saveStatus(statusMessage);
    } catch (error) {
        console.error(
            '[STATUS CACHE ERROR]',
            error?.name || 'Error'
        );
    }
    if (processedStatuses.has(key.id)) return;

    processedStatuses.add(key.id);

    if (processedStatuses.size > 500) {
        const oldest = processedStatuses.values().next().value;
        processedStatuses.delete(oldest);
    }

    try {
        await conn.readMessages([key]);
        console.log('✅ WhatsApp status viewed automatically');
    } catch (error) {
        console.error(
            '❌ Status view failed:',
            error?.name || 'Error'
        );
    }
});

    var biography_var = config.AUTOBİO;
    let autobioUpdateInProgress = false;
    setInterval(async () => { 
        if (
            biography_var == 'true' &&
            conn.connectionOpen &&
            conn.user?.jid &&
            !autobioUpdateInProgress
        ) {
            autobioUpdateInProgress = true;
            try {
                if (conn.user.jid.startsWith('90')) { // Turkey
                var ov_time = new Date().toLocaleString('LK', { timeZone: 'Europe/Istanbul' }).split(' ')[1]
                const get_localized_date = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                var utch = new Date().toLocaleDateString(config.LANG, get_localized_date)
                const biography = '📅 ' + utch + '\n⌚ ' + ov_time + '\n\n👸 Mizuki'
                await conn.setStatus(biography)
            }
            else if (conn.user.jid.startsWith('994')) { // Azerbayjan
                var ov_time = new Date().toLocaleString('AZ', { timeZone: 'Asia/Baku' }).split(' ')[1]
                const get_localized_date = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                var utch = new Date().toLocaleDateString(config.LANG, get_localized_date)
                const biography = '📅 ' + utch + '\n⌚ ' + ov_time + '\n\n👸 Mizuki'
                await conn.setStatus(biography)
            }
            else if (conn.user.jid.startsWith('94')) { // Sri Lanka
                const get_localized_date = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                var utch = new Date().toLocaleDateString(config.LANG, get_localized_date)
                var ov_time = new Date().toLocaleString('LK', { timeZone: 'Asia/Colombo' }).split(' ')[1]
                const biography = '📅 ' + utch + '\n⌚ ' + ov_time +'\n\n👸 Mizuki'
                await conn.setStatus(biography)
            }
            else if (conn.user.jid.startsWith('351')) { // Portugal
                var ov_time = new Date().toLocaleString('PT', { timeZone: 'Europe/Lisbon' }).split(' ')[1]
                const get_localized_date = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                var utch = new Date().toLocaleDateString(config.LANG, get_localized_date)
                const biography = '📅 ' + utch + '\n⌚ ' + ov_time + '\n\n👸 Mizuki'
                await conn.setStatus(biography)
            }
            else if (conn.user.jid.startsWith('75')) { // Russia
                const get_localized_date = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                var utch = new Date().toLocaleDateString(config.LANG, get_localized_date)
                var ov_time = new Date().toLocaleString('RU', { timeZone: 'Europe/Kaliningrad' }).split(' ')[1]
                const biography = '📅 ' + utch + '\n⌚ ' + ov_time +'\n\n👸 Mizuki'
                await conn.setStatus(biography)
            }
            else if (conn.user.jid.startsWith('7')) { // Indian
                var ov_time = new Date().toLocaleString('HI', { timeZone: 'Asia/Kolkata' }).split(' ')[1]
                const get_localized_date = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                var utch = new Date().toLocaleDateString(config.LANG, get_localized_date)
                const biography = '📅 ' + utch + '\n⌚ ' + ov_time + '\n\n👸 Mizuki'
                await conn.setStatus(biography)
            }
            else if (conn.user.jid.startsWith('62')) { // Indonesia
                const get_localized_date = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                var utch = new Date().toLocaleDateString(config.LANG, get_localized_date)
                var ov_time = new Date().toLocaleString('ID', { timeZone: 'Asia/Jakarta' }).split(' ')[1]
                const biography = '📅 ' + utch + '\n⌚ ' + ov_time +'\n\n👸 Mizuki'
                await conn.setStatus(biography)
            }
            else if (conn.user.jid.startsWith('49')) { // Germany
                const ov_time = new Date().toLocaleString('DE', { timeZone: 'Europe/Berlin' }).split(' ')[1]
                const get_localized_date = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                var utch = new Date().toLocaleDateString(config.LANG, get_localized_date)
                const biography = '📅 ' + utch + '\n⌚ ' + ov_time + '\n\n👸 Mizuki'
                await conn.setStatus(biography)
            }
            else if (conn.user.jid.startsWith('61')) { // Australia 
                const get_localized_date = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                var utch = new Date().toLocaleDateString(config.LANG, get_localized_date)
                var ov_time = new Date().toLocaleString('AU', { timeZone: 'Australia/Lord_Howe' }).split(' ')[1]
                const biography = '📅 ' + utch + '\n⌚ ' + ov_time +'\n\n👸 Mizuki'
                await conn.setStatus(biography)
            }
            else if (conn.user.jid.startsWith('55')) { // Brazil
                var ov_time = new Date().toLocaleString('BR', { timeZone: 'America/Noronha' }).split(' ')[1]
                const get_localized_date = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                var utch = new Date().toLocaleDateString(config.LANG, get_localized_date)
                const biography = '📅 ' + utch + '\n⌚ ' + ov_time +'\n\n👸 Mizuki'
                await conn.setStatus(biography)
            }
            else if (conn.user.jid.startsWith('33')) { // France
                var ov_time = new Date().toLocaleString('FR', { timeZone: 'Europe/Paris' }).split(' ')[1]
                const get_localized_date = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                var utch = new Date().toLocaleDateString(config.LANG, get_localized_date)
                const biography = '📅 ' + utch + '\n⌚ ' + ov_time +'\n\n👸 Mizuki'
                await conn.setStatus(biography)
            }
            else if (conn.user.jid.startsWith('34')) { // Spain
                var ov_time = new Date().toLocaleString('ES', { timeZone: 'Europe/Madrid' }).split(' ')[1]
                const get_localized_date = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                var utch = new Date().toLocaleDateString(config.LANG, get_localized_date)
                const biography = '📅 ' + utch + '\n⌚ ' + ov_time + '\n\n👸 Mizuki'
                await conn.setStatus(biography)
            }
            else if (conn.user.jid.startsWith('44')) { // UK
                const get_localized_date = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                var utch = new Date().toLocaleDateString(config.LANG, get_localized_date)
                var ov_time = new Date().toLocaleString('GB', { timeZone: 'Europe/London' }).split(' ')[1]
                const biography = '📅 ' + utch + '\n⌚ ' + ov_time + '\n\n👸 Mizuki'
                await conn.setStatus(biography)
            }
            else if (conn.user.jid.startsWith('39')) { // Italy 
                var ov_time = new Date().toLocaleString('IT', { timeZone: 'Europe/Rome' }).split(' ')[1]
                const get_localized_date = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                var utch = new Date().toLocaleDateString(config.LANG, get_localized_date)
                const biography = '📅 ' + utch + '\n⌚ ' + ov_time +'\n\n👸 Mizuki'
                await conn.setStatus(biography)
            }
            else if (conn.user.jid.startsWith('7')) { // Kazakhistan
                const get_localized_date = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                var utch = new Date().toLocaleDateString(config.LANG, get_localized_date)
                var ov_time = new Date().toLocaleString('KZ', { timeZone: 'Asia/Almaty' }).split(' ')[1]
                const biography = '📅 ' + utch + '\n⌚ ' + ov_time +'\n\n👸 Mizuki'
                await conn.setStatus(biography)
            }
            else if (conn.user.jid.startsWith('998')) { // Uzbekistan 
                var ov_time = new Date().toLocaleString('UZ', { timeZone: 'Asia/Samarkand' }).split(' ')[1]
                const get_localized_date = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                var utch = new Date().toLocaleDateString(config.LANG, get_localized_date)
                const biography = '📅 ' + utch + '\n⌚ ' + ov_time + '\n\n👸 Mizuki'
                await conn.setStatus(biography)
            }
            else if (conn.user.jid.startsWith('993')) { // Turkmenistan
                var ov_time = new Date().toLocaleString('TM', { timeZone: 'Asia/Ashgabat' }).split(' ')[1]
                const get_localized_date = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                var utch = new Date().toLocaleDateString(config.LANG, get_localized_date)
                const biography = '📅 ' + utch + '\n⌚ ' + ov_time + '\n\n👸 Mizuki'
                await conn.setStatus(biography)
            }
            else {
                const get_localized_date = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                var utch = new Date().toLocaleDateString(config.LANG, get_localized_date)
                var ov_time = new Date().toLocaleString('EN', { timeZone: 'America/New_York' }).split(' ')[1]
                const biography = '📅 ' + utch + '\n⌚ ' + ov_time +'\n\n👸 Mizuki'
                await conn.setStatus(biography)
            }
            } catch (error) {
                console.error(
                    '[SCANTY AUTOBIO] Status update failed:',
                    error?.name || 'Error'
                );
            } finally {
                autobioUpdateInProgress = false;
            }
        }
    }, 7890);

    await config.DATABASE.sync();


    conn.on('chat-update', async m => {
        try {
        if (!m.hasNewMessage) return;
        if (!m.messages && !m.count) return;
        let msg = m.messages.all()[0];
        if (msg.key && msg.key.remoteJid == 'status@broadcast') return;

        if (config.NO_ONLINE) {
            try {
                await conn.updatePresence(msg.key.remoteJid, Presence.unavailable);
            } catch (error) {
                console.error(
                    '[SCANTY PRESENCE] Update failed:',
                    error?.name || 'Error'
                );
            }
        }       

        // ==================== End Greetings ====================    
        if (msg.messageStubType === 32 || msg.messageStubType === 28) {
            var b_greeting_type, b_logo; 

            if (config.LOGO_BYE.includes('&')) {
                var split = config.LOGO_BYE.split('&');
                b_greeting_type = split[0];
                b_logo = split[1];
            }

            if (b_greeting_type == 'IMG' | b_greeting_type == 'img') {
                var gb = await getMessage(msg.key.remoteJid, 'goodbye')
                var byelogo = await axios.get(b_logo, {responseType: 'arraybuffer'})

                if (gb !== false) {
                    await conn.sendMessage(
                        msg.key.remoteJid,
                        Buffer.from(byelogo.data),
                        MessageType.image,
                        {mimetype: Mimetype.png , caption: gb.message}
                    )
                }
            }
            else if (b_greeting_type == 'GIF' | b_greeting_type == 'gif') {
                var gb = await getMessage(msg.key.remoteJid, 'goodbye')
                var byelogo = await axios.get(b_logo, {responseType: 'arraybuffer'})

                if (gb !== false) {
                    await conn.sendMessage(
                        msg.key.remoteJid,
                        Buffer.from(byelogo.data),
                        MessageType.video,
                        {mimetype: Mimetype.gif , caption: gb.message}
                    )
                } 
            }

            return;
        }
        else if (msg.messageStubType === 27 || msg.messageStubType === 31) {
            var w_greeting_type, w_logo; 

            if (config.LOGO_WELCOME.includes('&')) {
                var split = config.LOGO_WELCOME.split('&');
                w_greeting_type = split[0];
                w_logo = split[1];
            }

            if (w_greeting_type == 'IMG' | w_greeting_type == 'img') {
                var wl = await getMessage(msg.key.remoteJid)
                var byelogo = await axios.get(w_logo, {responseType: 'arraybuffer'})

                if (wl !== false) {
                    await conn.sendMessage(
                        msg.key.remoteJid,
                        Buffer.from(byelogo.data),
                        MessageType.image,
                        {mimetype: Mimetype.png , caption: wl.message}
                    )
                }
            }
            else if (w_greeting_type == 'GIF' | w_greeting_type == 'gif') {
                var wl = await getMessage(msg.key.remoteJid)
                var byelogo = await axios.get(w_logo, {responseType: 'arraybuffer'})

                if (wl !== false) {
                    await conn.sendMessage(
                        msg.key.remoteJid,
                        Buffer.from(byelogo.data),
                        MessageType.video,
                        {mimetype: Mimetype.gif , caption: wl.message}
                    )
                } 
            }

            return;
        }
// ==================== SCANTY MD BOT NATIVE COMMAND SYSTEM ====================
try {
    const nativeHandled = await handleMessage(conn, msg, config);

    if (nativeHandled) {
        return;
    }
} catch (error) {
    console.error(
        '[SCANTY COMMAND HANDLER ERROR]',
        error?.name || 'Error'
    );
}
// ==================== END SCANTY MD BOT NATIVE COMMAND SYSTEM ====================
        
            

    // ==================== Blocked Chats ====================
if (config.BLOCKCHAT !== false) {     
    var abc = config.BLOCKCHAT.split(',');                            
    if(msg.key.remoteJid.includes('-') ? abc.includes(msg.key.remoteJid.split('@')[0]) : abc.includes(msg.participant ? msg.participant.split('@')[0] : msg.key.remoteJid.split('@')[0])) return;
}

if (config.SUPPORT == '94715343050-1630041500') {
    var sup = config.SUPPORT.split(',');                            
    if(msg.key.remoteJid.includes('-') ? sup.includes(msg.key.remoteJid.split('@')[0]) : sup.includes(msg.participant ? msg.participant.split('@')[0] : msg.key.remoteJid.split('@')[0])) return;
}

if (config.SEWSUPPORT == '94785435462-1627812354') {
    var tsup = config.SEWSUPPORT.split(',');
    if(msg.key.remoteJid.includes('-') ? tsup.includes(msg.key.remoteJid.split('@')[0]) : tsup.includes(msg.participant ? msg.participant.split('@')[0] : msg.key.remoteJid.split('@')[0])) return;
}

if (config.SEWSUPPORT2 == '94785435462-1628835469') {
    var tsup = config.SEWSUPPORT2.split(',');
    if(msg.key.remoteJid.includes('-') ? tsup.includes(msg.key.remoteJid.split('@')[0]) : tsup.includes(msg.participant ? msg.participant.split('@')[0] : msg.key.remoteJid.split('@')[0])) return;
}

if (config.SEWSUPPORT3 == '94785435462-1628835633') {
    var tsup = config.SEWSUPPORT3.split(',');
    if(msg.key.remoteJid.includes('-') ? tsup.includes(msg.key.remoteJid.split('@')[0]) : tsup.includes(msg.participant ? msg.participant.split('@')[0] : msg.key.remoteJid.split('@')[0])) return;
}

if (config.QASUPPORT1 == '94757405652-1631633729') {
    var nsup = config.QASUPPORT1.split(',');
    if(msg.key.remoteJid.includes('-') ? nsup.includes(msg.key.remoteJid.split('@')[0]) : nsup.includes(msg.participant ? msg.participant.split('@')[0] : msg.key.remoteJid.split('@')[0])) return;
}

if (config.AMDANIWASA == '393475528094-1415817281') {
    var nsup = config.AMDANIWASA.split(',');
    if (msg.key.remoteJid.includes('-') ? nsup.includes(msg.key.remoteJid.split('@')[0]) : nsup.includes(msg.participant ? msg.participant.split('@')[0] : msg.key.remoteJid.split('@')[0])) return;
}

if (config.QASUPPORT2 == '94757405652-1631905677') {
    var nsup = config.QASUPPORT2.split(',');
    if(msg.key.remoteJid.includes('-') ? nsup.includes(msg.key.remoteJid.split('@')[0]) : nsup.includes(msg.participant ? msg.participant.split('@')[0] : msg.key.remoteJid.split('@')[0])) return;
}

        } catch (error) {
            console.error(
                '[SCANTY MESSAGE HANDLER] Update failed:',
                error?.name || 'Error'
            );
        }
    });

    try {
        await conn.connect();
    } catch (error) {
        console.error(
            'SCANTY MD BOT connection failed:',
            error?.name || 'Error'
        );
    }

}

mizuki().catch(error => {
    console.error(
        'SCANTY MD BOT startup failed:',
        error?.name || 'Error'
    );
    process.exitCode = 1;
});
