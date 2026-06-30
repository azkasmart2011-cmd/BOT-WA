const TelegramBot = require('node-telegram-bot-api');
const token = '8649112059:AAFyL8zuph559oioI5uDUMEAToYXrkE1uqQ'; // Ganti dengan token bot baru

const bot = new TelegramBot(token, { polling: false });

bot.getMe().then(me => {
    console.log('✅ Token Valid!');
    console.log('Nama Bot:', me.first_name);
    console.log('ID Bot:', me.id);
}).catch(err => {
    console.log('❌ Token Invalid / Error:', err.message);
});

