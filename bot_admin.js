const { Telegraf } = require('telegraf');
const fs = require('fs');
const crypto = require('crypto');

// --- KONFIGURASI ADMIN ---
const TELEGRAM_TOKEN = '8649112059:AAFyL8zuph559oioI5uDUMEAToYXrkE1uqQ'; 
const MY_CHAT_ID = '6678518774'; 

const bot = new Telegraf(TELEGRAM_TOKEN);

// ERROR HANDLER BIAR GAK CRASH
bot.catch((err) => {
    console.log('[Bot Error]:', err.message);
});

// --- DATABASE HELPER ---
function getDB() {
    try { return JSON.parse(fs.readFileSync('data.json', 'utf8')); } 
    catch { 
        const d = { users: [] }; 
        fs.writeFileSync('data.json', JSON.stringify(d)); 
        return d; 
    }
}

function saveDB(data) { fs.writeFileSync('data.json', JSON.stringify(data, null, 2)); }

function createIDFromNumber(number) {
    const hash = crypto.createHash('md5').update(number + Date.now()).digest('hex').substring(0, 8).toUpperCase();
    return `ID-${hash}`;
}

// --- PERINTAH /START ---
bot.start((ctx) => {
    if (String(ctx.chat.id) !== MY_CHAT_ID) return;
    ctx.reply(
        "Panel Admin Lengkap\n\n" +
        "/createid <no_wa> <role> -> Buat ID\n" +
        "/list -> Lihat statistik user\n" +
        "/id <role> -> Lihat daftar ID per role\n" +
        "/ban <ID> -> Blokir user\n" +
        "/unban <ID> -> Buka blokir user"
    );
});

// --- PERINTAH /CREATEID ---
bot.command('createid', (ctx) => {
    if (String(ctx.chat.id) !== MY_CHAT_ID) return;
    
    const args = ctx.message.text.split(' ');
    const number = args[1];
    const role = args[2]?.toLowerCase();

    if (!number || !role) return ctx.reply('Format: /createid <nomor_wa> <role>');
    
    const validRoles = ['member', 'reseller', 'owner'];
    if (!validRoles.includes(role)) return ctx.reply('Role: member, reseller, owner');

    const db = getDB();
    let existingUser = db.users.find(u => u.number === number);
    let newId;

    if (existingUser) {
        newId = existingUser.id;
        existingUser.role = role;
        existingUser.banned = false;
    } else {
        newId = createIDFromNumber(number);
        db.users.push({ number, id: newId, role, expired: 0, banned: false, createdAt: new Date().toISOString() });
    }
    saveDB(db);

    ctx.reply(`✅ ID Dibuat:\n🆔 ${newId}\n Role: ${role}\nSilakan kirim ke user.`);
});

// --- PERINTAH /LIST ---
bot.command('list', (ctx) => {
    if (String(ctx.chat.id) !== MY_CHAT_ID) return;
    
    const db = getDB();
    if (db.users.length === 0) return ctx.reply("Database kosong.");

    let members = db.users.filter(u => u.role === 'member' && !u.banned).length;
    let resellers = db.users.filter(u => u.role === 'reseller' && !u.banned).length;
    let owners = db.users.filter(u => u.role === 'owner' && !u.banned).length;
    let banned = db.users.filter(u => u.banned).length;

    let msg = `📊 Statistik User:\n\n`;
    msg += ` Member: ${members}\n`;
    msg += `💼 Reseller: ${resellers}\n`;
    msg += `👑 Owner: ${owners}\n`;
    msg += ` Banned: ${banned}\n\n`;
    msg += `Total Terdaftar: ${db.users.length}`;
    
    ctx.reply(msg);
});

// --- PERINTAH /ID ROLE (FITUR BARU) ---
bot.command('id', (ctx) => {
    if (String(ctx.chat.id) !== MY_CHAT_ID) return;
    
    const args = ctx.message.text.split(' ');
    const roleFilter = args[1]?.toLowerCase();
    
    // Kalau tidak ada parameter role, tampilkan panduan
    if (!roleFilter) {
        return ctx.reply(
            " Format: /id <role>\n\n" +
            "Role tersedia:\n" +
            "• member\n" +
            "• reseller\n" +
            "• owner\n" +
            "• banned"
        );
    }
    
    const db = getDB();
    let filteredUsers;
    let title;
    
    // Filter user berdasarkan role
    switch(roleFilter) {
        case 'member':
            filteredUsers = db.users.filter(u => u.role === 'member' && !u.banned);
            title = '👥 Daftar Member';
            break;
        case 'reseller':
            filteredUsers = db.users.filter(u => u.role === 'reseller' && !u.banned);
            title = '💼 Daftar Reseller';
            break;
        case 'owner':
            filteredUsers = db.users.filter(u => u.role === 'owner' && !u.banned);
            title = '👑 Daftar Owner';
            break;
        case 'banned':
            filteredUsers = db.users.filter(u => u.banned);
            title = '🚫 Daftar Banned';
            break;
        default:
            return ctx.reply("❌ Role tidak valid. Gunakan: member, reseller, owner, atau banned");
    }
    
    // Tampilkan pesan jika tidak ada user
    if (filteredUsers.length === 0) {
        return ctx.reply(`${title}\n\nTidak ada user dengan role tersebut.`);
    }
    
    // Format output daftar user
    let userList = `${title} (${filteredUsers.length}):\n\n`;
    filteredUsers.forEach((user, index) => {
        userList += `${index + 1}.  ${user.id}\n   👤 ${user.number}\n\n`;
    });
    
    ctx.reply(userList);
});

// --- PERINTAH /BAN ---
bot.command('ban', (ctx) => {
    if (String(ctx.chat.id) !== MY_CHAT_ID) return;
    
    const targetId = ctx.message.text.split(' ')[1]?.toUpperCase();
    if (!targetId) return ctx.reply('Format: /ban <ID>');

    const db = getDB();
    const idx = db.users.findIndex(u => u.id === targetId);
    
    if (idx === -1) return ctx.reply('ID tidak ditemukan.');
    
    db.users[idx].banned = true;
    saveDB(db);
    ctx.reply(`🚫 User dengan ID ${targetId} telah di-BAN.`);
});

// --- PERINTAH /UNBAN ---
bot.command('unban', (ctx) => {
    if (String(ctx.chat.id) !== MY_CHAT_ID) return;
    
    const targetId = ctx.message.text.split(' ')[1]?.toUpperCase();
    if (!targetId) return ctx.reply('Format: /unban <ID>');

    const db = getDB();
    const idx = db.users.findIndex(u => u.id === targetId);
    
    if (idx === -1) return ctx.reply('ID tidak ditemukan.');
    
    db.users[idx].banned = false;
    saveDB(db);
    ctx.reply(`✅ User dengan ID ${targetId} telah di-UNBAN.`);
});

console.log('[Bot Admin] Sistem Telegraf siap digunakan...');
bot.launch();

