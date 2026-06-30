const { default: TelegramBot } = require('node-telegram-bot-api');
const fs = require('fs');

// --- KONFIGURASI ---
const TELEGRAM_TOKEN = '8813214985:AAGJpFfRpctwOUJjQnch4NOClNFqD78o8_U'; 
const ADMIN_CHAT_ID = '6678518774'; 

const bot = new TelegramBot(TELEGRAM_TOKEN, { polling: true });

// --- DATABASE HELPER ---
function getDB() {
    try {
        return JSON.parse(fs.readFileSync('data.json', 'utf8'));
    } catch (err) {
        const defaultData = { users: [] };
        fs.writeFileSync('data.json', JSON.stringify(defaultData, null, 2));
        return defaultData;
    }
}

function saveDB(data) {
    fs.writeFileSync('data.json', JSON.stringify(data, null, 2));
}

// --- CEK ADMIN OTOMATIS ---
bot.on('message', (msg) => {
    if (String(msg.chat.id) !== ADMIN_CHAT_ID) return;

    const text = msg.text || '';

    // PERINTAH /START
    if (text === '/start') {
        bot.sendMessage(msg.chat.id, 
            "Panel Create Key\n\n" +
            "Gunakan perintah:\n" +
            "/createkey <id> <durasi>\n\n" +
            "Contoh:\n" +
            "/createkey ID-A1B2C3D4 30\n" +
            "/createkey ID-A1B2C3D4 permanen\n\n" +
            "Catatan: Role akan otomatis mengikuti data ID dari Bot Admin."
        );
    }

    // PERINTAH /CREATEKEY
    else if (text.startsWith('/createkey ')) {
        const parts = text.split(' ');
        const inputId = parts[1];
        const durasi = parts[2]?.toLowerCase();
        
        if (!inputId || !durasi) {
            return bot.sendMessage(msg.chat.id, 'Format salah!\nGunakan: /createkey <ID> <durasi/permanen>');
        }
        
        const db = getDB();
        const idx = db.users.findIndex(u => u.id === inputId);
        
        if (idx === -1) {
            return bot.sendMessage(msg.chat.id, `❌ ID ${inputId} tidak ditemukan!\nPastikan ID tersebut sudah dibuat di Bot Admin.`);
        }
        
        // Ambil role otomatis dari database
        const autoRole = db.users[idx].role; 
        
        let expTime, durText;
        if (durasi === 'permanen') {
            expTime = 4102444800; 
            durText = 'Permanen';
        } else {
            const days = parseInt(durasi);
            if (isNaN(days)) {
                return bot.sendMessage(msg.chat.id, 'Durasi harus berupa angka atau "permanen"!');
            }
            expTime = Math.floor(Date.now()/1000) + (days * 86400);
            durText = `${days} Hari`;
        }
        
        // Update expired time saja, role tetap sesuai data awal
        db.users[idx].expired = expTime;
        saveDB(db);
        
        const dateExp = durasi === 'permanen' ? "Selamanya" : new Date(expTime * 1000).toLocaleDateString('id-ID');
        
        bot.sendMessage(msg.chat.id, 
            `✅ Key Berhasil Dibuat!\n\n` +
            `🆔 ID: ${inputId}\n` +
            `️ Role: ${autoRole.toUpperCase()} (Otomatis)\n` +
            `⏳ Durasi: ${durText}\n` +
            `📅 Expired: ${dateExp}`
        );
    }
});

console.log('[Bot Create Key] Siap digunakan...');

